import { useEffect, useRef, useState } from 'react'
import type { MrcFinding, MrcSideScores } from '@/entities/clinical-record/model/assessment-schema'
import {
  MRC_GRADE_MEANINGS,
  MRC_MAX_SIDE_SCORE,
  MRC_MOVEMENTS,
  type MrcMovementId,
} from '@/entities/clinical-record/model/clinical-options'
import { emptyMrcFinding } from '@/entities/clinical-record/model/defaults'
import { normalizeMrcFinding, setMrcGrade, sumMrcSide } from '@/entities/clinical-record/model/mrc'
import { cn } from '@/shared/lib/utils'
import { pt } from '@/shared/config/i18n/pt'
import { Input } from '@/shared/ui/input'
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

function parseMrcGrade(raw: string): number | null {
  const trimmed = raw.trim()
  if (!trimmed) return null
  if (!/^[0-5]$/.test(trimmed)) return null
  return Number(trimmed)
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
    const clear = window.setTimeout(() => setPop(false), 520)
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
        {MRC_MOVEMENTS.map((movement, index) => {
          const grade = scores[movement.id]
          return (
            <div
              key={movement.id}
              className="mrc-row flex items-center gap-2"
              style={{ animationDelay: `${index * 35}ms` }}
            >
              <label
                htmlFor={`mrc-${sideId}-${movement.id}`}
                className="min-w-0 flex-1 truncate text-sm"
              >
                {movement.label}
              </label>
              <Input
                id={`mrc-${sideId}-${movement.id}`}
                inputMode="numeric"
                pattern="[0-5]"
                maxLength={1}
                placeholder="0-5"
                value={grade == null ? '' : String(grade)}
                onChange={(e) => {
                  const next = e.target.value
                  if (next === '') {
                    onChangeGrade(movement.id, null)
                    return
                  }
                  if (!/^[0-5]$/.test(next)) return
                  onChangeGrade(movement.id, parseMrcGrade(next))
                }}
                onKeyDown={(e) => {
                  if (
                    e.key.length === 1 &&
                    !e.ctrlKey &&
                    !e.metaKey &&
                    !e.altKey &&
                    !/^[0-5]$/.test(e.key)
                  ) {
                    e.preventDefault()
                  }
                }}
                className="mrc-grade-input h-11 w-14 shrink-0 px-2 text-center tabular-nums md:h-9"
                aria-label={`${movement.label}, ${title}`}
              />
            </div>
          )
        })}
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
        <button
          type="button"
          className="mrc-help-btn"
          aria-label={pt.clinicalRecord.mrcHelpAria}
        >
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
