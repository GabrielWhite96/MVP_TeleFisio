import type { ReactNode } from 'react'
import { cn } from '@/shared/lib/utils'
import { Spinner } from '@/shared/ui/spell/spinner'
import { pressScaleClass } from './motion'

export function MobileEmptyState({
  title,
  description,
  action,
  className,
}: {
  title: string
  description?: string
  action?: ReactNode
  className?: string
}) {
  return (
    <div
      className={cn(
        'flex flex-col items-center justify-center px-6 py-10 text-center',
        className,
      )}
    >
      <h3 className="font-display text-lg font-semibold tracking-tight text-[var(--color-ink)]">
        {title}
      </h3>
      {description ? (
        <p className="mt-1.5 max-w-[18rem] text-sm leading-relaxed text-[var(--color-muted-foreground)]">
          {description}
        </p>
      ) : null}
      {action ? <div className="mt-5">{action}</div> : null}
    </div>
  )
}

export function MobileErrorState({
  message,
  onRetry,
  className,
}: {
  message: string
  onRetry?: () => void
  className?: string
}) {
  return (
    <div
      role="alert"
      className={cn(
        'flex flex-col items-center justify-center px-6 py-10 text-center',
        className,
      )}
    >
      <p className="max-w-[18rem] text-sm leading-relaxed text-[var(--color-destructive)]">{message}</p>
      {onRetry ? (
        <button
          type="button"
          onClick={onRetry}
          className={cn(
            'mt-4 inline-flex min-h-[var(--mp-hit,2.75rem)] min-w-[var(--mp-hit,2.75rem)] items-center justify-center rounded-xl px-4 text-sm font-semibold text-[var(--color-primary)]',
            pressScaleClass()
          )}
        >
          Tentar novamente
        </button>
      ) : null}
    </div>
  )
}

export function MobileFirstPaintLoader({
  label = 'Carregando',
  className,
}: {
  label?: string
  className?: string
}) {
  return (
    <div
      role="status"
      aria-label={label}
      className={cn('flex flex-col items-center justify-center gap-3 px-6 py-16', className)}
    >
      <Spinner size="lg" speed="normal" />
      <span className="sr-only">{label}</span>
    </div>
  )
}
