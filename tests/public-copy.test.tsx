import { describe, expect, it, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import type { ReactNode } from 'react'
import { pt } from '@/shared/config/i18n/pt'
import { OG_IMAGE_ALT, SEO_DESCRIPTION, SEO_TITLE } from '@/shared/config/site'
import { CLINICAL_TOOLS } from '@/features/clinical-tools/model/catalog'
import { SubscribeForm } from '@/features/auth/ui/subscribe-form'
import { CaregiverSignupForm } from '@/features/auth/ui/caregiver-signup-form'
import { LoginPage, InviteAcceptPage } from '@/pages/auth/auth-pages'
import { PrivacyPolicyPage, TermsOfUsePage } from '@/pages/legal/legal-pages'

vi.mock('@/features/auth/ui/login-form', () => ({ LoginForm: () => null }))
vi.mock('@/features/auth/ui/invite-accept-form', () => ({ InviteAcceptForm: () => null }))

const DASHES = /[\u2013\u2014]/

function collectStrings(value: unknown, out: string[] = []): string[] {
  if (typeof value === 'string') out.push(value)
  else if (Array.isArray(value)) value.forEach((item) => collectStrings(item, out))
  else if (value && typeof value === 'object') Object.values(value).forEach((item) => collectStrings(item, out))
  return out
}

function renderAt(ui: ReactNode, path = '/') {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false }, mutations: { retry: false } } })
  return render(
    <QueryClientProvider client={client}>
      <MemoryRouter initialEntries={[path]}>{ui}</MemoryRouter>
    </QueryClientProvider>
  )
}

describe('public copy', () => {
  it('has no em or en dash in Portuguese strings or SEO metadata', () => {
    const offenders = [...collectStrings(pt), SEO_TITLE, SEO_DESCRIPTION, OG_IMAGE_ALT].filter((text) =>
      DASHES.test(text)
    )
    expect(offenders).toEqual([])
  })

  it('advertises the real number of clinical tool cards', () => {
    const advertised = Number(pt.landing.toolsCount.match(/\d+/)?.[0])
    expect(advertised).toBe(CLINICAL_TOOLS.length)
    expect(pt.seoPages.ferramentas.intro).toContain(`${CLINICAL_TOOLS.length} fichas`)
  })

  it('does not promise clinics, teams or in-office visits on the landing', () => {
    const landing = collectStrings(pt.landing).join(' ')
    expect(landing).not.toMatch(/equipe pequena|clínicas e consultórios|alternam consultório/i)
    expect(pt.seoPages.clinicas.sections.some((s) => s.body.includes('Não há contas de equipe'))).toBe(true)
  })

  it('tells demo visitors the trial is the way in', () => {
    renderAt(<SubscribeForm />, '/assinar?intent=demo')
    expect(screen.getByRole('heading', { name: pt.auth.subscribeDemoTitle })).toBeInTheDocument()
    expect(screen.getByText(pt.auth.subscribeDemoDescription)).toBeInTheDocument()
  })

  it('asks for name and e-mail on the regular subscribe page', () => {
    renderAt(<SubscribeForm />, '/assinar')
    expect(screen.getByRole('heading', { name: pt.auth.subscribeTitle })).toBeInTheDocument()
    expect(pt.auth.subscribeDescription).toMatch(/nome completo e e-mail/)
  })

  it('labels the caregiver signup button Criar conta', () => {
    renderAt(<CaregiverSignupForm />, '/auth/caregiver-signup')
    expect(screen.getByRole('button', { name: pt.auth.createAccount })).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: pt.auth.signup })).not.toBeInTheDocument()
  })

  it('speaks to the physiotherapist on login and to the patient on invite', () => {
    const login = renderAt(<LoginPage />, '/auth/login')
    expect(screen.getByRole('heading', { level: 1, name: pt.app.physioLoginHeadline })).toBeInTheDocument()
    expect(screen.getByText(pt.auth.webPatientHint)).toBeInTheDocument()
    login.unmount()

    renderAt(<InviteAcceptPage />, '/auth/invite/abc')
    expect(screen.getByRole('heading', { level: 1, name: pt.app.loginHeadline })).toBeInTheDocument()
  })

  it('keeps the legal review notice and current facts on legal pages', () => {
    const privacy = renderAt(<PrivacyPolicyPage />, '/privacidade')
    const privacyText = privacy.container.textContent ?? ''
    expect(privacyText).toContain(pt.legal.reviewNotice)
    expect(privacy.container.querySelector('.landing-root')).toBeTruthy()
    expect(privacyText).not.toMatch(/OneSignal|futuramente/)
    expect(privacyText).toContain('RevenueCat')
    expect(privacyText).not.toMatch(DASHES)
    privacy.unmount()

    const terms = renderAt(<TermsOfUsePage />, '/termos')
    const termsText = terms.container.textContent ?? ''
    expect(termsText).toContain('sujeito a revisão jurídica')
    expect(termsText).not.toMatch(/comunicação/)
    expect(termsText).not.toMatch(DASHES)
  })
})
