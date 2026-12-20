import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { BillingAgreement, BillingCharge, PatientBillingSummary } from '@/entities/billing/api/billing-api'
import type { ClinicalRecord } from '@/shared/types/database'
import { PatientBillingPanelNative } from '@/features/billing/ui/patient-billing-panel-native'
import { ClinicalRecordListNative } from '@/features/clinical-record/ui/clinical-record-list-native'
import { PatientExerciseListNative } from '@/features/exercises/ui/exercise-components-native'
import { ClinicalTimelineNative } from '@/features/clinical-timeline/ui/clinical-timeline-native'
import { PatientInvitePanelNative } from '@/features/patients/ui/patient-invite-panel-native'
import {
  DischargePlanActionNative,
  TreatmentPlanCardNative,
} from '@/features/treatment-plan/ui/treatment-plan-native'
import {
  MobilePrimaryButton,
  MobileSecondaryButton,
  MobileSegmented,
} from '@/widgets/layout/mobile-physio/mobile-controls'

const api = vi.hoisted(() => ({
  getPatientBillingSummary: vi.fn(),
  registerPayment: vi.fn(),
  getPatientExercises: vi.fn(),
  getPatientTimeline: vi.fn(),
  getActiveTreatmentPlan: vi.fn(),
  getTreatmentGoals: vi.fn(),
  dischargeTreatmentPlan: vi.fn(),
}))

vi.mock('@/entities/billing/api/billing-api', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/entities/billing/api/billing-api')>()
  return {
    ...actual,
    getPatientBillingSummary: api.getPatientBillingSummary,
    registerPayment: api.registerPayment,
  }
})

vi.mock('@/entities/exercise/api/exercise-api', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/entities/exercise/api/exercise-api')>()
  return { ...actual, getPatientExercises: api.getPatientExercises }
})

vi.mock('@/entities/timeline/api/timeline-api', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/entities/timeline/api/timeline-api')>()
  return { ...actual, getPatientTimeline: api.getPatientTimeline }
})

vi.mock('@/entities/treatment-plan/api/treatment-plan-api', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/entities/treatment-plan/api/treatment-plan-api')>()
  return {
    ...actual,
    getActiveTreatmentPlan: api.getActiveTreatmentPlan,
    getTreatmentGoals: api.getTreatmentGoals,
    dischargeTreatmentPlan: api.dischargeTreatmentPlan,
  }
})

vi.mock('@/features/auth/hooks/use-auth', () => ({
  useAuth: () => ({ user: { id: 'u1' } }),
}))

function renderWithProviders(ui: React.ReactNode) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  return render(
    <QueryClientProvider client={client}>
      <MemoryRouter>{ui}</MemoryRouter>
    </QueryClientProvider>
  )
}

function agreement(): BillingAgreement {
  return {
    id: 'agr-1',
    patient_id: 'pat-1',
    physiotherapist_id: 'phy-1',
    billing_mode: 'weekly',
    session_price_cents: 15000,
    currency: 'BRL',
    preferred_method: 'pix',
    notes: null,
    is_active: true,
    created_at: '2026-10-01T12:00:00.000Z',
    updated_at: '2026-10-01T12:00:00.000Z',
  }
}

function charge(): BillingCharge {
  return {
    id: 'chg-1',
    patient_id: 'pat-1',
    physiotherapist_id: 'phy-1',
    agreement_id: 'agr-1',
    appointment_id: 'apt-1',
    kind: 'session',
    description: 'Sessão',
    period_start: '2026-10-13',
    period_end: '2026-10-19',
    amount_cents: 15000,
    amount_paid_cents: 0,
    status: 'open',
    due_date: '2026-10-14',
    created_at: '2026-10-01T12:00:00.000Z',
    updated_at: '2026-10-01T12:00:00.000Z',
    appointment: {
      id: 'apt-1',
      scheduled_at: '2026-10-14T17:00:00.000Z',
      status: 'completed',
      modality: 'in_person',
    },
  } as BillingCharge
}

function summary(overrides: Partial<PatientBillingSummary> = {}): PatientBillingSummary {
  return {
    agreement: agreement(),
    charges: [charge()],
    receipts: [],
    expectedCents: 15000,
    paidCents: 0,
    balanceCents: 15000,
    openChargesCount: 1,
    ...overrides,
  }
}

beforeEach(() => {
  vi.clearAllMocks()
})

describe('mobile controls', () => {
  it('keeps primary and secondary actions at touch size, never sm', () => {
    render(
      <>
        <MobilePrimaryButton>Salvar</MobilePrimaryButton>
        <MobileSecondaryButton>Cancelar</MobileSecondaryButton>
      </>
    )
    for (const name of ['Salvar', 'Cancelar']) {
      const button = screen.getByRole('button', { name })
      expect(button.className).toContain('min-h-[var(--mp-hit,2.75rem)]')
      expect(button.className).not.toContain('h-8')
      expect(button.className).not.toContain('h-9')
    }
  })

  it('exposes the selected option to assistive tech', async () => {
    const user = userEvent.setup()
    const onChange = vi.fn()
    render(
      <MobileSegmented
        label="Modo"
        value="a"
        options={[
          { value: 'a', label: 'Um' },
          { value: 'b', label: 'Dois' },
        ]}
        onChange={onChange}
      />
    )
    expect(screen.getByRole('button', { name: 'Um' })).toHaveAttribute('aria-pressed', 'true')
    await user.click(screen.getByRole('button', { name: 'Dois' }))
    expect(onChange).toHaveBeenCalledWith('b')
  })
})

describe('native billing panel', () => {
  it('registers a payment through a sheet and no Radix dialog', async () => {
    const user = userEvent.setup()
    api.getPatientBillingSummary.mockResolvedValue(summary())
    api.registerPayment.mockResolvedValue({ id: 'rec-1' })
    renderWithProviders(<PatientBillingPanelNative patientId="pat-1" physiotherapistId="phy-1" />)

    await user.click(await screen.findByRole('button', { name: 'Registrar pagamento' }))
    const sheet = screen.getByRole('dialog', { name: 'Registrar pagamento' })
    expect(sheet.className).toContain('mp-sheet-panel')
    expect(within(sheet).getByLabelText('Quanto recebeu')).toHaveValue(150)

    await user.click(within(sheet).getByRole('button', { name: 'Registrar pagamento' }))
    expect(api.registerPayment).toHaveBeenCalledWith(
      expect.objectContaining({ amountCents: 15000, method: 'pix' })
    )
  })

  it('asks for the session price first when there is no agreement', async () => {
    api.getPatientBillingSummary.mockResolvedValue(summary({ agreement: null, charges: [], receipts: [] }))
    renderWithProviders(<PatientBillingPanelNative patientId="pat-1" physiotherapistId="phy-1" />)

    expect(await screen.findByLabelText('Quanto cobra por sessão?')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Salvar valor da sessão' })).toBeInTheDocument()
  })

  it('shows a retryable error state when the summary fails', async () => {
    api.getPatientBillingSummary.mockRejectedValue(new Error('falha'))
    renderWithProviders(<PatientBillingPanelNative patientId="pat-1" physiotherapistId="phy-1" />)

    expect(await screen.findByRole('button', { name: 'Tentar novamente' })).toBeInTheDocument()
  })
})

describe('native exercises', () => {
  it('speaks to the physio when no exercise was prescribed', async () => {
    api.getPatientExercises.mockResolvedValue([])
    renderWithProviders(<PatientExerciseListNative patientId="pat-1" assignHref="/physio/patients/pat-1?tab=assign" />)

    expect(await screen.findByText('Nenhum exercício prescrito')).toBeInTheDocument()
    expect(screen.getByText(/prescreva exercícios para acompanhar a adesão/i)).toBeInTheDocument()
    expect(screen.queryByText(/seu fisioterapeuta/i)).not.toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Prescrever exercício' })).toHaveAttribute(
      'href',
      '/physio/patients/pat-1?tab=assign'
    )
  })

  it('lists prescriptions with completion history', async () => {
    api.getPatientExercises.mockResolvedValue([
      {
        id: 'pe-1',
        sets: 3,
        reps: 12,
        frequency: 'Diário',
        exercise: { title: 'Ponte', instructions: null },
        completions: [{ completed_at: '2026-10-10T12:00:00.000Z' }],
      },
    ])
    renderWithProviders(<PatientExerciseListNative patientId="pat-1" assignHref="/x" />)

    expect(await screen.findByText('Ponte')).toBeInTheDocument()
    expect(screen.getByText(/3 séries · 12 repetições/)).toBeInTheDocument()
    expect(screen.getByText(/1 conclusão · última em/)).toBeInTheDocument()
  })
})

describe('native timeline', () => {
  it('shows a physio-facing empty state', async () => {
    api.getPatientTimeline.mockResolvedValue([])
    renderWithProviders(<ClinicalTimelineNative patientId="pat-1" />)
    expect(await screen.findByText('Nenhum evento registrado')).toBeInTheDocument()
  })

  it('shows an error state with retry', async () => {
    api.getPatientTimeline.mockRejectedValue(new Error('falha'))
    renderWithProviders(<ClinicalTimelineNative patientId="pat-1" />)
    expect(await screen.findByRole('button', { name: 'Tentar novamente' })).toBeInTheDocument()
  })
})

describe('native plan', () => {
  it('confirms discharge in a sheet instead of window.confirm', async () => {
    const user = userEvent.setup()
    const confirm = vi.spyOn(window, 'confirm')
    api.getActiveTreatmentPlan.mockResolvedValue({ id: 'plan-1' })
    api.dischargeTreatmentPlan.mockResolvedValue({})
    renderWithProviders(<DischargePlanActionNative patientId="pat-1" />)

    await user.click(await screen.findByRole('button', { name: 'Registrar alta' }))
    const sheet = screen.getByRole('dialog', { name: 'Registrar alta' })
    await user.click(within(sheet).getByRole('button', { name: 'Registrar alta' }))

    expect(confirm).not.toHaveBeenCalled()
    expect(api.dischargeTreatmentPlan).toHaveBeenCalledWith('plan-1')
  })

  it('offers to create a plan when there is none', async () => {
    api.getActiveTreatmentPlan.mockResolvedValue(null)
    renderWithProviders(
      <TreatmentPlanCardNative patientId="pat-1" emptyAction={<button type="button">Criar plano</button>} />
    )
    expect(await screen.findByText('Nenhum plano ativo')).toBeInTheDocument()
    expect(screen.getByText(/crie um plano com objetivo e metas/i)).toBeInTheDocument()
    expect(screen.queryByText(/o fisioterapeuta ainda não criou/i)).not.toBeInTheDocument()
  })
})

describe('native invite', () => {
  it('explains that an active patient needs no invite', () => {
    renderWithProviders(
      <PatientInvitePanelNative
        patientId="pat-1"
        physiotherapistId="phy-1"
        invitedBy="u1"
        email="a@b.com"
        accountStatus="active"
      />
    )
    expect(screen.getByText(/já tem acesso ao aplicativo/i)).toBeInTheDocument()
    expect(screen.queryByRole('button')).not.toBeInTheDocument()
  })
})

describe('native clinical record list', () => {
  const record = {
    id: 'rec-1',
    record_type: 'evolution',
    created_at: '2026-10-10T12:00:00.000Z',
    evolution: 'Paciente evoluiu bem na sessão.',
    assessment: null,
    treatment_plan: null,
    observations: null,
    next_evaluation_at: null,
    structured_data: null,
  } as unknown as ClinicalRecord

  it('shows an empty state for the physio', () => {
    render(<ClinicalRecordListNative records={[]} />)
    expect(screen.getByText('Nenhum registro clínico')).toBeInTheDocument()
  })

  it('opens the record in a sheet, not a centered dialog', async () => {
    const user = userEvent.setup()
    render(<ClinicalRecordListNative records={[record]} />)

    await user.click(screen.getByRole('button', { name: /paciente evoluiu bem/i }))
    const sheet = screen.getByRole('dialog')
    expect(sheet.className).toContain('mp-sheet-panel')
  })
})

describe('native hub source rules', () => {
  const root = resolve(__dirname, '..')
  const files = [
    'src/widgets/layout/mobile-physio/mobile-controls.tsx',
    'src/features/billing/ui/patient-billing-panel-native.tsx',
    'src/features/billing/model/patient-billing-state.ts',
    'src/features/clinical-record/ui/clinical-record-workspace-native.tsx',
    'src/features/clinical-record/ui/clinical-record-list-native.tsx',
    'src/features/clinical-record/ui/clinical-record-detail-dialog.tsx',
    'src/features/clinical-record/ui/assessment-comparison.tsx',
    'src/features/clinical-record/ui/assessment-summary-panel.tsx',
    'src/features/clinical-record/ui/fields/mrc-bilateral-field.tsx',
    'src/features/treatment-plan/ui/treatment-plan-native.tsx',
    'src/features/clinical-timeline/ui/clinical-timeline-native.tsx',
    'src/features/patients/ui/patient-invite-panel-native.tsx',
    'src/features/patients/ui/clinical-status-actions-native.tsx',
    'src/features/exercises/ui/exercise-components-native.tsx',
    'src/features/exercises/ui/exercise-library-editor-native.tsx',
    'src/features/physio-mobile-patients/ui/physio-patient-hub.tsx',
  ]

  it.each(files)('%s has no em or en dash in Portuguese copy', (file) => {
    const source = readFileSync(resolve(root, file), 'utf8')
    const code = source.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '')
    expect(code).not.toMatch(/[\u2013\u2014]/)
  })

  it.each(files.filter((f) => f.includes('-native') || f.includes('mobile-controls') || f.includes('hub')))(
    '%s does not use size sm controls or the Radix dialog',
    (file) => {
      const source = readFileSync(resolve(root, file), 'utf8')
      expect(source).not.toMatch(/size=["']sm["']/)
      expect(source).not.toContain('@/shared/ui/dialog')
    }
  )
})
