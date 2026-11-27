// Estado de la conexión en vivo y de los controles de la demo (separado del estado del tablero).
import { create } from 'zustand'

export type LiveStatus = 'connecting' | 'live' | 'reconnecting' | 'simulated'
export type LiveSourceKind = 'sse' | 'mock'

interface LiveState {
  status: LiveStatus
  source: LiveSourceKind | null
  /** Eventos por segundo pedidos a la fuente. */
  rate: number
  /** Cada cuánto se aplica el lote acumulado y se re-renderiza (ms). */
  flushMs: number
  paused: boolean
  /** Eventos en el buffer sin aplicar (con pausa o pestaña oculta). */
  pending: number
  perfOpen: boolean

  setStatus: (status: LiveStatus) => void
  setSource: (source: LiveSourceKind) => void
  setRate: (rate: number) => void
  setFlushMs: (ms: number) => void
  togglePaused: () => void
  setPending: (n: number) => void
  togglePerf: () => void
}

export const useLive = create<LiveState>()((set) => ({
  status: 'connecting',
  source: null,
  rate: 1,
  flushMs: 1000,
  paused: false,
  pending: 0,
  perfOpen: false,

  setStatus: (status) => set({ status }),
  setSource: (source) => set({ source }),
  setRate: (rate) => set({ rate }),
  setFlushMs: (flushMs) => set({ flushMs }),
  togglePaused: () => set((s) => ({ paused: !s.paused })),
  setPending: (pending) => set((s) => (s.pending === pending ? s : { pending })),
  togglePerf: () => set((s) => ({ perfOpen: !s.perfOpen })),
}))
