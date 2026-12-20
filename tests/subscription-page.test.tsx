import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { PhysioSubscriptionPage } from '@/pages/physio/subscription-page'
import { pt } from '@/shared/config/i18n/pt'

const isNativeApp = vi.fn(() => false)
const isNativeUi = vi.fn(() => false)
const getPhysiotherapistByProfileId = vi.fn()

vi.mock('@/shared/native', async () => {
  const actual = await vi.importActual<typeof import('@/shared/native')>('@/shared/native')
  return {
    ...actual,
    isNativeApp: () => isNativeApp(),
    isNativeUi: () => isNativeUi(),
    isRevenueCatConfiguredInEnv: () => false,
    purchaseDefaultRevenueCatPackage: vi.fn(),
    restoreRevenueCatPurchases: vi.fn(),
  }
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

vi.mock('@/entities/physiotherapist/api/physiotherapist-api', () => ({
  getPhysiotherapistByProfileId: (...args: unknown[]) => getPhysiotherapistByProfileId(...args),
}))

vi.mock('@/entities/physiotherapist/api/saas-checkout-api', () => ({
  startSaasCheckout: vi.fn(),
  startSaasBillingPortal: vi.fn(),
}))

function renderPage() {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  })
  return render(
    <QueryClientProvider client={client}>
      <MemoryRouter>
        <PhysioSubscriptionPage />
      </MemoryRouter>
    </QueryClientProvider>,
  )
}

describe('PhysioSubscriptionPage', () => {
  beforeEach(() => {
    isNativeApp.mockReturnValue(false)
    isNativeUi.mockReturnValue(false)
    getPhysiotherapistByProfileId.mockReset()
  })

  it('asks to reactivate only when the plan is inactive', async () => {
    getPhysiotherapistByProfileId.mockResolvedValue({
      subscription_status: 'inactive',
      trial_ends_at: null,
      billing_provider: null,
    })
    renderPage()
    expect(await screen.findByText(pt.saas.pageDescription)).toBeInTheDocument()
  })

  it('does not say Reative o plano when the plan is active', async () => {
    getPhysiotherapistByProfileId.mockResolvedValue({
      subscription_status: 'active',
      trial_ends_at: null,
      billing_provider: 'stripe',
      stripe_customer_id: 'cus_1',
    })
    renderPage()
    expect(await screen.findByText(pt.saas.alreadyActive)).toBeInTheDocument()
    expect(
      screen.getByText('Agenda, pacientes, prontuário e ferramentas estão disponíveis.'),
    ).toBeInTheDocument()
    expect(screen.queryByText(pt.saas.pageDescription)).not.toBeInTheDocument()
    expect(screen.queryByText(/Reative o plano/)).not.toBeInTheDocument()
  })

  it('uses trial copy while the free trial is running', async () => {
    getPhysiotherapistByProfileId.mockResolvedValue({
      subscription_status: 'trialing',
      trial_ends_at: new Date(Date.now() + 5 * 86_400_000).toISOString(),
      billing_provider: 'stripe',
    })
    renderPage()
    expect(await screen.findByText(pt.saas.alreadyTrialing)).toBeInTheDocument()
    expect(
      screen.getByText(
        'O teste grátis está em andamento. Agenda, pacientes, prontuário e ferramentas estão disponíveis.',
      ),
    ).toBeInTheDocument()
    expect(screen.queryByText(/Reative o plano/)).not.toBeInTheDocument()
  })

  it('shows a web load error with retry', async () => {
    getPhysiotherapistByProfileId.mockRejectedValueOnce(new Error('network'))
    getPhysiotherapistByProfileId.mockResolvedValue({
      subscription_status: 'inactive',
      trial_ends_at: null,
      billing_provider: null,
    })
    const user = userEvent.setup()
    renderPage()
    expect(await screen.findByText('Não foi possível carregar a assinatura')).toBeInTheDocument()
    expect(screen.queryByText(pt.saas.pageDescription)).not.toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: pt.common.retry }))
    await waitFor(() => {
      expect(screen.getByText(pt.saas.pageDescription)).toBeInTheDocument()
    })
  })
})
