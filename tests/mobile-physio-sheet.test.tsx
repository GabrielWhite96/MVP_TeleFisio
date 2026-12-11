import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { describe, expect, it, vi } from 'vitest'
import { MobileSheet } from '@/widgets/layout/mobile-physio/mobile-sheet'
import { MobilePhysioTopBar } from '@/widgets/layout/mobile-physio/mobile-physio-top-bar'

describe('MobileSheet', () => {
  it('calls onClose when backdrop is activated', async () => {
    const user = userEvent.setup()
    const onClose = vi.fn()
    render(
      <MobileSheet open title="Conta" onClose={onClose}>
        <p>conteúdo</p>
      </MobileSheet>
    )
    // Backdrop is the first "Fechar" control; header X is the second.
    const [backdrop] = screen.getAllByLabelText(/fechar|close/i)
    await user.click(backdrop)
    expect(onClose).toHaveBeenCalled()
  })

  it('renders title and children when open', () => {
    render(
      <MobileSheet open title="Mais" subtitle="Dra. Teste" onClose={vi.fn()} disableRefraction>
        <p>lista mais</p>
      </MobileSheet>
    )
    expect(screen.getByRole('dialog', { name: /mais/i })).toBeInTheDocument()
    expect(screen.getByText('lista mais')).toBeInTheDocument()
    expect(screen.getByText('Dra. Teste')).toBeInTheDocument()
  })

  it('uses floating liquid-glass panel (solto)', () => {
    render(
      <MobileSheet open title="Mais" onClose={vi.fn()} disableRefraction>
        <p>lista</p>
      </MobileSheet>
    )
    const dialog = screen.getByRole('dialog', { name: /mais/i })
    expect(dialog.className).toContain('mp-liquid-glass')
    expect(dialog.className).toContain('mp-liquid-glass--regular')
    expect(dialog.className).toContain('left-[var(--mp-sheet-inset)]')
    expect(dialog.className).toContain('rounded-[var(--mp-sheet-radius)]')
  })
})

describe('MobilePhysioTopBar', () => {
  it('shows BrandMark when title is absent and wires actions', async () => {
    const user = userEvent.setup()
    const onOpenMais = vi.fn()
    const onBack = vi.fn()
    render(
      <MemoryRouter>
        <MobilePhysioTopBar
          notificationsHref="/physio/notificacoes"
          unreadCount={2}
          onOpenMais={onOpenMais}
          showBack
          onBack={onBack}
        />
      </MemoryRouter>
    )
    expect(screen.getByRole('banner')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: /notifica/i })).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: /voltar|back/i }))
    expect(onBack).toHaveBeenCalled()
    await user.click(screen.getByRole('button', { name: /mais|conta/i }))
    expect(onOpenMais).toHaveBeenCalled()
  })
})
