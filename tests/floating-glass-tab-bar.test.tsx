import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { FloatingGlassTabBar } from '@/widgets/layout/mobile-physio/floating-glass-tab-bar'
import { physioPrimaryTabs } from '@/widgets/layout/mobile-physio/nav-config'

describe('FloatingGlassTabBar', () => {
  afterEach(() => {
    vi.unstubAllGlobals()
  })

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

  it('keeps liquid-glass material and omits press-scale under reduced motion', () => {
    vi.stubGlobal('matchMedia', (query: string) => ({
      matches: query.includes('prefers-reduced-motion'),
      media: query,
      onchange: null,
      addListener: () => undefined,
      removeListener: () => undefined,
      addEventListener: () => undefined,
      removeEventListener: () => undefined,
      dispatchEvent: () => false,
    }))

    render(
      <MemoryRouter>
        <FloatingGlassTabBar
          items={physioPrimaryTabs}
          isActive={(href) => href.includes('dashboard')}
          onAction={vi.fn()}
          disableRefraction
        />
      </MemoryRouter>
    )

    const nav = screen.getByRole('navigation', { name: /navegação principal/i })
    expect(nav.className).toContain('mp-floating-tab-bar')
    expect(nav.className).toContain('mp-liquid-glass')
    expect(nav.className).toContain('mp-liquid-glass--milky')
    expect(nav.className).toContain('rounded-[var(--mp-radius-bar)]')
    expect(nav.className).toContain('bottom-[var(--mp-tab-bottom)]')
    expect(screen.getByRole('button', { name: /mais/i }).className).not.toContain(
      'active:scale-[0.97]'
    )
  })
})
