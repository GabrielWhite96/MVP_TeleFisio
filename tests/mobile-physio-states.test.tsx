import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import {
  MobileEmptyState,
  MobileErrorState,
  MobileFirstPaintLoader,
} from '@/widgets/layout/mobile-physio/mobile-states'

describe('MobileEmptyState', () => {
  it('renders short PT-BR title', () => {
    render(<MobileEmptyState title="Nenhuma consulta hoje" description="Que tal agendar a próxima?" />)
    expect(screen.getByText('Nenhuma consulta hoje')).toBeInTheDocument()
    expect(screen.getByText('Que tal agendar a próxima?')).toBeInTheDocument()
  })

  it('renders optional action', () => {
    render(<MobileEmptyState title="Sem pacientes" action={<button type="button">Adicionar</button>} />)
    expect(screen.getByRole('button', { name: 'Adicionar' })).toBeInTheDocument()
  })
})

describe('MobileErrorState', () => {
  it('renders short PT-BR message and retry', async () => {
    const user = userEvent.setup()
    const onRetry = vi.fn()
    render(<MobileErrorState message="Não foi possível carregar" onRetry={onRetry} />)
    expect(screen.getByText('Não foi possível carregar')).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: /tentar novamente/i }))
    expect(onRetry).toHaveBeenCalledTimes(1)
  })
})

describe('MobileFirstPaintLoader', () => {
  it('exposes an accessible loading status', () => {
    render(<MobileFirstPaintLoader label="Carregando" />)
    expect(screen.getByRole('status', { name: /carregando/i })).toBeInTheDocument()
  })
})
