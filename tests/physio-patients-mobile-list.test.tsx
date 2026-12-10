import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { describe, expect, it } from 'vitest'
import type { PhysioPatient } from '@/entities/patient/api/patient-api'
import { PhysioPatientsMobileList } from '@/features/physio-mobile-patients/ui/physio-patients-mobile-list'
import { ROUTES } from '@/shared/config/routes'

const fixture: PhysioPatient = {
  id: 'pat-1',
  profile_id: null,
  physiotherapist_id: 'physio-1',
  full_name: 'Maria Oliveira',
  email: 'maria@example.com',
  phone: '11999990000',
  date_of_birth: null,
  identity_document: null,
  address_line1: null,
  address_line2: null,
  city: 'São Paulo',
  province: 'SP',
  postal_code: null,
  clinical_status: 'in_treatment',
  account_status: 'active',
  created_at: '2024-01-01T00:00:00Z',
  updated_at: '2024-01-01T00:00:00Z',
  profiles: null,
}

describe('PhysioPatientsMobileList', () => {
  it('renders patient name from props', () => {
    render(
      <MemoryRouter>
        <PhysioPatientsMobileList patients={[fixture]} practiceOpen />
      </MemoryRouter>,
    )

    expect(screen.getByText('Maria Oliveira')).toBeInTheDocument()
    const row = screen.getByRole('link', { name: /maria oliveira/i })
    expect(row).toHaveAttribute('href', ROUTES.physio.patient('pat-1'))
  })
})