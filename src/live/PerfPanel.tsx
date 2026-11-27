import { useEffect, useState } from 'react'
import { useLive } from '../store/liveStore'
import { WIDGETS } from '../dashboard/widgets'
import { metrics, resetRenderStats } from './metrics'

const RATES = [1, 10, 100]
const FLUSHES = [250, 1000, 3000]

interface Snapshot {
  eventsPerSec: number
  received: number
  ignored: number
  lastBatch: { size: number; ms: number } | null
  avgBatchMs: number
  rows: { id: string; title: string; count: number; last: number; avg: number }[]
}

/** Lee las métricas mutables una vez por segundo: el panel no provoca renders en los visuales. */
function takeSnapshot(prevReceived: number): Snapshot {
  const last = metrics.batches.at(-1)
  return {
    eventsPerSec: metrics.received - prevReceived,
    received: metrics.received,
    ignored: metrics.ignored,
    lastBatch: last ? { size: last.size, ms: last.ms } : null,
    avgBatchMs: metrics.batches.length ? metrics.batches.reduce((s, b) => s + b.ms, 0) / metrics.batches.length : 0,
    rows: WIDGETS.map((w) => {
      const r = metrics.renders.get(w.id)
      return { id: w.id, title: w.title ?? w.id, count: r?.count ?? 0, last: r?.last ?? 0, avg: r ? r.total / r.count : 0 }
    }),
  }
}

function useSnapshot(): Snapshot {
  const [snap, setSnap] = useState(() => takeSnapshot(metrics.received))
  useEffect(() => {
    let prev = metrics.received
    const t = setInterval(() => {
      setSnap(takeSnapshot(prev))
      prev = metrics.received
    }, 1000)
    return () => clearInterval(t)
  }, [])
  return snap
}

const ms = (v: number) => `${v.toFixed(1)} ms`

function PanelBody() {
  const snap = useSnapshot()
  const rate = useLive((s) => s.rate)
  const flushMs = useLive((s) => s.flushMs)
  const paused = useLive((s) => s.paused)
  const pending = useLive((s) => s.pending)
  const { setRate, setFlushMs, togglePaused } = useLive.getState()

  return (
    <>
      <div className="perf-controls">
        <div className="perf-row">
          <span>Eventos/s</span>
          <div className="segmented">
            {RATES.map((r) => (
              <button key={r} aria-pressed={rate === r} onClick={() => setRate(r)}>{r}</button>
            ))}
          </div>
        </div>
        <div className="perf-row">
          <span>Aplicar cada</span>
          <div className="segmented">
            {FLUSHES.map((f) => (
              <button key={f} aria-pressed={flushMs === f} onClick={() => setFlushMs(f)}>
                {f < 1000 ? `${f} ms` : `${f / 1000} s`}
              </button>
            ))}
          </div>
        </div>
        <div className="perf-row">
          <button className="btn btn-sm" onClick={togglePaused}>{paused ? 'Reanudar' : 'Pausar'}</button>
          {pending > 0 && <span className="muted">{pending} pendientes</span>}
          <button className="btn btn-ghost btn-sm" onClick={resetRenderStats}>Reiniciar contadores</button>
        </div>
      </div>

      <dl className="perf-stats">
        <div><dt>Recibidos/s</dt><dd>{snap.eventsPerSec}</dd></div>
        <div><dt>Último lote</dt><dd>{snap.lastBatch ? `${snap.lastBatch.size} ev · ${ms(snap.lastBatch.ms)}` : '—'}</dd></div>
        <div><dt>Lote promedio</dt><dd>{ms(snap.avgBatchMs)}</dd></div>
        <div><dt>Ignorados</dt><dd title="Duplicados o de antes de conectar">{snap.ignored}</dd></div>
      </dl>

      <table className="perf-table">
        <thead>
          <tr><th>Visual</th><th className="num">Renders</th><th className="num">Último</th><th className="num">Prom.</th></tr>
        </thead>
        <tbody>
          {snap.rows.map((r) => (
            <tr key={r.id}>
              <td>{r.title}</td>
              <td className="num">{r.count}</td>
              <td className="num">{ms(r.last)}</td>
              <td className="num">{ms(r.avg)}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <p className="perf-note">
        Los tiempos de render vienen de React Profiler y solo se miden con <code>npm run dev</code>. No incluyen el
        dibujo de ECharts, que ocurre después del render.
      </p>
    </>
  )
}

export function PerfPanel() {
  const open = useLive((s) => s.perfOpen)
  const togglePerf = useLive((s) => s.togglePerf)
  if (!open) return null
  return (
    <aside className="perf" aria-label="Rendimiento">
      <div className="perf-head">
        <strong>Rendimiento</strong>
        <button className="chip-x" onClick={togglePerf} aria-label="Cerrar panel">✕</button>
      </div>
      <PanelBody />
    </aside>
  )
}
