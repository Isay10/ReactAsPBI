// Ciclo de vida de los datos en vivo: conectar la fuente, acumular eventos en un buffer fuera de
// React y aplicarlos por lotes cada `flushMs`. N eventos => 1 actualización de React.
import { startTransition, useEffect, useRef, useState } from 'react'
import { useLive } from '../store/liveStore'
import { applyBatch, resetLiveData } from './liveData'
import { metrics, recordBatch } from './metrics'
import { createMockSource, createSseSource, type LiveSource } from './sources'
import type { LiveEvent } from './protocol'

const SSE_URL = '/api/stream'
/** Si el servidor SSE no responde en este tiempo, se usa el simulador del navegador. */
const FALLBACK_MS = 3000

export function useLiveFeed(): number {
  const [version, setVersion] = useState(0)
  const buffer = useRef<LiveEvent[]>([])
  const source = useRef<LiveSource | null>(null)
  // Selectores puntuales: este hook no debe re-renderizar por cambios ajenos (p. ej. `pending`).
  const rate = useLive((s) => s.rate)
  const flushMs = useLive((s) => s.flushMs)
  const paused = useLive((s) => s.paused)
  const setStatus = useLive((s) => s.setStatus)
  const setSource = useLive((s) => s.setSource)
  const setPending = useLive((s) => s.setPending)

  // Conexión: intenta SSE y, si no abre a tiempo, cae al simulador.
  useEffect(() => {
    const onEvent = (e: LiveEvent) => {
      metrics.received++
      buffer.current.push(e)
    }
    let connected = false
    const sse = createSseSource(SSE_URL, () => {
      // El servidor se reinició desde la instantánea: se descarta lo aplicado y se empieza de nuevo.
      buffer.current = []
      resetLiveData()
      startTransition(() => setVersion((v) => v + 1))
    })
    let stop = sse.connect(onEvent, (s) => {
      if (s === 'live' && !connected) {
        connected = true
        sse.setRate(useLive.getState().rate)
      }
      setStatus(s)
    })
    source.current = sse
    setSource('sse')

    const fallback = setTimeout(() => {
      if (connected) return
      stop()
      const mock = createMockSource(useLive.getState().rate)
      stop = mock.connect(onEvent, setStatus)
      source.current = mock
      setSource('mock')
    }, FALLBACK_MS)

    return () => {
      clearTimeout(fallback)
      stop()
    }
  }, [setStatus, setSource])

  // Velocidad pedida a la fuente actual
  useEffect(() => {
    source.current?.setRate(rate)
  }, [rate])

  // Aplicación por lotes
  useEffect(() => {
    const timer = setInterval(() => {
      const queued = buffer.current.length
      if (paused || document.hidden) {
        setPending(queued)
        return
      }
      setPending(0)
      if (queued === 0) return
      const batch = buffer.current
      buffer.current = []
      const result = applyBatch(batch)
      recordBatch({ at: Date.now(), size: batch.length, ...result })
      if (result.applied > 0) startTransition(() => setVersion((v) => v + 1))
    }, flushMs)
    return () => clearInterval(timer)
  }, [flushMs, paused, setPending])

  return version
}
