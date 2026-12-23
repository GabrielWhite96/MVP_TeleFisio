import { memo, startTransition, useDeferredValue, useEffect, useLayoutEffect, useMemo, useRef, useState, type ComponentProps, type MouseEvent } from 'react'
import { useQuery } from '@tanstack/react-query'
import { useParams, Link, useSearchParams, useLocation } from 'react-router-dom'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useAuth } from '@/features/auth/hooks/use-auth'
import { updateEmail, updatePassword } from '@/features/auth/api/auth-api'
import { updatePasswordSchema } from '@/features/auth/model/schemas'
import { updateProfile } from '@/entities/patient/api/patient-api'
import { getPhysiotherapistByProfileId, updatePhysiotherapist } from '@/entities/physiotherapist/api/physiotherapist-api'
import { canManagePractice } from '@/entities/physiotherapist/model/subscription-access'
import { InactivePracticeHub } from '@/features/billing/ui/inactive-practice-hub'
import { getPhysioOnboarding, getPhysioPatientStats } from '@/entities/physiotherapist/api/physio-stats-api'
import { getPhysioOwnedPatients, getPatientById } from '@/entities/patient/api/patient-api'
import { getAppointments, getAppointmentById } from '@/entities/appointment/api/appointment-api'
import { getAtRiskPatients, getNotifications } from '@/entities/notification/api/notification-api'
import { NotificationInbox, notificationHref } from '@/features/notifications/ui/notification-inbox'
import { PhysioNotificationsMobile } from '@/features/notifications/ui/physio-notifications-mobile'
import { hasInitialAssessment } from '@/entities/clinical-record/api/clinical-record-api'
import { AppointmentSession } from '@/features/appointment-session/ui/appointment-session'
import { ClinicalRecordWorkspace } from '@/features/clinical-record/ui/clinical-record-workspace'
import { ClinicalRecordWorkspaceNative } from '@/features/clinical-record/ui/clinical-record-workspace-native'
import { AssignExerciseForm, PatientExerciseList } from '@/features/exercises/ui/exercise-components'
import { ExerciseLibraryEditor } from '@/features/exercises/ui/exercise-library-editor'
import { TreatmentPlanForm } from '@/features/treatment-plan/ui/treatment-plan-form'
import { TreatmentPlanCard } from '@/features/treatment-plan/ui/treatment-plan-card'
import { DischargePlanButton } from '@/features/treatment-plan/ui/discharge-plan-button'
import { ClinicalTimeline } from '@/features/clinical-timeline/ui/clinical-timeline'
import { AvailabilityEditor } from '@/features/scheduling/ui/availability-editor'
import { BiometricUnlockSettings } from '@/shared/native'
import { CreatePatientForm } from '@/features/patients/ui/create-patient-form'
import { ClinicalStatusActions } from '@/features/patients/ui/clinical-status-actions'
import { PatientInvitePanel } from '@/features/patients/ui/patient-invite-panel'
import { PhysioCreateAppointmentForm } from '@/features/appointments/ui/physio-create-appointment-form'
import { PhysioAgenda } from '@/features/physio-agenda/ui/physio-agenda'
import { PhysioAgendaMobile } from '@/features/physio-agenda/ui/physio-agenda-mobile'
import { PhysioPatientsMobileList } from '@/features/physio-mobile-patients/ui/physio-patients-mobile-list'
import { PhysioPatientHub } from '@/features/physio-mobile-patients/ui/physio-patient-hub'
import { PhysioMobileDashboard } from '@/features/physio-mobile-dashboard/ui/physio-mobile-dashboard'
import { PatientBillingPanel } from '@/features/billing/ui/patient-billing-panel'
import { MobileErrorState, MobileFirstPaintLoader } from '@/widgets/layout/mobile-physio/mobile-states'
import { PhysioBillingOverview } from '@/features/billing/ui/physio-billing-overview'
import { queryKeys } from '@/shared/api/query-keys'
import { AppointmentList, StatCard } from '@/widgets/dashboard/dashboard-widgets'
import { Card, CardContent, CardHeader, CardTitle } from '@/shared/ui/card'
import { Button } from '@/shared/ui/button'
import { PageHeader } from '@/shared/ui/page-header'
import { Input, Label, Textarea } from '@/shared/ui/input'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/shared/ui/select'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/shared/ui/tabs'
import { GlassDock } from '@/shared/ui/liquid-glass'
import { Badge } from '@/shared/ui/badge'
import { LoadingSpinner, ErrorState, EmptyState } from '@/shared/ui/states'
import {
  ROUTES,
  BRAZILIAN_UFS,
  CLINICAL_STATUS_LABELS,
  ACCOUNT_STATUS_LABELS,
} from '@/shared/config/routes'
import { pt } from '@/shared/config/i18n/pt'
import { isToday, isUpcoming } from '@/shared/lib/dates'
import { isNativeUi } from '@/shared/native'
import { ChevronRight, AlertTriangle, UserPlus, CalendarPlus, BarChart3 } from 'lucide-react'
import type { PatientAccountStatus, PatientClinicalStatus } from '@/shared/types/database'

const OPEN_APPOINTMENT_STATUSES = new Set(['scheduled', 'confirmed'])

export function pickNextPhysioAppointment<T extends { scheduled_at: string; status: string }>(
  appointments: readonly T[] | undefined,
): T | null {
  if (!appointments?.length) return null
  let next: T | null = null
  for (const appointment of appointments) {
    if (!OPEN_APPOINTMENT_STATUSES.has(appointment.status)) continue
    if (!isUpcoming(appointment.scheduled_at)) continue
    if (!next || appointment.scheduled_at < next.scheduled_at) next = appointment
  }
  return next
}

function refetchAll(refetchers: Array<() => unknown>) {
  for (const refetch of refetchers) void refetch()
}

export function PhysioDashboardPage() {
  const { user } = useAuth()
  const physioQuery = useQuery({
    queryKey: queryKeys.physiotherapist(user?.id ?? ''),
    queryFn: () => getPhysiotherapistByProfileId(user!.id),
    enabled: !!user?.id,
  })

  const practiceOpen = physioQuery.data ? canManagePractice(physioQuery.data) : false

  const appointmentsQuery = useQuery({
    queryKey: queryKeys.appointments({ physiotherapistId: physioQuery.data?.id }),
    queryFn: () => getAppointments({ physiotherapistId: physioQuery.data!.id }),
    enabled: !!physioQuery.data?.id && practiceOpen,
  })

  const patientsQuery = useQuery({
    queryKey: queryKeys.physioPatients(physioQuery.data?.id ?? ''),
    queryFn: () => getPhysioOwnedPatients(physioQuery.data!.id),
    enabled: !!physioQuery.data?.id && practiceOpen,
  })

  const statsQuery = useQuery({
    queryKey: queryKeys.physioPatientStats(physioQuery.data?.id ?? ''),
    queryFn: () => getPhysioPatientStats(physioQuery.data!.id),
    enabled: !!physioQuery.data?.id && practiceOpen,
  })

  const onboardingQuery = useQuery({
    queryKey: queryKeys.physioOnboarding(physioQuery.data?.id ?? ''),
    queryFn: () => getPhysioOnboarding(physioQuery.data!.id),
    enabled: !!physioQuery.data?.id && practiceOpen,
  })

  const atRiskQuery = useQuery({
    queryKey: queryKeys.atRiskPatients(physioQuery.data?.id),
    queryFn: () => getAtRiskPatients(physioQuery.data!.id),
    enabled: !!physioQuery.data?.id && practiceOpen,
  })

  const notificationsQuery = useQuery({
    queryKey: queryKeys.notifications(user?.id ?? ''),
    queryFn: () => getNotifications(user!.id),
    enabled: !!user?.id,
  })

  const today = appointmentsQuery.data?.filter((a) => isToday(a.scheduled_at) && a.status !== 'cancelled') ?? []
  const upcoming = appointmentsQuery.data?.filter((a) => isUpcoming(a.scheduled_at) && !['cancelled', 'completed'].includes(a.status)) ?? []
  const awaitingPatients = patientsQuery.data?.filter((p) => p.clinical_status === 'awaiting_assessment') ?? []
  const pausedPatients = patientsQuery.data?.filter((p) => p.clinical_status === 'paused') ?? []
  const reassessmentPatients = patientsQuery.data?.filter((p) => p.clinical_status === 'reassessment') ?? []

  const unreadReminders = notificationsQuery.data?.filter(
    (n) => !n.read_at && (n.type === 'appointment_reminder' || n.type === 'evaluation_due')
  ) ?? []

  const reasonLabels: Record<string, string> = {
    high_pain: 'Dor alta',
    low_adherence: 'Baixa adesão',
    missing_check_in: 'Sem check-in',
  }

  if (physioQuery.isLoading) {
    if (isNativeUi()) {
      return <PhysioMobileDashboard
        loading
        nextAppointment={null}
        restOfDay={[]}
        atRisk={[]}
        awaitingPatients={[]}
        unreadReminders={[]}
        onboarding={null}
      />
    }
    return (
      <div className="flex min-h-[40vh] items-center justify-center">
        <LoadingSpinner className="h-8 w-8" />
      </div>
    )
  }

  if (physioQuery.isError && !physioQuery.data) {
    if (isNativeUi()) {
      return (
        <MobileErrorState
          message="Não foi possível carregar o painel"
          onRetry={() => {
            void physioQuery.refetch()
          }}
        />
      )
    }
    return (
      <ErrorState
        message="Não foi possível carregar o painel"
        onRetry={() => {
          void physioQuery.refetch()
        }}
      />
    )
  }

  if (physioQuery.data && !practiceOpen) {
    return <InactivePracticeHub />
  }

  if (isNativeUi()) {
    const nextAppointment = pickNextPhysioAppointment(appointmentsQuery.data)
    const restOfDay = (appointmentsQuery.data ?? [])
      .filter((appointment) => {
        if (appointment.id === nextAppointment?.id) return false
        if (appointment.status !== 'scheduled' && appointment.status !== 'confirmed') return false
        return isToday(appointment.scheduled_at)
      })
      .sort((a, b) => a.scheduled_at.localeCompare(b.scheduled_at))
      .slice(0, 5)
    const dashboardError =
      appointmentsQuery.isError || patientsQuery.isError || atRiskQuery.isError
        ? 'Não foi possível carregar o painel'
        : null
    const dashboardLoading =
      (appointmentsQuery.isLoading && !appointmentsQuery.data) ||
      (patientsQuery.isLoading && !patientsQuery.data) ||
      (atRiskQuery.isLoading && !atRiskQuery.data) ||
      (notificationsQuery.isLoading && !notificationsQuery.data)

    return (
      <PhysioMobileDashboard
        loading={dashboardLoading}
        error={dashboardError}
        onRetry={() => {
          void appointmentsQuery.refetch()
          void patientsQuery.refetch()
          void atRiskQuery.refetch()
          void onboardingQuery.refetch()
          void notificationsQuery.refetch()
        }}
        nextAppointment={nextAppointment}
        restOfDay={restOfDay}
        atRisk={atRiskQuery.data ?? []}
        awaitingPatients={awaitingPatients.map((p) => ({ id: p.id, full_name: p.full_name }))}
        unreadReminders={unreadReminders.map((n) => ({
          id: n.id,
          title: n.title,
          body: n.body,
          href: notificationHref('physiotherapist', n.metadata) ?? ROUTES.physio.notifications,
        }))}
        onboarding={onboardingQuery.data ?? null}
        practiceOpen={practiceOpen}
      />
    )
  }

  const dashboardLoadFailed =
    appointmentsQuery.isError ||
    patientsQuery.isError ||
    statsQuery.isError ||
    onboardingQuery.isError ||
    atRiskQuery.isError ||
    notificationsQuery.isError

  if (dashboardLoadFailed) {
    return (
      <ErrorState
        message="Não foi possível carregar o painel"
        onRetry={() => {
          refetchAll([
            () => appointmentsQuery.refetch(),
            () => patientsQuery.refetch(),
            () => statsQuery.refetch(),
            () => onboardingQuery.refetch(),
            () => atRiskQuery.refetch(),
            () => notificationsQuery.refetch(),
          ])
        }}
      />
    )
  }

  return (
    <div className="app-hoje-stagger relative space-y-3 md:space-y-6">
      <div className="hidden md:block">
        <PageHeader.Root>
          <PageHeader.Copy>
            <PageHeader.Title>{pt.physio.dashboard}</PageHeader.Title>
            <PageHeader.Description>{pt.physio.saasTagline}</PageHeader.Description>
          </PageHeader.Copy>
          <PageHeader.Actions className="w-full sm:w-auto">
            <Button asChild={practiceOpen} variant="outline" size="sm" disabled={!practiceOpen}>
              {practiceOpen ? (
                <Link to={ROUTES.physio.patientNew}>
                  <UserPlus className="mr-1.5 h-4 w-4" />
                  {pt.physio.newPatient}
                </Link>
              ) : (
                <span>
                  <UserPlus className="mr-1.5 h-4 w-4" />
                  {pt.physio.newPatient}
                </span>
              )}
            </Button>
            <Button asChild variant="outline" size="sm">
              <Link to={ROUTES.physio.billing}>{pt.physio.billing}</Link>
            </Button>
            <Button asChild={practiceOpen} size="sm" disabled={!practiceOpen}>
              {practiceOpen ? (
                <Link to={ROUTES.physio.appointmentNew}>
                  <CalendarPlus className="mr-1.5 h-4 w-4" />
                  {pt.physio.newAppointment}
                </Link>
              ) : (
                <span>
                  <CalendarPlus className="mr-1.5 h-4 w-4" />
                  {pt.physio.newAppointment}
                </span>
              )}
            </Button>
          </PageHeader.Actions>
        </PageHeader.Root>
      </div>

      <header className="md:hidden">
        <p className="text-xs font-bold tracking-wide text-[var(--color-muted-foreground)] uppercase">
          {pt.patient.today}
        </p>
        <h1 className="app-page-title font-display text-[1.3125rem] font-semibold tracking-tight">
          {pt.physio.whatToDoToday}
        </h1>
      </header>

      {onboardingQuery.data &&
        !(onboardingQuery.data.hasAvailability && onboardingQuery.data.hasPatient && onboardingQuery.data.hasAssessment) && (
        <Card>
          <CardHeader className="p-4 pb-2">
            <CardTitle className="text-base">{pt.physio.onboardingTitle}</CardTitle>
          </CardHeader>
          <CardContent className="space-y-1.5 p-4 pt-0">
            {!onboardingQuery.data.hasAvailability && (
              <Link to={ROUTES.physio.profile} className="app-list-row bg-[var(--color-muted)] hover:bg-[var(--color-accent)]">
                {pt.physio.onboardingAvailability}
                <ChevronRight className="size-4 shrink-0 text-[var(--color-muted-foreground)]" />
              </Link>
            )}
            {!onboardingQuery.data.hasPatient && (
              <Link to={ROUTES.physio.patientNew} className="app-list-row bg-[var(--color-muted)] hover:bg-[var(--color-accent)]">
                {pt.physio.onboardingPatient}
                <ChevronRight className="size-4 shrink-0 text-[var(--color-muted-foreground)]" />
              </Link>
            )}
            {!onboardingQuery.data.hasAssessment && (
              <Link to={ROUTES.physio.patients} className="app-list-row bg-[var(--color-muted)] hover:bg-[var(--color-accent)]">
                {pt.physio.onboardingAssessment}
                <ChevronRight className="size-4 shrink-0 text-[var(--color-muted-foreground)]" />
              </Link>
            )}
          </CardContent>
        </Card>
      )}

      <div className="app-stat-rail md:hidden">
        <StatCard title={pt.physio.todayAppointments} value={today.length} loading={appointmentsQuery.isLoading} />
        <StatCard title={pt.physio.awaitingAssessment} value={statsQuery.data?.awaiting ?? 0} loading={statsQuery.isLoading} />
        <StatCard title={pt.physio.atRisk} value={statsQuery.data?.atRisk ?? 0} loading={statsQuery.isLoading} />
        <StatCard title={pt.physio.activePatients} value={statsQuery.data?.active ?? 0} loading={statsQuery.isLoading} />
      </div>
      <div className="hidden gap-4 sm:grid-cols-2 md:grid lg:grid-cols-3">
        <StatCard title={pt.physio.todayAppointments} value={today.length} loading={appointmentsQuery.isLoading} />
        <StatCard title={pt.physio.awaitingAssessment} value={statsQuery.data?.awaiting ?? 0} loading={statsQuery.isLoading} />
        <StatCard title={pt.physio.atRisk} value={statsQuery.data?.atRisk ?? 0} loading={statsQuery.isLoading} />
        <StatCard title={pt.physio.activePatients} value={statsQuery.data?.active ?? 0} loading={statsQuery.isLoading} />
        <StatCard title={pt.physio.pausedPatients} value={statsQuery.data?.paused ?? 0} loading={statsQuery.isLoading} />
        <StatCard title={pt.physio.reassessmentPatients} value={statsQuery.data?.reassessment ?? 0} loading={statsQuery.isLoading} />
      </div>

      <Card>
        <CardHeader className="p-4 pb-2">
          <CardTitle className="text-base">{pt.physio.todayAppointments}</CardTitle>
        </CardHeader>
        <CardContent className="p-4 pt-0">
          <AppointmentList appointments={today} loading={appointmentsQuery.isLoading} role="physiotherapist" emptyMessage="Sem consultas hoje" />
        </CardContent>
      </Card>

      {(unreadReminders.length > 0 || awaitingPatients.length > 0 || !!atRiskQuery.data?.length) && (
        <section className="space-y-2">
          <h2 className="text-sm font-bold text-[var(--color-muted-foreground)]">{pt.physio.atRisk}</h2>
          <div className="overflow-hidden rounded-2xl bg-[var(--color-card)]">
            {unreadReminders.slice(0, 3).map((n) => (
              <Link
                key={n.id}
                to={ROUTES.physio.notifications}
                className="app-list-row border-b border-[var(--color-border)]/50 last:border-0 hover:bg-[var(--color-accent)]"
              >
                <div className="min-w-0">
                  <p className="truncate font-medium">{n.title}</p>
                  <p className="truncate text-sm text-[var(--color-muted-foreground)]">{n.body}</p>
                </div>
                <ChevronRight className="size-4 shrink-0 text-[var(--color-muted-foreground)]" />
              </Link>
            ))}
            {awaitingPatients.slice(0, 3).map((p) => (
              <Link
                key={p.id}
                to={ROUTES.physio.patient(p.id)}
                className="app-list-row border-b border-[var(--color-border)]/50 last:border-0 hover:bg-[var(--color-accent)]"
              >
                <div className="min-w-0">
                  <p className="truncate font-medium">{p.full_name}</p>
                  <p className="text-sm text-[var(--color-muted-foreground)]">{pt.physio.startAssessment}</p>
                </div>
                <ChevronRight className="size-4 shrink-0 text-[var(--color-muted-foreground)]" />
              </Link>
            ))}
            {atRiskQuery.data?.slice(0, 3).map((p) => (
              <Link
                key={p.patientId}
                to={ROUTES.physio.patient(p.patientId)}
                className="app-list-row border-b border-[var(--color-border)]/50 last:border-0 hover:bg-[var(--color-accent)]"
              >
                <div className="min-w-0">
                  <p className="flex items-center gap-1.5 truncate font-medium">
                    <AlertTriangle className="size-3.5 shrink-0 text-amber-600" />
                    {p.patientName}
                  </p>
                  <p className="truncate text-sm text-[var(--color-muted-foreground)]">
                    {p.reasons.map((r) => reasonLabels[r] ?? r).join(' · ')}
                  </p>
                </div>
                <ChevronRight className="size-4 shrink-0 text-[var(--color-muted-foreground)]" />
              </Link>
            ))}
          </div>
        </section>
      )}

      <div className="hidden space-y-4 md:block">
        {pausedPatients.length > 0 && (
          <Card>
            <CardHeader>
              <CardTitle className="text-base">{pt.physio.pausedPatients}</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              {pausedPatients.slice(0, 5).map((p) => (
                <Link
                  key={p.id}
                  to={ROUTES.physio.patient(p.id)}
                  className="flex items-center justify-between rounded-2xl bg-[var(--color-muted)] p-3 hover:bg-[var(--color-accent)]"
                >
                  <div>
                    <p className="font-medium">{p.full_name}</p>
                    <p className="text-sm text-[var(--color-muted-foreground)]">{pt.physio.resumeTreatment}</p>
                  </div>
                  <ChevronRight className="h-5 w-5" />
                </Link>
              ))}
            </CardContent>
          </Card>
        )}

        {reassessmentPatients.length > 0 && (
          <Card>
            <CardHeader>
              <CardTitle className="text-base">{pt.physio.reassessmentPatients}</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              {reassessmentPatients.slice(0, 5).map((p) => (
                <Link
                  key={p.id}
                  to={ROUTES.physio.patient(p.id)}
                  className="flex items-center justify-between rounded-2xl bg-[var(--color-muted)] p-3 hover:bg-[var(--color-accent)]"
                >
                  <div>
                    <p className="font-medium">{p.full_name}</p>
                    <p className="text-sm text-[var(--color-muted-foreground)]">{CLINICAL_STATUS_LABELS.reassessment}</p>
                  </div>
                  <ChevronRight className="h-5 w-5" />
                </Link>
              ))}
            </CardContent>
          </Card>
        )}

        <div className="grid gap-6 lg:grid-cols-2">
          <Card>
            <CardHeader><CardTitle className="text-base">{pt.physio.upcoming}</CardTitle></CardHeader>
            <CardContent>
              <AppointmentList appointments={upcoming.slice(0, 5)} loading={appointmentsQuery.isLoading} role="physiotherapist" />
            </CardContent>
          </Card>
        </div>
      </div>

      {practiceOpen ? (
        <Link to={ROUTES.physio.appointmentNew} className="app-fab md:hidden">
          <CalendarPlus className="size-4" aria-hidden="true" />
          {pt.physio.newAppointment}
        </Link>
      ) : null}
    </div>
  )
}

export function PhysioAgendaPage() {
  const { user } = useAuth()
  const physioQuery = useQuery({
    queryKey: queryKeys.physiotherapist(user?.id ?? ''),
    queryFn: () => getPhysiotherapistByProfileId(user!.id),
    enabled: !!user?.id,
  })
  const appointmentsQuery = useQuery({
    queryKey: queryKeys.appointments({ physiotherapistId: physioQuery.data?.id }),
    queryFn: () => getAppointments({ physiotherapistId: physioQuery.data!.id }),
    enabled: !!physioQuery.data?.id,
  })

  if (isNativeUi()) {
    const agendaError =
      appointmentsQuery.isError || physioQuery.isError
        ? 'Não foi possível carregar a agenda'
        : null

    return (
      <PhysioAgendaMobile
        appointments={appointmentsQuery.data ?? []}
        loading={
          (appointmentsQuery.isLoading && !appointmentsQuery.data) ||
          (physioQuery.isLoading && !physioQuery.data)
        }
        error={agendaError}
        onRetry={() => {
          void physioQuery.refetch()
          void appointmentsQuery.refetch()
        }}
        physiotherapistId={physioQuery.data?.id ?? ''}
      />
    )
  }

  if (physioQuery.isError || appointmentsQuery.isError) {
    return (
      <ErrorState
        message="Não foi possível carregar a agenda"
        onRetry={() => {
          refetchAll([() => physioQuery.refetch(), () => appointmentsQuery.refetch()])
        }}
      />
    )
  }

  return (
    <PhysioAgenda
      appointments={appointmentsQuery.data ?? []}
      loading={appointmentsQuery.isLoading || physioQuery.isLoading}
      physiotherapistId={physioQuery.data?.id ?? ''}
    />
  )
}

export function PhysioBillingPage() {
  const { user } = useAuth()
  const physioQuery = useQuery({
    queryKey: queryKeys.physiotherapist(user?.id ?? ''),
    queryFn: () => getPhysiotherapistByProfileId(user!.id),
    enabled: !!user?.id,
  })

  if (isNativeUi()) {
    if (!physioQuery.data) {
      if (physioQuery.isError) {
        return (
          <MobileErrorState
            message="Não foi possível carregar o financeiro"
            onRetry={() => {
              void physioQuery.refetch()
            }}
          />
        )
      }
      return <MobileFirstPaintLoader label="Carregando financeiro" />
    }
    return <PhysioBillingOverview physiotherapistId={physioQuery.data.id} />
  }

  if (physioQuery.isError && !physioQuery.data) {
    return (
      <ErrorState
        message="Não foi possível carregar o financeiro"
        onRetry={() => {
          void physioQuery.refetch()
        }}
      />
    )
  }

  if (!physioQuery.data) {
    return <LoadingSpinner className="mx-auto mt-8 h-8 w-8" />
  }

  return (
    <div className="space-y-3 md:space-y-6">
      <div className="hidden md:block">
        <h1 className="page-title">{pt.physio.billing}</h1>
        <p className="page-kicker">{pt.physio.billingTagline}</p>
      </div>
      <PhysioBillingOverview physiotherapistId={physioQuery.data.id} />
    </div>
  )
}

export function PhysioPatientsPage() {
  const { user } = useAuth()
  const [search, setSearch] = useState('')
  const [clinicalFilter, setClinicalFilter] = useState<string>('all')
  const [accountFilter, setAccountFilter] = useState<string>('all')

  const physioQuery = useQuery({
    queryKey: queryKeys.physiotherapist(user?.id ?? ''),
    queryFn: () => getPhysiotherapistByProfileId(user!.id),
    enabled: !!user?.id,
  })
  const patientsQuery = useQuery({
    queryKey: queryKeys.physioPatients(physioQuery.data?.id ?? ''),
    queryFn: () => getPhysioOwnedPatients(physioQuery.data!.id),
    enabled: !!physioQuery.data?.id,
  })

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase()
    return (patientsQuery.data ?? []).filter((p) => {
      const matchesSearch =
        !q ||
        p.full_name.toLowerCase().includes(q) ||
        (p.email ?? '').toLowerCase().includes(q) ||
        (p.phone ?? '').toLowerCase().includes(q)
      const matchesClinical = clinicalFilter === 'all' || p.clinical_status === clinicalFilter
      const matchesAccount = accountFilter === 'all' || p.account_status === accountFilter
      return matchesSearch && matchesClinical && matchesAccount
    })
  }, [patientsQuery.data, search, clinicalFilter, accountFilter])

  const practiceOpen = !physioQuery.data || canManagePractice(physioQuery.data)

  if (isNativeUi()) {
    const patientsError =
      patientsQuery.isError || physioQuery.isError
        ? 'Não foi possível carregar os pacientes'
        : null

    return (
      <PhysioPatientsMobileList
        patients={patientsQuery.data ?? []}
        loading={
          (patientsQuery.isLoading && !patientsQuery.data) ||
          (physioQuery.isLoading && !physioQuery.data)
        }
        error={patientsError}
        onRetry={() => {
          void physioQuery.refetch()
          void patientsQuery.refetch()
        }}
        practiceOpen={practiceOpen}
      />
    )
  }

  return (
    <div className="space-y-3 md:space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-2 md:gap-4">
        <h1 className="page-title hidden md:block">{pt.physio.patients}</h1>
        <Button asChild={practiceOpen} disabled={!practiceOpen} size="sm" className="ml-auto">
          {practiceOpen ? (
            <Link to={ROUTES.physio.patientNew}>
              <UserPlus className="mr-1.5 h-4 w-4" />
              {pt.physio.newPatient}
            </Link>
          ) : (
            <span>
              <UserPlus className="mr-1.5 h-4 w-4" />
              {pt.physio.newPatient}
            </span>
          )}
        </Button>
      </div>

      <div className="grid gap-2 md:grid-cols-3 md:gap-3">
        <Input
          placeholder="Buscar por nome, e-mail ou telefone"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        <Select value={clinicalFilter} onValueChange={setClinicalFilter}>
          <SelectTrigger><SelectValue placeholder="Status clínico" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Todos os status clínicos</SelectItem>
            {(Object.keys(CLINICAL_STATUS_LABELS) as PatientClinicalStatus[]).map((s) => (
              <SelectItem key={s} value={s}>{CLINICAL_STATUS_LABELS[s]}</SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Select value={accountFilter} onValueChange={setAccountFilter}>
          <SelectTrigger><SelectValue placeholder="Status da conta" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Todas as contas</SelectItem>
            {(Object.keys(ACCOUNT_STATUS_LABELS) as PatientAccountStatus[]).map((s) => (
              <SelectItem key={s} value={s}>{ACCOUNT_STATUS_LABELS[s]}</SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {(physioQuery.isLoading || patientsQuery.isLoading) && <LoadingSpinner />}
      {(physioQuery.isError || patientsQuery.isError) && !physioQuery.isLoading && !patientsQuery.isLoading && (
        <ErrorState
          message="Não foi possível carregar os pacientes"
          onRetry={() => {
            refetchAll([() => physioQuery.refetch(), () => patientsQuery.refetch()])
          }}
        />
      )}
      {!filtered.length &&
        !physioQuery.isLoading &&
        !patientsQuery.isLoading &&
        !physioQuery.isError &&
        !patientsQuery.isError && (
        <EmptyState
          title="Nenhum paciente encontrado"
          description="Cadastre seu primeiro paciente para iniciar avaliações e tratamentos."
        />
      )}
      <div className="overflow-hidden rounded-2xl bg-[var(--color-card)] md:space-y-0 md:rounded-none md:bg-transparent">
        {filtered.map((patient) => (
          <Link
            key={patient.id}
            to={ROUTES.physio.patient(patient.id)}
            className="app-list-row border-b border-[var(--color-border)]/50 last:border-0 hover:bg-[var(--color-accent)] md:mb-3 md:rounded-lg md:border md:border-[var(--color-border)] md:p-4"
          >
            <div className="min-w-0 space-y-0.5">
              <p className="truncate text-sm font-medium md:text-base">{patient.full_name}</p>
              <p className="truncate text-sm text-[var(--color-muted-foreground)]">
                {[patient.email, patient.city].filter(Boolean).join(' · ')}
              </p>
              <div className="flex flex-wrap gap-1.5 pt-1">
                <Badge variant="secondary">{CLINICAL_STATUS_LABELS[patient.clinical_status]}</Badge>
                <Badge variant={patient.account_status === 'active' ? 'success' : 'outline'}>
                  {ACCOUNT_STATUS_LABELS[patient.account_status]}
                </Badge>
              </div>
            </div>
            <ChevronRight className="size-4 shrink-0 text-[var(--color-muted-foreground)] md:size-5" />
          </Link>
        ))}
      </div>
    </div>
  )
}

export function PhysioPatientNewPage() {
  const { user } = useAuth()
  const physioQuery = useQuery({
    queryKey: queryKeys.physiotherapist(user?.id ?? ''),
    queryFn: () => getPhysiotherapistByProfileId(user!.id),
    enabled: !!user?.id,
  })

  if (physioQuery.isError && !physioQuery.data) {
    if (isNativeUi()) {
      return (
        <MobileErrorState
          message="Não foi possível carregar o cadastro"
          onRetry={() => {
            void physioQuery.refetch()
          }}
        />
      )
    }
    return (
      <ErrorState
        message="Não foi possível carregar o cadastro"
        onRetry={() => {
          void physioQuery.refetch()
        }}
      />
    )
  }

  if (!physioQuery.data) {
    if (isNativeUi()) return <MobileFirstPaintLoader label="Carregando cadastro" />
    return <LoadingSpinner className="mx-auto mt-8 h-8 w-8" />
  }

  if (!canManagePractice(physioQuery.data)) {
    return <p className="text-sm text-[var(--color-muted-foreground)]">{pt.saas.locked}</p>
  }

  return (
    <div className="mx-auto max-w-2xl space-y-3 md:space-y-6">
      <h1 className="page-title app-keep-title">{pt.physio.newPatient}</h1>
      <CreatePatientForm physiotherapistId={physioQuery.data.id} />
    </div>
    
  )
}

/** Stays mounted behind the other tabs, so it must not render again on every tab change. */
const RecordsPanel = memo(ClinicalRecordWorkspace)

const PATIENT_TABS = [
  { value: 'summary', label: 'Resumo' },
  { value: 'records', label: pt.physio.clinicalRecord },
  { value: 'plan', label: pt.physio.treatmentPlan },
  { value: 'appointments', label: 'Consultas' },
  { value: 'billing', label: pt.physio.billing },
  { value: 'timeline', label: pt.physio.timeline },
  { value: 'exercises', label: 'Exercícios' },
  { value: 'assign', label: pt.physio.assignExercise },
  { value: 'invite', label: 'Convite' },
]

const patientTabIndex = (value: string) => PATIENT_TABS.findIndex((item) => item.value === value)

/**
 * The tab moves at once and its panel mounts in a deferred render. After that the panel
 * stays mounted, so what was typed survives a tab change and coming back costs nothing.
 */
function PatientTabPanel({
  opened,
  children,
  ...props
}: ComponentProps<typeof TabsContent> & { opened: ReadonlySet<string> }) {
  const mounted = opened.has(props.value)
  return (
    <TabsContent {...props} forceMount={mounted || undefined}>
      {mounted ? children : null}
    </TabsContent>
  )
}

export function PhysioPatientDetailPage() {
  const { id } = useParams<{ id: string }>()
  const location = useLocation()
  const inviteSent = (location.state as { inviteSent?: boolean } | null)?.inviteSent
  const [searchParams] = useSearchParams()
  const [tab, setTab] = useState(() => searchParams.get('tab') ?? 'summary')
  const [direction, setDirection] = useState<'forward' | 'back'>('forward')
  const shownTab = useDeferredValue(tab)
  const [opened, setOpened] = useState<ReadonlySet<string>>(() => new Set([tab]))
  if (!opened.has(shownTab)) setOpened(new Set([...opened, shownTab]))
  const panelsRef = useRef<HTMLDivElement>(null)

  // A tab opened from the middle of a long page starts at the top of its own panel.
  useLayoutEffect(() => {
    const panels = panelsRef.current
    const scroller = panels?.closest('.app-main')
    if (!panels || !scroller) return
    const gap = Number.parseFloat(getComputedStyle(panels).scrollMarginTop) || 0
    const top = panels.getBoundingClientRect().top - scroller.getBoundingClientRect().top + scroller.scrollTop - gap
    if (scroller.scrollTop > top) scroller.scrollTop = Math.max(0, top)
  }, [shownTab])

  const changeTab = (next: string) => {
    setDirection(patientTabIndex(next) >= patientTabIndex(tab) ? 'forward' : 'back')
    setTab(next)
  }

  const openRecordsInPlace = (event: MouseEvent<HTMLAnchorElement>) => {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return
    event.preventDefault()
    changeTab('records')
  }
  const { user } = useAuth()

  const physioQuery = useQuery({
    queryKey: queryKeys.physiotherapist(user?.id ?? ''),
    queryFn: () => getPhysiotherapistByProfileId(user!.id),
    enabled: !!user?.id,
  })

  const patientQuery = useQuery({
    queryKey: queryKeys.patientDetail(id ?? ''),
    queryFn: () => getPatientById(id!),
    enabled: !!id,
  })

  const appointmentsQuery = useQuery({
    queryKey: queryKeys.appointments({ patientId: id }),
    queryFn: () => getAppointments({ patientId: id! }),
    enabled: !!id,
  })

  const assessmentQuery = useQuery({
    queryKey: [...queryKeys.clinicalRecords(id ?? ''), 'has-initial'],
    queryFn: () => hasInitialAssessment(id!),
    enabled: !!id,
  })

  const ready = !!physioQuery.data && !!patientQuery.data

  // The clinical form is the heaviest panel. It is built while the page is idle, not during the click.
  useEffect(() => {
    if (!ready || isNativeUi()) return
    const prepare = () =>
      startTransition(() => setOpened((current) => (current.has('records') ? current : new Set([...current, 'records']))))
    if (typeof window.requestIdleCallback !== 'function') {
      const timer = window.setTimeout(prepare, 600)
      return () => window.clearTimeout(timer)
    }
    const handle = window.requestIdleCallback(prepare, { timeout: 2000 })
    return () => window.cancelIdleCallback(handle)
  }, [ready])

  if (!physioQuery.data || patientQuery.isLoading) {
    if (isNativeUi()) return <MobileFirstPaintLoader label="Carregando paciente" />
    return <LoadingSpinner className="mx-auto mt-8 h-8 w-8" />
  }
  if (!patientQuery.data) {
    if (isNativeUi()) return <MobileErrorState message="Paciente não encontrado" />
    return <ErrorState message="Paciente não encontrado" />
  }

  const patient = patientQuery.data
  const nextAppointment = appointmentsQuery.data?.find(
    (a) => isUpcoming(a.scheduled_at) && !['cancelled', 'completed', 'no_show'].includes(a.status)
  )

  if (isNativeUi()) {
    return (
      <PhysioPatientHub
        patient={patient}
        physiotherapistId={physioQuery.data.id}
        invitedBy={user!.id}
        section={searchParams.get('tab')}
        appointments={appointmentsQuery.data ?? []}
        appointmentsLoading={appointmentsQuery.isLoading}
        nextAppointment={nextAppointment ?? null}
        hasAssessment={!!assessmentQuery.data}
        inviteSent={inviteSent}
        canManagePractice={canManagePractice(physioQuery.data)}
      />
    )
  }

  return (
    <div className="patient-page space-y-3 md:space-y-6">
        {inviteSent === true && (
          <p className="rounded-lg border border-green-200 bg-green-50 px-4 py-3 text-sm text-green-800">
            {pt.physio.inviteSentOnCreate}
          </p>
        )}
        {inviteSent === false && (
          <p className="rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">
            {pt.physio.inviteNotSentOnCreate}
          </p>
        )}
        <div className="patient-header flex flex-wrap items-start justify-between gap-3 md:gap-4">
          <div className="space-y-2">
            <h1 className="page-title app-keep-title">{patient.full_name}</h1>
            <div className="flex flex-wrap gap-2">
              <Badge variant="secondary">{CLINICAL_STATUS_LABELS[patient.clinical_status]}</Badge>
              <Badge variant={patient.account_status === 'active' ? 'success' : 'outline'}>
                {ACCOUNT_STATUS_LABELS[patient.account_status]}
              </Badge>
            </div>
            <p className="text-sm text-[var(--color-muted-foreground)]">
              {[patient.email, patient.phone].filter(Boolean).join(' · ')}
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            {!assessmentQuery.data && (
              <Button asChild>
                <Link to={`${ROUTES.physio.patient(patient.id)}?tab=records`} onClick={openRecordsInPlace}>
                  {pt.physio.startAssessment}
                </Link>
              </Button>
            )}
            <Button asChild variant="outline">
              <Link to={ROUTES.physio.patientReport(patient.id)}>
                <BarChart3 className="mr-2 h-4 w-4" />
                {pt.report.open}
              </Link>
            </Button>
            {canManagePractice(physioQuery.data) ? (
              <Button asChild variant="outline">
                <Link to={`${ROUTES.physio.appointmentNew}?patientId=${patient.id}`}>
                  {pt.physio.newAppointment}
                </Link>
              </Button>
            ) : (
              <Button variant="outline" disabled>{pt.physio.newAppointment}</Button>
            )}
          </div>
        </div>

        <Tabs value={tab} onValueChange={changeTab} data-direction={direction}>
          <GlassDock className="patient-dock">
            <TabsList variant="glass" className="w-full">
              {PATIENT_TABS.map((item) => (
                <TabsTrigger key={item.value} value={item.value}>
                  {item.label}
                </TabsTrigger>
              ))}
            </TabsList>
          </GlassDock>

          <div ref={panelsRef} className="patient-panels">
            <PatientTabPanel opened={opened} value="summary" className="space-y-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <Card>
                  <CardHeader><CardTitle className="text-base">{pt.physio.treatmentStatus}</CardTitle></CardHeader>
                  <CardContent>
                    <p className="text-lg font-semibold">{CLINICAL_STATUS_LABELS[patient.clinical_status]}</p>
                    <p className="text-sm text-[var(--color-muted-foreground)]">
                      {pt.physio.accountLabel}: {ACCOUNT_STATUS_LABELS[patient.account_status]}
                    </p>
                    <ClinicalStatusActions
                      patientId={patient.id}
                      physiotherapistId={physioQuery.data.id}
                      status={patient.clinical_status}
                    />
                  </CardContent>
                </Card>
                <Card>
                  <CardHeader><CardTitle className="text-base">{pt.patient.nextAppointment}</CardTitle></CardHeader>
                  <CardContent>
                    {nextAppointment ? (
                      <Link to={ROUTES.physio.appointment(nextAppointment.id)} className="text-[var(--color-primary)] hover:underline">
                        {new Date(nextAppointment.scheduled_at).toLocaleString('pt-BR')}
                      </Link>
                    ) : (
                      <p className="text-sm text-[var(--color-muted-foreground)]">{pt.common.noAppointment}</p>
                    )}
                  </CardContent>
                </Card>
              </div>
              <TreatmentPlanCard patientId={patient.id} />
              {!assessmentQuery.data && (
                <Card>
                  <CardContent className="flex items-center justify-between gap-4 py-5 md:pt-5">
                    <div>
                      <p className="font-medium">{pt.physio.awaitingAssessment}</p>
                      <p className="text-sm text-[var(--color-muted-foreground)]">
                        Realize a avaliação inicial para iniciar o plano terapêutico.
                      </p>
                    </div>
                    <Button asChild>
                      <Link to={`${ROUTES.physio.patient(patient.id)}?tab=records`} onClick={openRecordsInPlace}>
                        {pt.physio.startAssessment}
                      </Link>
                    </Button>
                  </CardContent>
                </Card>
              )}
            </PatientTabPanel>

            <PatientTabPanel opened={opened} value="records" className="space-y-4">
              <RecordsPanel physiotherapistId={physioQuery.data.id} patientId={patient.id} />
            </PatientTabPanel>
            <PatientTabPanel opened={opened} value="plan" className="space-y-4">
              <TreatmentPlanCard patientId={patient.id} />
              <DischargePlanButton patientId={patient.id} />
              <TreatmentPlanForm physiotherapistId={physioQuery.data.id} patientId={patient.id} />
            </PatientTabPanel>
            <PatientTabPanel opened={opened} value="appointments">
              <AppointmentList
                appointments={appointmentsQuery.data ?? []}
                loading={appointmentsQuery.isLoading}
                role="physiotherapist"
              />
            </PatientTabPanel>
            <PatientTabPanel opened={opened} value="billing">
              <PatientBillingPanel patientId={patient.id} physiotherapistId={physioQuery.data.id} />
            </PatientTabPanel>
            <PatientTabPanel opened={opened} value="timeline">
              <ClinicalTimeline patientId={patient.id} />
            </PatientTabPanel>
            <PatientTabPanel opened={opened} value="exercises">
              <PatientExerciseList patientId={patient.id} />
            </PatientTabPanel>
            <PatientTabPanel opened={opened} value="assign" className="space-y-4">
              <AssignExerciseForm patientId={patient.id} physiotherapistId={physioQuery.data.id} />
              <ExerciseLibraryEditor />
            </PatientTabPanel>
            <PatientTabPanel opened={opened} value="invite">
              <PatientInvitePanel
                patientId={patient.id}
                physiotherapistId={physioQuery.data.id}
                invitedBy={user!.id}
                email={patient.email}
                accountStatus={patient.account_status}
              />
            </PatientTabPanel>
          </div>
        </Tabs>
      </div>
    
  )
}

export function PhysioAppointmentNewPage() {
  const { user } = useAuth()
  const [searchParams] = useSearchParams()
  const preselectedPatientId = searchParams.get('patientId') ?? undefined
  const preselectedDate = searchParams.get('date') ?? undefined
  const preselectedTime = searchParams.get('time') ?? undefined
  const physioQuery = useQuery({
    queryKey: queryKeys.physiotherapist(user?.id ?? ''),
    queryFn: () => getPhysiotherapistByProfileId(user!.id),
    enabled: !!user?.id,
  })

  if (physioQuery.isError && !physioQuery.data) {
    if (isNativeUi()) {
      return (
        <MobileErrorState
          message="Não foi possível carregar a nova consulta"
          onRetry={() => {
            void physioQuery.refetch()
          }}
        />
      )
    }
    return (
      <ErrorState
        message="Não foi possível carregar a nova consulta"
        onRetry={() => {
          void physioQuery.refetch()
        }}
      />
    )
  }

  if (!physioQuery.data) {
    if (isNativeUi()) return <MobileFirstPaintLoader label="Carregando nova consulta" />
    return <LoadingSpinner className="mx-auto mt-8 h-8 w-8" />
  }

  if (!canManagePractice(physioQuery.data)) {
    return <p className="text-sm text-[var(--color-muted-foreground)]">{pt.saas.locked}</p>
  }

  return (
    <div className="mx-auto max-w-2xl space-y-3 md:space-y-6">
      <h1 className="page-title app-keep-title">{pt.physio.newAppointment}</h1>
      <PhysioCreateAppointmentForm
        physiotherapistId={physioQuery.data.id}
        preselectedPatientId={preselectedPatientId}
        preselectedDate={preselectedDate}
        preselectedTime={preselectedTime}
      />
    </div>
  )
}

export function PhysioAppointmentDetailPage() {
  const { id } = useParams<{ id: string }>()
  const { user } = useAuth()
  const physioQuery = useQuery({
    queryKey: queryKeys.physiotherapist(user?.id ?? ''),
    queryFn: () => getPhysiotherapistByProfileId(user!.id),
    enabled: !!user?.id,
  })
  const query = useQuery({
    queryKey: queryKeys.appointment(id!),
    queryFn: () => getAppointmentById(id!),
    enabled: !!id,
  })

  if (query.isLoading) {
    if (isNativeUi()) return <MobileFirstPaintLoader label="Carregando consulta" />
    return <LoadingSpinner className="mx-auto mt-8 h-8 w-8" />
  }
  if (query.error || !query.data) {
    if (isNativeUi()) return <MobileErrorState message="Consulta não encontrada" />
    return <ErrorState message="Consulta não encontrada" />
  }

  const recordAfterSession =
    physioQuery.data && query.data.status === 'completed' ? (
      isNativeUi() ? (
        <ClinicalRecordWorkspaceNative
          appointmentId={query.data.id}
          physiotherapistId={physioQuery.data.id}
          patientId={query.data.patient_id}
        />
      ) : (
        <ClinicalRecordWorkspace
          appointmentId={query.data.id}
          physiotherapistId={physioQuery.data.id}
          patientId={query.data.patient_id}
        />
      )
    ) : null

  if (isNativeUi()) {
    return (
      <div className="flex flex-col gap-4">
        <AppointmentSession appointment={query.data} role="physiotherapist" />
        {recordAfterSession}
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <AppointmentSession appointment={query.data} role="physiotherapist" />
      {recordAfterSession}
    </div>
  )
}

const physioProfileSchema = z.object({
  licenseNumber: z.string().optional(),
  province: z.string().optional(),
  experienceYears: z.coerce.number().optional(),
  bio: z.string().optional(),
})

const physioAccountSchema = z.object({
  fullName: z.string().min(2, 'Nome deve ter no mínimo 2 caracteres'),
  email: z.string().email('E-mail inválido'),
})

function ufLabel(code: string, name: string) {
  return `${code} (${name})`
}

function PhysioAccountForm({
  userId,
  currentName,
  currentEmail,
  native,
}: {
  userId: string
  currentName: string
  currentEmail: string
  native: boolean
}) {
  const queryClient = useQueryClient()
  const { register, handleSubmit, formState: { errors } } = useForm({
    resolver: zodResolver(physioAccountSchema),
    values: {
      fullName: currentName,
      email: currentEmail,
    },
  })

  const mutation = useMutation({
    mutationFn: async (data: z.infer<typeof physioAccountSchema>) => {
      await updateProfile(userId, { full_name: data.fullName })
      const emailChanged = data.email.trim().toLowerCase() !== currentEmail.trim().toLowerCase()
      if (emailChanged) await updateEmail(data.email.trim())
      return { emailChanged }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.profile(userId) })
    },
  })

  return (
    <Card>
      <CardHeader className="p-4 pb-2">
        <CardTitle className="text-base">{pt.patient.account}</CardTitle>
      </CardHeader>
      <CardContent className="pt-2">
        <form onSubmit={handleSubmit((data) => mutation.mutate(data))} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="physio-full-name">{pt.auth.fullName}</Label>
            <Input id="physio-full-name" autoComplete="name" {...register('fullName')} />
            {errors.fullName ? (
              <p className="text-sm text-[var(--color-destructive)]" role="alert">{errors.fullName.message}</p>
            ) : null}
          </div>
          <div className="space-y-2">
            <Label htmlFor="physio-email">{pt.auth.email}</Label>
            <Input id="physio-email" type="email" autoComplete="email" {...register('email')} />
            {errors.email ? (
              <p className="text-sm text-[var(--color-destructive)]" role="alert">{errors.email.message}</p>
            ) : null}
          </div>
          {mutation.isSuccess ? (
            <p className="text-sm text-green-600">
              {mutation.data?.emailChanged
                ? 'Conta atualizada. Confirme o novo e-mail na caixa de entrada.'
                : 'Conta atualizada.'}
            </p>
          ) : null}
          {mutation.error ? (
            <p className="text-sm text-[var(--color-destructive)]" role="alert">
              {(mutation.error as Error).message}
            </p>
          ) : null}
          <Button
            type="submit"
            size={native ? 'lg' : 'default'}
            className={native ? 'w-full' : undefined}
            disabled={mutation.isPending}
          >
            {mutation.isPending ? pt.common.loading : pt.common.save}
          </Button>
        </form>
      </CardContent>
    </Card>
  )
}

function PhysioPasswordForm({ native }: { native: boolean }) {
  const { register, handleSubmit, reset, formState: { errors } } = useForm({
    resolver: zodResolver(updatePasswordSchema),
  })

  const mutation = useMutation({
    mutationFn: (data: z.infer<typeof updatePasswordSchema>) => updatePassword(data.password),
    onSuccess: () => reset(),
  })

  return (
    <Card>
      <CardHeader className="p-4 pb-2">
        <CardTitle className="text-base">{pt.auth.password}</CardTitle>
      </CardHeader>
      <CardContent className="pt-2">
        <form onSubmit={handleSubmit((data) => mutation.mutate(data))} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="physio-new-password">{pt.auth.newPassword}</Label>
            <Input
              id="physio-new-password"
              type="password"
              autoComplete="new-password"
              {...register('password')}
            />
            {errors.password ? (
              <p className="text-sm text-[var(--color-destructive)]" role="alert">{errors.password.message}</p>
            ) : null}
          </div>
          <div className="space-y-2">
            <Label htmlFor="physio-confirm-password">{pt.auth.confirmPassword}</Label>
            <Input
              id="physio-confirm-password"
              type="password"
              autoComplete="new-password"
              {...register('confirmPassword')}
            />
            {errors.confirmPassword ? (
              <p className="text-sm text-[var(--color-destructive)]" role="alert">{errors.confirmPassword.message}</p>
            ) : null}
          </div>
          {mutation.isSuccess ? (
            <p className="text-sm text-green-600">Senha atualizada.</p>
          ) : null}
          {mutation.error ? (
            <p className="text-sm text-[var(--color-destructive)]" role="alert">
              {(mutation.error as Error).message}
            </p>
          ) : null}
          <Button
            type="submit"
            size={native ? 'lg' : 'default'}
            className={native ? 'w-full' : undefined}
            disabled={mutation.isPending}
          >
            {mutation.isPending ? pt.common.loading : pt.auth.saveNewPassword}
          </Button>
        </form>
      </CardContent>
    </Card>
  )
}

function PhysioProfessionalForm({
  physiotherapistId,
  userId,
  licenseNumber,
  province,
  experienceYears,
  bio,
  native,
}: {
  physiotherapistId: string
  userId: string
  licenseNumber: string
  province: string
  experienceYears?: number
  bio: string
  native: boolean
}) {
  const queryClient = useQueryClient()
  const { register, handleSubmit, setValue, watch } = useForm({
    resolver: zodResolver(physioProfileSchema),
    values: {
      licenseNumber,
      province,
      experienceYears,
      bio,
    },
  })

  const mutation = useMutation({
    mutationFn: (data: z.infer<typeof physioProfileSchema>) =>
      updatePhysiotherapist(physiotherapistId, {
        license_number: data.licenseNumber || null,
        province: data.province || null,
        experience_years: data.experienceYears ?? null,
        bio: data.bio || null,
      }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: queryKeys.physiotherapist(userId) }),
  })

  return (
    <Card>
      <CardHeader className="p-4 pb-2">
        <CardTitle className="text-base">{pt.physio.professionalProfile}</CardTitle>
      </CardHeader>
      <CardContent className="pt-2">
        <form onSubmit={handleSubmit((d) => mutation.mutate(d))} className="space-y-4">
          <div className="space-y-2">
            <Label>{pt.physio.licenseNumber}</Label>
            <Input {...register('licenseNumber')} />
          </div>
          <div className="space-y-2">
            <Label>{pt.clinicalRecord.province}</Label>
            <Select value={watch('province')} onValueChange={(v) => setValue('province', v)}>
              <SelectTrigger><SelectValue placeholder={pt.common.select} /></SelectTrigger>
              <SelectContent>
                {BRAZILIAN_UFS.map((uf) => (
                  <SelectItem key={uf.code} value={uf.code}>{ufLabel(uf.code, uf.name)}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-2">
            <Label>{pt.physio.experienceYears}</Label>
            <Input type="number" {...register('experienceYears')} />
          </div>
          <div className="space-y-2">
            <Label>{pt.physio.bio}</Label>
            <Textarea {...register('bio')} />
          </div>
          {mutation.isSuccess ? (
            <p className="text-sm text-green-600">Perfil profissional atualizado.</p>
          ) : null}
          {mutation.error ? (
            <p className="text-sm text-[var(--color-destructive)]" role="alert">
              {(mutation.error as Error).message}
            </p>
          ) : null}
          <Button
            type="submit"
            size={native ? 'lg' : 'default'}
            className={native ? 'w-full' : undefined}
            disabled={mutation.isPending}
          >
            {mutation.isPending ? pt.common.loading : pt.common.save}
          </Button>
        </form>
      </CardContent>
    </Card>
  )
}

export function PhysioProfilePage() {
  const { user, profile } = useAuth()
  const physioQuery = useQuery({
    queryKey: queryKeys.physiotherapist(user?.id ?? ''),
    queryFn: () => getPhysiotherapistByProfileId(user!.id),
    enabled: !!user?.id,
  })

  const native = isNativeUi()
  if (physioQuery.isLoading && !physioQuery.data) {
    if (native) return <MobileFirstPaintLoader label="Carregando perfil" />
    return <LoadingSpinner className="mx-auto mt-8 h-8 w-8" />
  }
  if (physioQuery.isError && !physioQuery.data) {
    if (native) {
      return (
        <MobileErrorState
          message="Não foi possível carregar o perfil"
          onRetry={() => {
            void physioQuery.refetch()
          }}
        />
      )
    }
    return (
      <ErrorState
        message="Não foi possível carregar o perfil"
        onRetry={() => {
          void physioQuery.refetch()
        }}
      />
    )
  }

  return (
    <div className={native ? 'mx-auto max-w-2xl space-y-4' : 'mx-auto max-w-2xl space-y-3 md:space-y-6'}>
        {native ? null : (
          <h1 className="page-title hidden md:block">{pt.physio.professionalProfile}</h1>
        )}
        {user ? (
          <PhysioAccountForm
            userId={user.id}
            currentName={profile?.full_name ?? ''}
            currentEmail={user.email ?? ''}
            native={native}
          />
        ) : null}
        <PhysioPasswordForm native={native} />
        {physioQuery.data && user ? (
          <PhysioProfessionalForm
            physiotherapistId={physioQuery.data.id}
            userId={user.id}
            licenseNumber={physioQuery.data.license_number ?? ''}
            province={physioQuery.data.province ?? ''}
            experienceYears={physioQuery.data.experience_years ?? undefined}
            bio={physioQuery.data.bio ?? ''}
            native={native}
          />
        ) : null}
        <BiometricUnlockSettings />
        {physioQuery.data && <AvailabilityEditor physiotherapistId={physioQuery.data.id} />}
      </div>
    
  )
}

export function PhysioNotificationsPage() {
  const { user } = useAuth()
  if (!user) {
    if (isNativeUi()) return <MobileFirstPaintLoader label="Carregando notificações" />
    return <LoadingSpinner className="mx-auto mt-8 h-8 w-8" />
  }
  if (isNativeUi()) return <PhysioNotificationsMobile userId={user.id} />
  return <NotificationInbox userId={user.id} />
}
