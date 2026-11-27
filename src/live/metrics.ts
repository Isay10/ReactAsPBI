// Métricas de rendimiento en un objeto mutable (no es estado de React: medir no debe provocar renders).
import type { ProfilerOnRenderCallback } from 'react'

export interface RenderStat {
  count: number
  last: number
  total: number
}

export interface BatchStat {
  at: number
  size: number
  applied: number
  ignored: number
  ms: number
}

export const metrics = {
  received: 0,
  ignored: 0,
  batches: [] as BatchStat[],
  renders: new Map<string, RenderStat>(),
}

export function recordBatch(stat: BatchStat) {
  metrics.ignored += stat.ignored
  metrics.batches.push(stat)
  if (metrics.batches.length > 30) metrics.batches.shift()
}

/** Callback para <Profiler>: cuenta renders y guarda la duración real de cada uno. */
export const recordRender: ProfilerOnRenderCallback = (id, _phase, actualDuration) => {
  const stat = metrics.renders.get(id) ?? { count: 0, last: 0, total: 0 }
  stat.count++
  stat.last = actualDuration
  stat.total += actualDuration
  metrics.renders.set(id, stat)
}

export function resetRenderStats() {
  metrics.renders.clear()
}
