import { useMemo } from 'react'
import ReactECharts from 'echarts-for-react'
import { countBy } from '../data/query'
import { useDashboard, type FilterField } from '../store/dashboardStore'
import { useVisualData } from '../dashboard/useVisualData'
import { REPLACE_SERIES, barOption } from './barOption'
import { useChartTheme } from '../lib/theme'

/** Postulaciones por una dimensión (fuente, área, ...). Clic en una barra = filtro cruzado. */
export function DimensionBar({ id, field }: { id: string; field: FilterField }) {
  const { table, highlight, ownSelection, sliced } = useVisualData(id)
  const theme = useChartTheme()
  const toggleSelection = useDashboard((s) => s.toggleSelection)

  // Orden estable: por volumen bajo los segmentadores (no se reordena al filtrar en cruzado).
  // Con datos en vivo se recalcula en cada lote, pero solo cambia si dos barras se cruzan.
  const order = useMemo(
    () => [...countBy(sliced, field)].sort((a, b) => b[1] - a[1]).map(([k]) => k),
    [sliced, field],
  )

  const option = useMemo(() => {
    const counts = countBy(table, field)
    const hi = highlight ? countBy(highlight, field) : null
    return barOption({
      theme,
      labels: order.map(String),
      keys: order,
      values: order.map((k) => counts.get(k) ?? 0),
      measure: 'Postulaciones',
      highlightValues: hi ? order.map((k) => hi.get(k) ?? 0) : null,
      ownSelection,
      horizontal: true,
      showLabels: true,
    })
  }, [table, highlight, ownSelection, order, field, theme])

  return (
    <ReactECharts
      option={option}
      replaceMerge={REPLACE_SERIES}
      style={{ height: '100%', width: '100%' }}
      onEvents={{
        click: (p: { dataIndex: number }) => toggleSelection({ sourceId: id, field, value: order[p.dataIndex] }),
      }}
    />
  )
}
