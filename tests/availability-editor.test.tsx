import { render, screen, waitFor } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { AvailabilityEditor } from '@/features/scheduling/ui/availability-editor'

const getAvailability = vi.fn()

vi.mock('@/entities/physiotherapist/api/physiotherapist-api', () => ({
  getAvailability: (...args: unknown[]) => getAvailability(...args),
  setAvailability: vi.fn(),
}))

function renderEditor() {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  })
  return render(
    <QueryClientProvider client={client}>
      <AvailabilityEditor physiotherapistId="physio-1" />
    </QueryClientProvider>,
  )
}

describe('AvailabilityEditor', () => {
  beforeEach(() => {
    getAvailability.mockReset()
  })

  it('stays empty until a slot is saved', async () => {
    getAvailability.mockResolvedValue([])
    renderEditor()

    await waitFor(() => {
      expect(screen.getByText(/nenhum horário cadastrado/i)).toBeInTheDocument()
    })
    expect(screen.queryByDisplayValue('09:00')).not.toBeInTheDocument()
    expect(screen.queryByDisplayValue('17:00')).not.toBeInTheDocument()
  })

  it('shows retry when availability fails to load', async () => {
    getAvailability.mockRejectedValue(new Error('network'))
    renderEditor()

    expect(await screen.findByText(/não foi possível carregar a disponibilidade/i)).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /tentar novamente/i })).toBeInTheDocument()
    expect(screen.queryByText(/nenhum horário cadastrado/i)).not.toBeInTheDocument()
  })
})
