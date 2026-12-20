import { useId, useMemo, useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Link, useNavigate } from 'react-router-dom'
import { createAppointment, getBookedSlots } from '@/entities/appointment/api/appointment-api'
import { getAvailability } from '@/entities/physiotherapist/api/physiotherapist-api'
import { getPhysioOwnedPatients } from '@/entities/patient/api/patient-api'
import { queryKeys } from '@/shared/api/query-keys'
import { selectItemClass } from '@/shared/ui/select-item-class'
import { FormError, FormSubmitButton, FormSurface } from '@/shared/ui/form-surface'
import { Input, Label, Textarea } from '@/shared/ui/input'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/shared/ui/select'
import { ErrorState, LoadingSpinner } from '@/shared/ui/states'
import { isNativeUi } from '@/shared/native'
import { MobileEmptyState, MobileErrorState, MobileFirstPaintLoader } from '@/widgets/layout/mobile-physio/mobile-states'
import { pressScaleClass } from '@/widgets/layout/mobile-physio/motion'
import { MODALITY_LABELS, ROUTES } from '@/shared/config/routes'
import { pt } from '@/shared/config/i18n/pt'
import { combineDateAndTime, generateTimeSlots } from '@/shared/lib/dates'
import type { AppointmentModality } from '@/shared/types/database'
import { cn } from '@/shared/lib/utils'

export function PhysioCreateAppointmentForm({
  physiotherapistId,
  preselectedPatientId,
  preselectedDate,
  preselectedTime,
}: {
  physiotherapistId: string
  preselectedPatientId?: string
  preselectedDate?: string
  preselectedTime?: string
}) {
  const navigate = useNavigate()
  const baseId = useId()
  const fieldId = (name: string) => `${baseId}-${name}`
  const queryClient = useQueryClient()
  const [patientId, setPatientId] = useState(preselectedPatientId ?? '')
  const [modality, setModality] = useState<AppointmentModality>('telehealth')
  const [date, setDate] = useState(preselectedDate ?? '')
  const [time, setTime] = useState(preselectedTime ?? '')
  const [duration, setDuration] = useState(60)
  const [homeAddress, setHomeAddress] = useState('')
  const [notes, setNotes] = useState('')

  const patientsQuery = useQuery({
    queryKey: queryKeys.physioPatients(physiotherapistId),
    queryFn: () => getPhysioOwnedPatients(physiotherapistId),
  })

  const availabilityQuery = useQuery({
    queryKey: queryKeys.availability(physiotherapistId),
    queryFn: () => getAvailability(physiotherapistId),
  })

  const bookedSlotsQuery = useQuery({
    queryKey: ['booked-slots', physiotherapistId, date],
    queryFn: () => getBookedSlots(physiotherapistId, date),
    enabled: !!date,
  })

  const selectedDate = date ? new Date(date + 'T12:00:00') : null
  const dayOfWeek = selectedDate?.getDay() ?? -1
  const dayAvailability = useMemo(
    () =>
      availabilityQuery.data?.filter(
        (a) => a.day_of_week === dayOfWeek && a.modality === modality
      ) ?? [],
    [availabilityQuery.data, dayOfWeek, modality]
  )

  const availableSlots = dayAvailability.flatMap((a) =>
    generateTimeSlots(a.start_time, a.end_time, duration, bookedSlotsQuery.data ?? [])
  )

  // Allow agenda-prefilled times even outside configured availability slots
  const slotsWithPrefill =
    time && !availableSlots.includes(time) ? [time, ...availableSlots] : availableSlots

  const mutation = useMutation({
    mutationFn: () => {
      const scheduledAt = combineDateAndTime(new Date(date + 'T12:00:00'), time)
      return createAppointment({
        patientId,
        physiotherapistId,
        modality,
        scheduledAt: scheduledAt.toISOString(),
        homeAddress: modality === 'home_visit' ? homeAddress || undefined : undefined,
        notes: notes || undefined,
        durationMinutes: duration,
      })
    },
    onSuccess: (appointment) => {
      queryClient.invalidateQueries({ queryKey: queryKeys.appointments() })
      queryClient.invalidateQueries({ queryKey: queryKeys.patientBilling(patientId) })
      queryClient.invalidateQueries({ queryKey: queryKeys.physioBillingOverview(physiotherapistId) })
      navigate(ROUTES.physio.appointment(appointment.id))
    },
  })

  const native = isNativeUi()

  if (patientsQuery.isLoading) {
    return native ? <MobileFirstPaintLoader /> : <LoadingSpinner />
  }

  if (patientsQuery.isError) {
    const retry = () => void patientsQuery.refetch()
    return native ? (
      <MobileErrorState message={pt.physio.loadPatientsError} onRetry={retry} />
    ) : (
      <ErrorState message={pt.physio.loadPatientsError} onRetry={retry} />
    )
  }

  if (native && !preselectedPatientId && (patientsQuery.data ?? []).length === 0) {
    return (
      <div className="rounded-[1.35rem] bg-[var(--color-card)]">
        <MobileEmptyState
          title={pt.physio.appointmentNeedsPatient}
          description={pt.physio.appointmentNeedsPatientHint}
          action={
            <Link
              to={ROUTES.physio.patientNew}
              className={cn(
                'inline-flex h-12 min-h-[var(--mp-hit,2.75rem)] touch-manipulation items-center justify-center rounded-2xl bg-[var(--color-primary)] px-6 text-base font-semibold text-[var(--color-primary-foreground)]',
                pressScaleClass(),
              )}
            >
              {pt.physio.createPatient}
            </Link>
          }
        />
      </div>
    )
  }

  return (
    <FormSurface title={pt.physio.newAppointment} className="space-y-4">
      <div className="space-y-2">
        <Label htmlFor={fieldId('patient')}>Paciente</Label>
        <Select value={patientId} onValueChange={setPatientId} disabled={!!preselectedPatientId}>
          <SelectTrigger id={fieldId('patient')}><SelectValue placeholder="Selecione o paciente" /></SelectTrigger>
          <SelectContent>
            {(patientsQuery.data ?? []).map((p) => (
              <SelectItem key={p.id} value={p.id} className={selectItemClass()}>{p.full_name}</SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
      <div className="space-y-2">
        <Label htmlFor={fieldId('modality')}>Modalidade</Label>
        <Select value={modality} onValueChange={(v) => setModality(v as AppointmentModality)}>
          <SelectTrigger id={fieldId('modality')}><SelectValue /></SelectTrigger>
          <SelectContent>
            {(Object.keys(MODALITY_LABELS) as AppointmentModality[]).map((m) => (
              <SelectItem key={m} value={m} className={selectItemClass()}>{MODALITY_LABELS[m]}</SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor={fieldId('date')}>Data</Label>
          <Input
            id={fieldId('date')}
            type="date"
            value={date}
            onChange={(e) => { setDate(e.target.value); setTime('') }}
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor={fieldId('duration')}>Duração (min)</Label>
          <Input
            id={fieldId('duration')}
            type="number"
            inputMode="numeric"
            min={15}
            step={15}
            value={duration}
            onChange={(e) => setDuration(Number(e.target.value) || 60)}
          />
        </div>
      </div>
      {date && (
        <div className="space-y-2">
          <Label id={fieldId('time-label')}>Horário</Label>
          {availabilityQuery.isError && <FormError>{pt.physio.availabilityError}</FormError>}
          {slotsWithPrefill.length === 0 && (
            <p className="text-sm text-[var(--color-muted-foreground)]">Sem horários disponíveis neste dia.</p>
          )}
          <div
            role="group"
            aria-labelledby={fieldId('time-label')}
            className={native ? 'grid grid-cols-4 gap-2' : 'flex flex-wrap gap-2'}
          >
            {slotsWithPrefill.map((slot) => (
              <button
                key={slot}
                type="button"
                aria-pressed={time === slot}
                onClick={() => setTime(slot)}
                className={cn(
                  'rounded-md border px-3 py-1.5 text-sm',
                  native && 'min-h-11 touch-manipulation rounded-xl px-0 py-2 text-base tabular-nums transition-transform',
                  native && pressScaleClass(),
                  time === slot
                    ? 'border-[var(--color-primary)] bg-[var(--color-primary)] text-[var(--color-primary-foreground)]'
                    : 'hover:bg-[var(--color-accent)]'
                )}
              >
                {slot}
              </button>
            ))}
          </div>
        </div>
      )}
      {modality === 'home_visit' && (
        <div className="space-y-2">
          <Label htmlFor={fieldId('address')}>Endereço</Label>
          <Input
            id={fieldId('address')}
            autoComplete="street-address"
            value={homeAddress}
            onChange={(e) => setHomeAddress(e.target.value)}
          />
        </div>
      )}
      <div className="space-y-2">
        <Label htmlFor={fieldId('notes')}>Observações</Label>
        <Textarea id={fieldId('notes')} value={notes} onChange={(e) => setNotes(e.target.value)} />
      </div>
      {mutation.error && <FormError>{(mutation.error as Error).message}</FormError>}
      <FormSubmitButton
        type="button"
        disabled={!patientId || !date || !time || mutation.isPending}
        aria-busy={mutation.isPending}
        onClick={() => mutation.mutate()}
      >
        {mutation.isPending ? pt.common.loading : pt.physio.scheduleAppointment}
      </FormSubmitButton>
    </FormSurface>
  )
}
