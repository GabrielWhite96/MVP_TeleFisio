import { describe, expect, it, vi, beforeEach } from 'vitest'
import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { MemoryRouter } from 'react-router-dom'
import { AppointmentSession } from '@/features/appointment-session/ui/appointment-session'

const isNativeUi = vi.fn(() => false)

const { cancelAppointmentWithReason } = vi.hoisted(() => ({
  cancelAppointmentWithReason: vi.fn(async () => ({})),
}))

vi.mock('@/shared/native', async () => {
  const actual = await vi.importActual<typeof import('@/shared/native')>('@/shared/native')
  return { ...actual, isNativeUi: () => isNativeUi(), isNativeApp: () => false }
})

vi.mock('@/entities/telehealth/api/telehealth-api', () => ({
  getTelehealthSession: vi.fn(async () => null),
}))

vi.mock('@/entities/appointment/api/appointment-api', async () => {
  const actual = await vi.importActual<typeof import('@/entities/appointment/api/appointment-api')>(
    '@/entities/appointment/api/appointment-api'
  )
  return {
    ...actual,
    cancelAppointmentWithReason,
    updateAppointmentStatus: vi.fn(async () => ({})),
  }
})

vi.mock('@/shared/providers', () => ({
  videoProvider: {
    joinRoom: vi.fn(async () => ({ provider: 'mock', roomUrl: null })),
    leaveRoom: vi.fn(async () => undefined),
    setAudioEnabled: vi.fn(),
    setVideoEnabled: vi.fn(),
  },
}))

const baseAppointment = {
  id: 'appt-1',
  patient_id: 'p1',
  modality: 'home_visit' as const,
  status: 'scheduled' as const,
  scheduled_at: '2026-06-01T14:00:00.000Z',
  home_address: 'Rua A, 1',
  notes: null,
  patient: { profiles: { full_name: 'Ana Silva' } },
  physiotherapist: { profiles: { full_name: 'Dra. Teste' } },
}

const telehealthAppointment = {
  ...baseAppointment,
  modality: 'telehealth' as const,
  home_address: null,
}

function renderSession(
  role: 'patient' | 'physiotherapist',
  appointment: typeof baseAppointment | typeof telehealthAppointment = baseAppointment
) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  return render(
    <QueryClientProvider client={client}>
      <MemoryRouter>
        <AppointmentSession appointment={appointment} role={role} />
      </MemoryRouter>
    </QueryClientProvider>
  )
}

describe('AppointmentSession physio mobile workspace', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    isNativeUi.mockReturnValue(false)
  })

  it('uses desktop page title on web', () => {
    isNativeUi.mockReturnValue(false)
    renderSession('physiotherapist')
    expect(screen.getByRole('heading', { level: 1, name: 'Consulta' })).toBeInTheDocument()
    expect(document.querySelector('.mp-appointment-session')).toBeNull()
  })

  it('uses dense native workspace without duplicate page title for physio', () => {
    isNativeUi.mockReturnValue(true)
    renderSession('physiotherapist')
    expect(document.querySelector('.mp-appointment-session')).toBeTruthy()
    expect(screen.queryByRole('heading', { level: 1, name: 'Consulta' })).not.toBeInTheDocument()
    expect(screen.getByText('Ana Silva')).toBeInTheDocument()
  })

  it('keeps patient native session with standard heading', () => {
    isNativeUi.mockReturnValue(true)
    renderSession('patient')
    expect(screen.getByRole('heading', { level: 1, name: 'Consulta' })).toBeInTheDocument()
    expect(document.querySelector('.mp-appointment-session')).toBeNull()
  })
})

describe('AppointmentSession telehealth and cancel', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    isNativeUi.mockReturnValue(false)
  })

  it('shows a clinical room message for the physiotherapist without developer copy', async () => {
    renderSession('physiotherapist', telehealthAppointment)

    expect(await screen.findByText('A sala de vídeo ainda não está disponível.')).toBeInTheDocument()
    expect(screen.queryByText(/DAILY_API_KEY/)).not.toBeInTheDocument()
    expect(screen.queryByText(/Mock/)).not.toBeInTheDocument()
    expect(screen.queryByText(/· Daily/)).not.toBeInTheDocument()
  })

  it('names media controls on the web session', async () => {
    renderSession('physiotherapist', telehealthAppointment)

    expect(await screen.findByRole('button', { name: 'Desligar microfone' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Desligar câmera' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Encerrar chamada' })).toBeInTheDocument()
  })

  it('lets the physiotherapist cancel with a reason on web', async () => {
    const user = userEvent.setup()
    renderSession('physiotherapist', telehealthAppointment)

    await user.click(screen.getByRole('button', { name: 'Cancelar consulta' }))
    const dialog = await screen.findByRole('dialog')
    await user.type(within(dialog).getByLabelText('Motivo do cancelamento'), 'Paciente pediu remarcação')
    await user.click(within(dialog).getByRole('button', { name: 'Confirmar cancelamento' }))

    await waitFor(() => {
      expect(cancelAppointmentWithReason).toHaveBeenCalledWith('appt-1', 'Paciente pediu remarcação')
    })
  })

  it('lets the physiotherapist cancel with a reason on the native session', async () => {
    const user = userEvent.setup()
    isNativeUi.mockReturnValue(true)
    renderSession('physiotherapist', telehealthAppointment)

    expect(await screen.findByText('A sala de vídeo ainda não está disponível.')).toBeInTheDocument()
    expect(screen.queryByText(/DAILY_API_KEY/)).not.toBeInTheDocument()
    expect(screen.queryByText(/Mock/)).not.toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Desligar microfone' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Desligar câmera' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Encerrar chamada' })).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Cancelar consulta' }))
    const dialog = await screen.findByRole('dialog')
    await user.type(within(dialog).getByLabelText('Motivo do cancelamento'), 'Agenda clínica mudou')
    await user.click(within(dialog).getByRole('button', { name: 'Confirmar cancelamento' }))

    await waitFor(() => {
      expect(cancelAppointmentWithReason).toHaveBeenCalledWith('appt-1', 'Agenda clínica mudou')
    })
  })

  it('opens native reschedule as a sheet', async () => {
    const user = userEvent.setup()
    isNativeUi.mockReturnValue(true)
    renderSession('physiotherapist', telehealthAppointment)

    await user.click(await screen.findByRole('button', { name: 'Reagendar' }))
    const dialog = await screen.findByRole('dialog', { name: 'Reagendar consulta' })
    expect(within(dialog).getByLabelText('Nova data')).toBeInTheDocument()
    expect(within(dialog).getByLabelText('Novo horário')).toBeInTheDocument()
  })

  it('keeps patient cancel on the session', async () => {
    const user = userEvent.setup()
    renderSession('patient', telehealthAppointment)

    await user.click(screen.getByRole('button', { name: 'Cancelar consulta' }))
    const dialog = await screen.findByRole('dialog')
    await user.type(within(dialog).getByLabelText('Motivo do cancelamento'), 'Não poderei comparecer')
    await user.click(within(dialog).getByRole('button', { name: 'Confirmar cancelamento' }))

    await waitFor(() => {
      expect(cancelAppointmentWithReason).toHaveBeenCalledWith('appt-1', 'Não poderei comparecer')
    })
  })
})
