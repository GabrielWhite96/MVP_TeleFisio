import { useEffect, useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Plus, Trash2 } from 'lucide-react'
import { getAvailability, setAvailability } from '@/entities/physiotherapist/api/physiotherapist-api'
import { queryKeys } from '@/shared/api/query-keys'
import { Button } from '@/shared/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/shared/ui/card'
import { Input, Label } from '@/shared/ui/input'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/shared/ui/select'
import { ErrorState, LoadingSpinner } from '@/shared/ui/states'
import { getDayName } from '@/shared/lib/dates'
import { MODALITY_LABELS } from '@/shared/config/routes'
import { pt } from '@/shared/config/i18n/pt'
import { isNativeUi } from '@/shared/native'
import type { AppointmentModality } from '@/shared/types/database'
import { MobileSheet } from '@/widgets/layout/mobile-physio/mobile-sheet'
import {
  MobileConfirmSheet,
  MobilePrimaryButton,
  MobileSecondaryButton,
  MobileSheetActions,
  NATIVE_TOUCH,
} from '@/widgets/layout/mobile-physio/mobile-controls'
import {
  MobileEmptyState,
  MobileErrorState,
  MobileFirstPaintLoader,
} from '@/widgets/layout/mobile-physio/mobile-states'
import { pressScaleClass, pressTransitionStyle } from '@/widgets/layout/mobile-physio/motion'
import { cn } from '@/shared/lib/utils'

interface SlotDraft {
  day_of_week: number
  start_time: string
  end_time: string
  modality: AppointmentModality
}

const DAYS = [1, 2, 3, 4, 5, 6, 0]
const MODALITIES: AppointmentModality[] = ['telehealth', 'home_visit']

function emptySlot(): SlotDraft {
  return { day_of_week: 1, start_time: '09:00', end_time: '17:00', modality: 'telehealth' }
}

function toTimeInput(value: string) {
  return value.slice(0, 5)
}

interface AvailabilityEditorProps {
  physiotherapistId: string
}

export function AvailabilityEditor({ physiotherapistId }: AvailabilityEditorProps) {
  const queryClient = useQueryClient()
  const native = isNativeUi()
  const [slots, setSlots] = useState<SlotDraft[]>([])
  const [sheetIndex, setSheetIndex] = useState<number | null>(null)
  const [sheetMode, setSheetMode] = useState<'add' | 'edit'>('edit')
  const [pendingDelete, setPendingDelete] = useState<number | null>(null)

  const query = useQuery({
    queryKey: queryKeys.availability(physiotherapistId),
    queryFn: () => getAvailability(physiotherapistId),
    enabled: !!physiotherapistId,
  })

  useEffect(() => {
    if (!query.data) return
    if (query.data.length === 0) {
      setSlots([])
      return
    }
    setSlots(
      query.data.map((a) => ({
        day_of_week: a.day_of_week,
        start_time: toTimeInput(a.start_time),
        end_time: toTimeInput(a.end_time),
        modality: a.modality as AppointmentModality,
      }))
    )
  }, [query.data])

  const mutation = useMutation({
    mutationFn: () => setAvailability(physiotherapistId, slots),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.availability(physiotherapistId) })
    },
  })

  const updateSlot = (index: number, patch: Partial<SlotDraft>) => {
    setSlots((current) => current.map((slot, i) => (i === index ? { ...slot, ...patch } : slot)))
  }

  const editing = sheetIndex !== null ? slots[sheetIndex] : null

  if (native) {
    return (
      <section className="space-y-3 rounded-[1.35rem] bg-[var(--color-card)] p-4">
        <header className="flex items-center justify-between gap-3">
          <h2 className="text-base font-semibold tracking-tight text-[var(--color-ink)]">
            {pt.scheduling.availability}
          </h2>
          <button
            type="button"
            onClick={() => {
              setSlots((current) => {
                const next = [...current, emptySlot()]
                setSheetMode('add')
                setSheetIndex(next.length - 1)
                return next
              })
            }}
            className={cn(
              'inline-flex min-h-[var(--mp-hit,2.75rem)] items-center gap-1.5 rounded-xl px-3 text-sm font-semibold text-[var(--color-primary)] touch-manipulation',
              pressScaleClass(),
            )}
            style={pressTransitionStyle()}
          >
            <Plus className="size-4" aria-hidden />
            {pt.scheduling.addSlot}
          </button>
        </header>

        {query.isLoading ? <MobileFirstPaintLoader label="Carregando disponibilidade" /> : null}
        {query.isError && !query.isLoading ? (
          <MobileErrorState
            message="Não foi possível carregar a disponibilidade"
            onRetry={() => {
              void query.refetch()
            }}
          />
        ) : null}
        {!query.isLoading && !query.isError && slots.length === 0 ? (
          <MobileEmptyState
            title="Nenhum horário cadastrado"
            description="Adicione um horário para abrir a agenda."
          />
        ) : null}
        {!query.isError && slots.length > 0 ? (
          <ul className="divide-y divide-[var(--color-border)]/60 overflow-hidden rounded-2xl bg-[var(--color-muted)]/40">
            {slots.map((slot, index) => (
              <li key={`${slot.day_of_week}-${slot.start_time}-${index}`} className="flex items-stretch">
                <button
                  type="button"
                  onClick={() => {
                    setSheetMode('edit')
                    setSheetIndex(index)
                  }}
                  className={cn(
                    'flex min-h-[var(--mp-hit,2.75rem)] flex-1 items-center gap-3 px-3 py-3 text-left touch-manipulation',
                    pressScaleClass(),
                  )}
                  style={pressTransitionStyle()}
                >
                  <div className="min-w-0 flex-1">
                    <p className="font-medium text-[var(--color-ink)]">{getDayName(slot.day_of_week)}</p>
                    <p className="text-sm tabular-nums text-[var(--color-muted-foreground)]">
                      {slot.start_time} às {slot.end_time} · {MODALITY_LABELS[slot.modality]}
                    </p>
                  </div>
                </button>
                <button
                  type="button"
                  aria-label={`Remover horário de ${getDayName(slot.day_of_week)}`}
                  onClick={() => setPendingDelete(index)}
                  className="flex min-h-[var(--mp-hit,2.75rem)] min-w-[var(--mp-hit,2.75rem)] items-center justify-center text-[var(--color-muted-foreground)] touch-manipulation"
                >
                  <Trash2 className="size-4" aria-hidden />
                </button>
              </li>
            ))}
          </ul>
        ) : null}

        {mutation.isSuccess ? <p className="text-sm text-green-700">{pt.scheduling.saved}</p> : null}
        {mutation.error ? <p className="text-sm text-red-600">{(mutation.error as Error).message}</p> : null}
        <MobilePrimaryButton
          type="button"
          onClick={() => mutation.mutate()}
          disabled={mutation.isPending || query.isLoading || query.isError}
        >
          {mutation.isPending ? pt.common.loading : pt.scheduling.saveSlots}
        </MobilePrimaryButton>

        <MobileSheet
          open={editing !== null && sheetIndex !== null}
          onClose={() => setSheetIndex(null)}
          title={sheetMode === 'add' ? pt.scheduling.addSlot : 'Editar horário'}
          subtitle={editing ? getDayName(editing.day_of_week) : undefined}
        >
          {editing && sheetIndex !== null ? (
            <div className="space-y-4 pb-1">
              <SlotFields slot={editing} index={sheetIndex} onChange={updateSlot} native />
              <MobileSheetActions>
                <MobilePrimaryButton type="button" onClick={() => setSheetIndex(null)}>
                  Pronto
                </MobilePrimaryButton>
                <MobileSecondaryButton
                  type="button"
                  variant="ghost"
                  onClick={() => {
                    setPendingDelete(sheetIndex)
                    setSheetIndex(null)
                  }}
                >
                  Remover horário
                </MobileSecondaryButton>
              </MobileSheetActions>
            </div>
          ) : null}
        </MobileSheet>

        <MobileConfirmSheet
          open={pendingDelete !== null}
          onClose={() => setPendingDelete(null)}
          title="Remover horário"
          description="Este horário sai da disponibilidade. Salve depois para aplicar na agenda."
          confirmLabel="Remover"
          onConfirm={() => {
            if (pendingDelete === null) return
            setSlots((current) => current.filter((_, i) => i !== pendingDelete))
            setPendingDelete(null)
          }}
        />
      </section>
    )
  }

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between">
        <CardTitle>{pt.scheduling.availability}</CardTitle>
        <Button type="button" variant="outline" size="sm" onClick={() => setSlots((s) => [...s, emptySlot()])}>
          <Plus className="h-4 w-4" />
          {pt.scheduling.addSlot}
        </Button>
      </CardHeader>
      <CardContent className="space-y-4">
        {query.isLoading && <LoadingSpinner />}
        {query.isError && !query.isLoading ? (
          <ErrorState
            message="Não foi possível carregar a disponibilidade"
            onRetry={() => {
              void query.refetch()
            }}
          />
        ) : null}
        {!query.isLoading && !query.isError && slots.length === 0 ? (
          <p className="text-sm text-[var(--color-muted-foreground)]">
            Nenhum horário cadastrado. Adicione um horário para abrir a agenda.
          </p>
        ) : null}
        {!query.isError && slots.map((slot, index) => (
          <div key={index} className="grid gap-3 rounded-lg border p-4 sm:grid-cols-5 sm:items-end">
            <SlotFields slot={slot} index={index} onChange={updateSlot} />
            <Button
              type="button"
              variant="ghost"
              size="icon"
              disabled={slots.length === 0}
              onClick={() => setSlots((s) => s.filter((_, i) => i !== index))}
            >
              <Trash2 className="h-4 w-4" />
            </Button>
          </div>
        ))}
        {mutation.isSuccess && <p className="text-sm text-green-600">{pt.scheduling.saved}</p>}
        {mutation.error && <p className="text-sm text-red-600">{(mutation.error as Error).message}</p>}
        <Button onClick={() => mutation.mutate()} disabled={mutation.isPending || query.isLoading || query.isError}>
          {mutation.isPending ? pt.common.loading : pt.scheduling.saveSlots}
        </Button>
      </CardContent>
    </Card>
  )
}

function SlotFields({
  slot,
  index,
  onChange,
  native = false,
}: {
  slot: SlotDraft
  index: number
  onChange: (index: number, patch: Partial<SlotDraft>) => void
  native?: boolean
}) {
  return (
    <>
      <div className="space-y-2">
        <Label>{pt.scheduling.day}</Label>
        <Select
          value={String(slot.day_of_week)}
          onValueChange={(v) => onChange(index, { day_of_week: Number(v) })}
        >
          <SelectTrigger className={native ? NATIVE_TOUCH : undefined}>
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {DAYS.map((day) => (
              <SelectItem key={day} value={String(day)}>{getDayName(day)}</SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
      <div className="space-y-2">
        <Label>{pt.scheduling.start}</Label>
        <Input
          type="time"
          className={native ? NATIVE_TOUCH : undefined}
          value={slot.start_time}
          onChange={(e) => onChange(index, { start_time: e.target.value })}
        />
      </div>
      <div className="space-y-2">
        <Label>{pt.scheduling.end}</Label>
        <Input
          type="time"
          className={native ? NATIVE_TOUCH : undefined}
          value={slot.end_time}
          onChange={(e) => onChange(index, { end_time: e.target.value })}
        />
      </div>
      <div className="space-y-2">
        <Label>{pt.scheduling.modality}</Label>
        <Select
          value={slot.modality}
          onValueChange={(v) => onChange(index, { modality: v as AppointmentModality })}
        >
          <SelectTrigger className={native ? NATIVE_TOUCH : undefined}>
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {MODALITIES.map((m) => (
              <SelectItem key={m} value={m}>{MODALITY_LABELS[m]}</SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
    </>
  )
}
