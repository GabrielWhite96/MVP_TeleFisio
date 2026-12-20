import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { InactivePracticeHub } from '@/features/billing/ui/inactive-practice-hub'
import { pt } from '@/shared/config/i18n/pt'
import { ROUTES } from '@/shared/config/routes'

const isNativeApp = vi.fn(() => false)
const isNativeUi = vi.fn(() => false)
const startSaasCheckout = vi.fn(async () => undefined)

vi.mock('@/shared/native', async () => {
  const actual = await vi.importActual<typeof import('@/shared/native')>('@/shared/native')
  return {
    ...actual,
    isNativeApp: () => isNativeApp(),
    isNativeUi: () => isNativeUi(),
  }
})

vi.mock('@/entities/physiotherapist/api/saas-checkout-api', () => ({
  startSaasCheckout: () => startSaasCheckout(),
}))

function renderHub() {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  })
  return render(
    <QueryClientProvider client={client}>
      <MemoryRouter>
        <InactivePracticeHub />
      </MemoryRouter>
    </QueryClientProvider>,
  )
}

describe('InactivePracticeHub', () => {
  beforeEach(() => {
    isNativeApp.mockReturnValue(false)
    isNativeUi.mockReturnValue(false)
    startSaasCheckout.mockClear()
  })

  it('shows a visible page title on the inactive hub', () => {
    renderHub()
    const title = screen.getByRole('heading', { level: 1, name: pt.physio.dashboard })
    expect(title).toBeInTheDocument()
  })

  it('keeps the inactive title visible in native chrome', () => {
    isNativeUi.mockReturnValue(true)
    renderHub()
    const title = screen.getByRole('heading', { level: 1, name: pt.physio.dashboard })
    expect(title).toHaveClass('app-keep-title')
  })

  it('starts Stripe checkout on web', async () => {
    const user = userEvent.setup()
    renderHub()
    await user.click(screen.getByRole('button', { name: pt.saas.hubCta }))
    expect(startSaasCheckout).toHaveBeenCalledTimes(1)
  })

  it('keeps Stripe checkout in browser preview, which is not a store app', async () => {
    isNativeUi.mockReturnValue(true)
    const user = userEvent.setup()
    renderHub()
    await user.click(screen.getByRole('button', { name: pt.saas.hubCta }))
    expect(startSaasCheckout).toHaveBeenCalledTimes(1)
    expect(screen.queryByRole('link', { name: pt.saas.hubCta })).not.toBeInTheDocument()
  })

  it('sends native reactivation to the subscription screen and never calls Stripe', async () => {
    isNativeApp.mockReturnValue(true)
    isNativeUi.mockReturnValue(true)
    const user = userEvent.setup()
    renderHub()
    const cta = screen.getByRole('link', { name: pt.saas.hubCta })
    expect(cta).toHaveAttribute('href', ROUTES.physio.subscription)
    await user.click(cta)
    expect(startSaasCheckout).not.toHaveBeenCalled()
  })
})
