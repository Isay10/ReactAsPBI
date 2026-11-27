import { useMemo } from 'react'
import ReactECharts from 'echarts-for-react'
import { funnelCounts } from '../data/query'
import { STAGES } from '../data/recruiting'
import { useDashboard } from '../store/dashboardStore'
import { useVisualData } from '../dashboard/useVisualData'
import { REPLACE_SERIES, barOption } from './barOption'
import { useChartTheme } from '../lib/theme'

const pct = (a: number, b: number) => (b ? `${Math.round((a / b) * 100)}%` : '—')

/** Embudo de selección como barras ordenadas por etapa (más legible que un trapecio).
 *  Clic en una etapa = filtrar a las postulaciones que llegaron al menos hasta ahí. */
export function StageFunnel({ id }: { id: string }) {
  const { table, highlight, ownSelection } = useVisualData(id)
  const theme = useChartTheme()
  const toggleSelection = useDashboard((s) => s.toggleSelection)

  const option = useMemo(() => {
    const values = funnelCounts(table)
    const keys = STAGES.map((_, i) => i)
    return barOption({
      theme,
      labels: [...STAGES],
      keys,
      values,
      measure: 'Postulaciones',
      highlightValues: highlight ? funnelCounts(highlight) : null,
      ownSelection,
      horizontal: true,
      showLabels: true,
      tooltipExtra: (i) =>
        i === 0 ? '100% del total' : `${pct(values[i], values[i - 1])} de la etapa anterior · ${pct(values[i], values[0])} del total`,
    })
  }, [table, highlight, ownSelection, theme])

  return (
    <ReactECharts
      option={option}
      replaceMerge={REPLACE_SERIES}
      style={{ height: '100%', width: '100%' }}
      onEvents={{
        click: (p: { dataIndex: number }) =>
          toggleSelection({
            sourceId: id,
            field: 'stageReached',
            op: 'gte',
            value: p.dataIndex,
            label: `alcanzó ${STAGES[p.dataIndex]}`,
          }),
      }}
    />
  )
}
