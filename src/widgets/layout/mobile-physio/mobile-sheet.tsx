import { useEffect, type ReactNode } from 'react'
import { X } from 'lucide-react'
import { cn } from '@/shared/lib/utils'
import { pt } from '@/shared/config/i18n/pt'
import { MP_MOTION, prefersReducedMotion, pressScaleClass, pressTransitionStyle } from './motion'

const SHEET_EASE = 'cubic-bezier(0.32, 0.72, 0, 1)'

export function MobileSheet({
  open,
  onClose,
  title,
  subtitle,
  children,
}: {
  open: boolean
  onClose: () => void
  title: string
  subtitle?: string
  children: ReactNode
}) {
  const reduce = prefersReducedMotion()
  const durationMs = reduce ? 0 : MP_MOTION.sheetMs
  const pressClass = pressScaleClass(reduce)
  const pressStyle = pressTransitionStyle(reduce)

  useEffect(() => {
    if (!open) return
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose()
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [open, onClose])

  useEffect(() => {
    if (!open) return
    const previous = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.body.style.overflow = previous
    }
  }, [open])

  return (
    <div
      className={cn(
        'mp-sheet fixed inset-0 z-50',
        open ? 'pointer-events-auto' : 'pointer-events-none'
      )}
      aria-hidden={!open}
    >
      <button
        type="button"
        className="mp-sheet-backdrop absolute inset-0 bg-[color-mix(in_oklab,var(--color-ink)_42%,transparent)]"
        aria-label={pt.common.close}
        onClick={onClose}
        style={{
          opacity: open ? 1 : 0,
          transition: reduce ? 'none' : `opacity ${durationMs}ms ${SHEET_EASE}`,
        }}
      />

      <div
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className={cn(
          'mp-sheet-panel absolute inset-x-0 bottom-0 flex max-h-[82dvh] flex-col',
          'rounded-t-[1.5rem] border border-[var(--mp-glass-border)] border-b-0',
          'bg-[var(--mp-glass-bg)] text-[var(--color-ink)]',
          'shadow-[0_-12px_32px_color-mix(in_oklab,var(--color-ink)_10%,transparent)]',
          'backdrop-blur-xl supports-[not(backdrop-filter)]:bg-[var(--mp-glass-fallback)]'
        )}
        style={{
          transform: open ? 'translateY(0)' : 'translateY(108%)',
          transition: reduce ? 'none' : `transform ${durationMs}ms ${SHEET_EASE}`,
          willChange: reduce ? undefined : 'transform',
        }}
      >
        <div className="flex items-center justify-center px-4 pt-3 pb-1">
          <div
            className="h-1 w-10 rounded-full bg-[color-mix(in_oklab,var(--color-ink)_14%,transparent)]"
            aria-hidden="true"
          />
        </div>

        <div className="flex items-start justify-between gap-3 px-4 pb-3">
          <div className="min-w-0">
            <p className="truncate font-display text-lg font-semibold tracking-tight">{title}</p>
            {subtitle ? (
              <p className="mt-0.5 truncate text-sm text-[var(--color-ink)]/55">{subtitle}</p>
            ) : null}
          </div>
          <button
            type="button"
            onClick={onClose}
            className={cn(
              'flex min-h-[var(--mp-hit)] min-w-[var(--mp-hit)] items-center justify-center rounded-xl text-[var(--color-ink)]/55 transition-transform',
              pressClass
            )}
            style={pressStyle}
            aria-label={pt.common.close}
          >
            <X className="size-5" aria-hidden="true" />
          </button>
        </div>

        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-3 pb-[max(1rem,env(safe-area-inset-bottom))]">
          {children}
        </div>
      </div>
    </div>
  )
}
