import { useState } from 'react'
import { ChevronRight } from 'lucide-react'
import type { ClinicalRecord, ClinicalRecordType } from '@/shared/types/database'
import { Badge } from '@/shared/ui/badge'
import { formatDate, formatDateTime } from '@/shared/lib/dates'
import { cn } from '@/shared/lib/utils'
import { pt } from '@/shared/config/i18n/pt'
import { MOBILE_HIT, MOBILE_SURFACE } from '@/widgets/layout/mobile-physio/mobile-controls'
import { MobileSheet } from '@/widgets/layout/mobile-physio/mobile-sheet'
import { MobileEmptyState } from '@/widgets/layout/mobile-physio/mobile-states'
import { pressScaleClass, pressTransitionStyle } from '@/widgets/layout/mobile-physio/motion'
import {
  ClinicalRecordDetailBody,
  recordNextEvaluationHint,
  recordTypeLabel,
} from './clinical-record-detail-dialog'

const TYPE_VARIANT: Record<ClinicalRecordType, 'default' | 'secondary' | 'outline'> = {
  initial_assessment: 'default',
  evolution: 'secondary',
  reassessment: 'outline',
}

function preview(record: ClinicalRecord): string {
  return (
    record.assessment ||
    record.evolution ||
    record.treatment_plan ||
    record.observations ||
    ''
  )
}

export function ClinicalRecordListNative({ records }: { records: ClinicalRecord[] }) {
  const [selected, setSelected] = useState<ClinicalRecord | null>(null)

  if (!records.length) {
    return (
      <MobileEmptyState
        title={pt.clinicalRecord.emptyHistory}
        description={pt.clinicalRecord.emptyHistoryHint}
      />
    )
  }

  return (
    <>
      <ul className="flex flex-col gap-2">
        {records.map((record) => {
          const type = (record.record_type ?? 'evolution') as ClinicalRecordType
          const text = preview(record)
          return (
            <li key={record.id}>
              <button
                type="button"
                onClick={() => setSelected(record)}
                className={cn(
                  MOBILE_SURFACE,
                  MOBILE_HIT,
                  'flex w-full items-center gap-3 p-4 text-left touch-manipulation transition-transform',
                  pressScaleClass()
                )}
                style={pressTransitionStyle()}
              >
                <div className="min-w-0 flex-1 space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge variant={TYPE_VARIANT[type]}>{recordTypeLabel(record)}</Badge>
                    <span className="text-sm text-[var(--color-muted-foreground)]">
                      {formatDateTime(record.created_at)}
                    </span>
                  </div>
                  <p className="line-clamp-2 text-sm text-[var(--color-ink)]">
                    {text || pt.clinicalRecord.tapToOpen}
                  </p>
                  {record.next_evaluation_at ? (
                    <p className="text-xs text-[var(--color-muted-foreground)]">
                      {pt.clinicalRecord.nextEvaluation}: {formatDate(record.next_evaluation_at)}
                    </p>
                  ) : null}
                </div>
                <ChevronRight
                  className="size-4 shrink-0 text-[var(--color-muted-foreground)]"
                  aria-hidden="true"
                />
              </button>
            </li>
          )
        })}
      </ul>

      <MobileSheet
        open={!!selected}
        onClose={() => setSelected(null)}
        title={selected ? recordTypeLabel(selected) : pt.clinicalRecord.recordDetailHint}
        subtitle={
          selected
            ? `${formatDateTime(selected.created_at)} · ${recordNextEvaluationHint(selected)}`
            : undefined
        }
      >
        {selected ? <ClinicalRecordDetailBody record={selected} /> : null}
      </MobileSheet>
    </>
  )
}
