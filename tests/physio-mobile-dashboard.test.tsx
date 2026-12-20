import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { describe, expect, it } from 'vitest'
import { PhysioMobileDashboard } from '@/features/physio-mobile-dashboard/ui/physio-mobile-dashboard'

const nextAppointment = {
  id: 'appt-1',
  modality: 'telehealth',
  status: 'scheduled',
  scheduled_at: '2030-06-15T14:30:00.000Z',
  patient: { full_name: 'Ana Souza' },
}

describe('PhysioMobileDashboard', () => {
  it('renders next-appointment region from fixture props', () => {
    render(
      <MemoryRouter>
        <PhysioMobileDashboard
          nextAppointment={nextAppointment}
          atRisk={[]}
          awaitingPatients={[]}
          unreadReminders={[]}
          onboarding={null}
        />
      </MemoryRouter>
    )

    expect(screen.getByRole('region', { name: /próxima consulta/i })).toBeInTheDocument()
    expect(screen.getByText('Ana Souza')).toBeInTheDocument()
  })

  it('shows empty next-appointment copy when none is scheduled', () => {
    render(
      <MemoryRouter>
        <PhysioMobileDashboard
          nextAppointment={null}
          atRisk={[]}
          awaitingPatients={[]}
          unreadReminders={[]}
          onboarding={null}
        />
      </MemoryRouter>
    )

    expect(screen.getByText(/nenhuma consulta/i)).toBeInTheDocument()
  })

  it('lists at-risk patients when provided', () => {
    render(
      <MemoryRouter>
        <PhysioMobileDashboard
          nextAppointment={null}
          atRisk={[
            {
              patientId: 'p1',
              patientName: 'Bruno Lima',
              reasons: ['high_pain'],
              painLevel: 8,
              adherenceScore: null,
            },
          ]}
          awaitingPatients={[]}
          unreadReminders={[]}
          onboarding={null}
        />
      </MemoryRouter>
    )

    expect(screen.getByText('Bruno Lima')).toBeInTheDocument()
    expect(screen.getByText(/dor alta/i)).toBeInTheDocument()
    expect(screen.getByRole('region', { name: /pendências/i })).toBeInTheDocument()
    expect(screen.queryByText(/pacientes em atenção/i)).not.toBeInTheDocument()
  })

  it('lists the rest of the day after the next appointment', () => {
    render(
      <MemoryRouter>
        <PhysioMobileDashboard
          nextAppointment={nextAppointment}
          restOfDay={[
            {
              id: 'appt-2',
              modality: 'home_visit',
              status: 'confirmed',
              scheduled_at: '2030-06-15T18:00:00.000Z',
              patient: { full_name: 'Carla Dias' },
            },
          ]}
          atRisk={[]}
          awaitingPatients={[]}
          unreadReminders={[]}
          onboarding={null}
        />
      </MemoryRouter>
    )

    expect(screen.getByRole('list', { name: /restante do dia/i })).toBeInTheDocument()
    expect(screen.getByText('Carla Dias')).toBeInTheDocument()
  })
})
