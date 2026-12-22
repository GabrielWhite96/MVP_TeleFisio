import type { ReactNode } from 'react'
import { cn } from '@/shared/lib/utils'
import { Label } from '@/shared/ui/input'
import { isNativeUi } from '@/shared/native'

interface ChoicePillsProps {
  label: string
  value: string
  options: ReadonlyArray<{ value: string; label: string }>
  onChange: (value: string) => void
  help?: ReactNode
}

export function ChoicePills({ label, value, options, onChange, help }: ChoicePillsProps) {
  const native = isNativeUi()
  return (
    <div className="space-y-2">
      <div className="flex items-center gap-2">
        <Label>{label}</Label>
        {help}
      </div>
      <div className="flex flex-wrap gap-1.5">
        {options.map((option) => (
          <button
            key={option.value}
            type="button"
            onClick={() => onChange(value === option.value ? '' : option.value)}
            className={cn(
              'rounded-[0.625rem] border px-2.5 py-1.5 text-sm transition-colors duration-150',
              'min-h-10',
              native && 'min-h-[var(--mp-hit,2.75rem)] touch-manipulation',
              value === option.value
                ? 'border-[var(--color-primary)] bg-[var(--color-primary)] text-[var(--color-primary-foreground)]'
                : 'border-[var(--color-border)] hover:bg-[var(--color-accent)]'
            )}
          >
            {option.label}
          </button>
        ))}
      </div>
    </div>
  )
}

interface YesNoPillsProps {
  label: string
  value: boolean | null
  onChange: (value: boolean | null) => void
}

export function YesNoPills({ label, value, onChange }: YesNoPillsProps) {
  const native = isNativeUi()
  return (
    <div className="space-y-2">
      <Label>{label}</Label>
      <div className="flex flex-wrap gap-1.5">
        {[
          { value: true, text: 'Sim' },
          { value: false, text: 'Não' },
        ].map((option) => (
          <button
            key={String(option.value)}
            type="button"
            onClick={() => onChange(value === option.value ? null : option.value)}
            className={cn(
              'rounded-[0.625rem] border px-3 py-1.5 text-sm transition-colors duration-150',
              'min-h-10',
              native && 'min-h-[var(--mp-hit,2.75rem)] min-w-[4.5rem] touch-manipulation',
              value === option.value
                ? 'border-[var(--color-primary)] bg-[var(--color-primary)] text-[var(--color-primary-foreground)]'
                : 'border-[var(--color-border)] hover:bg-[var(--color-accent)]'
            )}
          >
            {option.text}
          </button>
        ))}
      </div>
    </div>
  )
}
