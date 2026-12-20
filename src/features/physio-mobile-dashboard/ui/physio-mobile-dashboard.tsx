import { Link } from 'react-router-dom'
import {
  AlertTriangle,
  BarChart3,
  CalendarPlus,
  ChevronRight,
  UserPlus,
  Users,
} from 'lucide-react'
import type { AtRiskPatient } from '@/entities/notification/api/notification-api'
import { ROUTES, MODALITY_LABELS, APPOINTMENT_STATUS_LABELS } from '@/shared/config/routes'
import { pt } from '@/shared/config/i18n/pt'
import { formatDateTime } from '@/shared/lib/dates'
import { cn } from '@/shared/lib/utils'
import { RichButton } from '@/shared/ui/spell/rich-button'
import {
  MobileEmptyState,
  MobileErrorState,
  MobileFirstPaintLoader,
} from '@/widgets/layout/mobile-physio/mobile-states'
import { MP_MOTION, prefersReducedMotion } from '@/widgets/layout/mobile-physio/motion'

export interface MobileDashboardAppointment {
  id: string
  modality: string
  status: string
  scheduled_at: string
  patient?: {
    full_name?: string | null
    profiles?: { full_name: string } | null
  } | null
}

export interface MobileDashboardPatient {
  id: string
  full_name: string
}

export interface MobileDashboardReminder {
  id: string
  title: string
  body: string
  href?: string
}

export interface MobileDashboardOnboarding {
  hasAvailability: boolean
  hasPatient: boolean
  hasAssessment: boolean
}

const REASON_LABELS: Record<string, string> = {
  high_pain: 'Dor alta',
  low_adherence: 'Baixa adesão',
  missing_check_in: 'Sem check-in',
}

function patientName(appointment: MobileDashboardAppointment) {
  return appointment.patient?.full_name ?? appointment.patient?.profiles?.full_name ?? 'Paciente'
}

function pressStyle(reduce: boolean) {
  return {
    transitionDuration: reduce ? '0ms' : `${MP_MOTION.uiMs}ms`,
  } as const
}

export function PhysioMobileDashboard({
  loading,
  error,
  onRetry,
  nextAppointment,
  restOfDay = [],
  atRisk,
  awaitingPatients,
  unreadReminders,
  onboarding,
  practiceOpen = true,
}: {
  loading?: boolean
  error?: string | null
  onRetry?: () => void
  nextAppointment: MobileDashboardAppointment | null
  restOfDay?: MobileDashboardAppointment[]
  atRisk: AtRiskPatient[]
  awaitingPatients: MobileDashboardPatient[]
  unreadReminders: MobileDashboardReminder[]
  onboarding: MobileDashboardOnboarding | null
  practiceOpen?: boolean
}) {
  const reduce = prefersReducedMotion()

  if (loading) {
    return <MobileFirstPaintLoader label="Carregando painel" />
  }

  if (error) {
    return <MobileErrorState message={error} onRetry={onRetry} />
  }

  const needsOnboarding =
    onboarding &&
    !(onboarding.hasAvailability && onboarding.hasPatient && onboarding.hasAssessment)

  const attentionItems = [
    ...unreadReminders.slice(0, 3).map((n) => ({
      key: `n-${n.id}`,
      href: n.href ?? ROUTES.physio.notifications,
      title: n.title,
      detail: n.body,
      warn: false,
    })),
    ...awaitingPatients.slice(0, 3).map((p) => ({
      key: `a-${p.id}`,
      href: ROUTES.physio.patient(p.id),
      title: p.full_name,
      detail: pt.physio.startAssessment,
      warn: false,
    })),
    ...atRisk.slice(0, 3).map((p) => ({
      key: `r-${p.patientId}`,
      href: ROUTES.physio.patient(p.patientId),
      title: p.patientName,
      detail: p.reasons.map((r) => REASON_LABELS[r] ?? r).join(' · '),
      warn: true,
    })),
  ]

  return (
    <div className="mp-dashboard mp-dashboard-stagger mx-auto flex w-full max-w-lg flex-col gap-8 px-4 pb-2 pt-1">
      <header className="space-y-1">
        <h1 className="font-display text-[1.625rem] font-semibold leading-tight tracking-tight text-[var(--color-ink)]">
          {pt.physio.whatToDoToday}
        </h1>
      </header>

      {needsOnboarding ? (
        <section aria-label={pt.physio.onboardingTitle} className="space-y-3">
          <h2 className="text-sm font-semibold text-[var(--color-ink)]">{pt.physio.onboardingTitle}</h2>
          <div className="mp-dashboard-panel divide-y divide-[var(--color-border)]/50">
            {!onboarding.hasAvailability ? (
              <OnboardingRow href={ROUTES.physio.profile} label={pt.physio.onboardingAvailability} reduce={reduce} />
            ) : null}
            {!onboarding.hasPatient ? (
              <OnboardingRow href={ROUTES.physio.patientNew} label={pt.physio.onboardingPatient} reduce={reduce} />
            ) : null}
            {!onboarding.hasAssessment ? (
              <OnboardingRow href={ROUTES.physio.patients} label={pt.physio.onboardingAssessment} reduce={reduce} />
            ) : null}
          </div>
        </section>
      ) : null}

      <section aria-label={pt.patient.nextAppointment} className="space-y-3">
        <h2 className="text-sm font-semibold text-[var(--color-ink)]">{pt.patient.nextAppointment}</h2>
        {nextAppointment ? (
          <Link
            to={ROUTES.physio.appointment(nextAppointment.id)}
            className={cn(
              'mp-dashboard-hero block px-5 py-5 text-white',
              'transition-transform active:scale-[0.98]',
            )}
            style={pressStyle(reduce)}
          >
            <p className="font-display text-xl font-semibold tracking-tight">
              {formatDateTime(nextAppointment.scheduled_at)}
            </p>
            <p className="mt-1 text-base text-white/90">{patientName(nextAppointment)}</p>
            <p className="mt-3 text-sm text-white/80">
              {MODALITY_LABELS[nextAppointment.modality] ?? nextAppointment.modality}
              {' · '}
              {APPOINTMENT_STATUS_LABELS[nextAppointment.status] ?? nextAppointment.status}
            </p>
          </Link>
        ) : (
          <div className="mp-dashboard-panel px-2 py-1">
            <MobileEmptyState
              title="Nenhuma consulta"
              description="Agende a próxima quando estiver pronto."
              action={
                practiceOpen ? (
                  <RichButton asChild color="teal" size="lg" className="min-h-[var(--mp-hit,2.75rem)] rounded-xl">
                    <Link to={ROUTES.physio.appointmentNew}>
                      <CalendarPlus className="size-4" aria-hidden />
                      {pt.physio.newAppointment}
                    </Link>
                  </RichButton>
                ) : undefined
              }
            />
          </div>
        )}
        {restOfDay.length > 0 ? (
          <ul className="mp-dashboard-panel divide-y divide-[var(--color-border)]/50" aria-label="Restante do dia">
            {restOfDay.map((appointment) => (
              <li key={appointment.id}>
                <Link
                  to={ROUTES.physio.appointment(appointment.id)}
                  className={cn(
                    'flex min-h-[var(--mp-hit,2.75rem)] items-center gap-3 px-4 py-3.5',
                    'transition-transform active:scale-[0.99]',
                  )}
                  style={pressStyle(reduce)}
                >
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-medium text-[var(--color-ink)]">{patientName(appointment)}</p>
                    <p className="truncate text-sm text-[var(--color-muted-foreground)]">
                      {formatDateTime(appointment.scheduled_at)}
                      {' · '}
                      {MODALITY_LABELS[appointment.modality] ?? appointment.modality}
                    </p>
                  </div>
                  <ChevronRight className="size-4 shrink-0 text-[var(--color-muted-foreground)]" aria-hidden />
                </Link>
              </li>
            ))}
          </ul>
        ) : null}
      </section>

      {attentionItems.length > 0 ? (
        <section aria-label="Pendências" className="space-y-3">
          <h2 className="text-sm font-semibold text-[var(--color-ink)]">Pendências</h2>
          <ul className="mp-dashboard-panel divide-y divide-[var(--color-border)]/50">
            {attentionItems.map((item) => (
              <li key={item.key}>
                <Link
                  to={item.href}
                  className={cn(
                    'flex min-h-[var(--mp-hit,2.75rem)] items-center gap-3 px-4 py-3.5',
                    'transition-transform active:scale-[0.99]',
                  )}
                  style={pressStyle(reduce)}
                >
                  <div className="min-w-0 flex-1">
                    <p className="flex items-center gap-1.5 truncate font-medium text-[var(--color-ink)]">
                      {item.warn ? (
                        <AlertTriangle className="size-3.5 shrink-0 text-amber-700" aria-hidden />
                      ) : null}
                      {item.title}
                    </p>
                    <p className="truncate text-sm text-[var(--color-muted-foreground)]">{item.detail}</p>
                  </div>
                  <ChevronRight className="size-4 shrink-0 text-[var(--color-muted-foreground)]" aria-hidden />
                </Link>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      <section aria-label="Atalhos" className="space-y-3">
        <h2 className="text-sm font-semibold text-[var(--color-ink)]">Atalhos</h2>
        <div className="grid grid-cols-2 gap-2.5">
          <ShortcutLink
            href={ROUTES.physio.appointmentNew}
            label={pt.physio.newAppointment}
            icon={CalendarPlus}
            reduce={reduce}
            disabled={!practiceOpen}
          />
          <ShortcutLink
            href={ROUTES.physio.patientNew}
            label={pt.physio.newPatient}
            icon={UserPlus}
            reduce={reduce}
            disabled={!practiceOpen}
          />
          <ShortcutLink
            href={ROUTES.physio.patients}
            label={pt.physio.patients}
            icon={Users}
            reduce={reduce}
          />
          <ShortcutLink
            href={ROUTES.physio.reports}
            label={pt.physio.reports}
            icon={BarChart3}
            reduce={reduce}
          />
        </div>
      </section>
    </div>
  )
}

function OnboardingRow({
  href,
  label,
  reduce,
}: {
  href: string
  label: string
  reduce: boolean
}) {
  return (
    <Link
      to={href}
      className="flex min-h-[var(--mp-hit,2.75rem)] items-center justify-between gap-3 px-4 py-3.5 text-sm font-medium text-[var(--color-ink)] transition-transform active:scale-[0.99]"
      style={pressStyle(reduce)}
    >
      {label}
      <ChevronRight className="size-4 shrink-0 text-[var(--color-muted-foreground)]" aria-hidden />
    </Link>
  )
}

function ShortcutLink({
  href,
  label,
  icon: Icon,
  reduce,
  disabled,
}: {
  href: string
  label: string
  icon: typeof CalendarPlus
  reduce: boolean
  disabled?: boolean
}) {
  const className = cn(
    'mp-dashboard-panel flex min-h-[var(--mp-hit,2.75rem)] flex-col items-start justify-center gap-2.5 px-4 py-4',
    'text-left text-sm font-semibold text-[var(--color-ink)]',
    'transition-transform active:scale-[0.98]',
    disabled && 'pointer-events-none opacity-45',
  )

  const content = (
    <>
      <span className="mp-dashboard-shortcut-icon">
        <Icon className="size-4" aria-hidden />
      </span>
      {label}
    </>
  )

  if (disabled) {
    return (
      <span className={className} aria-disabled="true">
        {content}
      </span>
    )
  }

  return (
    <Link to={href} className={className} style={pressStyle(reduce)}>
      {content}
    </Link>
  )
}
