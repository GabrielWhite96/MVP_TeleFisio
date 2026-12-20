import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { ROUTES } from '@/shared/config/routes'
import { BRAND_NAME } from '@/shared/config/brand'
import { BrandMark } from '@/shared/ui/brand'
import { DEFAULT_SITE_URL, getSiteUrl, getSupportEmail } from '@/shared/config/site'
import { pt } from '@/shared/config/i18n/pt'

const UPDATED_AT = '20 de dezembro de 2026'

function LegalShell({
  title,
  children,
}: {
  title: string
  children: ReactNode
}) {
  return (
    <div className="landing-root min-h-screen bg-[var(--landing-paper)] font-[family-name:var(--font-landing-sans)] text-[var(--landing-ink)] antialiased">
      <a
        href="#conteudo"
        className="sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:m-0 focus:inline-flex focus:h-auto focus:w-auto focus:overflow-visible focus:whitespace-normal focus:rounded-md focus:bg-[var(--landing-teal)] focus:px-4 focus:py-2 focus:text-white"
      >
        {pt.landing.skipToContent}
      </a>
      <header className="border-b border-[color-mix(in_oklab,var(--landing-teal)_14%,transparent)] bg-[color-mix(in_oklab,var(--landing-paper)_92%,white)]">
        <div className="mx-auto flex max-w-3xl items-center justify-between gap-4 px-4 py-4 sm:px-6">
          <Link to={ROUTES.home} className="min-w-0">
            <BrandMark layout="horizontal" size="md" className="max-h-9" />
          </Link>
          <Link
            to={ROUTES.home}
            className="text-sm font-medium text-[var(--landing-ink-muted)] transition-colors hover:text-[var(--landing-ink)]"
          >
            {pt.legal.backHome}
          </Link>
        </div>
      </header>
      <main id="conteudo" className="mx-auto max-w-3xl px-4 py-10 sm:px-6 sm:py-14">
        <p className="text-sm font-medium text-[var(--landing-teal)]">{BRAND_NAME}</p>
        <h1 className="mt-2 font-[family-name:var(--font-landing-display)] text-3xl font-semibold tracking-tight sm:text-4xl">
          {title}
        </h1>
        <p className="mt-3 text-sm text-[var(--landing-ink-muted)]">
          {pt.legal.updatedPrefix} {UPDATED_AT}. {pt.legal.reviewNotice}
        </p>
        <div className="prose-legal mt-8 space-y-6 text-base leading-relaxed text-[var(--landing-ink)]">
          {children}
        </div>
        <nav className="mt-12 flex flex-wrap gap-4 border-t border-[color-mix(in_oklab,var(--landing-teal)_14%,transparent)] pt-6 text-sm">
          <Link to={ROUTES.privacy} className="font-medium text-[var(--landing-teal)] hover:underline">
            {pt.legal.privacy}
          </Link>
          <Link to={ROUTES.terms} className="font-medium text-[var(--landing-teal)] hover:underline">
            {pt.legal.terms}
          </Link>
          <Link to={ROUTES.home} className="text-[var(--landing-ink-muted)] hover:underline">
            {pt.legal.home}
          </Link>
        </nav>
      </main>
    </div>
  )
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="space-y-3">
      <h2 className="font-[family-name:var(--font-landing-display)] text-xl font-semibold tracking-tight">{title}</h2>
      {children}
    </section>
  )
}

export function PrivacyPolicyPage() {
  const site = getSiteUrl() || DEFAULT_SITE_URL
  const supportEmail = getSupportEmail()

  return (
    <LegalShell title={pt.legal.privacy}>
      <Section title="1. Quem somos">
        <p>
          O {BRAND_NAME} ({site}) é um sistema de gestão para fisioterapeutas, com teleconsulta e com
          um portal para os pacientes e cuidadores que o fisioterapeuta convida. Esta política descreve
          como tratamos dados pessoais e dados relacionados à saúde no site e no aplicativo móvel.
        </p>
      </Section>

      <Section title="2. Dados que podemos coletar">
        <ul className="list-disc space-y-2 pl-5">
          <li>Dados de conta: nome, e-mail e senha (armazenada de forma segura pelo provedor de autenticação).</li>
          <li>Dados profissionais: registro no conselho, UF, anos de experiência, bio e horários de atendimento do fisioterapeuta.</li>
          <li>
            Dados de saúde e clínicos: prontuário, avaliações, evoluções, check-ins, planos de tratamento,
            exercícios e registros de consulta, fornecidos no contexto do atendimento.
          </li>
          <li>
            Dados financeiros do atendimento: valores e recebimentos que o fisioterapeuta registra para
            cada paciente. O {BRAND_NAME} registra esses valores, mas não processa pagamentos entre
            fisioterapeuta e paciente.
          </li>
          <li>Dados de uso: registros técnicos, notificações dentro do sistema e métricas agregadas de produto.</li>
          <li>
            Dados de pagamento da assinatura: processados pela Stripe no site, ou pela App Store e pelo
            Google Play no aplicativo. O {BRAND_NAME} não armazena o número do cartão.
          </li>
          <li>
            Dados do aparelho, no aplicativo móvel: acesso à câmera e ao microfone quando você entra em
            uma teleconsulta, e a preferência de desbloqueio por biometria, que fica só no aparelho. O
            {' '}{BRAND_NAME} não recebe sua digital nem seu rosto.
          </li>
        </ul>
      </Section>

      <Section title="3. Finalidades e bases legais (LGPD)">
        <p>Tratamos dados para:</p>
        <ul className="list-disc space-y-2 pl-5">
          <li>prestar o serviço contratado (execução de contrato e legítimo interesse operacional);</li>
          <li>teleconsulta e registros clínicos, com consentimento e conforme o dever profissional aplicável;</li>
          <li>cobrança da assinatura e prevenção a fraude;</li>
          <li>segurança, auditoria e cumprimento de obrigações legais;</li>
          <li>melhoria do produto com o Google Analytics, com IP anonimizado.</li>
        </ul>
      </Section>

      <Section title="4. Compartilhamento com operadores">
        <p>Usamos operadores que processam dados em nosso nome:</p>
        <ul className="list-disc space-y-2 pl-5">
          <li>Supabase: banco de dados, autenticação e armazenamento;</li>
          <li>Stripe: assinatura feita pelo site;</li>
          <li>Apple App Store, Google Play e RevenueCat: assinatura feita pelo aplicativo;</li>
          <li>Daily: salas de vídeo da teleconsulta;</li>
          <li>Google: envio dos e-mails de convite e de acesso, Google Analytics e, se o fisioterapeuta conectar, Google Agenda;</li>
          <li>Netlify: hospedagem do site.</li>
        </ul>
        <p>Não vendemos dados pessoais.</p>
      </Section>

      <Section title="5. Retenção e segurança">
        <p>
          Mantemos dados pelo tempo necessário às finalidades clínicas, contratuais e legais. Aplicamos
          controles como criptografia em trânsito (HTTPS), controle de acesso e políticas de segurança no
          banco de dados, incluindo segurança por linha (RLS). Em aparelhos compartilhados, saia da conta
          ao terminar de usar o navegador ou o aplicativo.
        </p>
      </Section>

      <Section title="6. Seus direitos">
        <p>
          Nos termos da LGPD, você pode solicitar acesso, correção, portabilidade, eliminação (quando
          cabível), informação sobre compartilhamentos e revogação de consentimentos. Para isso, escreva
          para o e-mail de suporte informado no fim desta página.
        </p>
      </Section>

      <Section title="7. Crianças e adolescentes">
        <p>
          O serviço é voltado a profissionais e pacientes no contexto clínico. Contas de menores devem ser
          geridas sob responsabilidade legal do responsável e do profissional de saúde, conforme a legislação.
        </p>
      </Section>

      <Section title="8. Atualizações">
        <p>
          Podemos atualizar esta política. A data no topo indica a versão vigente. Mudanças relevantes
          poderão ser comunicadas no sistema.
        </p>
      </Section>

      <Section title="9. Contato">
        <p>
          Dúvidas sobre privacidade ou dados pessoais:{' '}
          <a href={`mailto:${supportEmail}`} className="font-medium text-[var(--landing-teal)] hover:underline">
            {supportEmail}
          </a>
          . Site: {site}.
        </p>
      </Section>
    </LegalShell>
  )
}

export function TermsOfUsePage() {
  const site = getSiteUrl() || DEFAULT_SITE_URL
  const supportEmail = getSupportEmail()

  return (
    <LegalShell title={pt.legal.terms}>
      <Section title="1. Aceitação">
        <p>
          Ao acessar ou usar o {BRAND_NAME} ({site}), você concorda com estes Termos e com a{' '}
          <Link to={ROUTES.privacy} className="font-medium text-[var(--landing-teal)] hover:underline">
            {pt.legal.privacy}
          </Link>
          . Se não concordar, não utilize o serviço.
        </p>
      </Section>

      <Section title="2. Descrição do serviço">
        <p>
          O {BRAND_NAME} oferece agenda, prontuário, gestão de pacientes, planos de tratamento,
          exercícios, check-ins, relatórios, financeiro, ferramentas clínicas e teleconsulta para
          fisioterapeutas, e um portal para os pacientes e cuidadores que eles convidam. Cada assinatura
          é de um fisioterapeuta. O serviço está disponível no site e no aplicativo móvel.
        </p>
      </Section>

      <Section title="3. Contas e responsabilidades">
        <ul className="list-disc space-y-2 pl-5">
          <li>Você é responsável pela veracidade dos dados e pela confidencialidade das credenciais.</li>
          <li>
            Fisioterapeutas são responsáveis pelo exercício profissional, registros clínicos, consentimentos
            e cumprimento de normas do conselho e da legislação sanitária.
          </li>
          <li>Pacientes e cuidadores devem usar o acesso apenas para as finalidades autorizadas.</li>
        </ul>
      </Section>

      <Section title="4. Planos e pagamentos">
        <p>
          As funcionalidades profissionais dependem de assinatura mensal, com período de teste gratuito,
          conforme a oferta vigente no site. A assinatura feita pelo site é cobrada pela Stripe. A feita
          pelo aplicativo é cobrada pela App Store ou pelo Google Play, e é cancelada nas configurações
          da loja. Pacientes e cuidadores não pagam pelo acesso ao portal. Valores combinados entre
          fisioterapeuta e paciente são de responsabilidade deles: o {BRAND_NAME} registra esses
          recebimentos, mas não os processa. Cancelamentos e reembolsos seguem a política do plano e a
          legislação aplicável.
        </p>
      </Section>

      <Section title="5. Teleconsulta e conteúdo clínico">
        <p>
          A teleconsulta depende de conexão, aparelho e permissão de câmera e microfone. O {BRAND_NAME}{' '}
          não substitui o julgamento clínico do profissional nem constitui diagnóstico automático. Em
          emergências, procure serviços de urgência locais.
        </p>
      </Section>

      <Section title="6. Uso aceitável">
        <p>
          É proibido tentar obter acesso não autorizado, interferir na segurança, usar o serviço para fins
          ilícitos, enviar malware ou violar direitos de terceiros. Podemos suspender contas que violem estes
          Termos.
        </p>
      </Section>

      <Section title="7. Propriedade intelectual">
        <p>
          Marca, interface, software e conteúdos do {BRAND_NAME} pertencem aos seus titulares. Conteúdos
          clínicos inseridos pelos usuários permanecem sob a responsabilidade e direitos aplicáveis a cada
          parte.
        </p>
      </Section>

      <Section title="8. Limitação de responsabilidade">
        <p>
          Na máxima extensão permitida pela lei, o {BRAND_NAME} não se responsabiliza por danos indiretos,
          lucros cessantes ou falhas de rede e de terceiros (hospedagem, vídeo, pagamento). A responsabilidade
          total, quando cabível, limita-se aos valores pagos pelo serviço nos últimos 12 meses, salvo
          disposição legal em contrário.
        </p>
      </Section>

      <Section title="9. Alterações e foro">
        <p>
          Podemos alterar estes Termos; a data no topo indica a versão vigente. A legislação brasileira
          aplica-se a estas relações, com foro do domicílio do usuário consumidor quando a lei assim exigir,
          ou outro foro elegível após revisão jurídica.
        </p>
      </Section>

      <Section title="10. Contato">
        <p>
          Contato:{' '}
          <a href={`mailto:${supportEmail}`} className="font-medium text-[var(--landing-teal)] hover:underline">
            {supportEmail}
          </a>
          {' '}· {site}.
        </p>
      </Section>
    </LegalShell>
  )
}
