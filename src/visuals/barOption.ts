import type { EChartsOption } from 'echarts'
import { axisCommon, tooltipCommon, type ChartTheme } from '../lib/theme'
import { fmtCompact, fmtInt } from '../lib/format'

interface BarInput {
  theme: ChartTheme
  labels: string[]
  keys: (string | number)[]
  values: number[]
  /** Nombre de la medida (p. ej. "Postulaciones"). */
  measure: string
  /** Valores de la porción resaltada (cross-highlight). null = sin resaltado. */
  highlightValues: number[] | null
  /** Elemento seleccionado en este mismo visual. */
  ownSelection: string | number | null
  horizontal: boolean
  /** Etiqueta con el valor al final de cada barra. */
  showLabels?: boolean
  /** Línea extra en el tooltip para la barra `idx`. */
  tooltipExtra?: (idx: number) => string
  /** Slot de la paleta categórica (por defecto el primero). */
  colorSlot?: number
}

/** Al actualizar se reemplazan las series por `id` (no se redibuja todo el gráfico desde cero):
 *  ECharts anima el cambio de valor y, si desaparece la serie de resaltado, la quita. */
export const REPLACE_SERIES = ['series']

interface TooltipParam {
  dataIndex: number
  seriesName: string
  marker: string
  value: number
}

export function barOption({
  theme, labels, keys, values, measure, highlightValues, ownSelection, horizontal,
  showLabels = false, tooltipExtra, colorSlot = 0,
}: BarInput): EChartsOption {
  const color = theme.series[colorSlot]
  const axis = axisCommon(theme)
  const radius = horizontal ? [0, 4, 4, 0] : [4, 4, 0, 0]
  const categoryAxis = { type: 'category' as const, data: labels, ...axis, inverse: horizontal }
  const valueAxis = {
    type: 'value' as const,
    ...axis,
    axisLabel: { ...axis.axisLabel, formatter: (v: number) => fmtCompact(v) },
  }

  const mainData = values.map((v, idx) => ({
    value: v,
    itemStyle: {
      opacity: highlightValues || (ownSelection !== null && keys[idx] !== ownSelection) ? theme.dim : 1,
    },
  }))

  const series: EChartsOption['series'] = [
    {
      id: 'total',
      name: highlightValues ? 'Total' : measure,
      type: 'bar',
      data: mainData,
      barMaxWidth: 32,
      itemStyle: { color, borderRadius: radius },
      label: {
        show: showLabels,
        position: horizontal ? 'right' : 'top',
        color: theme.ink.secondary,
        fontSize: 11,
        formatter: (p) => fmtInt(Number(p.value)),
      },
      emphasis: { focus: 'none' },
    },
  ]
  if (highlightValues) {
    series.push({
      id: 'highlight',
      name: 'Selección',
      type: 'bar',
      data: highlightValues,
      barMaxWidth: 32,
      barGap: '-100%', // superpuesta sobre la barra del total
      itemStyle: { color, borderRadius: radius },
      emphasis: { focus: 'none' },
    })
  }

  return {
    animationDuration: 300,
    grid: { left: 8, right: showLabels && horizontal ? 40 : 16, top: showLabels && !horizontal ? 20 : 12, bottom: 8, containLabel: true },
    tooltip: {
      ...tooltipCommon(theme),
      trigger: 'axis',
      axisPointer: { type: 'shadow', shadowStyle: { color: theme.pointer } },
      formatter: (raw) => {
        const ps = (Array.isArray(raw) ? raw : [raw]) as unknown as TooltipParam[]
        const idx = ps[0]?.dataIndex ?? 0
        const lines = ps.map((p) => `${p.marker} ${p.seriesName}: <b>${fmtInt(Number(p.value))}</b>`)
        const extra = tooltipExtra ? `<br/><span style="color:${theme.ink.secondary}">${tooltipExtra(idx)}</span>` : ''
        return `<b>${labels[idx]}</b><br/>${lines.join('<br/>')}${extra}`
      },
    },
    xAxis: horizontal ? valueAxis : categoryAxis,
    yAxis: horizontal ? categoryAxis : valueAxis,
    series,
  }
}
