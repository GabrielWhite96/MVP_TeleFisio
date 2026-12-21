import { fireEvent, render, screen, within } from '@testing-library/react'
import { MemoryRouter, Route, Routes, useLocation, useSearchParams } from 'react-router-dom'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { Patient } from '@/shared/types/database'
import { ROUTES } from '@/shared/config/routes'

const isNativeUi = vi.fn(() => true)

vi.mock('@/shared/native', async () => {
  const actual = await vi.importActual<typeof import('@/shared/native')>('@/shared/native')
  return { ...actual, isNativeUi: () => isNativeUi(), isNativeApp: () => false }
})

vi.mock('@/features/auth/hooks/use-auth', () => ({
  useAuth: () => ({
    user: { id: 'u1' },
    profile: { id: 'u1', role: 'physiotherapist', full_name: 'Dra. Teste' },
    isLoading: false,
    isAuthenticated: true,
    session: null,
  }),
}))

const patientFixture: Patient = {
  id: 'pat-1',
  profile_id: null,
  physiotherapist_id: 'physio-1',
  full_name: 'Maria Oliveira',
  email: 'maria@example.com',
  phone: '11999990000',
  date_of_birth: null,
  identity_document: null,
  address_line1: null,
  address_line2: null,
  city: 'São Paulo',
  province: 'SP',
  postal_code: null,
  clinical_status: 'in_treatment',
  account_status: 'active',
  assessment_sheet_type: null,
  created_at: '2024-01-01T00:00:00Z',
  updated_at: '2024-01-01T00:00:00Z',
}

vi.mock('@/entities/physiotherapist/api/physiotherapist-api', () => ({
  getPhysiotherapistByProfileId: vi.fn(async () => ({
    id: 'physio-1',
    subscription_status: 'active',
    trial_ends_at: null,
  })),
  updatePhysiotherapist: vi.fn(),
}))

vi.mock('@/entities/patient/api/patient-api', () => ({
  getPatientById: vi.fn(async () => patientFixture),
  getPhysioOwnedPatients: vi.fn(async () => []),
}))

vi.mock('@/entities/appointment/api/appointment-api', () => ({
  getAppointments: vi.fn(async () => []),
  getAppointmentById: vi.fn(),
}))

vi.mock('@/entities/clinical-record/api/clinical-record-api', () => ({
  hasInitialAssessment: vi.fn(async () => true),
}))

vi.mock('@/features/clinical-record/ui/clinical-record-workspace', () => ({
  ClinicalRecordWorkspace: ({ patientId }: { patientId: string }) => (
    <div data-testid="clinical-record-workspace">record:{patientId}</div>
  ),
}))
vi.mock('@/features/treatment-plan/ui/treatment-plan-card', () => ({
  TreatmentPlanCard: () => <div data-testid="treatment-plan-card" />,
}))
vi.mock('@/features/treatment-plan/ui/treatment-plan-form', () => ({
  TreatmentPlanForm: () => <div data-testid="treatment-plan-form" />,
}))
vi.mock('@/features/treatment-plan/ui/discharge-plan-button', () => ({
  DischargePlanButton: () => <div data-testid="discharge-plan-button" />,
}))
vi.mock('@/features/patients/ui/clinical-status-actions', () => ({
  ClinicalStatusActions: () => <div data-testid="clinical-status-actions" />,
}))
vi.mock('@/features/billing/ui/patient-billing-panel', () => ({
  PatientBillingPanel: () => <div data-testid="patient-billing-panel" />,
}))
vi.mock('@/features/clinical-timeline/ui/clinical-timeline', () => ({
  ClinicalTimeline: () => <div data-testid="clinical-timeline" />,
}))
vi.mock('@/features/exercises/ui/exercise-components', () => ({
  PatientExerciseList: () => <div data-testid="patient-exercise-list" />,
  AssignExerciseForm: () => <div data-testid="assign-exercise-form" />,
}))
vi.mock('@/features/exercises/ui/exercise-library-editor', () => ({
  ExerciseLibraryEditor: () => <div data-testid="exercise-library-editor" />,
}))
vi.mock('@/features/patients/ui/patient-invite-panel', () => ({
  PatientInvitePanel: () => <div data-testid="patient-invite-panel" />,
}))

vi.mock('@/features/clinical-record/ui/clinical-record-workspace-native', () => ({
  ClinicalRecordWorkspaceNative: ({ patientId }: { patientId: string }) => (
    <div data-testid="clinical-record-workspace">record:{patientId}</div>
  ),
}))
vi.mock('@/features/treatment-plan/ui/treatment-plan-native', () => ({
  PatientPlanSectionNative: () => <div data-testid="patient-plan-section" />,
  TreatmentPlanCardNative: () => <div data-testid="treatment-plan-card" />,
}))
vi.mock('@/features/patients/ui/clinical-status-actions-native', () => ({
  ClinicalStatusActionsNative: () => <div data-testid="clinical-status-actions" />,
}))
vi.mock('@/features/billing/ui/patient-billing-panel-native', () => ({
  PatientBillingPanelNative: () => <div data-testid="patient-billing-panel" />,
}))
vi.mock('@/features/clinical-timeline/ui/clinical-timeline-native', () => ({
  ClinicalTimelineNative: () => <div data-testid="clinical-timeline" />,
}))
vi.mock('@/features/exercises/ui/exercise-components-native', () => ({
  PatientExerciseListNative: ({ assignHref }: { assignHref: string }) => (
    <a data-testid="patient-exercise-list" href={assignHref}>
      assign
    </a>
  ),
  ExerciseAssignSectionNative: () => <div data-testid="assign-exercise-form" />,
}))
vi.mock('@/features/patients/ui/patient-invite-panel-native', () => ({
  PatientInvitePanelNative: () => <div data-testid="patient-invite-panel" />,
}))

import { PhysioPatientHub } from '@/features/physio-mobile-patients/ui/physio-patient-hub'
import { PATIENT_HUB_SECTIONS } from '@/features/physio-mobile-patients/model/patient-hub-sections'
import { PhysioPatientDetailPage } from '@/pages/physio/physio-pages'

function renderHub(section: string | null, overrides: Partial<Parameters<typeof PhysioPatientHub>[0]> = {}) {
  return render(
    <MemoryRouter>
      <PhysioPatientHub
        patient={patientFixture}
        physiotherapistId="physio-1"
        invitedBy="u1"
        section={section}
        appointments={[]}
        hasAssessment
        canManagePractice
        {...overrides}
      />
    </MemoryRouter>,
  )
}

function HubFromSearch() {
  const [searchParams] = useSearchParams()
  return (
    <PhysioPatientHub
      patient={patientFixture}
      physiotherapistId="physio-1"
      invitedBy="u1"
      section={searchParams.get('tab')}
      appointments={[]}
      hasAssessment
      canManagePractice
    />
  )
}

function renderPage(path: string) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  return render(
    <QueryClientProvider client={client}>
      <MemoryRouter initialEntries={[path]}>
        <Routes>
          <Route path="/physio/patients/:id" element={<PhysioPatientDetailPage />} />
        </Routes>
      </MemoryRouter>
    </QueryClientProvider>,
  )
}

describe('PhysioPatientHub', () => {
  it('renders nine section cards and no tablist on the hub home', () => {
    renderHub(null)

    expect(screen.queryByRole('tablist')).not.toBeInTheDocument()
    expect(screen.getByText(/prontuário|registro/i)).toBeInTheDocument()

    const nav = screen.getByRole('navigation', { name: /áreas do paciente/i })
    const cards = within(nav).getAllByRole('link')
    expect(cards).toHaveLength(9)
    expect(PATIENT_HUB_SECTIONS.map((s) => s.label)).toEqual([
      'Resumo',
      'Prontuário',
      'Plano',
      'Consultas',
      'Cobrança',
      'Linha do tempo',
      'Exercícios',
      'Atribuir exercício',
      'Convite',
    ])
    expect(within(nav).getByRole('link', { name: /prontuário/i })).toHaveAttribute(
      'href',
      `${ROUTES.physio.patient('pat-1')}?tab=records`,
    )
  })

  it('shows patient identity on the hub home', () => {
    renderHub(null)
    expect(screen.getByRole('heading', { level: 1, name: 'Maria Oliveira' })).toBeInTheDocument()
  })

  it('offers start assessment when the patient has no initial assessment', () => {
    renderHub(null, { hasAssessment: false })
    expect(screen.getByRole('link', { name: /iniciar avaliação/i })).toHaveAttribute(
      'href',
      `${ROUTES.physio.patient('pat-1')}?tab=records`,
    )
  })

  it('renders the clinical record section with a back link to the hub', () => {
    renderHub('records')

    expect(screen.getByTestId('clinical-record-workspace')).toHaveTextContent('record:pat-1')
    expect(screen.queryByRole('navigation', { name: /áreas do paciente/i })).not.toBeInTheDocument()
    expect(screen.getByRole('link', { name: /voltar/i })).toHaveAttribute(
      'href',
      ROUTES.physio.patient('pat-1'),
    )
  })

  it('pops history on back when the section was opened from the hub', () => {
    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
    function LocationProbe() {
      const { pathname, search } = useLocation()
      return <div data-testid="location">{pathname + search}</div>
    }
    const patientPath = ROUTES.physio.patient('pat-1')
    render(
      <QueryClientProvider client={client}>
        <MemoryRouter initialEntries={[patientPath]}>
          <LocationProbe />
          <Routes>
            <Route
              path="/physio/patients/:id"
              element={<HubFromSearch />}
            />
          </Routes>
        </MemoryRouter>
      </QueryClientProvider>,
    )

    fireEvent.click(screen.getByRole('link', { name: /prontuário/i }))
    expect(screen.getByTestId('location')).toHaveTextContent(`${patientPath}?tab=records`)

    fireEvent.click(screen.getByRole('button', { name: /voltar/i }))
    expect(screen.getByTestId('location')).toHaveTextContent(patientPath)
    expect(screen.getByTestId('location')).not.toHaveTextContent('tab=')
    expect(screen.getByRole('navigation', { name: /áreas do paciente/i })).toBeInTheDocument()
  })

  it.each([
    ['plan', 'patient-plan-section'],
    ['billing', 'patient-billing-panel'],
    ['timeline', 'clinical-timeline'],
    ['exercises', 'patient-exercise-list'],
    ['assign', 'assign-exercise-form'],
    ['invite', 'patient-invite-panel'],
  ])('renders the native %s section', (section, testId) => {
    renderHub(section)
    expect(screen.getByTestId(testId)).toBeInTheDocument()
  })

  it('keeps the section title out of the page body because the shell shows it', () => {
    renderHub('billing')
    expect(screen.getByRole('heading', { level: 1, name: 'Cobrança' })).toHaveClass('sr-only')
  })

  it('points the exercises section at the assign section', () => {
    renderHub('exercises')
    expect(screen.getByTestId('patient-exercise-list')).toHaveAttribute(
      'href',
      `${ROUTES.physio.patient('pat-1')}?tab=assign`,
    )
  })

  it('shows a physio-facing empty state when the patient has no appointments', () => {
    renderHub('appointments')
    expect(screen.getByText(/nenhuma consulta com este paciente/i)).toBeInTheDocument()
    expect(screen.getByRole('link', { name: /agendar consulta/i })).toHaveAttribute(
      'href',
      `${ROUTES.physio.appointmentNew}?patientId=pat-1`,
    )
  })

  it('falls back to the hub home for an unknown section', () => {
    renderHub('nope')
    expect(screen.getByRole('navigation', { name: /áreas do paciente/i })).toBeInTheDocument()
  })
})

describe('PhysioPatientDetailPage', () => {
  beforeEach(() => {
    isNativeUi.mockReturnValue(true)
  })

  it('opens clinical record content for ?tab=records on native', async () => {
    renderPage('/physio/patients/pat-1?tab=records')

    expect(await screen.findByTestId('clinical-record-workspace')).toBeInTheDocument()
    expect(screen.queryByRole('tablist')).not.toBeInTheDocument()
  })

  it('keeps the desktop tab strip when not native', async () => {
    isNativeUi.mockReturnValue(false)
    renderPage('/physio/patients/pat-1')

    expect(await screen.findByRole('tablist')).toBeInTheDocument()
  })
})
