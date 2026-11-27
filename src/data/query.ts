// Capa de consultas: filtros y agregaciones en el navegador con Arquero.
import { escape, op, type ColumnTable } from 'arquero'
import { STAGES, type ApplicationRow } from './recruiting'
import { getBaseTable } from '../live/liveData'
import type { Selection, Slicers } from '../store/dashboardStore'

export type Table = ColumnTable

export function filterWhere(table: Table, pred: (d: ApplicationRow) => boolean): Table {
  return table.filter(escape((d: ApplicationRow) => pred(d)))
}

// Cache por (tabla base, objeto `slicers`): todos los visuales comparten el mismo resultado,
// y cada lote en vivo crea una tabla base nueva, lo que invalida la caché sola.
const slicerCache = new WeakMap<Table, WeakMap<Slicers, Table>>()

export function applySlicers(slicers: Slicers): Table {
  const base = getBaseTable()
  let bySlicers = slicerCache.get(base)
  if (!bySlicers) {
    bySlicers = new WeakMap()
    slicerCache.set(base, bySlicers)
  }
  const cached = bySlicers.get(slicers)
  if (cached) return cached
  let t = base
  if (slicers.year.length) {
    const years = new Set(slicers.year)
    t = filterWhere(t, (d) => years.has(d.year))
  }
  if (slicers.area.length) {
    const areas = new Set(slicers.area)
    t = filterWhere(t, (d) => areas.has(d.area))
  }
  bySlicers.set(slicers, t)
  return t
}

export function applySelection(table: Table, sel: Selection): Table {
  if (sel.op === 'gte') return filterWhere(table, (d) => Number(d[sel.field]) >= Number(sel.value))
  return filterWhere(table, (d) => d[sel.field] === sel.value)
}

const col = <T,>(table: Table, name: keyof ApplicationRow) => table.array(name) as ArrayLike<T>

/** Cantidad de postulaciones por valor de un campo. */
export function countBy(table: Table, field: keyof ApplicationRow): Map<string | number, number> {
  const out = new Map<string | number, number>()
  const values = col<string | number>(table, field)
  for (let i = 0; i < values.length; i++) out.set(values[i], (out.get(values[i]) ?? 0) + 1)
  return out
}

/** Embudo: cuántas postulaciones alcanzaron al menos cada etapa. */
export function funnelCounts(table: Table): number[] {
  const counts = STAGES.map(() => 0)
  const reached = col<number>(table, 'stageReached')
  for (let i = 0; i < reached.length; i++) for (let s = 0; s <= reached[i]; s++) counts[s]++
  return counts
}

export interface RecruitingKpis {
  openReqs: number
  applications: number
  avgDaysToHire: number | null
  offerAcceptance: number | null
}

export function recruitingKpis(table: Table): RecruitingKpis {
  const reqId = col<string>(table, 'reqId')
  const status = col<string>(table, 'reqStatus')
  const days = col<number | null>(table, 'daysToHire')
  const offer = col<number>(table, 'offerMade')
  const hired = col<number>(table, 'isHired')
  const open = new Set<string>()
  let daysSum = 0, hires = 0, offers = 0
  for (let i = 0; i < reqId.length; i++) {
    if (status[i] === 'Abierta') open.add(reqId[i])
    if (hired[i]) { hires++; daysSum += days[i] ?? 0 }
    offers += offer[i]
  }
  return {
    openReqs: open.size,
    applications: reqId.length,
    avgDaysToHire: hires ? daysSum / hires : null,
    offerAcceptance: offers ? hires / offers : null,
  }
}

export interface MatrixRow {
  reqId: string
  area: string
  reqLabel: string
  recruiter: string
  reqStatus: string
  applicants: number
  active: number
  hired: number
  daysOpen: number
}

/** Una fila por vacante (la matriz agrupa luego por área). */
export function matrixRows(table: Table): MatrixRow[] {
  if (table.numRows() === 0) return []
  return table
    .groupby('reqId')
    .rollup({
      area: op.any('area'),
      reqLabel: op.any('reqLabel'),
      recruiter: op.any('recruiter'),
      reqStatus: op.any('reqStatus'),
      applicants: op.count(),
      active: op.sum('isActive'),
      hired: op.sum('isHired'),
      daysOpen: op.any('reqDaysOpen'),
    })
    .objects() as unknown as MatrixRow[]
}

export function appIds(table: Table): Set<number> {
  return new Set(Array.from(col<number>(table, 'appId')))
}
