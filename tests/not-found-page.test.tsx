import { describe, expect, it, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { NotFoundPage } from '@/pages/home-page'
import { pt } from '@/shared/config/i18n/pt'

vi.mock('@/features/auth/hooks/use-auth', () => ({
  useAuth: () => ({
    isAuthenticated: false,
    profile: undefined,
    isLoading: false,
    user: null,
    session: null,
  }),
}))

describe('NotFoundPage', () => {
  it('shows the brand and a path back to the public home', () => {
    render(
      <MemoryRouter>
        <NotFoundPage />
      </MemoryRouter>
    )

    expect(screen.getByRole('heading', { name: pt.landing.notFoundTitle })).toBeInTheDocument()
    expect(screen.getByText(pt.landing.notFoundBody)).toBeInTheDocument()
    expect(screen.getByAltText(pt.landing.heroBrand)).toBeInTheDocument()
    expect(screen.getAllByRole('link', { name: pt.landing.notFoundHome }).length).toBeGreaterThan(0)
    expect(screen.queryByText(/[\u2013\u2014]/)).not.toBeInTheDocument()
  })
})
