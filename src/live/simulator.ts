// Simulador de eventos en vivo. Código puro (sin DOM ni React): lo usan el servidor SSE local
// y el modo "Simulado" del navegador. Parte de la misma instantánea con semilla que el tablero,
// así los appId/reqId coinciden de los dos lados.
import {
  APPLICATIONS, AREAS, AREA_WEIGHT, LOCATIONS, PASS, RECRUITERS, REQUISITIONS, SENIORITIES,
  SOURCES, SOURCE_QUALITY, SOURCE_WEIGHT, TITLES, rng, type ReqInfo,
} from '../data/recruiting.ts'
import type { LiveEvent, LiveEventBody } from './protocol.ts'

/** Por debajo de esta cantidad de vacantes abiertas se abre una nueva. */
const MIN_OPEN_REQS = 15
/** Cantidad de postulaciones en proceso alrededor de la cual se estabiliza la simulación. */
const TARGET_ACTIVE = 200

interface SimApp {
  appId: number
  reqId: string
  source: string
  stage: number
}

export interface Simulator {
  /** Genera el próximo hecho (puede ser más de un evento: una contratación descarta al resto). */
  tick(now: number): LiveEvent[]
}

export function createSimulator(seed = Date.now() % 2 ** 31): Simulator {
  const rand = rng(seed)
  const pick = <T,>(items: readonly T[], weights?: readonly number[]): T => {
    if (!weights) return items[Math.floor(rand() * items.length)]
    let r = rand()
    for (let i = 0; i < items.length; i++) {
      r -= weights[i]
      if (r <= 0) return items[i]
    }
    return items[items.length - 1]
  }

  const reqs = new Map<string, ReqInfo>(REQUISITIONS.map((r) => [r.reqId, { ...r }]))
  const openReqs: string[] = REQUISITIONS.filter((r) => r.status === 'Abierta').map((r) => r.reqId)
  const active: SimApp[] = APPLICATIONS.filter((a) => a.outcome === 'En proceso').map((a) => ({
    appId: a.appId, reqId: a.reqId, source: a.source, stage: a.stageReached,
  }))
  let nextAppId = Math.max(...APPLICATIONS.map((a) => a.appId)) + 1
  let nextReqNum = REQUISITIONS.length + 1
  let nextEventId = 1

  const ev = (now: number, body: LiveEventBody): LiveEvent => ({ id: nextEventId++, at: now, ...body })

  function openRequisition(now: number): LiveEvent {
    const area = pick(AREAS, AREA_WEIGHT)
    const title = pick(TITLES[area])
    const location = pick(LOCATIONS)
    const req: ReqInfo = {
      reqId: `VAC-${String(nextReqNum++).padStart(4, '0')}`,
      reqLabel: `${title} · ${location}`,
      area,
      location,
      seniority: pick(SENIORITIES),
      recruiter: RECRUITERS[AREAS.indexOf(area) % RECRUITERS.length],
      status: 'Abierta',
      openedAt: now,
      headcount: rand() < 0.2 ? 2 : 1,
      hires: 0,
    }
    reqs.set(req.reqId, req)
    openReqs.push(req.reqId)
    return ev(now, { type: 'requisition.opened', req })
  }

  function newApplication(now: number): LiveEvent {
    const reqId = pick(openReqs)
    const app: SimApp = { appId: nextAppId++, reqId, source: pick(SOURCES, SOURCE_WEIGHT), stage: 0 }
    active.push(app)
    return ev(now, { type: 'application.created', appId: app.appId, reqId, source: app.source })
  }

  function removeActive(idx: number) {
    active[idx] = active[active.length - 1]
    active.pop()
  }

  function advance(now: number): LiveEvent[] {
    const idx = Math.floor(rand() * active.length)
    const app = active[idx]
    const next = app.stage + 1
    const p = next === 1 ? Math.min(0.95, PASS[1] * SOURCE_QUALITY[app.source]) : PASS[next]

    if (rand() >= p) {
      removeActive(idx)
      const outcome = next === 5 ? 'Rechazó oferta' : rand() < 0.15 ? 'Retiró' : 'Descartado'
      return [ev(now, { type: 'application.stageChanged', appId: app.appId, stage: app.stage, outcome })]
    }

    app.stage = next
    if (next < 5) return [ev(now, { type: 'application.stageChanged', appId: app.appId, stage: next, outcome: 'En proceso' })]

    // Contratación
    removeActive(idx)
    const req = reqs.get(app.reqId)!
    req.hires++
    if (req.hires < req.headcount) {
      return [ev(now, { type: 'application.stageChanged', appId: app.appId, stage: 5, outcome: 'Contratado' })]
    }
    // La vacante quedó cubierta: se cierra y se descarta al resto de sus postulaciones activas.
    req.status = 'Cubierta'
    const openIdx = openReqs.indexOf(req.reqId)
    if (openIdx >= 0) openReqs.splice(openIdx, 1)
    const out = [ev(now, { type: 'application.stageChanged', appId: app.appId, stage: 5, outcome: 'Contratado', reqStatus: 'Cubierta' })]
    for (let i = active.length - 1; i >= 0; i--) {
      const other = active[i]
      if (other.reqId !== req.reqId) continue
      removeActive(i)
      out.push(ev(now, { type: 'application.stageChanged', appId: other.appId, stage: other.stage, outcome: 'Descartado' }))
    }
    return out
  }

  return {
    tick(now) {
      const out: LiveEvent[] = []
      if (openReqs.length < MIN_OPEN_REQS) out.push(openRequisition(now))
      // Por encima del objetivo de postulaciones activas llegan menos nuevas: el embudo se mantiene estable
      const pNew = active.length < TARGET_ACTIVE ? 0.6 : 0.3
      if (active.length === 0 || rand() < pNew) out.push(newApplication(now))
      else out.push(...advance(now))
      return out
    },
  }
}

/** Convierte "eventos por segundo" en ticks para un intervalo fijo, acumulando la fracción. */
export function createPacer(getRate: () => number, tickMs: number) {
  let carry = 0
  return () => {
    carry += (getRate() * tickMs) / 1000
    const n = Math.floor(carry)
    carry -= n
    return n
  }
}
