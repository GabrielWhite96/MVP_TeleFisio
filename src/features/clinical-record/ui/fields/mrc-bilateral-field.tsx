import { useState } from 'react'
import { CircleHelp } from 'lucide-react'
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
    <div className="flex shrink-0 gap-1" role="group" aria-label={`${movementLabel}, ${sideTitle}`}>
      {MRC_GRADES.map((option) => (
        <button
          key={option}
          type="button"
          className={cn(
            'mrc-grade-btn rounded-[0.5rem] text-sm font-medium tabular-nums',
            'size-11',
            grade === option
              ? 'bg-[var(--color-primary)] text-[var(--color-primary-foreground)]'
              : 'border border-[var(--color-border)] bg-[var(--color-card)] text-[var(--color-foreground)] hover:bg-[var(--color-accent)]'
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

  return (
    <div className="mrc-side-panel space-y-3 rounded-[0.875rem] border border-[var(--color-border)] bg-[var(--color-card)] p-3">
      <div className="flex items-end justify-between gap-2">
        <h4 className="text-sm font-medium tracking-tight">{title}</h4>
        <p className="mrc-side-total tabular-nums" aria-live="polite">
          <span className="text-xs font-medium text-[var(--color-muted-foreground)]">
            {pt.clinicalRecord.mrcSum}{' '}
          </span>
          <span className="font-display text-2xl font-medium tracking-tight">{total}</span>
          <span className="text-xs text-[var(--color-muted-foreground)]">/{MRC_MAX_SIDE_SCORE}</span>
        </p>
      </div>

      <div className="space-y-2">
        {MRC_MOVEMENTS.map((movement) => (
          <div
            key={`${sideId}-${movement.id}`}
            className="flex flex-col gap-1.5 sm:flex-row sm:items-center sm:gap-2"
          >
            <p className="min-w-0 flex-1 text-sm">{movement.label}</p>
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
      <section className="space-y-2">
        <h5 className="text-sm font-medium">{pt.clinicalRecord.mrcHelpMovements}</h5>
        <ol className="space-y-1.5">
          {MRC_MOVEMENTS.map((movement) => (
            <li
              key={movement.id}
              className="rounded-[0.625rem] bg-[var(--color-muted)]/40 px-3 py-2 text-sm"
            >
              {movement.label}
            </li>
          ))}
        </ol>
      </section>

      <section className="space-y-2">
        <h5 className="text-sm font-medium">{pt.clinicalRecord.mrcHelpGrades}</h5>
        <ul className="space-y-1.5">
          {MRC_GRADE_MEANINGS.map((item) => (
            <li
              key={item.grade}
              className="flex gap-3 rounded-[0.625rem] border border-[var(--color-border)] px-3 py-2 text-sm"
            >
              <span className="flex size-7 shrink-0 items-center justify-center rounded-[0.5rem] bg-[var(--color-primary)] text-xs font-medium tabular-nums text-[var(--color-primary-foreground)]">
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

function HelpButton({
  onClick,
  className,
}: {
  onClick?: () => void
  className?: string
}) {
  const native = isNativeUi()
  return (
    <button
      type="button"
      className={cn('mrc-help-btn', native && 'mrc-help-btn-touch', className)}
      aria-label={pt.clinicalRecord.mrcHelpAria}
      onClick={onClick}
    >
      <CircleHelp aria-hidden className="size-4" strokeWidth={1.5} />
    </button>
  )
}

function MrcHelpSheet() {
  const [open, setOpen] = useState(false)
  return (
    <>
      <HelpButton onClick={() => setOpen(true)} />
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
        <HelpButton />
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

      <div className="grid gap-3 md:grid-cols-2">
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
