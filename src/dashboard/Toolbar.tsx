import { useDashboard, type FilterField } from '../store/dashboardStore'
import { AREAS, YEARS } from '../data/recruiting'
import { useLive, type LiveStatus } from '../store/liveStore'
import { useTheme, type ThemePreference } from '../store/themeStore'

const FIELD_LABEL: Record<FilterField, string> = {
  area: 'Área',
  source: 'Fuente',
  stageReached: 'Etapa',
  location: 'Sede',
  seniority: 'Seniority',
  recruiter: 'Reclutador/a',
}

export function Toolbar() {
  const s = useDashboard()
  return (
    <header className="toolbar">
      <div className="brand">
        <span className="brand-mark" aria-hidden>▮▮</span>
        Tablero de reclutamiento
      </div>

      <div className="toolbar-group" role="group" aria-label="Interacción entre visuales">
        <span className="toolbar-label">Interacción</span>
        <div className="segmented">
          <button aria-pressed={s.interaction === 'filter'} onClick={() => s.setInteraction('filter')}>
            Filtrar
          </button>
          <button aria-pressed={s.interaction === 'highlight'} onClick={() => s.setInteraction('highlight')}>
            Resaltar
          </button>
        </div>
      </div>

      <LiveBadge />
      <ThemeToggle />

      <div className="toolbar-group">
        {s.editMode ? (
          <>
            <button className="btn btn-ghost" onClick={s.resetLayout}>Restablecer</button>
            <button className="btn btn-ghost" onClick={s.cancelEdit}>Cancelar</button>
            <button className="btn btn-primary" onClick={s.saveLayout}>Guardar diseño</button>
          </>
        ) : (
          <button className="btn" onClick={s.startEdit}>Editar diseño</button>
        )}
      </div>
    </header>
  )
}

const STATUS: Record<LiveStatus, { label: string; tone: 'good' | 'warn' | 'neutral' }> = {
  connecting: { label: 'Conectando…', tone: 'neutral' },
  live: { label: 'En vivo (SSE)', tone: 'good' },
  reconnecting: { label: 'Reconectando…', tone: 'warn' },
  simulated: { label: 'Simulado (navegador)', tone: 'neutral' },
}

/** Estado de la conexión en vivo (texto + punto: el color nunca va solo) y acceso al panel. */
function LiveBadge() {
  const status = useLive((s) => s.status)
  const paused = useLive((s) => s.paused)
  const pending = useLive((s) => s.pending)
  const perfOpen = useLive((s) => s.perfOpen)
  const togglePerf = useLive((s) => s.togglePerf)
  const info = STATUS[status]
  return (
    <div className="toolbar-group">
      <span className={`live-badge live-${paused ? 'neutral' : info.tone}`} role="status">
        <span className="live-dot" aria-hidden />
        {paused ? `Pausado${pending ? ` · ${pending} pendientes` : ''}` : info.label}
      </span>
      <button className="btn" aria-pressed={perfOpen} onClick={togglePerf}>Rendimiento</button>
    </div>
  )
}

const THEME_OPTIONS: { value: ThemePreference; icon: string; label: string }[] = [
  { value: 'light', icon: '☀', label: 'Tema claro' },
  { value: 'dark', icon: '☾', label: 'Tema oscuro' },
  { value: 'system', icon: '◐', label: 'Usar el tema del sistema' },
]

function ThemeToggle() {
  const preference = useTheme((s) => s.preference)
  const setPreference = useTheme((s) => s.setPreference)
  return (
    <div className="segmented icons" role="group" aria-label="Tema">
      {THEME_OPTIONS.map((o) => (
        <button
          key={o.value}
          aria-pressed={preference === o.value}
          aria-label={o.label}
          title={o.label}
          onClick={() => setPreference(o.value)}
        >
          <span aria-hidden>{o.icon}</span>
        </button>
      ))}
    </div>
  )
}

export function SlicerBar() {
  const slicers = useDashboard((s) => s.slicers)
  const selection = useDashboard((s) => s.selection)
  const toggleSlicer = useDashboard((s) => s.toggleSlicer)
  const clearSlicers = useDashboard((s) => s.clearSlicers)
  const clearSelection = useDashboard((s) => s.clearSelection)
  const anyFilter = slicers.year.length > 0 || slicers.area.length > 0 || selection

  return (
    <div className="slicers">
      <div className="slicer">
        <span className="slicer-label">Año</span>
        {YEARS.map((y) => (
          <button key={y} className="chip" aria-pressed={slicers.year.includes(y)} onClick={() => toggleSlicer('year', y)}>
            {y}
          </button>
        ))}
      </div>
      <div className="slicer">
        <span className="slicer-label">Área</span>
        {AREAS.map((a) => (
          <button key={a} className="chip" aria-pressed={slicers.area.includes(a)} onClick={() => toggleSlicer('area', a)}>
            {a}
          </button>
        ))}
      </div>

      {selection && (
        <div className="active-selection">
          Filtro cruzado:{' '}
          <strong>
            {FIELD_LABEL[selection.field]} {selection.label ?? `= ${String(selection.value)}`}
          </strong>
          <button className="chip-x" onClick={clearSelection} aria-label="Quitar filtro cruzado">✕</button>
        </div>
      )}
      {anyFilter && (
        <button className="btn btn-ghost btn-sm" onClick={clearSlicers}>Limpiar filtros</button>
      )}
    </div>
  )
}
