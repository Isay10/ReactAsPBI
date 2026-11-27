// Resuelve qué datos ve cada visual según los segmentadores, la selección cruzada y la versión en vivo.
import { useMemo } from 'react'
import { useDashboard } from '../store/dashboardStore'
import { applySelection, applySlicers, type Table } from '../data/query'
import { useDataVersion } from '../live/dataVersion'

export interface VisualData {
  /** Datos a dibujar (en modo resaltado: el total, sin la selección). */
  table: Table
  /** Solo en modo resaltado: la porción que coincide con la selección. */
  highlight: Table | null
  /** Datos ya filtrados por todo (para visuales que no soportan resaltado). */
  filtered: Table
  /** Valor seleccionado en ESTE visual (para atenuar el resto de sus elementos). */
  ownSelection: string | number | null
  /** Solo segmentadores, sin selección cruzada (p. ej. para un orden estable de categorías). */
  sliced: Table
}

export function useVisualData(visualId: string): VisualData {
  const slicers = useDashboard((s) => s.slicers)
  const selection = useDashboard((s) => s.selection)
  const interaction = useDashboard((s) => s.interaction)
  const version = useDataVersion()

  const sliced = useMemo(() => {
    void version // cada lote en vivo crea una tabla base nueva; applySlicers la lee (y la cachea)
    return applySlicers(slicers)
  }, [slicers, version])

  return useMemo(() => {
    // El visual de origen no se filtra a sí mismo: muestra todo y atenúa lo no seleccionado.
    if (!selection || selection.sourceId === visualId) {
      return { table: sliced, highlight: null, filtered: sliced, ownSelection: selection?.value ?? null, sliced }
    }
    const filtered = applySelection(sliced, selection)
    if (interaction === 'filter') return { table: filtered, highlight: null, filtered, ownSelection: null, sliced }
    return { table: sliced, highlight: filtered, filtered, ownSelection: null, sliced }
  }, [sliced, selection, interaction, visualId])
}
