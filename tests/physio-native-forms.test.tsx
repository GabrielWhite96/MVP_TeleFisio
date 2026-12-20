import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { MemoryRouter } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { CreatePatientForm } from '@/features/patients/ui/create-patient-form'
import { PhysioCreateAppointmentForm } from '@/features/appointments/ui/physio-create-appointment-form'

const nativeState = vi.hoisted(() => ({ native: true }))

vi.mock('@/shared/native', async () => {
  const actual = await vi.importActual<typeof import('@/shared/native')>('@/shared/native')
  return { ...actual, isNativeUi: () => nativeState.native, isNativeApp: () => nativeState.native }
})

vi.mock('@/features/auth/hooks/use-auth', () => ({
  useAuth: () => ({ user: { id: 'u1' }, profile: { id: 'u1' }, isAuthenticated: true }),
}))

const getPhysioOwnedPatients = vi.fn()
const getAvailability = vi.fn()
const getBookedSlots = vi.fn()

vi.mock('@/entities/patient/api/patient-api', () => ({
  getPhysioOwnedPatients: (...args: unknown[]) => getPhysioOwnedPatients(...args),
  createPatientForPhysio: vi.fn(),
}))
vi.mock('@/entities/patient/api/patient-invite-api', () => ({ createPatientInvite: vi.fn() }))
vi.mock('@/entities/notification/api/invite-email-api', () => ({ sendInviteEmail: vi.fn() }))
vi.mock('@/entities/physiotherapist/api/physiotherapist-api', () => ({
  getAvailability: (...args: unknown[]) => getAvailability(...args),
}))
vi.mock('@/entities/appointment/api/appointment-api', () => ({
  createAppointment: vi.fn(),
  getBookedSlots: (...args: unknown[]) => getBookedSlots(...args),
}))

function renderWithProviders(ui: React.ReactElement) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  return render(
    <QueryClientProvider client={client}>
      <MemoryRouter>{ui}</MemoryRouter>
    </QueryClientProvider>,
  )
}

beforeEach(() => {
  nativeState.native = true
  getPhysioOwnedPatients.mockReset()
  getAvailability.mockReset().mockResolvedValue([])
  getBookedSlots.mockReset().mockResolvedValue([])
})

describe('PhysioCreateAppointmentForm on native', () => {
  it('shows the native loader while patients load', () => {
    getPhysioOwnedPatients.mockReturnValue(new Promise(() => undefined))
    renderWithProviders(<PhysioCreateAppointmentForm physiotherapistId="p1" />)
    expect(screen.getByRole('status', { name: /carregando/i })).toBeInTheDocument()
  })

  it('shows an error with retry when patients fail to load', async () => {
    const user = userEvent.setup()
    getPhysioOwnedPatients.mockRejectedValueOnce(new Error('boom')).mockResolvedValueOnce([])
    renderWithProviders(<PhysioCreateAppointmentForm physiotherapistId="p1" />)
    expect(await screen.findByRole('alert')).toHaveTextContent('Não foi possível carregar seus pacientes.')
    await user.click(screen.getByRole('button', { name: /tentar novamente/i }))
    await waitFor(() => expect(getPhysioOwnedPatients).toHaveBeenCalledTimes(2))
  })

  it('shows an empty state that points to the new patient form', async () => {
    getPhysioOwnedPatients.mockResolvedValue([])
    renderWithProviders(<PhysioCreateAppointmentForm physiotherapistId="p1" />)
    expect(await screen.findByText('Cadastre um paciente primeiro')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Cadastrar paciente' })).toHaveAttribute('href', '/physio/patients/new')
  })

  it('renders 44 pt slot chips in a grid with pressed state and a wide CTA', async () => {
    const user = userEvent.setup()
    getPhysioOwnedPatients.mockResolvedValue([{ id: 'a', full_name: 'Maria Aparecida de Nazaré Albuquerque Cavalcanti' }])
    getAvailability.mockResolvedValue([
      { day_of_week: 1, modality: 'telehealth', start_time: '09:00', end_time: '12:00' },
    ])
    renderWithProviders(
      <PhysioCreateAppointmentForm
        physiotherapistId="p1"
        preselectedPatientId="a"
        preselectedDate="2026-10-19"
      />,
    )
    const chip = await screen.findByRole('button', { name: '09:00' })
    expect(chip.className).toContain('min-h-11')
    expect(chip.parentElement?.className).toContain('grid-cols-4')
    expect(chip).toHaveAttribute('aria-pressed', 'false')
    await user.click(chip)
    expect(chip).toHaveAttribute('aria-pressed', 'true')

    const cta = screen.getByRole('button', { name: 'Agendar consulta' })
    expect(cta.className).toContain('w-full')
    expect(cta.className).toContain('h-12')
    expect(cta).toBeEnabled()
  })

  it('flags an availability failure next to the slots', async () => {
    getPhysioOwnedPatients.mockResolvedValue([{ id: 'a', full_name: 'Ana' }])
    getAvailability.mockRejectedValue(new Error('offline'))
    renderWithProviders(
      <PhysioCreateAppointmentForm physiotherapistId="p1" preselectedPatientId="a" preselectedDate="2026-10-19" />,
    )
    expect(await screen.findByText(/disponibilidade/i)).toBeInTheDocument()
  })
})

describe('CreatePatientForm on native', () => {
  it('uses a wide 44 pt CTA, labelled fields and mobile input hints', () => {
    renderWithProviders(<CreatePatientForm physiotherapistId="p1" />)
    const cta = screen.getByRole('button', { name: 'Cadastrar paciente' })
    expect(cta.className).toContain('w-full')
    expect(cta.className).toContain('h-12')
    expect(screen.getByLabelText('E-mail')).toHaveAttribute('inputmode', 'email')
    expect(screen.getByLabelText('Nome completo *')).toHaveAttribute('autocomplete', 'name')
    expect(screen.queryByRole('heading', { name: 'Novo paciente' })).toBeNull()
  })

  it('announces validation errors', async () => {
    const user = userEvent.setup()
    renderWithProviders(<CreatePatientForm physiotherapistId="p1" />)
    await user.click(screen.getByRole('button', { name: 'Cadastrar paciente' }))
    expect(await screen.findByRole('alert')).toHaveTextContent('Nome obrigatório')
  })
})

describe('CreatePatientForm on web', () => {
  it('keeps the titled card', () => {
    nativeState.native = false
    renderWithProviders(<CreatePatientForm physiotherapistId="p1" />)
    expect(screen.getByText('Novo paciente')).toBeInTheDocument()
  })
})
