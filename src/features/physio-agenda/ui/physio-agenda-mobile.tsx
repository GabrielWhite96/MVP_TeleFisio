import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { endOfDay, endOfMonth, startOfDay, startOfMonth } from 'date-fns'
import { CalendarPlus, ChevronLeft, ChevronRight, Link2 } from 'lucide-react'
import type { AppointmentWithRelations } from '@/entities/appointment/api/appointment-api'
import {
  agendaDayNumber,
  buildNewAppointmentHref,
  filterAppointmentsForDay,
  filterAppointmentsInRange,
  formatAgendaTime,
  getPatientDisplayName,
  getWeekDays,
  isSameAgendaDay,
  navigateAnchor,
  rangeLabel,
  statusDotClass,
} from '@/features/physio-agenda/model/agenda-utils'
import { GoogleCalendarConnectButton } from '@/features/physio-agenda/ui/google-calendar-connect'
import { CancelDialog } from '@/features/scheduling/ui/cancel-dialog'
import { RescheduleDialog } from '@/features/scheduling/ui/reschedule-dialog'
import { formatInTimeZone } from '@/shared/lib/dates'
import { APPOINTMENT_STATUS_LABELS, MODALITY_LABELS, ROUTES } from '@/shared/config/routes'
import { pt } from '@/shared/config/i18n/pt'
import { cn } from '@/shared/lib/utils'
import { RichButton } from '@/shared/ui/spell/rich-button'
import { MobileSheet } from '@/widgets/layout/mobile-physio/mobile-sheet'
import {
  MobileEmptyState,
  MobileErrorState,
  MobileFirstPaintLoader,
} from '@/widgets/layout/mobile-physio/mobile-states'
import { MP_MOTION, prefersReducedMotion } from '@/widgets/layout/mobile-physio/motion'

type MobileAgendaView = 'day' | 'list'
type MobileAgendaStatus = 'active' | 'closed' | 'all'

const CLOSED_STATUSES = new Set(['cancelled', 'no_show'])

function pressStyle(reduce: boolean) {
  return {
    transitionDuration: reduce ? '0ms' : `${MP_MOTION.uiMs}ms`,
  } as const
}

function matchesStatus(status: string, filter: MobileAgendaStatus) {
  if (filter === 'all') return true
  if (filter === 'closed') return CLOSED_STATUSES.has(status)
  return !CLOSED_STATUSES.has(status)
}

export function PhysioAgendaMobile({
  appointments,
  loading,
  error,
  onRetry,
  physiotherapistId,
}: {
  appointments: AppointmentWithRelations[]
  loading?: boolean
  error?: string | null
  onRetry?: () => void
  physiotherapistId: string
}) {
  const reduce = prefersReducedMotion()
  const [view, setView] = useState<MobileAgendaView>('day')
  const [statusFilter, setStatusFilter] = useState<MobileAgendaStatus>('active')
  const [anchor, setAnchor] = useState(() => new Date())
  const [selectedDay, setSelectedDay] = useState(() => new Date())
  const [createOpen, setCreateOpen] = useState(false)
  const [calendarOpen, setCalendarOpen] = useState(false)
  const [editTarget, setEditTarget] = useState<AppointmentWithRelations | null>(null)
  const [rescheduleTarget, setRescheduleTarget] = useState<AppointmentWithRelations | null>(null)
  const [cancelTarget, setCancelTarget] = useState<AppointmentWithRelations | null>(null)

  const visibleAppointments = useMemo(
    () => appointments.filter((a) => matchesStatus(a.status, statusFilter)),
    [appointments, statusFilter],
  )

  const weekDays = useMemo(() => getWeekDays(anchor), [anchor])

  const dayAppointments = useMemo(
    () => filterAppointmentsForDay(visibleAppointments, selectedDay),
    [visibleAppointments, selectedDay],
  )

  const listAppointments = useMemo(() => {
    const start = startOfMonth(anchor)
    const end = endOfMonth(anchor)
    return filterAppointmentsInRange(visibleAppointments, startOfDay(start), endOfDay(end))
  }, [visibleAppointments, anchor])

  const canChange = editTarget
    ? editTarget.status === 'scheduled' || editTarget.status === 'confirmed'
    : false

  if (loading) {
    return <MobileFirstPaintLoader label="Carregando agenda" />
  }

  if (error) {
    return <MobileErrorState message={error} onRetry={onRetry} />
  }

  return (
    <div className="relative mx-auto flex w-full max-w-lg flex-col gap-5 px-4 pb-24 pt-1">
      <header className="flex items-start justify-between gap-3">
        <h1 className="min-w-0 font-display text-[1.625rem] font-semibold leading-tight tracking-tight text-[var(--color-ink)]">
          {rangeLabel(view === 'day' ? selectedDay : anchor, view)}
        </h1>
        {physiotherapistId ? (
          <button
            type="button"
            onClick={() => setCalendarOpen(true)}
            className="inline-flex min-h-[var(--mp-hit,2.75rem)] min-w-[var(--mp-hit,2.75rem)] items-center justify-center rounded-xl text-[var(--color-ink)]/70 transition-transform active:scale-[0.97]"
            style={pressStyle(reduce)}
            aria-label={pt.agenda.googleConnect}
          >
            <Link2 className="size-5" aria-hidden />
          </button>
        ) : null}
      </header>

      <div
        role="tablist"
        aria-label="Visualização"
        className="grid grid-cols-2 gap-1 rounded-2xl bg-[var(--color-card)] p-1"
      >
        {([
          { id: 'day' as const, label: pt.agenda.viewDay },
          { id: 'list' as const, label: pt.agenda.viewList },
        ]).map((item) => {
          const selected = view === item.id
          return (
            <button
              key={item.id}
              type="button"
              role="tab"
              aria-selected={selected}
              onClick={() => {
                setView(item.id)
                if (item.id === 'day') {
                  setSelectedDay(anchor)
                } else {
                  setAnchor(selectedDay)
                }
              }}
              className={cn(
                'min-h-[var(--mp-hit,2.75rem)] rounded-xl text-sm font-semibold transition-transform active:scale-[0.98]',
                selected
                  ? 'bg-[var(--color-primary)] text-white shadow-[0_4px_12px_color-mix(in_oklab,var(--color-ink)_10%,transparent)]'
                  : 'text-[var(--color-ink)]/60',
              )}
              style={pressStyle(reduce)}
            >
              {item.label}
            </button>
          )
        })}
      </div>

      <div className="-mx-1 flex gap-1.5 overflow-x-auto px-1 pb-1" aria-label={pt.agenda.filterStatus}>
        {([
          { id: 'active' as const, label: 'Ativas' },
          { id: 'closed' as const, label: 'Canceladas e faltas' },
          { id: 'all' as const, label: 'Todas' },
        ]).map((item) => {
          const selected = statusFilter === item.id
          return (
            <button
              key={item.id}
              type="button"
              aria-pressed={selected}
              onClick={() => setStatusFilter(item.id)}
              className={cn(
                'shrink-0 rounded-full border px-3 text-sm font-medium touch-manipulation transition-transform active:scale-[0.97]',
                'min-h-[var(--mp-hit,2.75rem)]',
                selected
                  ? 'border-[var(--color-primary)] bg-[var(--color-primary)] text-white'
                  : 'border-[var(--color-border)] bg-[var(--color-card)] text-[var(--color-ink)]',
              )}
              style={pressStyle(reduce)}
            >
              {item.label}
            </button>
          )
        })}
      </div>

      <div className="flex items-center gap-1.5">
        <button
          type="button"
          onClick={() => {
            const now = new Date()
            setAnchor(now)
            setSelectedDay(now)
          }}
          className="min-h-[var(--mp-hit,2.75rem)] rounded-xl px-3 text-sm font-semibold text-[var(--color-ink)] transition-transform active:scale-[0.97]"
          style={pressStyle(reduce)}
        >
          {pt.agenda.today}
        </button>
        <button
          type="button"
          aria-label={pt.agenda.previous}
          onClick={() => {
            setAnchor((d) => {
              const next = navigateAnchor(d, view, -1)
              setSelectedDay(view === 'day' ? next : startOfMonth(next))
              return next
            })
          }}
          className="flex min-h-[var(--mp-hit,2.75rem)] min-w-[var(--mp-hit,2.75rem)] items-center justify-center rounded-xl text-[var(--color-ink)]/70 transition-transform active:scale-[0.97]"
          style={pressStyle(reduce)}
        >
          <ChevronLeft className="size-5" aria-hidden />
        </button>
        <button
          type="button"
          aria-label={pt.agenda.next}
          onClick={() => {
            setAnchor((d) => {
              const next = navigateAnchor(d, view, 1)
              setSelectedDay(view === 'day' ? next : startOfMonth(next))
              return next
            })
          }}
          className="flex min-h-[var(--mp-hit,2.75rem)] min-w-[var(--mp-hit,2.75rem)] items-center justify-center rounded-xl text-[var(--color-ink)]/70 transition-transform active:scale-[0.97]"
          style={pressStyle(reduce)}
        >
          <ChevronRight className="size-5" aria-hidden />
        </button>
      </div>

      {view === 'day' ? (
        <>
          <div className="-mx-1 flex gap-1.5 overflow-x-auto px-1 pb-1" aria-label="Dias da semana">
            {weekDays.map((day) => {
              const active = isSameAgendaDay(day, selectedDay)
              const count = filterAppointmentsForDay(visibleAppointments, day).length
              return (
                <button
                  key={day.toISOString()}
                  type="button"
                  onClick={() => {
                    setSelectedDay(day)
                    setAnchor(day)
                  }}
                  className={cn(
                    'flex min-h-[4.25rem] min-w-[3.1rem] flex-col items-center justify-center gap-1 rounded-2xl px-2 transition-transform active:scale-[0.97]',
                    active
                      ? 'bg-[var(--color-primary)] text-white'
                      : 'bg-[var(--color-card)] text-[var(--color-ink)]',
                  )}
                  style={pressStyle(reduce)}
                  aria-current={active ? 'date' : undefined}
                >
                  <span className={cn('text-[10px] font-bold uppercase', active ? 'text-white/80' : 'text-[var(--color-muted-foreground)]')}>
                    {formatInTimeZone(day, undefined, { weekday: 'short' })}
                  </span>
                  <span className="font-display text-lg font-semibold leading-none">{agendaDayNumber(day)}</span>
                  <span
                    className={cn(
                      'h-1 w-1 rounded-full',
                      count > 0 ? (active ? 'bg-white' : 'bg-[var(--color-primary)]') : 'bg-transparent',
                    )}
                    aria-hidden
                  />
                </button>
              )
            })}
          </div>

          <section aria-label={pt.agenda.selectedDay} className="space-y-3">
            {dayAppointments.length === 0 ? (
              <div className="rounded-[1.35rem] bg-[var(--color-card)]">
                <MobileEmptyState
                  title={statusFilter === 'closed' ? 'Nenhuma cancelada ou falta neste dia' : pt.agenda.noAppointmentsDay}
                  description={statusFilter === 'active' ? 'Que tal agendar a próxima?' : undefined}
                  action={
                    statusFilter === 'active' ? (
                      <RichButton
                        color="teal"
                        size="lg"
                        className="min-h-[var(--mp-hit,2.75rem)] rounded-xl"
                        onClick={() => setCreateOpen(true)}
                      >
                        <CalendarPlus className="size-4" aria-hidden />
                        Agendar para este dia
                      </RichButton>
                    ) : undefined
                  }
                />
              </div>
            ) : (
              <ul className="divide-y divide-[var(--color-border)]/60 overflow-hidden rounded-[1.35rem] bg-[var(--color-card)]">
                {dayAppointments.map((appointment, index) => (
                  <AppointmentRow
                    key={appointment.id}
                    appointment={appointment}
                    highlight={index === 0}
                    showDate={false}
                    reduce={reduce}
                    onOpen={() => setEditTarget(appointment)}
                  />
                ))}
              </ul>
            )}
          </section>
        </>
      ) : (
        <section aria-label={pt.agenda.viewList} className="space-y-3">
          {listAppointments.length === 0 ? (
            <div className="rounded-[1.35rem] bg-[var(--color-card)]">
              <MobileEmptyState
                title="Nenhuma consulta neste mês"
                description="Que tal agendar a próxima?"
              />
            </div>
          ) : (
            <ul className="divide-y divide-[var(--color-border)]/60 overflow-hidden rounded-[1.35rem] bg-[var(--color-card)]">
              {listAppointments.map((appointment) => (
                <AppointmentRow
                  key={appointment.id}
                  appointment={appointment}
                  highlight={false}
                  showDate
                  reduce={reduce}
                  onOpen={() => setEditTarget(appointment)}
                />
              ))}
            </ul>
          )}
        </section>
      )}

      <button
        type="button"
        onClick={() => setCreateOpen(true)}
        className={cn(
          'fixed z-30 inline-flex min-h-12 items-center gap-2 rounded-full px-4',
          'right-[max(1rem,env(safe-area-inset-right))]',
          'bottom-[calc(var(--mp-content-pad-bottom,4.75rem)+0.35rem)]',
          'bg-[var(--color-primary)] font-semibold text-white',
          'shadow-[0_8px_20px_color-mix(in_oklab,var(--color-ink)_16%,transparent)]',
          'transition-transform active:scale-[0.97]',
        )}
        style={pressStyle(reduce)}
        aria-label={pt.physio.newAppointment}
      >
        <CalendarPlus className="size-4" aria-hidden />
        {pt.physio.newAppointment}
      </button>

      <MobileSheet
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        title={pt.physio.newAppointment}
        subtitle={formatInTimeZone(selectedDay, undefined, {
          weekday: 'long',
          day: 'numeric',
          month: 'long',
        })}
      >
        <div className="flex flex-col gap-1 pb-2">
          <SheetLink
            to={buildNewAppointmentHref(selectedDay)}
            label="Agendar para este dia"
            onNavigate={() => setCreateOpen(false)}
            reduce={reduce}
          />
          <SheetLink
            to={ROUTES.physio.appointmentNew}
            label={pt.physio.scheduleAppointment}
            onNavigate={() => setCreateOpen(false)}
            reduce={reduce}
          />
          {physiotherapistId ? (
            <p className="px-3 pt-3 text-xs text-[var(--color-muted-foreground)]">
              {formatInTimeZone(selectedDay, undefined, { day: 'numeric', month: 'short' })} · {dayAppointments.length} consulta(s)
            </p>
          ) : null}
        </div>
      </MobileSheet>

      <MobileSheet
        open={calendarOpen}
        onClose={() => setCalendarOpen(false)}
        title="Google Agenda"
        subtitle="Sincronize as consultas com o calendário"
      >
        <div className="pb-2">
          {physiotherapistId ? (
            <GoogleCalendarConnectButton physiotherapistId={physiotherapistId} layout="native" />
          ) : null}
        </div>
      </MobileSheet>

      <MobileSheet
        open={!!editTarget}
        onClose={() => setEditTarget(null)}
        title={editTarget ? getPatientDisplayName(editTarget) : 'Consulta'}
        subtitle={
          editTarget
            ? `${formatInTimeZone(editTarget.scheduled_at, undefined, { day: 'numeric', month: 'short' })} · ${formatAgendaTime(editTarget.scheduled_at)} · ${MODALITY_LABELS[editTarget.modality]}`
            : undefined
        }
      >
        {editTarget ? (
          <div className="flex flex-col gap-1 pb-2">
            <SheetLink
              to={ROUTES.physio.appointment(editTarget.id)}
              label="Abrir consulta"
              onNavigate={() => setEditTarget(null)}
              reduce={reduce}
            />
            {editTarget.patient_id ? (
              <SheetLink
                to={ROUTES.physio.patient(editTarget.patient_id)}
                label="Ver paciente"
                onNavigate={() => setEditTarget(null)}
                reduce={reduce}
              />
            ) : null}
            {canChange ? (
              <>
                <SheetButton
                  label={pt.appointment.reschedule}
                  reduce={reduce}
                  onClick={() => {
                    setRescheduleTarget(editTarget)
                    setEditTarget(null)
                  }}
                />
                <SheetButton
                  label={pt.appointment.cancel}
                  reduce={reduce}
                  destructive
                  onClick={() => {
                    setCancelTarget(editTarget)
                    setEditTarget(null)
                  }}
                />
              </>
            ) : null}
          </div>
        ) : null}
      </MobileSheet>

      {rescheduleTarget ? (
        <RescheduleDialog
          appointmentId={rescheduleTarget.id}
          currentScheduledAt={rescheduleTarget.scheduled_at}
          open
          onOpenChange={(open) => {
            if (!open) setRescheduleTarget(null)
          }}
        />
      ) : null}

      {cancelTarget ? (
        <CancelDialog
          appointmentId={cancelTarget.id}
          open
          onOpenChange={(open) => {
            if (!open) setCancelTarget(null)
          }}
        />
      ) : null}
    </div>
  )
}

function AppointmentRow({
  appointment,
  highlight,
  showDate,
  reduce,
  onOpen,
}: {
  appointment: AppointmentWithRelations
  highlight: boolean
  showDate: boolean
  reduce: boolean
  onOpen: () => void
}) {
  const name = getPatientDisplayName(appointment)

  return (
    <li>
      <button
        type="button"
        onClick={onOpen}
        className={cn(
          'flex w-full min-h-[var(--mp-hit,2.75rem)] items-center gap-3 px-4 py-3.5 text-left transition-transform active:scale-[0.99]',
          highlight && 'bg-[color-mix(in_oklab,var(--color-primary)_8%,transparent)]',
        )}
        style={pressStyle(reduce)}
      >
        <div className="flex w-14 shrink-0 flex-col">
          <span className="font-display text-base font-semibold tabular-nums text-[var(--color-ink)]">
            {formatAgendaTime(appointment.scheduled_at)}
          </span>
          {showDate ? (
            <span className="text-xs text-[var(--color-muted-foreground)]">
              {formatInTimeZone(appointment.scheduled_at, undefined, { day: '2-digit', month: '2-digit' })}
            </span>
          ) : null}
        </div>
        <div className="min-w-0 flex-1">
          <p className="flex items-center gap-2 truncate font-medium text-[var(--color-ink)]">
            <span className={cn('size-1.5 shrink-0 rounded-full', statusDotClass(appointment.status))} aria-hidden />
            {name}
          </p>
          <p className="truncate text-sm text-[var(--color-muted-foreground)]">
            {MODALITY_LABELS[appointment.modality]} · {APPOINTMENT_STATUS_LABELS[appointment.status]}
          </p>
        </div>
        <ChevronRight className="size-4 shrink-0 text-[var(--color-muted-foreground)]" aria-hidden />
      </button>
    </li>
  )
}

function SheetLink({
  to,
  label,
  onNavigate,
  reduce,
}: {
  to: string
  label: string
  onNavigate: () => void
  reduce: boolean
}) {
  return (
    <Link
      to={to}
      onClick={onNavigate}
      className="flex min-h-[var(--mp-hit,2.75rem)] items-center justify-between gap-3 rounded-xl px-3 py-3 text-sm font-semibold text-[var(--color-ink)] transition-transform active:scale-[0.99]"
      style={pressStyle(reduce)}
    >
      {label}
      <ChevronRight className="size-4 shrink-0 text-[var(--color-muted-foreground)]" aria-hidden />
    </Link>
  )
}

function SheetButton({
  label,
  onClick,
  reduce,
  destructive = false,
}: {
  label: string
  onClick: () => void
  reduce: boolean
  destructive?: boolean
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        'flex min-h-[var(--mp-hit,2.75rem)] items-center justify-between gap-3 rounded-xl px-3 py-3 text-left text-sm font-semibold transition-transform active:scale-[0.99]',
        destructive ? 'text-[var(--color-destructive)]' : 'text-[var(--color-ink)]',
      )}
      style={pressStyle(reduce)}
    >
      {label}
      <ChevronRight className="size-4 shrink-0 text-[var(--color-muted-foreground)]" aria-hidden />
    </button>
  )
}
