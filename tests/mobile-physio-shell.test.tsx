import { describe, expect, it, vi, beforeEach } from 'vitest'
import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'

if (!HTMLElement.prototype.scrollTo) {
  HTMLElement.prototype.scrollTo = function scrollTo() {}
}

const isNativeUi = vi.fn(() => true)
const getNativePlatform = vi.fn((): 'ios' | 'android' | 'web' => 'web')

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
    subscription_status: 'active',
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

function renderLayout(path = '/physio/dashboard') {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  })
  return render(
    <QueryClientProvider client={client}>
      <MemoryRouter initialEntries={[path]}>
        <AppLayout>
          <div>dashboard-body</div>
        </AppLayout>
      </MemoryRouter>
    </QueryClientProvider>
  )
}

describe('MobilePhysioShell branch', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    isNativeUi.mockReturnValue(true)
    getNativePlatform.mockReturnValue('web')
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
  })

  it('lists Mais destinations and closes the sheet after navigation', async () => {
    const user = userEvent.setup()
    renderLayout('/physio/dashboard')

    await screen.findByRole('navigation', { name: /navegação principal/i })
    await user.click(screen.getAllByRole('button', { name: /^mais$/i })[0])

    const sheet = screen.getByRole('dialog')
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
})
