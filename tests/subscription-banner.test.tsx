import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { SubscriptionBanner } from '@/features/billing/ui/subscription-banner'
import { pt } from '@/shared/config/i18n/pt'
import { ROUTES } from '@/shared/config/routes'

const isNativeApp = vi.fn(() => false)
const startSaasCheckout = vi.fn(async () => undefined)
const getPhysiotherapistByProfileId = vi.fn()

vi.mock('@/shared/native', async () => {
  const actual = await vi.importActual<typeof import('@/shared/native')>('@/shared/native')
  return { ...actual, isNativeApp: () => isNativeApp(), isNativeUi: () => isNativeApp() }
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

vi.mock('@/entities/physiotherapist/api/saas-checkout-api', () => ({
  startSaasCheckout: () => startSaasCheckout(),
}))

vi.mock('@/entities/physiotherapist/api/physiotherapist-api', () => ({
  getPhysiotherapistByProfileId: (...args: unknown[]) => getPhysiotherapistByProfileId(...args),
}))

function renderBanner() {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  })
  return render(
    <QueryClientProvider client={client}>
      <MemoryRouter>
        <SubscriptionBanner />
      </MemoryRouter>
    </QueryClientProvider>,
  )
}

describe('SubscriptionBanner', () => {
  beforeEach(() => {
    isNativeApp.mockReturnValue(false)
    startSaasCheckout.mockClear()
    getPhysiotherapistByProfileId.mockResolvedValue({
      id: 'physio-1',
      subscription_status: 'inactive',
      trial_ends_at: null,
    })
  })

  it('starts Stripe checkout on web', async () => {
    const user = userEvent.setup()
    renderBanner()
    await waitFor(() => {
      expect(screen.getByRole('button', { name: pt.saas.subscribe })).toBeInTheDocument()
    })
    await user.click(screen.getByRole('button', { name: pt.saas.subscribe }))
    expect(startSaasCheckout).toHaveBeenCalledTimes(1)
  })

  it('sends native subscribe to the subscription screen and never calls Stripe', async () => {
    isNativeApp.mockReturnValue(true)
    const user = userEvent.setup()
    renderBanner()
    const cta = await screen.findByRole('link', { name: pt.saas.subscribe })
    expect(cta).toHaveAttribute('href', ROUTES.physio.subscription)
    await user.click(cta)
    expect(startSaasCheckout).not.toHaveBeenCalled()
  })
})
