import type { ComponentProps, ReactNode } from 'react'
import { cn } from '@/shared/lib/utils'
import { pt } from '@/shared/config/i18n/pt'
import { Button } from '@/shared/ui/button'
import { Label } from '@/shared/ui/input'
import { RichButton } from '@/shared/ui/spell/rich-button'
import { MobileSheet } from './mobile-sheet'
import { pressScaleClass, pressTransitionStyle } from './motion'

/** Minimum touch target for every control in the native phone shell. */
export const MOBILE_HIT = 'min-h-[var(--mp-hit,2.75rem)]'

/** Class overrides for desktop controls that must reach 44px on the native phone shell. */
export const NATIVE_TOUCH =
  'h-auto min-h-[var(--mp-hit,2.75rem)] md:h-auto md:min-h-[var(--mp-hit,2.75rem)] touch-manipulation'

export const MOBILE_SURFACE = 'rounded-[1.35rem] bg-[var(--color-card)]'

export function MobilePanel({
  title,
  description,
  action,
  children,
  className,
}: {
  title?: string
  description?: string
  action?: ReactNode
  children: ReactNode
  className?: string
}) {
  return (
    <section className={cn(MOBILE_SURFACE, 'space-y-3 p-4', className)}>
      {title || action ? (
        <header className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            {title ? (
              <h2 className="text-base font-semibold tracking-tight text-[var(--color-ink)]">{title}</h2>
            ) : null}
            {description ? (
              <p className="mt-0.5 text-sm leading-snug text-[var(--color-muted-foreground)]">{description}</p>
            ) : null}
          </div>
          {action ? <div className="shrink-0">{action}</div> : null}
        </header>
      ) : null}
      {children}
    </section>
  )
}

export function MobileField({
  label,
  htmlFor,
  hint,
  error,
  children,
}: {
  label: string
  htmlFor?: string
  hint?: string
  error?: string
  children: ReactNode
}) {
  return (
    <div className="space-y-1.5">
      <Label htmlFor={htmlFor}>{label}</Label>
      {children}
      {hint && !error ? (
        <p className="text-xs leading-snug text-[var(--color-muted-foreground)]">{hint}</p>
      ) : null}
      {error ? (
        <p role="alert" className="text-sm text-[var(--color-destructive)]">
          {error}
        </p>
      ) : null}
    </div>
  )
}

type PrimaryProps = Omit<ComponentProps<typeof RichButton>, 'color' | 'size'>

/** Primary action: teal, default size, full width, 44 pt. Never `sm`. */
export function MobilePrimaryButton({ className, children, ...props }: PrimaryProps) {
  return (
    <RichButton
      color="teal"
      className={cn(
        'h-auto w-full px-4 py-2.5 text-sm font-semibold touch-manipulation',
        MOBILE_HIT,
        className
      )}
      {...props}
    >
      {children}
    </RichButton>
  )
}

type SecondaryProps = Omit<ComponentProps<typeof Button>, 'size'>

export function MobileSecondaryButton({ className, variant = 'outline', children, ...props }: SecondaryProps) {
  return (
    <Button
      variant={variant}
      className={cn(
        'h-auto w-full px-4 py-2.5 text-sm font-semibold touch-manipulation md:h-auto md:min-h-[var(--mp-hit,2.75rem)]',
        MOBILE_HIT,
        pressScaleClass(),
        className
      )}
      style={pressTransitionStyle()}
      {...props}
    >
      {children}
    </Button>
  )
}

export interface MobileSegmentedOption<T extends string> {
  value: T
  label: string
  hint?: string
}

/** Single choice from two to four short options, each a full touch target. */
export function MobileSegmented<T extends string>({
  label,
  value,
  options,
  onChange,
  className,
}: {
  label: string
  value: T
  options: ReadonlyArray<MobileSegmentedOption<T>>
  onChange: (next: T) => void
  className?: string
}) {
  return (
    <div
      role="group"
      aria-label={label}
      className={cn(
        'grid gap-1.5 rounded-2xl bg-[color-mix(in_oklab,var(--color-ink)_6%,transparent)] p-1',
        options.length === 2 && 'grid-cols-2',
        options.length === 3 && 'grid-cols-3',
        options.length >= 4 && 'grid-cols-2',
        className
      )}
    >
      {options.map((option) => {
        const active = option.value === value
        return (
          <button
            key={option.value}
            type="button"
            aria-pressed={active}
            onClick={() => onChange(option.value)}
            className={cn(
              'flex flex-col items-center justify-center rounded-xl px-2 py-2 text-center text-sm font-medium touch-manipulation transition-[background-color,color,transform]',
              MOBILE_HIT,
              pressScaleClass(),
              active
                ? 'bg-[var(--color-card)] text-[var(--color-ink)] shadow-[var(--shadow-card)]'
                : 'text-[var(--color-muted-foreground)]'
            )}
            style={pressTransitionStyle()}
          >
            <span>{option.label}</span>
            {option.hint ? (
              <span className="text-xs font-normal text-[var(--color-muted-foreground)]">{option.hint}</span>
            ) : null}
          </button>
        )
      })}
    </div>
  )
}

export function MobileSheetActions({ children }: { children: ReactNode }) {
  return <div className="mt-4 flex flex-col gap-2">{children}</div>
}

export function MobileConfirmSheet({
  open,
  onClose,
  title,
  description,
  confirmLabel,
  cancelLabel = pt.common.cancel,
  pending = false,
  error,
  onConfirm,
}: {
  open: boolean
  onClose: () => void
  title: string
  description: string
  confirmLabel: string
  cancelLabel?: string
  pending?: boolean
  error?: string | null
  onConfirm: () => void
}) {
  return (
    <MobileSheet open={open} onClose={onClose} title={title}>
      <p className="text-sm leading-relaxed text-[var(--color-muted-foreground)]">{description}</p>
      {error ? (
        <p role="alert" className="mt-3 text-sm text-[var(--color-destructive)]">
          {error}
        </p>
      ) : null}
      <MobileSheetActions>
        <MobilePrimaryButton type="button" disabled={pending} onClick={onConfirm}>
          {confirmLabel}
        </MobilePrimaryButton>
        <MobileSecondaryButton type="button" variant="ghost" disabled={pending} onClick={onClose}>
          {cancelLabel}
        </MobileSecondaryButton>
      </MobileSheetActions>
    </MobileSheet>
  )
}
