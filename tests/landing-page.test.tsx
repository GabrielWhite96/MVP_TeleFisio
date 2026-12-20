import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { LandingPage } from '@/pages/landing/landing-page'
import { SAAS_PLAN } from '@/shared/config/saas-plan'
import { pt } from '@/shared/config/i18n/pt'

vi.mock('@/features/auth/hooks/use-auth', () => ({
  useAuth: () => ({
    isAuthenticated: false,
    profile: undefined,
    isLoading: false,
    user: null,
    session: null,
  }),
}))

describe('LandingPage', () => {
  beforeEach(() => {
    render(
      <MemoryRouter>
        <LandingPage />
      </MemoryRouter>
    )
  })

  it('renders brand, header auth actions and pricing', () => {
    expect(screen.getAllByAltText(pt.landing.heroBrand).length).toBeGreaterThan(0)
    expect(screen.getAllByRole('link', { name: pt.landing.login }).length).toBeGreaterThan(0)
    expect(screen.getAllByRole('link', { name: pt.landing.signup }).length).toBeGreaterThan(0)
    expect(screen.getAllByRole('link', { name: pt.landing.demoCtaTrial }).length).toBeGreaterThan(0)
    expect(screen.getByText(SAAS_PLAN.amountLabel)).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: pt.landing.pricingTitle })).toBeInTheDocument()
  })

  it('renders audience, feature, tools, benefits, origin and FAQ sections', () => {
    expect(screen.getByRole('heading', { name: pt.landing.audienceTitle })).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: pt.landing.featuresTitle })).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: pt.landing.toolsTitle })).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: pt.landing.benefitsTitle })).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: pt.landing.originTitle })).toBeInTheDocument()
    expect(screen.getByText(pt.landing.originBody)).toBeInTheDocument()
    expect(screen.getByText(pt.landing.originName)).toBeInTheDocument()
    expect(screen.getByText(pt.landing.originCredential)).toBeInTheDocument()
    expect(screen.getByText(pt.landing.originCrefito)).toBeInTheDocument()
    expect(screen.getByRole('img', { name: pt.landing.originPhotoAlt })).toHaveAttribute(
      'src',
      '/landing/dra-isabelli-alvim.png'
    )
    expect(screen.getByRole('heading', { name: pt.landing.faqTitle })).toBeInTheDocument()
    expect(screen.getByText(pt.landing.featureAgendaTitle)).toBeInTheDocument()
  })

  it('exposes skip link and section anchors', () => {
    expect(screen.getByRole('link', { name: pt.landing.skipToContent })).toHaveAttribute('href', '#conteudo')
    expect(document.querySelector('#para-quem')).toBeTruthy()
    expect(document.querySelector('#funcionalidades')).toBeTruthy()
    expect(document.querySelector('#origem')).toBeTruthy()
    expect(document.querySelector('#assinatura')).toBeTruthy()
    expect(document.querySelector('#faq')).toBeTruthy()
  })

  it('links Origem in the header and mobile menu', () => {
    const originLinks = screen.getAllByRole('link', { name: pt.landing.navOrigin, hidden: true })
    expect(originLinks.length).toBeGreaterThanOrEqual(2)
    for (const link of originLinks) {
      expect(link).toHaveAttribute('href', '#origem')
    }
  })

  it('sends the demo CTA to the trial when no WhatsApp number is set', () => {
    for (const link of screen.getAllByRole('link', { name: pt.landing.demoCtaTrial })) {
      expect(link).toHaveAttribute('href', '/assinar?intent=demo')
    }
    expect(screen.queryByRole('link', { name: pt.landing.demoCtaWhatsApp })).not.toBeInTheDocument()
  })

  it('shows the real clinical tool count and no team or clinic audience', () => {
    expect(screen.getByText(pt.landing.toolsCount)).toBeInTheDocument()
    expect(screen.queryByText('Clínicas e consultórios')).not.toBeInTheDocument()
    expect(screen.getByText(pt.landing.audienceFollowUpTitle)).toBeInTheDocument()
  })

  it('links SEO intent pages from the footer', () => {
    expect(screen.getByRole('link', { name: 'Sistema para fisioterapeutas' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Prontuário eletrônico' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Privacidade' })).toHaveAttribute('href', '/privacidade')
    expect(screen.getByRole('link', { name: 'Termos' })).toHaveAttribute('href', '/termos')
  })
})
