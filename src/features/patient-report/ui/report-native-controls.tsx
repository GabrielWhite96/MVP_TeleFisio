import { FileDown } from 'lucide-react'
import { pt } from '@/shared/config/i18n/pt'
import { cn } from '@/shared/lib/utils'
import { RichButton } from '@/shared/ui/spell/rich-button'
import { pressScaleClass, pressTransitionStyle } from '@/widgets/layout/mobile-physio/motion'

const copy = pt.report

interface PeriodOption<Value extends string> {
  value: Value
  label: string
}

export function ReportPeriodControl<Value extends string>({
  value,
  options,
  onChange,
}: {
  value: Value
  options: Array<PeriodOption<Value>>
  onChange: (value: Value) => void
}) {
  return (
    <div
      role="group"
      aria-label={copy.period}
      className="grid grid-cols-3 gap-1 rounded-2xl bg-[var(--color-muted)] p-1"
    >
      {options.map((option) => {
        const selected = option.value === value
        return (
          <button
            key={option.value}
            type="button"
            aria-pressed={selected}
            onClick={() => onChange(option.value)}
            style={pressTransitionStyle()}
            className={cn(
              'min-h-[var(--mp-hit,2.75rem)] touch-manipulation rounded-xl px-2 py-2 text-center text-sm font-semibold leading-tight',
              'transition-[background-color,color,transform]',
              pressScaleClass(),
              selected
                ? 'bg-[var(--color-card)] text-[var(--color-ink)] shadow-sm'
                : 'text-[var(--color-muted-foreground)]',
            )}
          >
            {option.label}
          </button>
        )
      })}
    </div>
  )
}

/** Docked above the bottom edge. The tab bar is hidden on the report, so the PDF action takes its place. */
export function ReportPdfDock({
  onDownload,
  generating,
  disabled,
  error,
}: {
  onDownload: () => void
  generating: boolean
  disabled: boolean
  error: string | null
}) {
  return (
    <div className="sticky bottom-[max(0.25rem,env(safe-area-inset-bottom))] z-20">
      <div className="mp-liquid-glass mp-liquid-glass--milky rounded-[1.5rem] p-2">
        {error ? (
          <p role="alert" className="relative z-10 px-2 pb-2 text-sm text-[var(--color-destructive)]">
            {error}
          </p>
        ) : null}
        <RichButton
          type="button"
          color="teal"
          size="lg"
          onClick={onDownload}
          disabled={disabled}
          aria-busy={generating}
          className="relative z-10 h-12 min-h-[var(--mp-hit,2.75rem)] w-full touch-manipulation rounded-2xl text-base"
        >
          <FileDown aria-hidden />
          {generating ? copy.generatingPdf : copy.print}
        </RichButton>
      </div>
    </div>
  )
}
