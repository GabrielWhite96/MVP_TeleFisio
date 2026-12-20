import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { PhysioProfilePage } from '@/pages/physio/physio-pages'

vi.mock('@/shared/native', async () => {
  const actual = await vi.importActual<typeof import('@/shared/native')>('@/shared/native')
  return { ...actual, isNativeUi: () => false, isNativeApp: () => false }
})

vi.mock('@/features/auth/hooks/use-auth', () => ({
  useAuth: () => ({
    user: { id: 'u1', email: 'fisio@example.com' },
    profile: { id: 'u1', role: 'physiotherapist', full_name: 'Dra. Teste' },
    isLoading: false,
    isAuthenticated: true,
    session: null,
  }),
}))

const getPhysiotherapistByProfileId = vi.fn()
const updatePhysiotherapist = vi.fn()
const updateProfile = vi.fn()
const updatePassword = vi.fn()
const getAvailability = vi.fn()

vi.mock('@/entities/physiotherapist/api/physiotherapist-api', () => ({
  getPhysiotherapistByProfileId: (...args: unknown[]) => getPhysiotherapistByProfileId(...args),
  updatePhysiotherapist: (...args: unknown[]) => updatePhysiotherapist(...args),
  getAvailability: (...args: unknown[]) => getAvailability(...args),
  setAvailability: vi.fn(),
}))

vi.mock('@/entities/patient/api/patient-api', () => ({
  getPhysioOwnedPatients: vi.fn(async () => []),
  getPatientById: vi.fn(),
  updateProfile: (...args: unknown[]) => updateProfile(...args),
}))

vi.mock('@/features/auth/api/auth-api', () => ({
  updateEmail: vi.fn(),
  updatePassword: (...args: unknown[]) => updatePassword(...args),
}))

function renderProfile() {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  })
  return render(
    <QueryClientProvider client={client}>
      <MemoryRouter>
        <PhysioProfilePage />
      </MemoryRouter>
    </QueryClientProvider>,
  )
}

describe('PhysioProfilePage account', () => {
  beforeEach(() => {
    getPhysiotherapistByProfileId.mockReset()
    updatePhysiotherapist.mockReset()
    updateProfile.mockReset()
    updatePassword.mockReset()
    getAvailability.mockReset()
    getPhysiotherapistByProfileId.mockResolvedValue({
      id: 'physio-1',
      license_number: '123',
      province: 'SP',
      experience_years: 4,
      bio: 'Atendo em casa',
      subscription_status: 'active',
      trial_ends_at: null,
    })
    getAvailability.mockResolvedValue([])
    updateProfile.mockResolvedValue({ id: 'u1', full_name: 'Dra. Teste' })
    updatePassword.mockResolvedValue(undefined)
    updatePhysiotherapist.mockResolvedValue({ id: 'physio-1' })
  })

  it('lets the physiotherapist edit name, email, and password with save feedback', async () => {
    const user = userEvent.setup()
    renderProfile()

    expect(await screen.findByLabelText(/nome completo/i)).toHaveValue('Dra. Teste')
    expect(screen.getByLabelText(/^e-mail$/i)).toHaveValue('fisio@example.com')
    expect(screen.getByLabelText(/^nova senha$/i)).toBeInTheDocument()

    await user.clear(screen.getByLabelText(/nome completo/i))
    await user.type(screen.getByLabelText(/nome completo/i), 'Dra. Nova')
    await user.click(screen.getAllByRole('button', { name: /^salvar$/i })[0])

    expect(await screen.findByText(/conta atualizada/i)).toBeInTheDocument()
    expect(updateProfile).toHaveBeenCalled()

    await user.type(screen.getByLabelText(/^nova senha$/i), 'abcdef')
    await user.type(screen.getByLabelText(/confirmar senha/i), 'abcdef')
    await user.click(screen.getByRole('button', { name: /salvar nova senha/i }))

    expect(await screen.findByText(/senha atualizada/i)).toBeInTheDocument()
    expect(updatePassword).toHaveBeenCalledWith('abcdef')
  })

  it('shows retry when the profile fails to load', async () => {
    getPhysiotherapistByProfileId.mockRejectedValue(new Error('network'))
    renderProfile()

    expect(await screen.findByText(/não foi possível carregar o perfil/i)).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /tentar novamente/i })).toBeInTheDocument()
  })
})
