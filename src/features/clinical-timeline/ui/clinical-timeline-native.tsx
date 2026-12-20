import { useQuery } from '@tanstack/react-query'
import { Calendar, ClipboardList, Dumbbell, HeartPulse } from 'lucide-react'
import { getPatientTimeline } from '@/entities/timeline/api/timeline-api'
import type { TimelineEventType } from '@/entities/timeline/api/timeline-api'
import { queryKeys } from '@/shared/api/query-keys'
import { formatDateTime } from '@/shared/lib/dates'
import { pt } from '@/shared/config/i18n/pt'
import { MOBILE_SURFACE } from '@/widgets/layout/mobile-physio/mobile-controls'
import {
  MobileEmptyState,
  MobileErrorState,
  MobileFirstPaintLoader,
} from '@/widgets/layout/mobile-physio/mobile-states'

const EVENT_ICONS: Record<TimelineEventType, typeof Calendar> = {
  clinical_record: ClipboardList,
  appointment: Calendar,
  exercise_completion: Dumbbell,
  check_in: HeartPulse,
}

const EVENT_LABELS: Record<TimelineEventType, string> = {
  clinical_record: pt.timeline.clinical_record,
  appointment: pt.timeline.appointment,
  exercise_completion: pt.timeline.exercise_completion,
  check_in: pt.timeline.check_in,
}

export function ClinicalTimelineNative({ patientId }: { patientId: string }) {
  const query = useQuery({
    queryKey: queryKeys.patientTimeline(patientId),
    queryFn: () => getPatientTimeline(patientId),
    enabled: !!patientId,
  })

  if (query.isLoading) return <MobileFirstPaintLoader label="Carregando linha do tempo" />
  if (query.error) {
    return (
      <MobileErrorState
        message="Não foi possível carregar a linha do tempo."
        onRetry={() => query.refetch()}
      />
    )
  }
  if (!query.data?.length) {
    return (
      <MobileEmptyState
        title={pt.timeline.empty}
        description="Registros clínicos, consultas, exercícios e check-ins do paciente aparecem aqui."
      />
    )
  }

  return (
    <ol className={`${MOBILE_SURFACE} space-y-4 p-4`}>
      {query.data.map((event) => {
        const Icon = EVENT_ICONS[event.event_type] ?? ClipboardList
        return (
          <li key={`${event.event_type}-${event.entity_id}`} className="flex gap-3">
            <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-[color-mix(in_oklab,var(--color-primary)_10%,var(--color-card))]">
              <Icon className="size-4 text-[var(--color-primary)]" aria-hidden="true" />
            </span>
            <div className="min-w-0 flex-1">
              <p className="text-sm text-[var(--color-muted-foreground)]">
                {EVENT_LABELS[event.event_type] ?? event.event_type}
              </p>
              <p className="break-words font-medium text-[var(--color-ink)]">{event.title}</p>
              <p className="text-sm text-[var(--color-muted-foreground)]">{formatDateTime(event.event_at)}</p>
            </div>
          </li>
        )
      })}
    </ol>
  )
}
