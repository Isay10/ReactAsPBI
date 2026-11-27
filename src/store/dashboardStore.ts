// Estado global del tablero: segmentadores, selección cruzada, modo de interacción y diseño.
import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import type { LayoutItem } from 'react-grid-layout'
import { DEFAULT_LAYOUT } from '../dashboard/layout'

export type FilterField = 'area' | 'source' | 'stageReached' | 'location' | 'seniority' | 'recruiter'

/** Selección hecha con un clic en un visual (origen del filtrado cruzado). */
export interface Selection {
  sourceId: string
  field: FilterField
  value: string | number
  /** 'eq' (por defecto) = igual a; 'gte' = mayor o igual (p. ej. "alcanzó al menos la etapa X"). */
  op?: 'eq' | 'gte'
  /** Texto para mostrar en la barra de filtros. */
  label?: string
}

export interface Slicers {
  year: number[]
  area: string[]
}

/** 'filter' = los demás visuales recalculan; 'highlight' = mantienen el total y resaltan la porción. */
export type InteractionMode = 'filter' | 'highlight'

interface DashboardState {
  slicers: Slicers
  selection: Selection | null
  interaction: InteractionMode
  editMode: boolean
  layout: LayoutItem[]
  draftLayout: LayoutItem[] | null

  toggleSlicer: <K extends keyof Slicers>(key: K, value: Slicers[K][number]) => void
  clearSlicers: () => void
  toggleSelection: (sel: Selection) => void
  clearSelection: () => void
  setInteraction: (mode: InteractionMode) => void
  startEdit: () => void
  updateDraft: (layout: readonly LayoutItem[]) => void
  saveLayout: () => void
  cancelEdit: () => void
  resetLayout: () => void
}

const EMPTY_SLICERS: Slicers = { year: [], area: [] }

const sameSelection = (a: Selection | null, b: Selection) =>
  !!a && a.sourceId === b.sourceId && a.field === b.field && a.value === b.value

export const useDashboard = create<DashboardState>()(
  persist(
    (set) => ({
      slicers: EMPTY_SLICERS,
      selection: null,
      interaction: 'filter',
      editMode: false,
      layout: DEFAULT_LAYOUT,
      draftLayout: null,

      toggleSlicer: (key, value) =>
        set((s) => {
          const current = s.slicers[key] as (string | number)[]
          const next = current.includes(value) ? current.filter((v) => v !== value) : [...current, value]
          return { slicers: { ...s.slicers, [key]: next } }
        }),
      clearSlicers: () => set({ slicers: EMPTY_SLICERS, selection: null }),
      toggleSelection: (sel) => set((s) => ({ selection: sameSelection(s.selection, sel) ? null : sel })),
      clearSelection: () => set({ selection: null }),
      setInteraction: (interaction) => set({ interaction }),

      startEdit: () => set((s) => ({ editMode: true, draftLayout: s.layout })),
      updateDraft: (layout) => set((s) => (s.editMode ? { draftLayout: [...layout] } : {})),
      saveLayout: () => set((s) => ({ editMode: false, layout: s.draftLayout ?? s.layout, draftLayout: null })),
      cancelEdit: () => set({ editMode: false, draftLayout: null }),
      resetLayout: () => set((s) => (s.editMode ? { draftLayout: DEFAULT_LAYOUT } : { layout: DEFAULT_LAYOUT })),
    }),
    {
      name: 'tablero-reclutamiento',
      version: 1,
      // Solo se persiste el diseño guardado y el modo de interacción.
      partialize: (s) => ({ layout: s.layout, interaction: s.interaction }),
    },
  ),
)
