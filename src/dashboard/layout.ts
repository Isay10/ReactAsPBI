import type { LayoutItem } from 'react-grid-layout'

// Grilla de 12 columnas. Coordenadas (x, y, w, h) serializables a JSON.
export const DEFAULT_LAYOUT: LayoutItem[] = [
  { i: 'kpi-open-reqs', x: 0, y: 0, w: 3, h: 3, minW: 2, minH: 3 },
  { i: 'kpi-applications', x: 3, y: 0, w: 3, h: 3, minW: 2, minH: 3 },
  { i: 'kpi-time-to-hire', x: 6, y: 0, w: 3, h: 3, minW: 2, minH: 3 },
  { i: 'kpi-offer-acceptance', x: 9, y: 0, w: 3, h: 3, minW: 2, minH: 3 },
  { i: 'funnel', x: 0, y: 3, w: 5, h: 9, minW: 3, minH: 6 },
  { i: 'trend', x: 5, y: 3, w: 7, h: 9, minW: 4, minH: 6 },
  { i: 'by-source', x: 0, y: 12, w: 4, h: 8, minW: 3, minH: 5 },
  { i: 'by-area', x: 4, y: 12, w: 4, h: 8, minW: 3, minH: 5 },
  { i: 'activity', x: 8, y: 12, w: 4, h: 8, minW: 3, minH: 5 },
  { i: 'matrix', x: 0, y: 20, w: 12, h: 10, minW: 6, minH: 6 },
]
