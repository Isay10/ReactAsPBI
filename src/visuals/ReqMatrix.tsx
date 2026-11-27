import { useMemo } from 'react'
import {
  aggregationFn_mean,
  aggregationFn_sum,
  columnGroupingFeature,
  createColumnHelper,
  createExpandedRowModel,
  createGroupedRowModel,
  createSortedRowModel,
  flexRender,
  rowAggregationFeature,
  rowExpandingFeature,
  rowSortingFeature,
  sortFn_alphanumeric,
  sortFn_basic,
  tableFeatures,
  useTable,
} from '@tanstack/react-table'
import { matrixRows, type MatrixRow } from '../data/query'
import { useVisualData } from '../dashboard/useVisualData'
import { fmtInt } from '../lib/format'

// Features y columnas a nivel de módulo (entradas estables para TanStack Table v9).
const features = tableFeatures({
  columnGroupingFeature,
  rowExpandingFeature,
  rowSortingFeature,
  rowAggregationFeature,
  groupedRowModel: createGroupedRowModel(),
  sortedRowModel: createSortedRowModel(),
  expandedRowModel: createExpandedRowModel(),
  sortFns: { alphanumeric: sortFn_alphanumeric, basic: sortFn_basic },
  aggregationFns: { sum: aggregationFn_sum, mean: aggregationFn_mean },
})

const helper = createColumnHelper<typeof features, MatrixRow>()
const int = (v: unknown) => fmtInt(Number(v))

const columns = helper.columns([
  helper.accessor('area', { header: 'Área' }),
  helper.accessor('reqLabel', { header: 'Vacante' }),
  helper.accessor('recruiter', { header: 'Reclutador/a' }),
  helper.accessor('reqStatus', { header: 'Estado' }),
  helper.accessor('applicants', {
    header: 'Postulantes',
    aggregationFn: 'sum',
    cell: (c) => int(c.getValue()),
    aggregatedCell: (c) => int(c.getValue()),
  }),
  helper.accessor('active', {
    header: 'En proceso',
    aggregationFn: 'sum',
    cell: (c) => int(c.getValue()),
    aggregatedCell: (c) => int(c.getValue()),
  }),
  helper.accessor('hired', {
    header: 'Contratados',
    aggregationFn: 'sum',
    cell: (c) => int(c.getValue()),
    aggregatedCell: (c) => int(c.getValue()),
  }),
  helper.accessor('daysOpen', {
    header: 'Días abierta',
    aggregationFn: 'mean',
    cell: (c) => int(c.getValue()),
    aggregatedCell: (c) => `${int(c.getValue())} (prom.)`,
  }),
])

const NUMERIC = new Set(['applicants', 'active', 'hired', 'daysOpen'])

/** Matriz tipo Power BI: Área > Vacante, con subtotales por área y orden por columna. */
export function ReqMatrix({ id }: { id: string }) {
  const { filtered } = useVisualData(id)
  const data = useMemo(() => matrixRows(filtered), [filtered])

  const table = useTable({
    features,
    columns,
    data,
    // Id estable por vacante: las filas expandidas y el orden sobreviven a cada actualización en vivo.
    getRowId: (r) => r.reqId,
    groupedColumnMode: 'reorder',
    initialState: {
      grouping: ['area'],
      sorting: [{ id: 'applicants', desc: true }],
    },
  })

  const total = useMemo(
    () => ({
      applicants: data.reduce((s, r) => s + r.applicants, 0),
      active: data.reduce((s, r) => s + r.active, 0),
      hired: data.reduce((s, r) => s + r.hired, 0),
      daysOpen: data.length ? data.reduce((s, r) => s + r.daysOpen, 0) / data.length : 0,
    }),
    [data],
  )

  return (
    <div className="matrix-wrap">
      <table className="matrix">
        <thead>
          {table.getHeaderGroups().map((group) => (
            <tr key={group.id}>
              {group.headers.map((header) => {
                const sorted = header.column.getIsSorted()
                return (
                  <th
                    key={header.id}
                    className={NUMERIC.has(header.column.id) ? 'num' : undefined}
                    onClick={header.column.getToggleSortingHandler()}
                    aria-sort={sorted === 'asc' ? 'ascending' : sorted === 'desc' ? 'descending' : 'none'}
                  >
                    {flexRender(header.column.columnDef.header, header.getContext())}
                    <span className="sort-ind">{sorted === 'asc' ? ' ▲' : sorted === 'desc' ? ' ▼' : ''}</span>
                  </th>
                )
              })}
            </tr>
          ))}
        </thead>
        <tbody>
          {table.getRowModel().rows.map((row) => (
            <tr key={row.id} className={row.getIsGrouped() ? `group depth-${row.depth}` : undefined}>
              {row.getAllCells().map((cell) => {
                const numeric = NUMERIC.has(cell.column.id) ? 'num' : undefined
                if (cell.getIsGrouped()) {
                  return (
                    <td key={cell.id}>
                      <button
                        className="expander"
                        style={{ paddingLeft: row.depth * 14 }}
                        onClick={row.getToggleExpandedHandler()}
                        aria-expanded={row.getIsExpanded()}
                      >
                        <span className="chev">{row.getIsExpanded() ? '▾' : '▸'}</span>
                        {String(cell.getValue())}
                        <span className="muted"> ({row.subRows.length})</span>
                      </button>
                    </td>
                  )
                }
                if (cell.getIsPlaceholder()) return <td key={cell.id} />
                if (cell.getIsAggregated()) {
                  return (
                    <td key={cell.id} className={numeric}>
                      {cell.column.columnDef.aggregatedCell
                        ? flexRender(cell.column.columnDef.aggregatedCell, cell.getContext())
                        : null}
                    </td>
                  )
                }
                return (
                  <td key={cell.id} className={numeric}>
                    {cell.column.id === 'reqStatus' ? (
                      <span className={`status status-${String(cell.getValue()).toLowerCase()}`}>{String(cell.getValue())}</span>
                    ) : (
                      flexRender(cell.column.columnDef.cell, cell.getContext())
                    )}
                  </td>
                )
              })}
            </tr>
          ))}
        </tbody>
        <tfoot>
          <tr>
            <td colSpan={4}>Total · {fmtInt(data.length)} vacantes</td>
            <td className="num">{fmtInt(total.applicants)}</td>
            <td className="num">{fmtInt(total.active)}</td>
            <td className="num">{fmtInt(total.hired)}</td>
            <td className="num">{fmtInt(total.daysOpen)} (prom.)</td>
          </tr>
        </tfoot>
      </table>
    </div>
  )
}
