import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { buildPatientReport } from '@/features/patient-report/model/build-patient-report'
import { PatientReportDocument } from '@/features/patient-report/ui/patient-report-document'
import { ReportDataTable, type ReportColumn } from '@/features/patient-report/ui/report-data-table'
import { ReportPdfDock, ReportPeriodControl } from '@/features/patient-report/ui/report-native-controls'

const nativeState = vi.hoisted(() => ({ native: true }))

vi.mock('@/shared/native', async () => {
  const actual = await vi.importActual<typeof import('@/shared/native')>('@/shared/native')
  return { ...actual, isNativeUi: () => nativeState.native, isNativeApp: () => nativeState.native }
})

const LONG_NAME = 'Maria Aparecida de Nazaré Albuquerque Cavalcanti Montenegro dos Santos Figueiredo Pereira'
const LONG_EXERCISE = 'Alongamento_de_isquiotibiais_com_faixa_elastica_em_decubito_dorsal_com_joelho_estendido'

function buildReport() {
  return buildPatientReport({
    period: 'all',
    now: new Date('2026-10-18T15:00:00.000Z'),
    adherence7: 80,
    adherence30: 60,
    checkIns: [
      {
        id: 'a',
        created_at: '2026-10-01T12:00:00.000Z',
        pain_level: 7,
        mobility_level: 4,
        confidence_level: 5,
        exercise_difficulty: 6,
        general_notes: 'Dor lombar ao levantar e ao sentar por muito tempo',
      },
      {
        id: 'b',
        created_at: '2026-10-15T12:00:00.000Z',
        pain_level: 3,
        mobility_level: 7,
        confidence_level: 8,
        exercise_difficulty: 4,
        general_notes: null,
      },
    ],
    records: [],
    appointments: [{ id: '1', status: 'completed', scheduled_at: '2026-10-08T12:00:00.000Z' }],
    exercises: [
      {
        id: 'e1',
        title: LONG_EXERCISE,
        sets: 3,
        reps: 12,
        frequency: 'Diário',
        completions: [{ completed_at: '2026-10-10T12:00:00.000Z' }],
      },
    ],
    plan: null,
  })
}

function renderDocument() {
  return render(
    <PatientReportDocument
      patientName={LONG_NAME}
      dateOfBirth="1990-05-10"
      clinicalStatus="in_treatment"
      physioName="Dra. Lima"
      periodLabel="Todo o tratamento"
      issuedAt="18/10/2026 14:00"
      report={buildReport()}
      conclusion=""
      onConclusionChange={() => undefined}
    />,
  )
}

beforeEach(() => {
  class ResizeObserverStub {
    observe() {}
    unobserve() {}
    disconnect() {}
  }
  vi.stubGlobal('ResizeObserver', ResizeObserverStub)
})

describe('PatientReportDocument on native', () => {
  beforeEach(() => {
    nativeState.native = true
  })

  it('stacks tables as cards and keeps a long patient name and exercise breakable', () => {
    const { container } = renderDocument()

    expect(container.querySelector('table')).toBeNull()

    const heading = screen.getByRole('heading', { name: LONG_NAME })
    expect(heading.className).toContain('break-words')
    expect(heading.className).toContain('min-w-0')

    const exercise = screen.getByText(LONG_EXERCISE)
    expect(exercise.className).toContain('break-words')

    const cards = container.querySelectorAll('li.report-section')
    expect(cards.length).toBeGreaterThanOrEqual(3)
  })

  it('does not uppercase the document label on native', () => {
    renderDocument()
    expect(screen.getByText('Relatório clínico').className).not.toContain('uppercase')
  })
})

describe('PatientReportDocument on web', () => {
  beforeEach(() => {
    nativeState.native = false
  })

  it('keeps real tables', () => {
    const { container } = renderDocument()
    expect(container.querySelectorAll('table').length).toBeGreaterThanOrEqual(2)
    expect(container.querySelector('li.report-section')).toBeNull()
  })
})

describe('ReportDataTable', () => {
  const columns: Array<ReportColumn<{ id: string; name: string; qty: number }>> = [
    { id: 'name', header: 'Nome', cell: (row) => row.name },
    { id: 'qty', header: 'Qtd', cell: (row) => row.qty },
  ]
  const rows = [{ id: '1', name: 'Agachamento', qty: 3 }]

  it('renders a table on web', () => {
    nativeState.native = false
    render(<ReportDataTable columns={columns} rows={rows} getRowKey={(row) => row.id} />)
    expect(screen.getByRole('table')).toBeInTheDocument()
    expect(screen.getByRole('columnheader', { name: 'Qtd' })).toBeInTheDocument()
  })

  it('renders labelled cards on native', () => {
    nativeState.native = true
    render(<ReportDataTable columns={columns} rows={rows} getRowKey={(row) => row.id} />)
    expect(screen.queryByRole('table')).toBeNull()
    const item = screen.getByRole('listitem')
    expect(within(item).getByText('Agachamento')).toBeInTheDocument()
    expect(within(item).getByText('Qtd')).toBeInTheDocument()
    expect(within(item).getByText('3')).toBeInTheDocument()
  })
})

describe('Native report controls', () => {
  it('period control exposes pressed state and 44 pt targets', async () => {
    const user = userEvent.setup()
    const onChange = vi.fn()
    render(
      <ReportPeriodControl
        value="all"
        onChange={onChange}
        options={[
          { value: 'all', label: 'Todo o tratamento' },
          { value: '90d', label: 'Últimos 90 dias' },
          { value: '30d', label: 'Últimos 30 dias' },
        ]}
      />,
    )
    expect(screen.getByRole('button', { name: 'Todo o tratamento' })).toHaveAttribute('aria-pressed', 'true')
    const other = screen.getByRole('button', { name: 'Últimos 30 dias' })
    expect(other.className).toContain('min-h-[var(--mp-hit')
    await user.click(other)
    expect(onChange).toHaveBeenCalledWith('30d')
  })

  it('PDF dock triggers download, shows the busy label and the error', async () => {
    const user = userEvent.setup()
    const onDownload = vi.fn()
    const { rerender } = render(
      <ReportPdfDock onDownload={onDownload} generating={false} disabled={false} error={null} />,
    )
    await user.click(screen.getByRole('button', { name: 'Gerar PDF' }))
    expect(onDownload).toHaveBeenCalledTimes(1)

    rerender(
      <ReportPdfDock onDownload={onDownload} generating disabled error="Não foi possível gerar o PDF. Tente de novo." />,
    )
    expect(screen.getByRole('button', { name: /Gerando PDF/ })).toBeDisabled()
    expect(screen.getByRole('alert')).toHaveTextContent('Não foi possível gerar o PDF')
  })
})
