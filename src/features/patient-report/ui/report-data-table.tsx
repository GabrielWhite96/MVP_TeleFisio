import type { ReactNode } from 'react'
import { isNativeUi } from '@/shared/native'
import { cn } from '@/shared/lib/utils'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/shared/ui/table'

export interface ReportColumn<Row> {
  id: string
  header: string
  cell: (row: Row) => ReactNode
  /** Native layout only. `title` heads the card, `pair` sits in a two column grid, `wide` spans the card. */
  stack?: 'title' | 'pair' | 'wide'
  cellClassName?: string
}

interface ReportDataTableProps<Row> {
  columns: Array<ReportColumn<Row>>
  rows: Row[]
  getRowKey: (row: Row) => string
}

function stackRole<Row>(column: ReportColumn<Row>, index: number): 'title' | 'pair' | 'wide' {
  if (column.stack) return column.stack
  return index === 0 ? 'title' : 'pair'
}

function StackedRow<Row>({ columns, row }: { columns: Array<ReportColumn<Row>>; row: Row }) {
  const entries = columns.map((column, index) => ({ column, role: stackRole(column, index) }))
  const title = entries.find((entry) => entry.role === 'title')
  const pairs = entries.filter((entry) => entry.role === 'pair')
  const wide = entries.filter((entry) => entry.role === 'wide')

  return (
    <li className="report-section rounded-2xl bg-[var(--color-muted)]/60 p-3">
      {title ? (
        <p className="min-w-0 break-words text-sm font-semibold">{title.column.cell(row)}</p>
      ) : null}
      {pairs.length > 0 ? (
        <dl className={cn('grid grid-cols-2 gap-x-3 gap-y-2', title && 'mt-2')}>
          {pairs.map(({ column }) => (
            <div key={column.id} className="min-w-0">
              <dt className="text-xs text-[var(--color-muted-foreground)]">{column.header}</dt>
              <dd className="mt-0.5 min-w-0 break-words text-sm tabular-nums">{column.cell(row)}</dd>
            </div>
          ))}
        </dl>
      ) : null}
      {wide.map(({ column }) => (
        <div key={column.id} className="mt-2 min-w-0">
          <p className="text-xs text-[var(--color-muted-foreground)]">{column.header}</p>
          <div className="mt-0.5 min-w-0 whitespace-pre-wrap break-words text-sm">{column.cell(row)}</div>
        </div>
      ))}
    </li>
  )
}

/** Wide table on desktop, one stacked card per row on the phone. */
export function ReportDataTable<Row>({ columns, rows, getRowKey }: ReportDataTableProps<Row>) {
  if (isNativeUi()) {
    return (
      <ul className="space-y-2">
        {rows.map((row) => (
          <StackedRow key={getRowKey(row)} columns={columns} row={row} />
        ))}
      </ul>
    )
  }

  return (
    <Table>
      <TableHeader>
        <TableRow>
          {columns.map((column) => (
            <TableHead key={column.id}>{column.header}</TableHead>
          ))}
        </TableRow>
      </TableHeader>
      <TableBody>
        {rows.map((row) => (
          <TableRow key={getRowKey(row)}>
            {columns.map((column) => (
              <TableCell key={column.id} className={column.cellClassName}>
                {column.cell(row)}
              </TableCell>
            ))}
          </TableRow>
        ))}
      </TableBody>
    </Table>
  )
}
