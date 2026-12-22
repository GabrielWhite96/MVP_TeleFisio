import type { ComponentProps, ReactNode } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import {
  BarChart3,
  CalendarDays,
  CalendarPlus,
  ChevronLeft,
  ClipboardList,
  Dumbbell,
  FileText,
  History,
  ListPlus,
  Send,
  Target,
  Wallet,
  type LucideIcon,
} from 'lucide-react'
import type { Patient } from '@/shared/types/database'
import {
  ACCOUNT_STATUS_LABELS,
  CLINICAL_STATUS_LABELS,
  ROUTES,
} from '@/shared/config/routes'
import { pt } from '@/shared/config/i18n/pt'
import { formatDateTime } from '@/shared/lib/dates'
import { cn } from '@/shared/lib/utils'
import { Badge } from '@/shared/ui/badge'
import { RichButton } from '@/shared/ui/spell/rich-button'
import { MP_MOTION, prefersReducedMotion } from '@/widgets/layout/mobile-physio/motion'
import { AppointmentList } from '@/widgets/dashboard/dashboard-widgets'
import { ClinicalRecordWorkspaceNative } from '@/features/clinical-record/ui/clinical-record-workspace-native'
import {
  PatientPlanSectionNative,
  TreatmentPlanCardNative,
} from '@/features/treatment-plan/ui/treatment-plan-native'
import { ClinicalStatusActionsNative } from '@/features/patients/ui/clinical-status-actions-native'
import { PatientBillingPanelNative } from '@/features/billing/ui/patient-billing-panel-native'
import { ClinicalTimelineNative } from '@/features/clinical-timeline/ui/clinical-timeline-native'
import {
  ExerciseAssignSectionNative,
  PatientExerciseListNative,
} from '@/features/exercises/ui/exercise-components-native'
import { PatientInvitePanelNative } from '@/features/patients/ui/patient-invite-panel-native'
import { MobileEmptyState, MobileFirstPaintLoader } from '@/widgets/layout/mobile-physio/mobile-states'
import { MobilePrimaryButton } from '@/widgets/layout/mobile-physio/mobile-controls'
import {
  PATIENT_HUB_SECTIONS,
  findPatientHubSection,
  patientHubSectionHref,
  type PatientHubSectionId,
} from '../model/patient-hub-sections'

type HubAppointments = ComponentProps<typeof AppointmentList>['appointments']

interface PatientHubProps {
  patient: Patient
  physiotherapistId: string
  invitedBy: string
  section: string | null
  appointments: HubAppointments
  appointmentsLoading?: boolean
  nextAppointment?: { id: string; scheduled_at: string } | null
  hasAssessment: boolean
  inviteSent?: boolean
  canManagePractice: boolean
}

const SECTION_ICONS: Record<PatientHubSectionId, LucideIcon> = {
  summary: ClipboardList,
  records: FileText,
  plan: Target,
  appointments: CalendarDays,
  billing: Wallet,
  timeline: History,
  exercises: Dumbbell,
  assign: ListPlus,
  invite: Send,
}

const FROM_HUB_STATE = { fromHub: true } as const

const surface = 'rounded-[1.35rem] bg-[var(--color-card)]'

function pressStyle(reduce: boolean) {
  return {
    transitionDuration: reduce ? '0ms' : `${MP_MOTION.uiMs}ms`,
  } as const
}

export function PhysioPatientHub(props: PatientHubProps) {
  const section = findPatientHubSection(props.section)

  if (section) {
    return (
      <PatientHubSectionScreen
        {...props}
        sectionId={section.id}
        sectionLabel={section.label}
      />
    )
  }

  return <PatientHubHome {...props} />
}

function PatientHubHome({
  patient,
  hasAssessment,
  inviteSent,
  canManagePractice,
}: PatientHubProps) {
  const reduce = prefersReducedMotion()
  const patientPath = ROUTES.physio.patient(patient.id)
  const recordsHref = patientHubSectionHref(patientPath, 'records')
  const newAppointmentHref = `${ROUTES.physio.appointmentNew}?patientId=${patient.id}`
  const contact = [patient.email, patient.phone].filter(Boolean).join(' · ')

  return (
    <div className="mx-auto flex w-full max-w-lg flex-col gap-6 px-4 pb-24 pt-1">
      {inviteSent === true ? (
        <p className="rounded-2xl bg-green-50 px-4 py-3 text-sm text-green-800">
          {pt.physio.inviteSentOnCreate}
        </p>
      ) : null}
      {inviteSent === false ? (
        <p className="rounded-2xl bg-amber-50 px-4 py-3 text-sm text-amber-800">
          {pt.physio.inviteNotSentOnCreate}
        </p>
      ) : null}

      <header className="space-y-3">
        <div className="space-y-1.5">
          <h1 className="font-display text-[1.625rem] font-semibold leading-tight tracking-tight text-[var(--color-ink)] break-words">
            {patient.full_name}
          </h1>
          {contact ? (
            <p className="truncate text-sm text-[var(--color-muted-foreground)]">{contact}</p>
          ) : null}
          <div className="flex flex-wrap gap-1.5 pt-0.5">
            <Badge variant="secondary" className="text-xs font-medium">
              {CLINICAL_STATUS_LABELS[patient.clinical_status]}
            </Badge>
            <Badge
              variant={patient.account_status === 'active' ? 'success' : 'outline'}
              className="text-xs font-medium"
            >
              {ACCOUNT_STATUS_LABELS[patient.account_status]}
            </Badge>
          </div>
        </div>

        <div className="flex flex-col gap-2">
          {!hasAssessment ? (
            <HubPrimaryAction to={recordsHref} state={FROM_HUB_STATE} reduce={reduce}>
              {pt.physio.startAssessment}
            </HubPrimaryAction>
          ) : canManagePractice ? (
            <HubPrimaryAction to={newAppointmentHref} reduce={reduce}>
              <CalendarPlus className="size-4" aria-hidden />
              {pt.physio.newAppointment}
            </HubPrimaryAction>
          ) : null}
          <div className="flex flex-wrap gap-2">
            {!hasAssessment && canManagePractice ? (
              <SecondaryAction to={newAppointmentHref} icon={CalendarPlus} label={pt.physio.newAppointment} reduce={reduce} />
            ) : null}
            <SecondaryAction
              to={ROUTES.physio.patientReport(patient.id)}
              icon={BarChart3}
              label={pt.report.open}
              reduce={reduce}
            />
          </div>
        </div>
      </header>

      <nav aria-label="Áreas do paciente">
        <ul className="grid grid-cols-3 gap-2.5">
          {PATIENT_HUB_SECTIONS.map((item) => {
            const Icon = SECTION_ICONS[item.id]
            return (
              <li key={item.id}>
                <Link
                  to={patientHubSectionHref(patientPath, item.id)}
                  state={FROM_HUB_STATE}
                  className={cn(
                    surface,
                    'flex h-full min-h-[6.25rem] flex-col justify-between gap-3 p-3.5',
                    'transition-transform active:scale-[0.97]',
                  )}
                  style={pressStyle(reduce)}
                >
                  <span className="flex size-9 items-center justify-center rounded-xl bg-[color-mix(in_oklab,var(--color-primary)_12%,transparent)] text-[var(--color-primary)]">
                    <Icon className="size-[1.125rem]" aria-hidden />
                  </span>
                  <span className="text-[0.8125rem] font-semibold leading-snug text-[var(--color-ink)]">
                    {item.label}
                  </span>
                </Link>
              </li>
            )
          })}
        </ul>
      </nav>
    </div>
  )
}

const hubPrimaryClassName =
  'h-auto min-h-[var(--mp-hit,2.75rem)] w-full justify-center gap-1.5 rounded-xl px-4 py-2.5 text-sm font-semibold shadow-md transition-[filter,transform] active:scale-[0.97]'

function HubPrimaryAction({
  to,
  state,
  reduce,
  children,
}: {
  to: string
  state?: typeof FROM_HUB_STATE
  reduce: boolean
  children: ReactNode
}) {
  return (
    <RichButton asChild color="teal" size="default" className={hubPrimaryClassName} style={pressStyle(reduce)}>
      <Link to={to} state={state}>
        {children}
      </Link>
    </RichButton>
  )
}

function SecondaryAction({
  to,
  icon: Icon,
  label,
  reduce,
}: {
  to: string
  icon: LucideIcon
  label: string
  reduce: boolean
}) {
  return (
    <Link
      to={to}
      className={cn(
        'inline-flex min-h-[var(--mp-hit,2.75rem)] min-w-[8.5rem] flex-1 items-center justify-center gap-1.5 rounded-xl border px-3.5 text-sm font-semibold',
        'border-[color-mix(in_oklab,var(--color-primary)_34%,transparent)]',
        'bg-[color-mix(in_oklab,var(--color-primary)_9%,var(--color-card))]',
        'text-[var(--color-primary)]',
        'shadow-[inset_0_1px_0_rgb(255_255_255/0.55)]',
        'transition-[transform,background-color,border-color] active:scale-[0.97]',
        'hover:border-[color-mix(in_oklab,var(--color-primary)_48%,transparent)]',
        'hover:bg-[color-mix(in_oklab,var(--color-primary)_14%,var(--color-card))]',
      )}
      style={pressStyle(reduce)}
    >
      <Icon className="size-4 shrink-0" aria-hidden />
      {label}
    </Link>
  )
}

function PatientHubSectionScreen({
  sectionId,
  sectionLabel,
  ...props
}: PatientHubProps & { sectionId: PatientHubSectionId; sectionLabel: string }) {
  const reduce = prefersReducedMotion()

  return (
    <div
      className={cn(
        'mx-auto flex w-full max-w-lg flex-col px-4 pt-1',
        sectionId === 'records' ? 'gap-1.5 pb-3' : 'gap-4 pb-24'
      )}
    >
      <header className="space-y-1">
        <PatientHubBackControl
          patientId={props.patient.id}
          patientName={props.patient.full_name}
          reduce={reduce}
        />
        <h1 className="sr-only">{sectionLabel}</h1>
      </header>

      <div className="space-y-4">
        <PatientHubSectionContent sectionId={sectionId} {...props} />
      </div>
    </div>
  )
}

function PatientHubBackControl({
  patientId,
  patientName,
  reduce,
}: {
  patientId: string
  patientName: string
  reduce: boolean
}) {
  const navigate = useNavigate()
  const location = useLocation()
  const fromHub = (location.state as { fromHub?: boolean } | null)?.fromHub === true
  const className =
    '-ml-2 inline-flex min-h-[var(--mp-hit,2.75rem)] max-w-full items-center gap-0.5 rounded-xl pr-3 pl-1 text-sm font-medium text-[var(--color-muted-foreground)] transition-transform active:scale-[0.97]'
  const content = (
    <>
      <ChevronLeft className="size-5 shrink-0" aria-hidden />
      <span className="sr-only">{pt.common.back} para </span>
      <span className="truncate">{patientName}</span>
    </>
  )

  if (fromHub) {
    return (
      <button type="button" onClick={() => navigate(-1)} className={className} style={pressStyle(reduce)}>
        {content}
      </button>
    )
  }

  return (
    <Link replace to={ROUTES.physio.patient(patientId)} className={className} style={pressStyle(reduce)}>
      {content}
    </Link>
  )
}

function PatientHubSectionContent({
  sectionId,
  patient,
  physiotherapistId,
  invitedBy,
  appointments,
  appointmentsLoading,
  nextAppointment,
  hasAssessment,
}: PatientHubProps & { sectionId: PatientHubSectionId }) {
  switch (sectionId) {
    case 'summary':
      return (
        <PatientHubSummary
          patient={patient}
          physiotherapistId={physiotherapistId}
          nextAppointment={nextAppointment ?? null}
          hasAssessment={hasAssessment}
        />
      )
    case 'records':
      return <ClinicalRecordWorkspaceNative physiotherapistId={physiotherapistId} patientId={patient.id} />
    case 'plan':
      return (
        <PatientPlanSectionNative patientId={patient.id} physiotherapistId={physiotherapistId} />
      )
    case 'appointments':
      return (
        <PatientHubAppointments
          patientId={patient.id}
          appointments={appointments}
          loading={appointmentsLoading}
        />
      )
    case 'billing':
      return <PatientBillingPanelNative patientId={patient.id} physiotherapistId={physiotherapistId} />
    case 'timeline':
      return <ClinicalTimelineNative patientId={patient.id} />
    case 'exercises':
      return (
        <PatientExerciseListNative
          patientId={patient.id}
          assignHref={patientHubSectionHref(ROUTES.physio.patient(patient.id), 'assign')}
        />
      )
    case 'assign':
      return (
        <ExerciseAssignSectionNative patientId={patient.id} physiotherapistId={physiotherapistId} />
      )
    case 'invite':
      return (
        <PatientInvitePanelNative
          patientId={patient.id}
          physiotherapistId={physiotherapistId}
          invitedBy={invitedBy}
          email={patient.email}
          accountStatus={patient.account_status}
        />
      )
  }
}

function PatientHubSummary({
  patient,
  physiotherapistId,
  nextAppointment,
  hasAssessment,
}: {
  patient: Patient
  physiotherapistId: string
  nextAppointment: { id: string; scheduled_at: string } | null
  hasAssessment: boolean
}) {
  return (
    <>
      {!hasAssessment ? (
        <section className={cn(surface, 'space-y-3 px-4 py-4')}>
          <div className="space-y-1">
            <h2 className="text-sm font-semibold text-[var(--color-ink)]">{pt.physio.awaitingAssessment}</h2>
            <p className="text-sm text-[var(--color-muted-foreground)]">
              Realize a avaliação inicial para iniciar o plano terapêutico.
            </p>
          </div>
          <RichButton
            asChild
            color="teal"
            size="default"
            className="h-auto min-h-[var(--mp-hit,2.75rem)] w-full justify-center rounded-xl px-4 py-2.5 text-sm font-semibold shadow-md transition-[filter,transform] active:scale-[0.97]"
          >
            <Link to={patientHubSectionHref(ROUTES.physio.patient(patient.id), 'records')}>
              {pt.physio.startAssessment}
            </Link>
          </RichButton>
        </section>
      ) : null}

      <section className={cn(surface, 'space-y-1 px-4 py-4')}>
        <h2 className="text-sm text-[var(--color-muted-foreground)]">{pt.physio.treatmentStatus}</h2>
        <p className="font-display text-lg font-semibold text-[var(--color-ink)]">
          {CLINICAL_STATUS_LABELS[patient.clinical_status]}
        </p>
        <p className="text-sm text-[var(--color-muted-foreground)]">
          {pt.physio.accountLabel}: {ACCOUNT_STATUS_LABELS[patient.account_status]}
        </p>
        <ClinicalStatusActionsNative
          patientId={patient.id}
          physiotherapistId={physiotherapistId}
          status={patient.clinical_status}
        />
      </section>

      <section className={cn(surface, 'space-y-1 px-4 py-4')}>
        <h2 className="text-sm text-[var(--color-muted-foreground)]">{pt.patient.nextAppointment}</h2>
        {nextAppointment ? (
          <Link
            to={ROUTES.physio.appointment(nextAppointment.id)}
            className="inline-flex min-h-[var(--mp-hit,2.75rem)] items-center font-display text-lg font-semibold text-[var(--color-primary)]"
          >
            {formatDateTime(nextAppointment.scheduled_at)}
          </Link>
        ) : (
          <p className="text-sm text-[var(--color-muted-foreground)]">{pt.common.noAppointment}</p>
        )}
      </section>

      <TreatmentPlanCardNative
        patientId={patient.id}
        emptyAction={
          <MobilePrimaryButton asChild>
            <Link to={patientHubSectionHref(ROUTES.physio.patient(patient.id), 'plan')}>
              {pt.treatmentPlan.create}
            </Link>
          </MobilePrimaryButton>
        }
      />
    </>
  )
}

function PatientHubAppointments({
  patientId,
  appointments,
  loading,
}: {
  patientId: string
  appointments: HubAppointments
  loading?: boolean
}) {
  if (loading) return <MobileFirstPaintLoader label="Carregando consultas" />
  if (appointments.length === 0) {
    return (
      <MobileEmptyState
        title="Nenhuma consulta com este paciente"
        description="Agende a primeira consulta para acompanhar o tratamento."
        action={
          <MobilePrimaryButton asChild>
            <Link to={`${ROUTES.physio.appointmentNew}?patientId=${patientId}`}>Agendar consulta</Link>
          </MobilePrimaryButton>
        }
      />
    )
  }
  return <AppointmentList appointments={appointments} role="physiotherapist" />
}
