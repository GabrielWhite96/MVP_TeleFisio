import { useEffect, useRef, useState } from 'react'
import type { MrcFinding, MrcSideScores } from '@/entities/clinical-record/model/assessment-schema'
import {
  MRC_GRADE_MEANINGS,
  MRC_GRADES,
  MRC_MAX_SIDE_SCORE,
  MRC_MOVEMENTS,
  type MrcMovementId,
} from '@/entities/clinical-record/model/clinical-options'
import { emptyMrcFinding } from '@/entities/clinical-record/model/defaults'
import { normalizeMrcFinding, setMrcGrade, sumMrcSide } from '@/entities/clinical-record/model/mrc'
import { cn } from '@/shared/lib/utils'
import { pt } from '@/shared/config/i18n/pt'
import { isNativeUi } from '@/shared/native'
import { MobileSheet } from '@/widgets/layout/mobile-physio/mobile-sheet'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/shared/ui/dialog'

interface MrcBilateralFieldProps {
  value: MrcFinding | unknown
  onChange: (next: MrcFinding) => void
}

function GradePicker({
  movementLabel,
  sideTitle,
  grade,
  onChange,
}: {
  movementLabel: string
  sideTitle: string
  grade: number | null
  onChange: (grade: number | null) => void
}) {
  return (
    <div className="flex shrink-0 gap-0.5" role="group" aria-label={`${movementLabel}, ${sideTitle}`}>
      {MRC_GRADES.map((option) => (
        <button
          key={option}
          type="button"
          className={cn(
            'mrc-grade-btn h-8 w-7 rounded-md text-xs font-medium tabular-nums transition-colors duration-150',
            grade === option
              ? 'bg-[var(--color-primary)] text-[var(--color-primary-foreground)]'
              : 'bg-[var(--color-muted)] text-[var(--color-foreground)] hover:bg-[var(--color-accent)]'
          )}
          aria-pressed={grade === option}
          onClick={() => onChange(grade === option ? null : option)}
        >
          {option}
        </button>
      ))}
    </div>
  )
}

function SideTable({
  sideId,
  title,
  scores,
  onChangeGrade,
}: {
  sideId: 'left' | 'right'
  title: string
  scores: MrcSideScores
  onChangeGrade: (movementId: MrcMovementId, grade: number | null) => void
}) {
  const total = sumMrcSide(scores)
  const [pop, setPop] = useState(false)
  const prevTotal = useRef(total)

  useEffect(() => {
    if (prevTotal.current === total) return
    prevTotal.current = total
    setPop(false)
    const id = requestAnimationFrame(() => setPop(true))
    const clear = window.setTimeout(() => setPop(false), 280)
    return () => {
      cancelAnimationFrame(id)
      window.clearTimeout(clear)
    }
  }, [total])

  return (
    <div className="mrc-side-panel space-y-2 rounded-xl border border-[var(--color-border)] bg-[var(--color-card)] p-3">
      <div className="flex items-center justify-between gap-2">
        <h4 className="text-sm font-semibold tracking-tight">{title}</h4>
        <p
          className={cn('mrc-side-total font-semibold tabular-nums', pop && 'is-popping')}
          aria-live="polite"
        >
          <span className="text-xs font-medium text-[var(--color-muted-foreground)]">
            {pt.clinicalRecord.mrcSum}{' '}
          </span>
          <span className="text-base">{total}</span>
          <span className="text-xs text-[var(--color-muted-foreground)]">/{MRC_MAX_SIDE_SCORE}</span>
        </p>
      </div>

      <div className="space-y-1.5">
        {MRC_MOVEMENTS.map((movement, index) => (
          <div
            key={`${sideId}-${movement.id}`}
            className="mrc-row flex flex-col gap-1 sm:flex-row sm:items-center sm:gap-2"
            style={{ animationDelay: `${index * 35}ms` }}
          >
            <p className="min-w-0 flex-1 truncate text-sm">{movement.label}</p>
            <GradePicker
              movementLabel={movement.label}
              sideTitle={title}
              grade={scores[movement.id]}
              onChange={(grade) => onChangeGrade(movement.id, grade)}
            />
          </div>
        ))}
      </div>
    </div>
  )
}

function MrcHelpBody() {
  return (
    <div className="mrc-help-body space-y-5">
      <section className="mrc-help-block space-y-2">
        <h5 className="text-sm font-semibold">{pt.clinicalRecord.mrcHelpMovements}</h5>
        <ol className="space-y-1.5">
          {MRC_MOVEMENTS.map((movement) => (
            <li
              key={movement.id}
              className="mrc-help-item rounded-lg bg-[var(--color-muted)]/40 px-3 py-2 text-sm"
            >
              {movement.label}
            </li>
          ))}
        </ol>
      </section>

      <section className="mrc-help-block space-y-2" style={{ animationDelay: '80ms' }}>
        <h5 className="text-sm font-semibold">{pt.clinicalRecord.mrcHelpGrades}</h5>
        <ul className="space-y-1.5">
          {MRC_GRADE_MEANINGS.map((item) => (
            <li
              key={item.grade}
              className="mrc-help-item flex gap-3 rounded-lg border border-[var(--color-border)] px-3 py-2 text-sm"
              style={{ animationDelay: `${120 + item.grade * 40}ms` }}
            >
              <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md bg-[var(--color-primary)] text-xs font-bold text-[var(--color-primary-foreground)]">
                {item.grade}
              </span>
              <span className="pt-0.5 text-[var(--color-muted-foreground)]">{item.meaning}</span>
            </li>
          ))}
        </ul>
      </section>
    </div>
  )
}

function MrcHelpSheet() {
  const [open, setOpen] = useState(false)
  return (
    <>
      <button
        type="button"
        className="mrc-help-btn !size-11"
        aria-label={pt.clinicalRecord.mrcHelpAria}
        onClick={() => setOpen(true)}
      >
        ?
      </button>
      <MobileSheet
        open={open}
        onClose={() => setOpen(false)}
        title={pt.clinicalRecord.mrcHelpTitle}
        subtitle={pt.clinicalRecord.mrcHelpDescription}
      >
        <MrcHelpBody />
      </MobileSheet>
    </>
  )
}

function MrcHelpDialog() {
  if (isNativeUi()) return <MrcHelpSheet />
  return (
    <Dialog>
      <DialogTrigger asChild>
        <button type="button" className="mrc-help-btn" aria-label={pt.clinicalRecord.mrcHelpAria}>
          ?
        </button>
      </DialogTrigger>
      <DialogContent className="max-h-[85vh] max-w-lg overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{pt.clinicalRecord.mrcHelpTitle}</DialogTitle>
          <DialogDescription>{pt.clinicalRecord.mrcHelpDescription}</DialogDescription>
        </DialogHeader>
        <MrcHelpBody />
      </DialogContent>
    </Dialog>
  )
}

export function MrcBilateralField({ value, onChange }: MrcBilateralFieldProps) {
  const finding = normalizeMrcFinding(value ?? emptyMrcFinding())

  const update = (side: 'left' | 'right', movementId: MrcMovementId, grade: number | null) => {
    onChange(setMrcGrade(finding, side, movementId, grade))
  }

  return (
    <div className="mrc-field space-y-3">
      <div className="flex items-center gap-2">
        <p className="text-sm font-medium">{pt.clinicalRecord.mrc}</p>
        <MrcHelpDialog />
      </div>

      <div className="grid gap-3 lg:grid-cols-2">
        <SideTable
          sideId="left"
          title={pt.clinicalRecord.mrcLeft}
          scores={finding.left}
          onChangeGrade={(movementId, grade) => update('left', movementId, grade)}
        />
        <SideTable
          sideId="right"
          title={pt.clinicalRecord.mrcRight}
          scores={finding.right}
          onChangeGrade={(movementId, grade) => update('right', movementId, grade)}
        />
      </div>
    </div>
  )
}
