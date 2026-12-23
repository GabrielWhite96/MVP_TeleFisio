import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { ReactNode } from 'react'

const { isNativeUi, billingOverview, ownedPatients } = vi.hoisted(() => ({
  isNativeUi: vi.fn(() => false),
  billingOverview: vi.fn(async () => [] as unknown[]),
  ownedPatients: vi.fn(async () => [] as unknown[]),
}))

vi.mock('@/shared/native', async () => {
  const actual = await vi.importActual<typeof import('@/shared/native')>('@/shared/native')
  return { ...actual, isNativeUi: () => isNativeUi(), isNativeApp: () => false }
})

vi.mock('@/features/auth/hooks/use-auth', () => ({
  useAuth: () => ({
    user: { id: 'user-1' },
    profile: { id: 'profile-1', role: 'physiotherapist', full_name: 'Dra. Teste' },
    isLoading: false,
    isAuthenticated: true,
    session: null,
  }),
}))

vi.mock('@/entities/physiotherapist/api/physiotherapist-api', () => ({
  getPhysiotherapistByProfileId: vi.fn(async () => ({
    id: 'phy-1',
    subscription_status: 'active',
    trial_ends_at: null,
    license_number: '123',
    province: 'SP',
    experience_years: 4,
    bio: '',
    billing_provider: null,
    stripe_customer_id: null,
  })),
  updatePhysiotherapist: vi.fn(async () => ({})),
  getAvailability: vi.fn(async () => []),
  setAvailability: vi.fn(async () => undefined),
}))

vi.mock('@/entities/patient/api/patient-api', () => ({
  getPhysioOwnedPatients: ownedPatients,
  getPatientById: vi.fn(),
}))

vi.mock('@/entities/billing/api/billing-api', () => ({
  getPhysioBillingOverview: billingOverview,
}))

vi.mock('@/entities/notification/api/notification-api', () => ({
  getNotifications: vi.fn(async () => []),
  markNotificationRead: vi.fn(async () => undefined),
  markAllNotificationsRead: vi.fn(async () => undefined),
  appointmentIdFromNotification: () => null,
}))

import { pt } from '@/shared/config/i18n/pt'
import { PhysioBillingOverview } from '@/features/billing/ui/physio-billing-overview'
import { PhysioToolsPage } from '@/features/clinical-tools/ui/tools-page'
import { PhysioReportsPage } from '@/features/patient-report/ui/patient-report-page'
import { PhysioBillingPage, PhysioNotificationsPage, PhysioProfilePage } from '@/pages/physio/physio-pages'
import { PhysioSubscriptionPage } from '@/pages/physio/subscription-page'

function renderPage(ui: ReactNode) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  return render(
    <QueryClientProvider client={client}>
      <MemoryRouter>{ui}</MemoryRouter>
    </QueryClientProvider>,
  )
}

describe('Mais destinations native readability', () => {
  beforeEach(() => {
    localStorage.clear()
    isNativeUi.mockReturnValue(false)
    billingOverview.mockResolvedValue([])
    ownedPatients.mockResolvedValue([])
  })

  it('keeps the browser tools heading and its single filter', () => {
    renderPage(<PhysioToolsPage />)
    expect(screen.getByRole('heading', { name: pt.tools.title })).toBeInTheDocument()
    expect(screen.getByRole('group', { name: pt.tools.topics })).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Geriatria' })).not.toBeInTheDocument()
  })

  it('drops the tools page title and uses the list made for the phone when native', () => {
    isNativeUi.mockReturnValue(true)
    renderPage(<PhysioToolsPage />)
    expect(screen.queryByRole('heading', { name: pt.tools.title })).not.toBeInTheDocument()
    expect(screen.getByText(pt.tools.swipeHint)).toBeInTheDocument()
    expect(screen.getByRole('region', { name: 'Calculadoras' })).toBeInTheDocument()
  })

  it('keeps the desktop reports title', async () => {
    ownedPatients.mockResolvedValue([
      {
        id: 'pat-1',
        full_name: 'Ana Lima',
        email: 'ana@example.com',
        phone: null,
        city: 'Curitiba',
        clinical_status: 'in_treatment',
      },
    ])
    renderPage(<PhysioReportsPage />)
    const link = await screen.findByRole('link', { name: /Ana Lima/ })
    expect(screen.getByRole('heading', { name: pt.report.title })).toBeInTheDocument()
    expect(link.className).not.toMatch(/min-h-\[var\(--mp-hit/)
  })

  it('uses a native reports list without a duplicate page title', async () => {
    isNativeUi.mockReturnValue(true)
    ownedPatients.mockResolvedValue([
      {
        id: 'pat-1',
        full_name: 'Ana Lima',
        email: 'ana@example.com',
        phone: null,
        city: 'Curitiba',
        clinical_status: 'in_treatment',
      },
    ])
    renderPage(<PhysioReportsPage />)
    const link = await screen.findByRole('link', { name: /Ana Lima/ })
    expect(link.className).toMatch(/min-h-\[var\(--mp-hit/)
    expect(screen.queryByRole('heading', { name: pt.report.title })).not.toBeInTheDocument()
    expect(screen.getByText(pt.report.subtitle)).toBeInTheDocument()
  })

  it('shows the native reports empty state', async () => {
    isNativeUi.mockReturnValue(true)
    renderPage(<PhysioReportsPage />)
    expect(await screen.findByRole('heading', { name: pt.report.empty })).toBeInTheDocument()
    expect(screen.queryByRole('heading', { name: pt.report.title })).not.toBeInTheDocument()
  })

  it('keeps the desktop billing title', async () => {
    renderPage(<PhysioBillingPage />)
    expect(await screen.findByRole('heading', { name: pt.physio.billing })).toBeInTheDocument()
  })

  it('lists billing rows at 44pt without a duplicate title when native', async () => {
    isNativeUi.mockReturnValue(true)
    billingOverview.mockResolvedValue([
      {
        patientId: 'pat-1',
        patientName: 'Ana Lima',
        agreement: null,
        expectedCents: 0,
        paidCents: 0,
        balanceCents: 1500,
        openChargesCount: 1,
        currency: 'BRL',
      },
    ])
    renderPage(<PhysioBillingPage />)
    const link = await screen.findByRole('link', { name: /Ana Lima/ })
    expect(link.className).toMatch(/min-h-\[var\(--mp-hit/)
    expect(screen.queryByRole('heading', { name: pt.physio.billing })).not.toBeInTheDocument()
    expect(screen.getByText('Em aberto (todos)')).toBeInTheDocument()
  })

  it('uses the shared mobile empty state for billing when native', async () => {
    isNativeUi.mockReturnValue(true)
    renderPage(<PhysioBillingOverview physiotherapistId="phy-1" />)
    const empty = await screen.findByRole('heading', { name: 'Nenhum paciente' })
    expect(empty.className).toMatch(/text-\[var\(--color-ink\)\]/)
    expect(screen.getByText('Cadastre pacientes para organizar recebimentos.')).toBeInTheDocument()
  })

  it('keeps the desktop notifications title', async () => {
    renderPage(<PhysioNotificationsPage />)
    expect(await screen.findByRole('heading', { name: pt.notifications.title })).toBeInTheDocument()
    expect(await screen.findByText(pt.notifications.empty)).toBeInTheDocument()
  })

  it('hides the duplicate notifications title when native', async () => {
    isNativeUi.mockReturnValue(true)
    renderPage(<PhysioNotificationsPage />)
    expect(await screen.findByText(pt.notifications.empty)).toBeInTheDocument()
    expect(screen.queryByRole('heading', { name: pt.notifications.title })).not.toBeInTheDocument()
  })

  it('keeps the desktop subscription page title', async () => {
    renderPage(<PhysioSubscriptionPage />)
    expect(await screen.findByRole('heading', { name: pt.saas.pageTitle })).toBeInTheDocument()
  })

  it('keeps subscription copy readable without a second page title when native', async () => {
    isNativeUi.mockReturnValue(true)
    renderPage(<PhysioSubscriptionPage />)
    expect(await screen.findByText(pt.saas.pageDescription)).toBeInTheDocument()
    expect(screen.queryByRole('heading', { name: pt.saas.pageTitle })).not.toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Fisionotes Profissional' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: pt.saas.manage }).className).toMatch(/min-h-11|min-h-\[var\(--mp-hit/)
  })

  it('keeps the desktop profile title', async () => {
    renderPage(<PhysioProfilePage />)
    expect(await screen.findByRole('heading', { name: pt.physio.professionalProfile })).toBeInTheDocument()
  })

  it('gives the native profile a full-width save control without a duplicate title', async () => {
    isNativeUi.mockReturnValue(true)
    renderPage(<PhysioProfilePage />)
    const save = await screen.findByRole('button', { name: pt.common.save })
    expect(save.className).toMatch(/min-h-11|min-h-\[var\(--mp-hit/)
    expect(save.className).toMatch(/w-full/)
    expect(screen.queryByRole('heading', { name: pt.physio.professionalProfile })).not.toBeInTheDocument()
  })
})
