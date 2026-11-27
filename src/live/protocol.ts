// Protocolo de eventos en vivo. Es el contrato entre el servidor (o el simulador) y el tablero:
// el backend real solo tendría que emitir estos mismos mensajes.
import type { Outcome, ReqInfo, ReqStatus } from '../data/recruiting.ts'

interface Base {
  /** Incremental por servidor. Sirve para descartar duplicados y reanudar tras una reconexión. */
  id: number
  /** Momento del hecho (epoch ms). */
  at: number
}

export type LiveEvent = Base &
  (
    | { type: 'requisition.opened'; req: ReqInfo }
    | { type: 'application.created'; appId: number; reqId: string; source: string }
    | {
        type: 'application.stageChanged'
        appId: number
        /** Índice en STAGES de la etapa más avanzada alcanzada. */
        stage: number
        outcome: Outcome
        /** Presente solo si el cambio también cambió el estado de la vacante (p. ej. quedó cubierta). */
        reqStatus?: ReqStatus
      }
  )

type DistributiveOmit<T, K extends PropertyKey> = T extends unknown ? Omit<T, K> : never
/** Un evento sin `id`/`at` (los asigna quien lo emite). */
export type LiveEventBody = DistributiveOmit<LiveEvent, 'id' | 'at'>

/** Primer mensaje de cada conexión SSE. Si `epoch` cambia, el servidor se reinició. */
export interface HelloMessage {
  epoch: string
}
