import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { AvailabilityEditor } from '@/features/scheduling/ui/availability-editor'

const getAvailability = vi.fn()
const isNativeUi = vi.fn(() => false)

vi.mock('@/shared/native', async () => {
  const actual = await vi.importActual<typeof import('@/shared/native')>('@/shared/native')
  return { ...actual, isNativeUi: () => isNativeUi(), isNativeApp: () => false }
})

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
    isNativeUi.mockReturnValue(false)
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

  it('asks for confirmation before removing a native slot', async () => {
    const user = userEvent.setup()
    isNativeUi.mockReturnValue(true)
    getAvailability.mockResolvedValue([
      {
        day_of_week: 1,
        start_time: '09:00:00',
        end_time: '12:00:00',
        modality: 'telehealth',
      },
    ])
    renderEditor()

    expect(await screen.findByText('Segunda')).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: /remover horário de segunda/i }))
    expect(screen.getByRole('dialog', { name: /remover horário/i })).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: /^remover$/i }))
    expect(screen.queryByText('Segunda')).not.toBeInTheDocument()
  })
})
