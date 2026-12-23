import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { fireEvent, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { CLINICAL_TOOLS } from '@/features/clinical-tools/model/catalog'
import { readFavorites } from '@/features/clinical-tools/model/storage'
import { NativeToolsPage } from '@/features/clinical-tools/ui/native-tools-page'
import { PhysioToolDetailPage } from '@/features/clinical-tools/ui/tool-detail-page'
import { PhysioToolsPage } from '@/features/clinical-tools/ui/tools-page'

vi.mock('@/features/auth/hooks/use-auth', () => ({
  useAuth: () => ({
    session: { user: { id: 'user-1' } },
    user: { id: 'user-1' },
    profile: { id: 'profile-1', role: 'physiotherapist', full_name: 'Dra. Teste' },
    isLoading: false,
    isAuthenticated: true,
  }),
}))

vi.mock('@/features/notifications/hooks/use-realtime-notifications', () => ({
  useRealtimeNotifications: () => undefined,
}))

vi.mock('@/entities/physiotherapist/api/physiotherapist-api', () => ({
  getPhysiotherapistByProfileId: vi.fn(async () => ({
    id: 'phy-1',
    subscription_status: 'active',
    trial_ends_at: null,
  })),
}))

function renderLibrary(library = <PhysioToolsPage />) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  return render(
    <QueryClientProvider client={client}>
      <MemoryRouter initialEntries={['/physio/ferramentas']}>
        <Routes>
          <Route path="/physio/ferramentas" element={library} />
          <Route path="/physio/ferramentas/:slug" element={<PhysioToolDetailPage />} />
        </Routes>
      </MemoryRouter>
    </QueryClientProvider>,
  )
}

describe('clinical tools screens', () => {
  beforeEach(() => {
    localStorage.clear()
  })

  it('shows every tool at once, grouped by what it is for', () => {
    renderLibrary()
    expect(screen.getByRole('heading', { name: 'Biblioteca de ferramentas' })).toBeInTheDocument()
    for (const group of ['Testes e medidas', 'Escalas e questionários', 'Calculadoras', 'Tratamento e condutas', 'Modelos e roteiros']) {
      expect(screen.getByRole('region', { name: group })).toBeInTheDocument()
    }
    expect(screen.getAllByRole('link')).toHaveLength(CLINICAL_TOOLS.length)
    expect(within(screen.getByRole('region', { name: 'Calculadoras' })).getByRole('link', { name: /Índice de massa corporal/ })).toBeInTheDocument()
  })

  it('filters by the patient case and drops the filter when a search starts', async () => {
    const user = userEvent.setup()
    renderLibrary()

    await user.click(screen.getByRole('button', { name: 'Equilíbrio e quedas' }))
    expect(screen.getByRole('button', { name: 'Equilíbrio e quedas' })).toHaveAttribute('aria-pressed', 'true')
    expect(screen.getByRole('link', { name: /Timed Up and Go/ })).toBeInTheDocument()
    expect(screen.queryByRole('link', { name: /DASH/ })).not.toBeInTheDocument()

    await user.type(screen.getByLabelText('Buscar'), 'ombro')
    expect(screen.getByRole('button', { name: 'Equilíbrio e quedas' })).toHaveAttribute('aria-pressed', 'false')
    expect(screen.getByRole('link', { name: /DASH/ })).toBeInTheDocument()

    await user.clear(screen.getByLabelText('Buscar'))
    await user.type(screen.getByLabelText('Buscar'), 'xyz')
    expect(screen.getByText('Nada encontrado para “xyz”')).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Ver todas' }))
    expect(screen.getByRole('region', { name: 'Calculadoras' })).toBeInTheDocument()
    expect(screen.getByLabelText('Buscar')).toHaveValue('')
  })

  it('opens the best match with Enter and returns to the same results', async () => {
    const user = userEvent.setup()
    renderLibrary()

    await user.keyboard('/')
    expect(screen.getByLabelText('Buscar')).toHaveFocus()
    await user.keyboard('oswestry{Enter}')
    expect(screen.getByText(/protegido por direitos autorais/i)).toBeInTheDocument()
    expect(screen.queryByText(/Section 1/)).not.toBeInTheDocument()

    await user.click(screen.getByRole('link', { name: 'Voltar à biblioteca' }))
    expect(screen.getByLabelText('Buscar')).toHaveValue('oswestry')
    expect(screen.getByRole('link', { name: /Oswestry Disability Index/ })).toBeInTheDocument()
  })

  it('calculates and keeps favorites and recent tools as shortcuts', async () => {
    const user = userEvent.setup()
    renderLibrary()
    expect(screen.queryByRole('navigation', { name: 'Favoritos e recentes' })).not.toBeInTheDocument()

    await user.click(screen.getByRole('link', { name: /Índice de massa corporal/ }))
    await user.type(screen.getByLabelText('Peso (kg)'), '10')
    await user.type(screen.getByLabelText('Altura (cm)'), '170')
    await user.click(screen.getByRole('button', { name: 'Calcular' }))
    expect(screen.getByRole('alert')).toHaveTextContent('mínimo aceito neste campo é 20')

    await user.click(screen.getByRole('button', { name: 'Limpar' }))
    await user.type(screen.getByLabelText('Peso (kg)'), '70')
    await user.type(screen.getByLabelText('Altura (cm)'), '170')
    await user.click(screen.getByRole('button', { name: 'Calcular' }))
    expect(screen.getByText('24,2 kg/m²')).toBeInTheDocument()
    expect(screen.getByText('Adequado')).toBeInTheDocument()

    await user.click(screen.getByRole('link', { name: 'Voltar à biblioteca' }))
    const shortcuts = screen.getByRole('navigation', { name: 'Favoritos e recentes' })
    expect(within(shortcuts).getByRole('link', { name: 'Recente: Índice de massa corporal' })).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Favoritar DASH' }))
    expect(within(shortcuts).getAllByRole('link').map((link) => link.textContent)).toEqual([
      'Favorito: DASH',
      'Recente: Índice de massa corporal',
    ])
  })
})

describe('tools screen of the native apps', () => {
  beforeEach(() => {
    localStorage.clear()
  })

  const swipeLeft = (element: HTMLElement, distance: number) => {
    // jsdom has no PointerEvent, so a mouse event carries the touch fields.
    const touch = (type: string, clientX: number) => {
      const event = new MouseEvent(type, { bubbles: true, cancelable: true, clientX, clientY: 100 })
      fireEvent(element, Object.assign(event, { pointerId: 1, pointerType: 'touch', isPrimary: true }))
    }
    touch('pointerdown', 300)
    touch('pointermove', 300 - distance / 2)
    touch('pointermove', 300 - distance)
    touch('pointerup', 300 - distance)
    fireEvent.click(element)
  }

  it('shows the same groups and filters by the patient case', async () => {
    const user = userEvent.setup()
    renderLibrary(<NativeToolsPage />)
    expect(screen.getAllByRole('link')).toHaveLength(CLINICAL_TOOLS.length)

    await user.click(screen.getByRole('button', { name: 'Equilíbrio e quedas' }))
    expect(screen.getByRole('status')).toHaveTextContent('Equilíbrio e quedas')
    expect(screen.getAllByRole('link')).toHaveLength(4)
  })

  it('turns into a search with recent tools and leaves it with cancel', async () => {
    const user = userEvent.setup()
    localStorage.setItem('telefisio.tools.recent', '["dash"]')
    renderLibrary(<NativeToolsPage />)

    await user.click(screen.getByLabelText('Buscar'))
    expect(screen.queryByRole('group', { name: 'Filtrar pelo caso do paciente' })).not.toBeInTheDocument()
    expect(screen.getAllByRole('link')).toHaveLength(1)

    await user.type(screen.getByLabelText('Buscar'), 'dor joelho')
    expect(screen.getByRole('link', { name: /WOMAC/ })).toBeInTheDocument()
    await user.clear(screen.getByLabelText('Buscar'))
    await user.type(screen.getByLabelText('Buscar'), 'xyz')

    expect(screen.getByRole('status')).toHaveTextContent('Nada encontrado para “xyz”')

    await user.click(screen.getByRole('button', { name: 'Cancelar' }))
    expect(screen.getByLabelText('Buscar')).toHaveValue('')
    expect(screen.getByRole('region', { name: 'Calculadoras' })).toBeInTheDocument()
  })

  it('adds a favorite with a long swipe, without opening the tool', () => {
    renderLibrary(<NativeToolsPage />)
    const dash = () => within(screen.getByRole('region', { name: 'Escalas e questionários' })).getByRole('link', { name: /DASH/ })

    swipeLeft(dash(), 40)
    expect(readFavorites()).toEqual([])
    swipeLeft(dash(), 90)
    expect(readFavorites()).toEqual(['dash'])
    expect(dash()).toHaveAccessibleName(/Favorito/)
    expect(screen.getByRole('navigation', { name: 'Favoritos e recentes' })).toBeInTheDocument()

    swipeLeft(dash(), 90)
    expect(readFavorites()).toEqual([])
  })
})
