import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { PhysioPatientsPage } from '@/pages/physio/physio-pages'
import { PhysioBillingOverview } from '@/features/billing/ui/physio-billing-overview'
import { NotificationInbox } from '@/features/notifications/ui/notification-inbox'
import { PhysioReportsPage } from '@/features/patient-report/ui/patient-report-page'

vi.mock('@/shared/native', async () => {
  const actual = await vi.importActual<typeof import('@/shared/native')>('@/shared/native')
  return { ...actual, isNativeUi: () => false, isNativeApp: () => false }
})

vi.mock('@/features/auth/hooks/use-auth', () => ({
  useAuth: () => ({
    user: { id: 'u1', email: 'fisio@example.com' },
    profile: { id: 'u1', role: 'physiotherapist', full_name: 'Dra. Teste' },
    isLoading: false,
    isAuthenticated: true,
    session: null,
  }),
}))

const getPhysiotherapistByProfileId = vi.fn()
const getPhysioOwnedPatients = vi.fn()
const getPhysioBillingOverview = vi.fn()
const getNotifications = vi.fn()

vi.mock('@/entities/physiotherapist/api/physiotherapist-api', () => ({
  getPhysiotherapistByProfileId: (...args: unknown[]) => getPhysiotherapistByProfileId(...args),
  updatePhysiotherapist: vi.fn(),
}))

vi.mock('@/entities/patient/api/patient-api', () => ({
  getPhysioOwnedPatients: (...args: unknown[]) => getPhysioOwnedPatients(...args),
  getPatientById: vi.fn(),
  updateProfile: vi.fn(),
}))

vi.mock('@/entities/billing/api/billing-api', () => ({
  getPhysioBillingOverview: (...args: unknown[]) => getPhysioBillingOverview(...args),
}))

vi.mock('@/entities/notification/api/notification-api', () => ({
  appointmentIdFromNotification: vi.fn(() => null),
  getNotifications: (...args: unknown[]) => getNotifications(...args),
  markNotificationRead: vi.fn(),
  markAllNotificationsRead: vi.fn(),
}))

function renderWithQuery(ui: React.ReactNode) {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  })
  return render(
    <QueryClientProvider client={client}>
      <MemoryRouter>{ui}</MemoryRouter>
    </QueryClientProvider>,
  )
}

describe('web load failures', () => {
  beforeEach(() => {
    getPhysiotherapistByProfileId.mockReset()
    getPhysioOwnedPatients.mockReset()
    getPhysioBillingOverview.mockReset()
    getNotifications.mockReset()
    getPhysiotherapistByProfileId.mockResolvedValue({
      id: 'physio-1',
      subscription_status: 'active',
      trial_ends_at: null,
    })
  })

  it('shows retry on the patients list instead of an empty list', async () => {
    getPhysioOwnedPatients.mockRejectedValue(new Error('network'))
    renderWithQuery(<PhysioPatientsPage />)

    expect(await screen.findByText(/não foi possível carregar os pacientes/i)).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /tentar novamente/i })).toBeInTheDocument()
    expect(screen.queryByText(/nenhum paciente encontrado/i)).not.toBeInTheDocument()
  })

  it('shows retry on billing overview instead of no patients', async () => {
    getPhysioBillingOverview.mockRejectedValue(new Error('network'))
    renderWithQuery(<PhysioBillingOverview physiotherapistId="physio-1" />)

    expect(await screen.findByText(/não foi possível carregar o financeiro/i)).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /tentar novamente/i })).toBeInTheDocument()
    expect(screen.queryByText(/nenhum paciente/i)).not.toBeInTheDocument()
  })

  it('shows retry on notifications instead of an empty inbox', async () => {
    getNotifications.mockRejectedValue(new Error('network'))
    renderWithQuery(<NotificationInbox userId="u1" />)

    expect(await screen.findByText(/não foi possível carregar as notificações/i)).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /tentar novamente/i })).toBeInTheDocument()
  })

  it('shows retry on the web reports list instead of an empty list', async () => {
    getPhysioOwnedPatients.mockRejectedValue(new Error('network'))
    renderWithQuery(<PhysioReportsPage />)

    expect(await screen.findByText(/não foi possível carregar os relatórios/i)).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /tentar novamente/i })).toBeInTheDocument()
    expect(screen.queryByText(/nenhum paciente/i)).not.toBeInTheDocument()
  })
})
