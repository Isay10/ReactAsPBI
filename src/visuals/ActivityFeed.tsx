import { useMemo } from 'react'
import { appIds } from '../data/query'
import { ACTIVITY, type ActivityEvent } from '../data/recruiting'
import { useVisualData } from '../dashboard/useVisualData'
import { liveActivity } from '../live/liveData'

const MAX_ITEMS = 30
const rtf = new Intl.RelativeTimeFormat('es', { numeric: 'auto' })
const dateFmt = new Intl.DateTimeFormat('es-AR', { day: 'numeric', month: 'short', year: 'numeric' })

function when(at: number): string {
  const diffMin = Math.round((at - Date.now()) / 60_000)
  if (diffMin > -60) return rtf.format(diffMin, 'minute')
  if (diffMin > -60 * 24) return rtf.format(Math.round(diffMin / 60), 'hour')
  if (diffMin > -60 * 24 * 7) return rtf.format(Math.round(diffMin / 1440), 'day')
  return dateFmt.format(at)
}

function describe(e: ActivityEvent): string {
  switch (e.type) {
    case 'Postulación': return 'Nueva postulación'
    case 'Avance': return `Avanzó a ${e.stage}`
    case 'Contratación': return 'Contratación confirmada'
    case 'Descarte': return `Descartado en ${e.stage}`
    case 'Retiro': return `Se retiró en ${e.stage}`
    case 'Oferta rechazada': return 'Rechazó la oferta'
  }
}

/** Últimos movimientos (en vivo + histórico), respetando los filtros activos.
 *  Los ítems nuevos entran con una animación CSS: tienen clave propia, así que solo se montan ellos. */
export function ActivityFeed({ id }: { id: string }) {
  const { filtered } = useVisualData(id)
  const items = useMemo(() => {
    const ids = appIds(filtered)
    const out: ActivityEvent[] = []
    // Primero lo recibido en vivo, después el histórico
    for (const list of [liveActivity, ACTIVITY]) {
      for (const e of list) {
        if (ids.has(e.appId)) out.push(e)
        if (out.length >= MAX_ITEMS) return out
      }
    }
    return out
  }, [filtered])

  if (items.length === 0) return <div className="empty">Sin movimientos para los filtros actuales.</div>

  return (
    <ul className="feed">
      {items.map((e) => (
        <li key={`${e.appId}-${e.type}-${e.at}`} className="feed-item">
          <span className={`feed-dot feed-${e.type === 'Contratación' ? 'good' : 'neutral'}`} aria-hidden>
            {e.type === 'Contratación' ? '✓' : ''}
          </span>
          <div className="feed-text">
            <div>
              <strong>{describe(e)}</strong> · Postulación #{e.appId}
            </div>
            <div className="muted">{e.reqLabel}</div>
          </div>
          <time className="feed-time" dateTime={new Date(e.at).toISOString()}>{when(e.at)}</time>
        </li>
      ))}
    </ul>
  )
}
