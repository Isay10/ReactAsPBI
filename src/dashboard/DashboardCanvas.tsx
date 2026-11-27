import { Profiler, memo } from 'react'
import GridLayout, { useContainerWidth } from 'react-grid-layout'
import 'react-grid-layout/css/styles.css'
import 'react-resizable/css/styles.css'
import { useDashboard } from '../store/dashboardStore'
import { recordRender } from '../live/metrics'
import { WIDGETS, type WidgetDef } from './widgets'

/**
 * Cuerpo de un widget. `memo` evita que arrastrar, redimensionar o entrar en modo edición
 * vuelva a renderizar los gráficos: solo se renderizan cuando cambian SUS datos.
 * <Profiler> mide cada render (solo en desarrollo) para el panel de rendimiento.
 */
const WidgetBody = memo(function WidgetBody({ def }: { def: WidgetDef }) {
  return (
    <Profiler id={def.id} onRender={recordRender}>
      {def.render(def.id)}
    </Profiler>
  )
})

/** Lienzo: en modo edición los visuales se arrastran (desde el encabezado) y redimensionan. */
export function DashboardCanvas() {
  const { width, containerRef, mounted } = useContainerWidth()
  const editMode = useDashboard((s) => s.editMode)
  const layout = useDashboard((s) => (s.editMode ? (s.draftLayout ?? s.layout) : s.layout))
  const updateDraft = useDashboard((s) => s.updateDraft)

  return (
    <div ref={containerRef} className={`canvas${editMode ? ' editing' : ''}`}>
      {mounted && (
        <GridLayout
          width={width}
          layout={layout}
          gridConfig={{ cols: 12, rowHeight: 32, margin: [12, 12] }}
          dragConfig={{ enabled: editMode, handle: '.widget-handle' }}
          resizeConfig={{ enabled: editMode }}
          onLayoutChange={updateDraft}
        >
          {WIDGETS.map((w) => (
            <div key={w.id} className="widget">
              {editMode && <div className="widget-handle" title="Arrastrar">⠿⠿</div>}
              {w.title && <div className="widget-title">{w.title}</div>}
              <div className="widget-body">
                <WidgetBody def={w} />
              </div>
            </div>
          ))}
        </GridLayout>
      )}
    </div>
  )
}
