import { useMemo, useState } from 'react'
import ReactECharts from 'echarts-for-react'
import { countBy, filterWhere, type Table } from '../data/query'
import { MONTH_LABELS } from '../data/recruiting'
import { useVisualData } from '../dashboard/useVisualData'
import { REPLACE_SERIES, barOption } from './barOption'
import { useChartTheme } from '../lib/theme'

// Jerarquía de fechas de postulación: Año -> Trimestre -> Mes
const LEVELS = [
  { field: 'year', label: 'Año' },
  { field: 'quarter', label: 'Trimestre' },
  { field: 'month', label: 'Mes' },
] as const

type DrillPath = (string | number)[]

function scopeToPath(table: Table, path: DrillPath): Table {
  if (path.length === 0) return table
  return filterWhere(table, (d) => d.year === path[0] && (path.length < 2 || d.quarter === path[1]))
}

const labelFor = (level: number, key: string | number) => (level === 2 ? MONTH_LABELS[Number(key) - 1] : String(key))

export function TimeDrillChart({ id }: { id: string }) {
  const { table, highlight } = useVisualData(id)
  const theme = useChartTheme()
  const [path, setPath] = useState<DrillPath>([])
  const level = path.length
  const field = LEVELS[level].field

  const { option, keys } = useMemo(() => {
    const counts = countBy(scopeToPath(table, path), field)
    const keys = [...counts.keys()].sort((a, b) => (a < b ? -1 : 1))
    const hi = highlight ? countBy(scopeToPath(highlight, path), field) : null
    return {
      keys,
      option: barOption({
        theme,
        labels: keys.map((k) => labelFor(level, k)),
        keys,
        values: keys.map((k) => counts.get(k) ?? 0),
        measure: 'Postulaciones',
        highlightValues: hi ? keys.map((k) => hi.get(k) ?? 0) : null,
        ownSelection: null,
        horizontal: false,
      }),
    }
  }, [table, highlight, path, field, level, theme])

  const canDrill = level < LEVELS.length - 1

  return (
    <div className="drill">
      <div className="drill-bar">
        <button className="crumb" onClick={() => setPath([])} disabled={level === 0}>
          Todos los años
        </button>
        {path.map((p, i) => (
          <span key={i}>
            <span className="crumb-sep">›</span>
            <button className="crumb" onClick={() => setPath(path.slice(0, i + 1))} disabled={i === level - 1}>
              {String(p)}
            </button>
          </span>
        ))}
        <span className="drill-hint">
          {canDrill ? `Clic en una barra para ver por ${LEVELS[level + 1].label.toLowerCase()}` : 'Nivel más bajo'}
        </span>
        {level > 0 && (
          <button className="btn btn-ghost btn-sm" onClick={() => setPath(path.slice(0, -1))} title="Subir un nivel">
            ↑ Subir
          </button>
        )}
      </div>
      <div className="drill-chart">
        <ReactECharts
          option={option}
          replaceMerge={REPLACE_SERIES}
          style={{ height: '100%', width: '100%', cursor: canDrill ? 'pointer' : 'default' }}
          onEvents={{
            click: (p: { dataIndex: number }) => {
              if (canDrill) setPath([...path, keys[p.dataIndex]])
            },
          }}
        />
      </div>
    </div>
  )
}
