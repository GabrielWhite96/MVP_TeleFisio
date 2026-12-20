import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { describe, expect, it, vi } from 'vitest'
import type { AppointmentWithRelations } from '@/entities/appointment/api/appointment-api'
import { PhysioAgendaMobile } from '@/features/physio-agenda/ui/physio-agenda-mobile'

vi.mock('@/entities/google-calendar/api/google-calendar-api', () => ({
  getGoogleCalendarConnection: vi.fn(async () => null),
  startGoogleCalendarOAuth: vi.fn(),
  disconnectGoogleCalendar: vi.fn(),
  backfillGoogleCalendar: vi.fn(),
}))

function renderAgenda(appointments: AppointmentWithRelations[]) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  return render(
    <QueryClientProvider client={client}>
      <MemoryRouter>
        <PhysioAgendaMobile appointments={appointments} physiotherapistId="physio-1" />
      </MemoryRouter>
    </QueryClientProvider>,
  )
}

const fixture: AppointmentWithRelations = {
  id: 'appt-1',
  patient_id: 'pat-1',
  physiotherapist_id: 'physio-1',
  modality: 'telehealth',
  status: 'scheduled',
  scheduled_at: new Date().toISOString(),
  duration_minutes: 60,
  home_address: null,
  notes: null,
  cancellation_reason: null,
  price_cents: null,
  patient: { id: 'pat-1', profile_id: 'prof-1', full_name: 'Ana Souza', city: null, province: null },
}

describe('PhysioAgendaMobile', () => {
  it('defaults to day view with day/list control and no week toggle', () => {
    renderAgenda([fixture])

    expect(screen.getByRole('tablist', { name: /visualização/i })).toBeInTheDocument()
    expect(screen.getByRole('tab', { name: /^dia$/i })).toHaveAttribute('aria-selected', 'true')
    expect(screen.getByRole('tab', { name: /^lista$/i })).toBeInTheDocument()
    expect(screen.queryByRole('tab', { name: /^semana$/i })).not.toBeInTheDocument()
    expect(screen.queryByRole('tab', { name: /^mês$/i })).not.toBeInTheDocument()
  })

  it('renders day appointments as a list, not a wide week grid', () => {
    renderAgenda([fixture])

    expect(screen.getByText('Ana Souza')).toBeInTheDocument()
    expect(screen.queryByTestId('agenda-week-grid')).not.toBeInTheDocument()
  })

  it('opens create sheet from FAB', async () => {
    const user = userEvent.setup()
    renderAgenda([])

    await user.click(screen.getByRole('button', { name: /nova consulta/i }))
    expect(screen.getByRole('dialog', { name: /nova consulta/i })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: /agendar para este dia/i })).toBeInTheDocument()
  })

  it('hides cancelled appointments by default', () => {
    const cancelled: AppointmentWithRelations = {
      ...fixture,
      id: 'appt-cancelled',
      status: 'cancelled',
      patient: { id: 'pat-2', profile_id: 'prof-2', full_name: 'Cancelado Silva', city: null, province: null },
    }
    renderAgenda([fixture, cancelled])

    expect(screen.getByText('Ana Souza')).toBeInTheDocument()
    expect(screen.queryByText('Cancelado Silva')).not.toBeInTheDocument()
  })

  it('shows cancelled appointments when the closed filter is on', async () => {
    const user = userEvent.setup()
    const cancelled: AppointmentWithRelations = {
      ...fixture,
      id: 'appt-cancelled',
      status: 'cancelled',
      patient: { id: 'pat-2', profile_id: 'prof-2', full_name: 'Cancelado Silva', city: null, province: null },
    }
    renderAgenda([fixture, cancelled])

    await user.click(screen.getByRole('button', { name: 'Canceladas e faltas' }))
    expect(screen.getByText('Cancelado Silva')).toBeInTheDocument()
    expect(screen.queryByText('Ana Souza')).not.toBeInTheDocument()
  })

  it('offers reschedule and cancel on the appointment sheet', async () => {
    const user = userEvent.setup()
    renderAgenda([fixture])

    await user.click(screen.getByRole('button', { name: /ana souza/i }))
    expect(screen.getByRole('button', { name: /reagendar/i })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /cancelar consulta/i })).toBeInTheDocument()
  })

  it('opens the Google Calendar sheet from the agenda', async () => {
    const user = userEvent.setup()
    renderAgenda([fixture])

    await user.click(screen.getByRole('button', { name: /conectar google agenda/i }))
    const dialog = screen.getByRole('dialog', { name: /google agenda/i })
    expect(dialog).toBeInTheDocument()
    expect(await within(dialog).findByRole('button', { name: /conectar google agenda/i })).toBeInTheDocument()
  })
})
