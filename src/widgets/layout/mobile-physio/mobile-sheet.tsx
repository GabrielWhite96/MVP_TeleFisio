import { useEffect, type ReactNode } from 'react'
import { X } from 'lucide-react'
import { cn } from '@/shared/lib/utils'
import { pt } from '@/shared/config/i18n/pt'
import { LiquidGlassLayers } from './liquid-glass-surface'
import { MP_MOTION, prefersReducedMotion, pressScaleClass, pressTransitionStyle } from './motion'

const SHEET_EASE = 'cubic-bezier(0.32, 0.72, 0, 1)'

export function MobileSheet({
  open,
  onClose,
  title,
  subtitle,
  children,
  disableRefraction = false,
}: {
  open: boolean
  onClose: () => void
  title: string
  subtitle?: string
  children: ReactNode
  /** Android opaque shell */
  disableRefraction?: boolean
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
      inert={!open}
    >
      <button
        type="button"
        className="mp-sheet-backdrop absolute inset-0 bg-[color-mix(in_oklab,var(--color-ink)_28%,transparent)]"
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
          'mp-sheet-panel mp-liquid-glass mp-liquid-glass--regular',
          'absolute flex max-h-[min(78dvh,calc(100dvh-var(--mp-sheet-top-clear)))] flex-col',
          'left-[var(--mp-sheet-inset)] right-[var(--mp-sheet-inset)]',
          'bottom-[var(--mp-sheet-bottom)]',
          'rounded-[var(--mp-sheet-radius)]',
          'text-[var(--color-ink)]'
        )}
        style={{
          transform: open ? 'translateY(0) scale(1)' : 'translateY(108%) scale(0.98)',
          opacity: open ? 1 : 0,
          transition: reduce
            ? 'none'
            : `transform ${durationMs}ms ${SHEET_EASE}, opacity ${durationMs}ms ${SHEET_EASE}`,
          willChange: reduce ? undefined : 'transform, opacity',
          transformOrigin: 'bottom center',
        }}
      >
        <LiquidGlassLayers bevel={36} strength={40} disabled={disableRefraction} />

        <div className="relative z-10 flex items-center justify-center px-5 pt-4 pb-2">
          <div
            className="h-1 w-10 rounded-full bg-[color-mix(in_oklab,var(--color-ink)_14%,transparent)]"
            aria-hidden="true"
          />
        </div>

        <div className="relative z-10 flex items-start justify-between gap-3 px-5 pb-4">
          <div className="min-w-0">
            <p className="truncate font-display text-lg font-semibold tracking-tight">{title}</p>
            {subtitle ? (
              <p className="mt-1 truncate text-sm text-[var(--color-ink)]/55">{subtitle}</p>
            ) : null}
          </div>
          <button
            type="button"
            onClick={onClose}
            className={cn(
              'flex min-h-[var(--mp-hit)] min-w-[var(--mp-hit)] shrink-0 items-center justify-center rounded-full',
              'bg-[color-mix(in_oklab,var(--color-ink)_6%,transparent)] text-[var(--color-ink)]/55 transition-transform',
              pressClass
            )}
            style={pressStyle}
            aria-label={pt.common.close}
          >
            <X className="size-5" aria-hidden="true" />
          </button>
        </div>

        <div className="relative z-10 min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 pb-[max(1.25rem,env(safe-area-inset-bottom))]">
          {children}
        </div>
      </div>
    </div>
  )
}
