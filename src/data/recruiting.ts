// Dataset de ejemplo de reclutamiento: vacantes, postulaciones y movimientos de etapa.
// Todo es sintético y determinístico (misma semilla = mismos datos). No hay datos personales:
// las postulaciones se identifican solo por un número.

export const STAGES = ['Postulado', 'Screening', 'Entrevista técnica', 'Entrevista final', 'Oferta', 'Contratado'] as const
export type Stage = (typeof STAGES)[number]

export type Outcome = 'En proceso' | 'Contratado' | 'Descartado' | 'Retiró' | 'Rechazó oferta'
export type ReqStatus = 'Abierta' | 'Cubierta' | 'Cancelada'

export const AREAS = ['Tecnología', 'Comercial', 'Operaciones', 'Finanzas', 'Legal', 'Recursos Humanos'] as const
export const SOURCES = ['LinkedIn', 'Portal propio', 'Referidos', 'Consultora', 'Universidades', 'Otros'] as const
export const LOCATIONS = ['Buenos Aires', 'Córdoba', 'Rosario', 'Mendoza', 'Remoto']
export const SENIORITIES = ['Junior', 'Semi Senior', 'Senior', 'Líder']
export const RECRUITERS = ['Laura Méndez', 'Diego Ríos', 'Carla Suárez', 'Martín Paz', 'Sofía Vega', 'Tomás Ibarra']

export const TITLES: Record<string, string[]> = {
  Tecnología: ['Desarrollo Backend', 'Desarrollo Frontend', 'Analista de Datos', 'QA Automation', 'DevOps'],
  Comercial: ['Ejecutivo/a de Cuentas', 'Key Account Manager', 'Analista de Marketing'],
  Operaciones: ['Analista de Logística', 'Supervisión de Planta', 'Planificación de Demanda'],
  Finanzas: ['Analista Contable', 'Analista de Tesorería', 'Controller'],
  Legal: ['Abogado/a Corporativo/a', 'Analista de Compliance'],
  'Recursos Humanos': ['HR Business Partner', 'Analista de Compensaciones'],
}

/** Una fila por postulación, desnormalizada con los datos de su vacante (cómodo para agregar). */
export interface ApplicationRow {
  appId: number
  reqId: string
  reqLabel: string
  area: string
  location: string
  seniority: string
  recruiter: string
  reqStatus: ReqStatus
  reqDaysOpen: number
  source: string
  appliedAt: string
  year: number
  quarter: string
  month: number
  /** Índice en STAGES de la etapa más avanzada alcanzada. */
  stageReached: number
  outcome: Outcome
  /** Banderas 0/1 para poder sumarlas en las agregaciones. */
  isActive: number
  isHired: number
  offerMade: number
  daysToHire: number | null
}

/** Vacante (requisición). */
export interface ReqInfo {
  reqId: string
  reqLabel: string
  area: string
  location: string
  seniority: string
  recruiter: string
  status: ReqStatus
  openedAt: number // epoch ms
  headcount: number
  hires: number
}

export type ActivityType ='Postulación' | 'Avance' | 'Contratación' | 'Descarte' | 'Retiro' | 'Oferta rechazada'

export interface ActivityEvent {
  at: number // epoch ms
  appId: number
  reqLabel: string
  type: ActivityType
  stage: Stage
}

export const MONTH_LABELS = ['Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun', 'Jul', 'Ago', 'Sep', 'Oct', 'Nov', 'Dic']

// ---------- Generación ----------

export function rng(seed: number) {
  return () => {
    seed |= 0
    seed = (seed + 0x6d2b79f5) | 0
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

export const DAY = 86_400_000
const now = new Date()
const TODAY = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate())
// Historia: desde el 1 de enero de hace dos años hasta hoy
const START = Date.UTC(now.getUTCFullYear() - 2, 0, 1)

export const AREA_WEIGHT = [0.3, 0.2, 0.2, 0.12, 0.1, 0.08]
export const SOURCE_WEIGHT = [0.38, 0.25, 0.14, 0.1, 0.08, 0.05]
/** Multiplicador de aprobación del screening según la fuente (los referidos convierten mejor). */
export const SOURCE_QUALITY: Record<string, number> = {
  LinkedIn: 1, 'Portal propio': 0.85, Referidos: 1.6, Consultora: 1.35, Universidades: 0.8, Otros: 0.7,
}
/** Probabilidad de pasar a cada etapa desde la anterior (índice = etapa destino). */
export const PASS = [1, 0.4, 0.5, 0.55, 0.6, 0.82]

function generate() {
  const rand = rng(7)
  const pick = <T,>(items: readonly T[], weights?: number[]): T => {
    if (!weights) return items[Math.floor(rand() * items.length)]
    let r = rand()
    for (let i = 0; i < items.length; i++) {
      r -= weights[i]
      if (r <= 0) return items[i]
    }
    return items[items.length - 1]
  }
  // Hora hábil aleatoria dentro del día (los eventos de hoy nunca quedan en el futuro)
  const nowMs = Date.now()
  const atHour = (day: number) => {
    const t = day + (9 + rand() * 9) * 3_600_000
    return t <= nowMs ? t : day + rand() * (nowMs - day)
  }

  const rows: ApplicationRow[] = []
  const events: ActivityEvent[] = []
  const reqs: ReqInfo[] = []
  let appId = 1

  for (let r = 0; r < 150; r++) {
    const area = pick(AREAS, AREA_WEIGHT)
    const title = pick(TITLES[area])
    const location = pick(LOCATIONS)
    const seniority = pick(SENIORITIES)
    const recruiter = RECRUITERS[(AREAS.indexOf(area) + (rand() < 0.3 ? 1 : 0)) % RECRUITERS.length]
    const opened = START + Math.floor(rand() * ((TODAY - START) / DAY - 3)) * DAY
    const headcount = rand() < 0.2 ? 2 : 1
    const reqId = `VAC-${String(r + 1).padStart(4, '0')}`
    const reqLabel = `${title} · ${location}`

    const volume = (15 + rand() * 50) * (seniority === 'Junior' ? 1.5 : seniority === 'Líder' ? 0.6 : 1)
    const appliedDays: number[] = []
    for (let k = 0; k < Math.round(volume); k++) {
      const d = opened + Math.floor(rand() ** 1.6 * 50) * DAY
      if (d <= TODAY) appliedDays.push(d)
    }
    appliedDays.sort((a, b) => a - b)

    let hires = 0
    let closedDay: number | null = null
    const reqRows: ApplicationRow[] = []

    for (const applied of appliedDays) {
      if (closedDay !== null && applied > closedDay) break
      const source = pick(SOURCES, SOURCE_WEIGHT)
      const id = appId++
      events.push({ at: atHour(applied), appId: id, reqLabel, type: 'Postulación', stage: 'Postulado' })

      let t = applied
      let reached = 0
      let outcome: Outcome = 'Descartado'
      let daysToHire: number | null = null
      for (let i = 1; i < STAGES.length; i++) {
        t += Math.round(3 + rand() * 14) * DAY // días que tarda cada etapa
        if (t > TODAY) { outcome = 'En proceso'; break }
        if (closedDay !== null && t > closedDay) { outcome = 'Descartado'; break }
        // Nunca más contrataciones que cupos (las postulaciones no se procesan en orden cronológico)
        if (i === 4 && hires >= headcount) {
          outcome = 'Descartado'
          events.push({ at: atHour(t), appId: id, reqLabel, type: 'Descarte', stage: STAGES[reached] })
          break
        }
        const p = i === 1 ? Math.min(0.95, PASS[1] * SOURCE_QUALITY[source]) : PASS[i]
        if (rand() >= p) {
          if (i === 5) { outcome = 'Rechazó oferta'; events.push({ at: atHour(t), appId: id, reqLabel, type: 'Oferta rechazada', stage: STAGES[4] }) }
          else if (rand() < 0.15) { outcome = 'Retiró'; events.push({ at: atHour(t), appId: id, reqLabel, type: 'Retiro', stage: STAGES[reached] }) }
          else { outcome = 'Descartado'; events.push({ at: atHour(t), appId: id, reqLabel, type: 'Descarte', stage: STAGES[reached] }) }
          break
        }
        reached = i
        if (i === 5) {
          outcome = 'Contratado'
          daysToHire = Math.round((t - applied) / DAY)
          events.push({ at: atHour(t), appId: id, reqLabel, type: 'Contratación', stage: 'Contratado' })
          hires++
          if (hires >= headcount) closedDay = t
        } else {
          events.push({ at: atHour(t), appId: id, reqLabel, type: 'Avance', stage: STAGES[i] })
        }
      }

      const date = new Date(applied)
      const month = date.getUTCMonth() + 1
      reqRows.push({
        appId: id, reqId, reqLabel, area, location, seniority, recruiter,
        reqStatus: 'Abierta', reqDaysOpen: 0, source,
        appliedAt: date.toISOString().slice(0, 10),
        year: date.getUTCFullYear(), quarter: `T${Math.ceil(month / 3)}`, month,
        stageReached: reached, outcome,
        isActive: outcome === 'En proceso' ? 1 : 0,
        isHired: outcome === 'Contratado' ? 1 : 0,
        offerMade: reached >= 4 || outcome === 'Rechazó oferta' ? 1 : 0,
        daysToHire,
      })
    }

    const age = (TODAY - opened) / DAY
    let status: ReqStatus = closedDay !== null ? 'Cubierta' : 'Abierta'
    let end = closedDay ?? TODAY
    if (status === 'Abierta' && age > 120 && rand() < 0.5) {
      status = 'Cancelada'
      end = opened + 120 * DAY
    }
    const daysOpen = Math.round((end - opened) / DAY)
    for (const row of reqRows) {
      row.reqStatus = status
      row.reqDaysOpen = daysOpen
      // Una vacante cerrada no puede tener postulaciones en proceso
      if (status !== 'Abierta' && row.outcome === 'En proceso') {
        row.outcome = 'Descartado'
        row.isActive = 0
        events.push({ at: atHour(end), appId: row.appId, reqLabel, type: 'Descarte', stage: STAGES[row.stageReached] })
      }
      rows.push(row)
    }
    reqs.push({ reqId, reqLabel, area, location, seniority, recruiter, status, openedAt: opened, headcount, hires })
  }

  events.sort((a, b) => b.at - a.at)
  return { rows, events, reqs }
}

const generated = generate()

export const APPLICATIONS: ApplicationRow[] = generated.rows
export const REQUISITIONS: ReqInfo[] = generated.reqs
/** Movimientos ordenados del más reciente al más antiguo. */
export const ACTIVITY: ActivityEvent[] = generated.events
export const YEARS = [...new Set(APPLICATIONS.map((r) => r.year))].sort()
