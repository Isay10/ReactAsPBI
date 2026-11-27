// Colores de los gráficos por tema. ECharts dibuja en canvas y no lee CSS: los valores van acá.
// Paleta categórica validada, con pasos propios para modo oscuro (no es una inversión automática).
import { useThemeMode, type ThemeMode } from '../store/themeStore'

export interface ChartTheme {
  mode: ThemeMode
  /** Orden fijo; el color sigue a la entidad, nunca al ranking. */
  series: string[]
  ink: { primary: string; secondary: string; grid: string; surface: string }
  tooltip: { bg: string; border: string; shadow: string }
  /** Sombra del puntero de eje al pasar el mouse. */
  pointer: string
  /** Opacidad de lo no seleccionado / del total en modo resaltado. */
  dim: number
}

export const CHART_THEMES: Record<ThemeMode, ChartTheme> = {
  light: {
    mode: 'light',
    series: ['#257de0', '#f47230', '#00b894', '#f2a600', '#ee7fac', '#008a17', '#6a4ce2', '#ec4647'],
    ink: { primary: '#191919', secondary: '#666666', grid: '#e7e7e7', surface: '#ffffff' },
    tooltip: { bg: '#ffffff', border: '#e1e4e8', shadow: 'rgba(0,0,0,.12)' },
    pointer: 'rgba(0,0,0,0.04)',
    dim: 0.28,
  },
  dark: {
    mode: 'dark',
    series: ['#338ced', '#e76624', '#00a888', '#d28e05', '#e24d8b', '#0aac23', '#9887ef', '#eb6263'],
    ink: { primary: '#efefef', secondary: '#9c9c9c', grid: '#303030', surface: '#191919' },
    tooltip: { bg: '#222222', border: '#383838', shadow: 'rgba(0,0,0,.5)' },
    pointer: 'rgba(255,255,255,0.05)',
    dim: 0.32,
  },
}

/** Tema de gráficos según el tema efectivo de la app. */
export const useChartTheme = (): ChartTheme => CHART_THEMES[useThemeMode()]

export const axisCommon = (t: ChartTheme) => ({
  axisLine: { show: false },
  axisTick: { show: false },
  axisLabel: { color: t.ink.secondary, fontSize: 11 },
  splitLine: { lineStyle: { color: t.ink.grid } },
})

export const tooltipCommon = (t: ChartTheme) => ({
  backgroundColor: t.tooltip.bg,
  borderColor: t.tooltip.border,
  textStyle: { color: t.ink.primary, fontSize: 12 },
  extraCssText: `box-shadow: 0 2px 8px ${t.tooltip.shadow}; border-radius: 6px;`,
})
