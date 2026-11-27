// Fuentes de eventos intercambiables. El tablero solo conoce la interfaz LiveSource:
// cambiar a un backend real (SSE o WebSocket) es escribir otra implementación de esto.
import type { HelloMessage, LiveEvent } from './protocol'
import type { LiveStatus } from '../store/liveStore'
import { createPacer, createSimulator } from './simulator'

export interface LiveSource {
  connect(onEvent: (e: LiveEvent) => void, onStatus: (s: LiveStatus) => void): () => void
  setRate(rate: number): void
}

const RECONNECT_MS = 2000

/**
 * Server-Sent Events. Reconecta solo y, al volver, pide los eventos posteriores al último recibido.
 * La reconexión se hace a mano (no la nativa de EventSource) porque si el servidor está caído
 * el proxy responde 5xx y EventSource deja de reintentar.
 */
export function createSseSource(url: string, onServerRestart: () => void): LiveSource {
  let es: EventSource | null = null
  let timer: ReturnType<typeof setTimeout> | undefined
  let epoch: string | null = null
  let lastEventId = 0
  let closed = false

  return {
    connect(onEvent, onStatus) {
      const open = () => {
        if (closed) return
        const params = new URLSearchParams({ replay: '1' })
        if (epoch) params.set('epoch', epoch)
        if (lastEventId) params.set('lastEventId', String(lastEventId))
        es = new EventSource(`${url}?${params}`)
        es.addEventListener('hello', (m) => {
          const hello = JSON.parse((m as MessageEvent<string>).data) as HelloMessage
          if (epoch && hello.epoch !== epoch) {
            lastEventId = 0
            onServerRestart()
          }
          epoch = hello.epoch
          onStatus('live')
        })
        es.onmessage = (m) => {
          const e = JSON.parse(m.data) as LiveEvent
          lastEventId = e.id
          onEvent(e)
        }
        es.onerror = () => {
          es?.close()
          if (closed) return
          onStatus(epoch ? 'reconnecting' : 'connecting')
          timer = setTimeout(open, RECONNECT_MS)
        }
      }
      open()
      return () => {
        closed = true
        clearTimeout(timer)
        es?.close()
      }
    },
    setRate(rate) {
      fetch('/api/rate', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ rate }),
      }).catch(() => {})
    },
  }
}

/** Simulador dentro del navegador (sin red). Se usa si el servidor local no responde. */
export function createMockSource(initialRate: number): LiveSource {
  let rate = initialRate
  return {
    connect(onEvent, onStatus) {
      const sim = createSimulator()
      const TICK_MS = 100
      const ticksDue = createPacer(() => rate, TICK_MS)
      onStatus('simulated')
      const timer = setInterval(() => {
        const n = ticksDue()
        for (let i = 0; i < n; i++) for (const e of sim.tick(Date.now())) onEvent(e)
      }, TICK_MS)
      return () => clearInterval(timer)
    },
    setRate(r) {
      rate = r
    },
  }
}
