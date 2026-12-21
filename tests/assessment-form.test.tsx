import { describe, expect, it, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { AssessmentForm } from '@/features/clinical-record/ui/assessment-form'

vi.mock('@/entities/clinical-record/api/clinical-record-api', () => ({
  createClinicalRecord: vi.fn(),
}))

function renderForm() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false }, mutations: { retry: false } } })
  return render(
    <QueryClientProvider client={client}>
      <AssessmentForm
        physiotherapistId="physio-1"
        patientId="patient-1"
        recordType="initial_assessment"
      />
    </QueryClientProvider>
  )
}

describe('AssessmentForm', () => {
  it('shows the required blocks in order and hides Achados específicos', () => {
    renderForm()
    const headings = screen.getAllByRole('heading', { level: 3 }).map((node) => node.textContent)
    expect(headings).toEqual([
      'Identificação do paciente',
      'Anamnese',
      'Exames Complementares',
      'Exame Físico',
      'Avaliação Neurológica',
      'Avaliação Respiratória (Se indicada)',
      'Plano Terapêutico',
    ])
    expect(screen.queryByText('Achados específicos')).not.toBeInTheDocument()
    expect(screen.getByLabelText('Idade')).toHaveAttribute('readOnly')
    expect(screen.getByLabelText('Anotações')).toBeInTheDocument()
    expect(screen.getByText('Faz acompanhamento com outros profissionais?')).toBeInTheDocument()
  })
})
