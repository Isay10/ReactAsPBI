import { useMemo } from 'react'
import { recruitingKpis, type RecruitingKpis } from '../data/query'
import { useVisualData } from '../dashboard/useVisualData'
import { fmtInt } from '../lib/format'

export type KpiMetric = keyof RecruitingKpis

const DEF: Record<KpiMetric, { label: string; format: (v: number) => string }> = {
  openReqs: { label: 'Vacantes abiertas', format: fmtInt },
  applications: { label: 'Postulaciones', format: fmtInt },
  avgDaysToHire: { label: 'Días promedio hasta contratación', format: (v) => `${Math.round(v)} d` },
  offerAcceptance: { label: 'Aceptación de ofertas', format: (v) => `${Math.round(v * 100)}%` },
}

/** Tarjeta: un número héroe. No soporta resaltado, siempre usa datos filtrados. */
export function KpiCard({ id, metric }: { id: string; metric: KpiMetric }) {
  const { filtered } = useVisualData(id)
  const value = useMemo(() => recruitingKpis(filtered)[metric], [filtered, metric])
  const def = DEF[metric]
  return (
    <div className="kpi">
      <div className="kpi-value">{value === null ? '—' : def.format(value)}</div>
      <div className="kpi-label">{def.label}</div>
    </div>
  )
}
