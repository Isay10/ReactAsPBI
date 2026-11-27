// Datos mutables del cliente: la instantánea inicial más los eventos en vivo ya aplicados.
// Fuera de React a propósito: los eventos se aplican por lotes y React se entera una sola vez por lote.
import { from, type ColumnTable } from 'arquero'
import {
  APPLICATIONS, DAY, REQUISITIONS, STAGES,
  type ActivityEvent, type ActivityType, type ApplicationRow, type Outcome, type ReqInfo,
} from '../data/recruiting.ts'
import type { LiveEvent } from './protocol.ts'

const MAX_LIVE_ACTIVITY = 500

let rows: ApplicationRow[]
let index: Map<number, number> // appId -> posición en rows
let reqRows: Map<string, number[]> // reqId -> posiciones en rows
let reqs: Map<string, ReqInfo>
let table: ColumnTable
let lastId: number
/** Movimientos recibidos en vivo, del más nuevo al más viejo. */
export let liveActivity: ActivityEvent[]

export function resetLiveData() {
  rows = APPLICATIONS.slice()
  index = new Map(rows.map((r, i) => [r.appId, i]))
  reqRows = new Map()
  rows.forEach((r, i) => {
    const list = reqRows.get(r.reqId)
    if (list) list.push(i)
    else reqRows.set(r.reqId, [i])
  })
  reqs = new Map(REQUISITIONS.map((r) => [r.reqId, { ...r }]))
  table = from(rows)
  lastId = 0
  liveActivity = []
}
resetLiveData()

/** Tabla base de Arquero. Cambia de identidad con cada lote aplicado (eso invalida las cachés). */
export function getBaseTable(): ColumnTable {
  return table
}

export interface BatchResult {
  applied: number
  ignored: number
  /** Tiempo de aplicar el lote y reconstruir la tabla (ms). */
  ms: number
}

const days = (ms: number) => Math.max(0, Math.round(ms / DAY))

function activityType(outcome: Outcome): ActivityType {
  switch (outcome) {
    case 'En proceso': return 'Avance'
    case 'Contratado': return 'Contratación'
    case 'Descartado': return 'Descarte'
    case 'Retiró': return 'Retiro'
    case 'Rechazó oferta': return 'Oferta rechazada'
  }
}

export function applyBatch(events: LiveEvent[]): BatchResult {
  const t0 = performance.now()
  let applied = 0
  let ignored = 0
  const newActivity: ActivityEvent[] = []

  for (const e of events) {
    // Duplicado (p. ej. reenviado tras reconectar) o fuera de orden
    if (e.id <= lastId) { ignored++; continue }
    lastId = e.id

    if (e.type === 'requisition.opened') {
      reqs.set(e.req.reqId, { ...e.req })
      reqRows.set(e.req.reqId, [])
      applied++
      continue
    }

    if (e.type === 'application.created') {
      const req = reqs.get(e.reqId)
      if (!req || index.has(e.appId)) { ignored++; continue } // vacante desconocida (abierta antes de conectar)
      const date = new Date(e.at)
      const month = date.getUTCMonth() + 1
      const row: ApplicationRow = {
        appId: e.appId, reqId: req.reqId, reqLabel: req.reqLabel, area: req.area, location: req.location,
        seniority: req.seniority, recruiter: req.recruiter, reqStatus: req.status,
        reqDaysOpen: days(e.at - req.openedAt), source: e.source,
        appliedAt: date.toISOString().slice(0, 10),
        year: date.getUTCFullYear(), quarter: `T${Math.ceil(month / 3)}`, month,
        stageReached: 0, outcome: 'En proceso', isActive: 1, isHired: 0, offerMade: 0, daysToHire: null,
      }
      index.set(row.appId, rows.length)
      reqRows.get(req.reqId)?.push(rows.length)
      rows.push(row)
      newActivity.push({ at: e.at, appId: row.appId, reqLabel: row.reqLabel, type: 'Postulación', stage: 'Postulado' })
      applied++
      continue
    }

    // application.stageChanged
    const pos = index.get(e.appId)
    if (pos === undefined) { ignored++; continue } // postulación creada antes de conectar
    const prev = rows[pos]
    // Copy-on-write: solo se reemplazan las filas que cambian
    rows[pos] = {
      ...prev,
      stageReached: e.stage,
      outcome: e.outcome,
      isActive: e.outcome === 'En proceso' ? 1 : 0,
      isHired: e.outcome === 'Contratado' ? 1 : 0,
      offerMade: e.stage >= 4 || e.outcome === 'Rechazó oferta' ? 1 : 0,
      daysToHire: e.outcome === 'Contratado' ? days(e.at - Date.parse(prev.appliedAt)) : prev.daysToHire,
    }
    if (e.reqStatus) {
      const req = reqs.get(prev.reqId)
      if (req) {
        req.status = e.reqStatus
        const daysOpen = days(e.at - req.openedAt)
        for (const p of reqRows.get(req.reqId) ?? []) rows[p] = { ...rows[p], reqStatus: e.reqStatus, reqDaysOpen: daysOpen }
      }
    }
    newActivity.push({
      at: e.at,
      appId: prev.appId,
      reqLabel: prev.reqLabel,
      type: activityType(e.outcome),
      stage: STAGES[e.stage],
    })
    applied++
  }

  if (applied > 0) {
    table = from(rows) // una sola reconstrucción por lote
    liveActivity = [...newActivity.reverse(), ...liveActivity].slice(0, MAX_LIVE_ACTIVITY)
  }
  return { applied, ignored, ms: performance.now() - t0 }
}
