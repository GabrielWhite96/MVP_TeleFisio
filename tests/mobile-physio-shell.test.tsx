import { describe, expect, it, vi, beforeEach } from 'vitest'
import { cleanup, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, useNavigate } from 'react-router-dom'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import type { ReactNode } from 'react'

if (!HTMLElement.prototype.scrollTo) {
  HTMLElement.prototype.scrollTo = function scrollTo() {}
}

const isNativeUi = vi.fn(() => true)
const getNativePlatform = vi.fn((): 'ios' | 'android' | 'web' => 'web')
const physioRecord = vi.hoisted(() => ({
  subscription_status: 'active' as 'active' | 'inactive' | 'trialing',
}))

vi.mock('@/shared/native', async () => {
  const actual = await vi.importActual<typeof import('@/shared/native')>('@/shared/native')
  return {
    ...actual,
    isNativeUi: () => isNativeUi(),
    isNativeApp: () => false,
    getNativePlatform: () => getNativePlatform(),
  }
})

vi.mock('@/features/auth/hooks/use-auth', () => ({
  useAuth: () => ({
    user: { id: 'u1' },
    profile: { id: 'p1', role: 'physiotherapist', full_name: 'Dra. Teste' },
    isLoading: false,
    isAuthenticated: true,
    session: null,
  }),
}))

vi.mock('@/features/notifications/hooks/use-realtime-notifications', () => ({
  useRealtimeNotifications: () => undefined,
}))

vi.mock('@/features/consent/ui/consent-modal', () => ({
  ConsentModal: () => null,
}))

vi.mock('@/features/billing/ui/subscription-banner', () => ({
  SubscriptionBanner: () => null,
}))

vi.mock('@/entities/physiotherapist/api/physiotherapist-api', () => ({
  getPhysiotherapistByProfileId: vi.fn(async () => ({
    id: 'physio-1',
    subscription_status: physioRecord.subscription_status,
    trial_ends_at: null,
  })),
}))

vi.mock('@/entities/notification/api/notification-api', () => ({
  getNotifications: vi.fn(async () => []),
}))

vi.mock('@/features/auth/api/auth-api', () => ({
  signOut: vi.fn(async () => undefined),
}))

import { pt } from '@/shared/config/i18n/pt'
import { AppLayout } from '@/widgets/layout/app-layout'
import { physioMaisItems } from '@/widgets/layout/mobile-physio/nav-config'
import { physioPageTitleForPath } from '@/widgets/layout/mobile-physio/mobile-physio-shell'

function renderLayout(path = '/physio/dashboard', extra?: ReactNode) {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  })
  return render(
    <QueryClientProvider client={client}>
      <MemoryRouter initialEntries={[path]}>
        <AppLayout>
          {extra ?? <div>dashboard-body</div>}
        </AppLayout>
      </MemoryRouter>
    </QueryClientProvider>
  )
}

function HubTabJump() {
  const navigate = useNavigate()
  return (
    <button type="button" onClick={() => navigate('/physio/patients/p1?tab=records')}>
      abrir-prontuario
    </button>
  )
}

describe('physioPageTitleForPath', () => {
  it('names clinical routes instead of the patients tab or brand', () => {
    expect(physioPageTitleForPath('/physio/patients/new')).toBe(pt.physio.newPatient)
    expect(physioPageTitleForPath('/physio/appointments/new')).toBe(pt.physio.newAppointment)
    expect(physioPageTitleForPath('/physio/patients/p1')).toBe('Paciente')
    expect(physioPageTitleForPath('/physio/patients/p1', '?tab=records')).toBe('Prontuário')
    expect(physioPageTitleForPath('/physio/patients/p1/relatorio')).toBe(pt.report.documentLabel)
    expect(physioPageTitleForPath('/physio/patients')).toBe('Pacientes')
  })
})

describe('MobilePhysioShell branch', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    isNativeUi.mockReturnValue(true)
    getNativePlatform.mockReturnValue('web')
    physioRecord.subscription_status = 'active'
  })

  it('renders floating physio nav and hides desktop aside when isNativeUi', async () => {
    renderLayout()

    expect(
      await screen.findByRole('navigation', { name: /navegação principal/i })
    ).toBeInTheDocument()
    expect(document.querySelector('.mp-floating-tab-bar')).toBeTruthy()
    expect(document.querySelector('.mobile-physio-shell')).toBeTruthy()
    expect(document.querySelector('.mp-android-opaque-glass')).toBeNull()
    expect(screen.queryByRole('complementary')).not.toBeInTheDocument()
    expect(document.querySelector('.app-shell')).toBeNull()
    expect(screen.getByText('dashboard-body')).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /^pt$/i })).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /^en$/i })).not.toBeInTheDocument()
  })

  it('applies Android opaque glass fallback class on Android platform', async () => {
    getNativePlatform.mockReturnValue('android')
    renderLayout()

    expect(await screen.findByText('dashboard-body')).toBeInTheDocument()
    expect(document.querySelector('.mobile-physio-shell.mp-android-opaque-glass')).toBeTruthy()
  })

  it('keeps desktop AppLayout chrome when isNativeUi is false', async () => {
    isNativeUi.mockReturnValue(false)
    renderLayout()

    expect(await screen.findByRole('complementary')).toBeInTheDocument()
    expect(document.querySelector('.app-shell')).toBeTruthy()
    expect(document.querySelector('.studio-field')).toBeTruthy()
    expect(document.querySelector('.mp-floating-tab-bar')).toBeNull()
    expect(document.querySelector('.mobile-physio-shell')).toBeNull()
    expect(screen.getByText('dashboard-body')).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /^pt$/i })).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /^en$/i })).not.toBeInTheDocument()
  })

  it('lists Mais destinations and closes the sheet after navigation', async () => {
    const user = userEvent.setup()
    renderLayout('/physio/dashboard')

    await screen.findByRole('navigation', { name: /navegação principal/i })
    await user.click(screen.getAllByRole('button', { name: /^mais$/i })[0])

    const sheet = screen.getByRole('dialog')
    expect(within(sheet).queryByRole('button', { name: /^pt$/i })).not.toBeInTheDocument()
    expect(within(sheet).queryByRole('button', { name: /^en$/i })).not.toBeInTheDocument()
    for (const item of physioMaisItems) {
      expect(within(sheet).getByRole('link', { name: item.label })).toBeInTheDocument()
    }

    await user.click(within(sheet).getByRole('link', { name: pt.physio.billing }))

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    expect(document.querySelector('.mp-sheet')).toHaveAttribute('aria-hidden', 'true')
  })

  it('unmounts floating tab bar and shows back control on appointment session', async () => {
    renderLayout('/physio/appointments/appt-42')

    expect(await screen.findByText('dashboard-body')).toBeInTheDocument()
    expect(document.querySelector('.mp-floating-tab-bar')).toBeNull()
    expect(screen.getByRole('button', { name: pt.common.back })).toBeInTheDocument()
    const main = document.querySelector('.mp-shell-main')
    expect(main?.className).not.toMatch(/pb-\[var\(--mp-content-pad-bottom\)\]/)
  })

  it('opens an account sheet with subscription, profile and logout when practice is inactive', async () => {
    physioRecord.subscription_status = 'inactive'
    const user = userEvent.setup()
    renderLayout('/physio/dashboard')

    expect(await screen.findByRole('link', { name: /assinatura/i })).toBeInTheDocument()
    expect(document.querySelector('.mobile-physio-shell.mp-practice-inactive')).toBeTruthy()
    expect(document.querySelector('.mobile-physio-shell.mp-inactive-hub')).toBeTruthy()
    expect(screen.queryByRole('heading', { name: pt.patient.today })).not.toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: /^mais$/i }))
    const sheet = await screen.findByRole('dialog')
    expect(within(sheet).getByRole('link', { name: pt.saas.status })).toBeInTheDocument()
    expect(within(sheet).getByRole('link', { name: pt.patient.profile })).toBeInTheDocument()
    expect(within(sheet).getByRole('button', { name: pt.auth.logout })).toBeInTheDocument()
    expect(within(sheet).queryByRole('link', { name: pt.tools.nav })).not.toBeInTheDocument()
    expect(within(sheet).queryByRole('button', { name: /^en$/i })).not.toBeInTheDocument()
  })

  it('shows clinical titles on new patient, hub, section and report routes', async () => {
    renderLayout('/physio/patients/new')
    expect(await screen.findByRole('heading', { name: pt.physio.newPatient })).toBeInTheDocument()
    cleanup()

    renderLayout('/physio/patients/p1')
    expect(await screen.findByRole('heading', { name: 'Paciente' })).toBeInTheDocument()
    cleanup()

    renderLayout('/physio/patients/p1?tab=records')
    expect(await screen.findByRole('heading', { name: 'Prontuário' })).toBeInTheDocument()
    cleanup()

    renderLayout('/physio/patients/p1/relatorio')
    expect(await screen.findByRole('heading', { name: pt.report.documentLabel })).toBeInTheDocument()
    expect(document.querySelector('.mp-floating-tab-bar')).toBeNull()
    cleanup()

    renderLayout('/physio/appointments/new')
    expect(await screen.findByRole('heading', { name: pt.physio.newAppointment })).toBeInTheDocument()
  })

  it('resets shell scroll when the hub section query changes', async () => {
    const user = userEvent.setup()
    const scrollTo = vi.fn()
    HTMLElement.prototype.scrollTo = scrollTo
    renderLayout('/physio/patients/p1', <HubTabJump />)

    expect(await screen.findByRole('heading', { name: 'Paciente' })).toBeInTheDocument()
    scrollTo.mockClear()
    await user.click(screen.getByRole('button', { name: 'abrir-prontuario' }))
    expect(await screen.findByRole('heading', { name: 'Prontuário' })).toBeInTheDocument()
    expect(scrollTo).toHaveBeenCalledWith({ top: 0 })
  })
})
