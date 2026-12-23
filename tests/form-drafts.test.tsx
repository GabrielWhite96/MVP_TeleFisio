import { beforeEach, describe, expect, it, vi } from 'vitest'
import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { createClinicalRecord, getLatestEvolution } from '@/entities/clinical-record/api/clinical-record-api'
import { AssessmentForm } from '@/features/clinical-record/ui/assessment-form'
import { EvolutionForm } from '@/features/clinical-record/ui/evolution-form'
import { clearFormDrafts } from '@/shared/lib/form-drafts'

vi.mock('@/entities/clinical-record/api/clinical-record-api', () => ({
  createClinicalRecord: vi.fn(),
  getLatestEvolution: vi.fn(),
}))

const NOTICE = /ainda não salvou/

function show(ui: React.ReactElement) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false }, mutations: { retry: false } } })
  return render(<QueryClientProvider client={client}>{ui}</QueryClientProvider>)
}

const assessment = (patientId = 'patient-1') => (
  <AssessmentForm
    physiotherapistId="physio-1"
    patientId={patientId}
    recordType="initial_assessment"
    lockedSheetType="neurofunctional"
  />
)
const evolution = <EvolutionForm physiotherapistId="physio-1" patientId="patient-1" assessmentSummary={null} />

describe('unsaved clinical forms', () => {
  beforeEach(() => {
    clearFormDrafts()
    vi.mocked(createClinicalRecord).mockReset()
    vi.mocked(getLatestEvolution).mockReset().mockResolvedValue(null as never)
  })

  it('brings the assessment back after the form is closed, only for the same patient', () => {
    const first = show(assessment())
    expect(screen.queryByText(NOTICE)).not.toBeInTheDocument()
    fireEvent.change(screen.getByLabelText('Profissão'), { target: { value: 'Costureira' } })
    first.unmount()

    const other = show(assessment('patient-2'))
    expect(screen.getByLabelText('Profissão')).toHaveValue('')
    other.unmount()

    show(assessment())
    expect(screen.getByLabelText('Profissão')).toHaveValue('Costureira')
    expect(screen.getByText(NOTICE)).toBeInTheDocument()
  })

  it('starts over when the draft is discarded', async () => {
    const user = userEvent.setup()
    const first = show(assessment())
    fireEvent.change(screen.getByLabelText('Profissão'), { target: { value: 'Costureira' } })
    first.unmount()

    const second = show(assessment())
    await user.click(screen.getByRole('button', { name: 'Descartar' }))
    expect(screen.getByLabelText('Profissão')).toHaveValue('')
    second.unmount()

    show(assessment())
    expect(screen.queryByText(NOTICE)).not.toBeInTheDocument()
  })

  it('forgets the draft once the record is saved', async () => {
    vi.mocked(createClinicalRecord).mockResolvedValue({} as never)
    const user = userEvent.setup()
    const first = show(assessment())
    fireEvent.change(screen.getByLabelText('Profissão'), { target: { value: 'Costureira' } })
    await user.click(screen.getByRole('button', { name: /salvar/i }))
    await waitFor(() => expect(createClinicalRecord).toHaveBeenCalled())
    await waitFor(() => expect(screen.getByRole('button', { name: /salvar/i })).toBeEnabled())
    first.unmount()

    show(assessment())
    expect(screen.queryByText(NOTICE)).not.toBeInTheDocument()
  })

  it('keeps an evolution text, and does not treat the last session copy as a draft', async () => {
    const user = userEvent.setup()
    const first = show(evolution)
    await waitFor(() => expect(getLatestEvolution).toHaveBeenCalled())
    const field = document.getElementById('evo-session-conducts') as HTMLTextAreaElement
    await user.type(field, 'Treino de marcha')
    first.unmount()

    show(evolution)
    expect(document.getElementById('evo-session-conducts')).toHaveValue('Treino de marcha')
  })
})
