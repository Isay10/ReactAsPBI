import type { ReactNode } from 'react'
import { KpiCard } from '../visuals/KpiCard'
import { StageFunnel } from '../visuals/StageFunnel'
import { TimeDrillChart } from '../visuals/TimeDrillChart'
import { DimensionBar } from '../visuals/DimensionBar'
import { ActivityFeed } from '../visuals/ActivityFeed'
import { ReqMatrix } from '../visuals/ReqMatrix'

export interface WidgetDef {
  id: string
  title?: string
  render: (id: string) => ReactNode
}

// Registro de visuales. El `id` coincide con `i` del layout (ver layout.ts).
export const WIDGETS: WidgetDef[] = [
  { id: 'kpi-open-reqs', render: (id) => <KpiCard id={id} metric="openReqs" /> },
  { id: 'kpi-applications', render: (id) => <KpiCard id={id} metric="applications" /> },
  { id: 'kpi-time-to-hire', render: (id) => <KpiCard id={id} metric="avgDaysToHire" /> },
  { id: 'kpi-offer-acceptance', render: (id) => <KpiCard id={id} metric="offerAcceptance" /> },
  { id: 'funnel', title: 'Embudo de selección', render: (id) => <StageFunnel id={id} /> },
  { id: 'trend', title: 'Postulaciones por período', render: (id) => <TimeDrillChart id={id} /> },
  { id: 'by-source', title: 'Postulaciones por fuente', render: (id) => <DimensionBar id={id} field="source" /> },
  { id: 'by-area', title: 'Postulaciones por área', render: (id) => <DimensionBar id={id} field="area" /> },
  { id: 'activity', title: 'Actividad reciente', render: (id) => <ActivityFeed id={id} /> },
  { id: 'matrix', title: 'Vacantes por área', render: (id) => <ReqMatrix id={id} /> },
]
