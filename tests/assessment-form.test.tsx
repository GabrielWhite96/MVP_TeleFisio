import { describe, expect, it, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { AssessmentForm } from '@/features/clinical-record/ui/assessment-form'

vi.mock('@/entities/clinical-record/api/clinical-record-api', () => ({
  createClinicalRecord: vi.fn(),
}))

function renderForm(lockedSheetType?: string) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false }, mutations: { retry: false } } })
  return render(
    <QueryClientProvider client={client}>
      <AssessmentForm
        physiotherapistId="physio-1"
        patientId="patient-1"
        recordType="initial_assessment"
        lockedSheetType={lockedSheetType}
      />
    </QueryClientProvider>
  )
}

describe('AssessmentForm', () => {
  it('asks for the sheet type first and hides neurofunctional blocks until it is chosen', () => {
    renderForm()
    const headings = screen.getAllByRole('heading', { level: 3 }).map((node) => node.textContent)
    expect(headings).toEqual([
      'Identificação do paciente',
      'Anamnese',
      'Exames Complementares',
      'Exame Físico',
      'Plano Terapêutico',
    ])
    expect(screen.queryByText('Achados específicos')).not.toBeInTheDocument()
    expect(screen.getByLabelText('Idade')).toHaveAttribute('readOnly')
    expect(screen.getByText('Calculada a partir da data de nascimento')).toBeInTheDocument()
    expect(screen.getByText('Faz acompanhamento com outros profissionais?')).toBeInTheDocument()
    expect(screen.queryByText('Avaliação Neurológica')).not.toBeInTheDocument()
    expect(screen.queryByText('Fisioterapia Cardiorrespiratória')).not.toBeInTheDocument()
    expect(screen.getByRole('navigation', { name: 'Seções da ficha' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Escolher arquivos' })).toBeInTheDocument()
    expect(screen.queryByText('Choose File')).not.toBeInTheDocument()
  })

  it('keeps long later blocks collapsed and still lists the nine physical exam findings', () => {
    renderForm('neurofunctional')

    const physical = screen.getByRole('heading', { name: 'Exame Físico' }).closest('details')
    const neurological = screen.getByRole('heading', { name: 'Avaliação Neurológica' }).closest('details')
    const respiratory = screen.getByRole('heading', { name: 'Avaliação Respiratória (Se indicada)' }).closest('details')
    const plan = screen.getByRole('heading', { name: 'Plano Terapêutico' }).closest('details')
    const personal = screen.getByRole('heading', { name: 'Identificação do paciente' }).closest('details')
    const anamnese = screen.getByRole('heading', { name: 'Anamnese' }).closest('details')
    const exams = screen.getByRole('heading', { name: 'Exames Complementares' }).closest('details')

    expect(personal).toHaveAttribute('open')
    expect(anamnese).toHaveAttribute('open')
    expect(exams).toHaveAttribute('open')
    expect(physical).not.toHaveAttribute('open')
    expect(neurological).not.toHaveAttribute('open')
    expect(respiratory).not.toHaveAttribute('open')
    expect(plan).not.toHaveAttribute('open')

    physical?.setAttribute('open', '')

    for (const finding of [
      'Ausculta',
      'Goniometria',
      'Alterações posturais',
      'Alterações da marcha',
      'Reflexos superficiais',
      'Reflexos profundos',
      'Equilíbrio estático',
      'Equilíbrio dinâmico',
      'Testes especiais',
    ]) {
      expect(screen.getAllByText(finding).length).toBeGreaterThan(0)
    }
  })

  it('shows Glasgow, independent reflex sides and conditional observations after choosing the neurofunctional sheet', async () => {
    const user = userEvent.setup()
    renderForm('neurofunctional')

    expect(screen.getByText('Tipo definido na primeira avaliação deste paciente.')).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Avaliação Neurológica' })).toBeInTheDocument()

    await user.click(screen.getByRole('heading', { name: 'Avaliação Neurológica' }))

    expect(screen.getByText(/Total de Glasgow/)).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: '4 Espontânea' }))
    await user.click(screen.getByRole('button', { name: '5 Orientado' }))
    await user.click(screen.getByRole('button', { name: '6 Obedece' }))
    expect(screen.getByText('15')).toBeInTheDocument()

    const observationsBefore = screen.getAllByText('Observações').length
    const contractures = screen.getByText('Presença de contraturas ou deformidades?').parentElement
    expect(contractures).toBeTruthy()
    await user.click(contractures!.querySelectorAll('button')[0])
    expect(screen.getAllByText('Observações').length).toBe(observationsBefore + 1)

    expect(screen.getAllByText('Direito').length).toBeGreaterThan(1)
    expect(screen.getAllByText('Esquerdo').length).toBeGreaterThan(1)

    await user.hover(screen.getByRole('button', { name: 'Ver significados da Escala de Ashworth Modificada' }))
    expect(screen.getByText('0 Tônus normal.')).toBeInTheDocument()

    await user.hover(screen.getByRole('button', { name: 'Ver raízes e resposta motora dos reflexos profundos' }))
    expect(screen.getByText(/Bicipital: C5-C6/)).toBeInTheDocument()

    await user.hover(screen.getByRole('button', { name: 'Como aplicar e registrar o teste TUG' }))
    expect(screen.getByText(/caminha três metros/)).toBeInTheDocument()
  })
})
