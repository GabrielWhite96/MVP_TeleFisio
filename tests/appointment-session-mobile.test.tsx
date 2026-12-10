import { describe, expect, it, vi, beforeEach } from 'vitest'
import { render, screen } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { MemoryRouter } from 'react-router-dom'
import { AppointmentSession } from '@/features/appointment-session/ui/appointment-session'

const isNativeUi = vi.fn(() => false)

vi.mock('@/shared/native', async () => {
  const actual = await vi.importActual<typeof import('@/shared/native')>('@/shared/native')
  return { ...actual, isNativeUi: () => isNativeUi(), isNativeApp: () => false }
})

vi.mock('@/entities/telehealth/api/telehealth-api', () => ({
  getTelehealthSession: vi.fn(async () => null),
}))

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

function renderSession(role: 'patient' | 'physiotherapist') {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  return render(
    <QueryClientProvider client={client}>
      <MemoryRouter>
        <AppointmentSession appointment={baseAppointment} role={role} />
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