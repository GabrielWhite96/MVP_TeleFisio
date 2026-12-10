import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { describe, expect, it, vi } from 'vitest'
import { FloatingGlassTabBar } from '@/widgets/layout/mobile-physio/floating-glass-tab-bar'
import { physioPrimaryTabs } from '@/widgets/layout/mobile-physio/nav-config'

describe('FloatingGlassTabBar', () => {
  it('renders four tabs and Mais action', () => {
    render(
      <MemoryRouter>
        <FloatingGlassTabBar
          items={physioPrimaryTabs}
          isActive={(href) => href.includes('dashboard')}
          onAction={vi.fn()}
        />
      </MemoryRouter>
    )
    expect(screen.getByRole('navigation', { name: /navegação principal/i })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /mais/i })).toBeInTheDocument()
  })
})
