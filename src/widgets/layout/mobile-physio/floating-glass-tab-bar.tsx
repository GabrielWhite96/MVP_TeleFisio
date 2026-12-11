import { useLayoutEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { cn } from '@/shared/lib/utils'
import type { TabItem } from '@/widgets/layout/mobile/types'
import { LiquidGlassLayers } from './liquid-glass-surface'
import { MP_MOTION, prefersReducedMotion, pressScaleClass } from './motion'

const INDICATOR_EASE = 'cubic-bezier(0.77, 0, 0.175, 1)'

type IndicatorBox = { x: number; width: number }

export function FloatingGlassTabBar({
  items,
  isActive,
  onAction,
  disableRefraction = false,
}: {
  items: TabItem[]
  isActive: (href: string) => boolean
  onAction?: (id: string) => void
  /** Android opaque shell / tests */
  disableRefraction?: boolean
}) {
  const reduce = prefersReducedMotion()
  const navRef = useRef<HTMLElement>(null)
  const itemRefs = useRef<Array<HTMLElement | null>>([])
  const [indicator, setIndicator] = useState<IndicatorBox | null>(null)

  const activeIndex = items.findIndex(
    (item) => item.kind === 'link' && isActive(item.href)
  )

  useLayoutEffect(() => {
    const nav = navRef.current
    const activeEl = activeIndex >= 0 ? itemRefs.current[activeIndex] : null
    if (!nav || !activeEl) {
      setIndicator(null)
      return
    }

    const navBox = nav.getBoundingClientRect()
    const itemBox = activeEl.getBoundingClientRect()
    setIndicator({
      x: itemBox.left - navBox.left,
      width: itemBox.width,
    })
  }, [activeIndex, items])

  const transitionMs = reduce ? 0 : MP_MOTION.uiMs
  const indicatorMs = reduce ? 0 : MP_MOTION.indicatorMs
  const pressClass = pressScaleClass(reduce)

  return (
    <nav
      ref={navRef}
      aria-label="Navegação principal"
      className={cn(
        'mp-floating-tab-bar mp-liquid-glass mp-liquid-glass--milky',
        'pointer-events-auto fixed z-40 grid grid-cols-4 gap-1',
        'left-[var(--mp-tab-inset)] right-[var(--mp-tab-inset)] bottom-[var(--mp-tab-bottom)]',
        'rounded-[var(--mp-radius-bar)] px-1.5 py-1.5'
      )}
    >
      <LiquidGlassLayers bevel={22} strength={28} disabled={disableRefraction} />

      {indicator ? (
        <span
          className="pointer-events-none absolute top-1.5 bottom-1.5 left-0 z-[3] rounded-xl bg-[color-mix(in_oklab,var(--color-primary)_14%,transparent)]"
          style={{
            width: indicator.width,
            transform: `translateX(${indicator.x}px)`,
            transition: reduce ? 'none' : `transform ${indicatorMs}ms ${INDICATOR_EASE}`,
          }}
          aria-hidden
        />
      ) : null}

      {items.map((item, index) => {
        if (item.kind === 'action') {
          const Icon = item.icon
          return (
            <button
              key={item.id}
              type="button"
              ref={(el) => {
                itemRefs.current[index] = el
              }}
              onClick={() => onAction?.(item.id)}
              className={cn(
                'relative z-10 flex min-h-[var(--mp-hit)] flex-col items-center justify-center gap-0.5 rounded-xl text-[11px] font-bold text-[var(--color-ink)]/55 transition-transform',
                pressClass
              )}
              style={{ transitionDuration: `${transitionMs}ms` }}
            >
              <Icon className="size-5" aria-hidden />
              <span>{item.shortLabel ?? item.label}</span>
            </button>
          )
        }

        const Icon = item.icon
        const active = isActive(item.href)
        return (
          <Link
            key={item.href}
            to={item.href}
            ref={(el) => {
              itemRefs.current[index] = el
            }}
            aria-current={active ? 'page' : undefined}
            className={cn(
              'relative z-10 flex min-h-[var(--mp-hit)] flex-col items-center justify-center gap-0.5 rounded-xl text-[11px] font-bold transition-[transform,color]',
              pressClass,
              active ? 'text-[var(--color-primary)]' : 'text-[var(--color-ink)]/55'
            )}
            style={{ transitionDuration: `${transitionMs}ms` }}
          >
            <Icon className="size-5" aria-hidden />
            <span className="truncate px-0.5">{item.shortLabel ?? item.label.split(' ')[0]}</span>
          </Link>
        )
      })}
    </nav>
  )
}
