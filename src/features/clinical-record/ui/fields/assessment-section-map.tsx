import { useEffect, useRef, useState } from 'react'
import { cn } from '@/shared/lib/utils'
import { pt } from '@/shared/config/i18n/pt'
import { isNativeUi } from '@/shared/native'
import { GlassBar, GlassDock } from '@/shared/ui/liquid-glass'

export interface AssessmentSectionMapItem {
  id: string
  title: string
}

interface AssessmentSectionMapProps {
  items: AssessmentSectionMapItem[]
  onSelect: (id: string) => void
}

/** Longest smooth scroll we wait for before the map follows the page again. */
const SCROLL_LOCK_MS = 1200

/** Short map of the clinical blocks. A tap opens the block and scrolls to it. */
export function AssessmentSectionMap(props: AssessmentSectionMapProps) {
  if (!props.items.length) return null
  return isNativeUi() ? <SectionMapNative {...props} /> : <SectionMapGlass {...props} />
}

/** The highlight follows the block that is being read. */
function SectionMapGlass({ items, onSelect }: AssessmentSectionMapProps) {
  const navRef = useRef<HTMLElement>(null)
  const lockedRef = useRef(false)
  const unlockRef = useRef<() => void>(() => undefined)
  const [current, setCurrent] = useState(items[0].id)
  // A block can leave the list when the sheet type changes.
  const activeId = items.some((item) => item.id === current) ? current : items[0].id

  useEffect(() => {
    const nav = navRef.current
    const scroller = nav?.closest<HTMLElement>('.app-main')
    if (!nav || !scroller) return
    let frame = 0
    const update = () => {
      frame = 0
      if (lockedRef.current || nav.closest('[data-state="inactive"]')) return
      const line = nav.getBoundingClientRect().bottom + 48
      let next = items[0].id
      for (const item of items) {
        const section = document.getElementById(item.id)
        if (section && section.getBoundingClientRect().top <= line) next = item.id
      }
      // The last blocks can be too short to reach the line, so the end of the page counts as the last one.
      if (scroller.scrollHeight - scroller.scrollTop - scroller.clientHeight < 2) next = items[items.length - 1].id
      setCurrent(next)
    }
    const onScroll = () => {
      if (!frame) frame = window.requestAnimationFrame(update)
    }
    scroller.addEventListener('scroll', onScroll, { passive: true })
    return () => {
      window.cancelAnimationFrame(frame)
      scroller.removeEventListener('scroll', onScroll)
    }
  }, [items])

  useEffect(() => () => unlockRef.current(), [])

  const select = (id: string) => {
    // Without the lock the highlight would stop at every block on the way.
    unlockRef.current()
    const scroller = navRef.current?.closest<HTMLElement>('.app-main')
    lockedRef.current = true
    const unlock = () => {
      lockedRef.current = false
      window.clearTimeout(timer)
      scroller?.removeEventListener('scrollend', unlock)
    }
    const timer = window.setTimeout(unlock, SCROLL_LOCK_MS)
    scroller?.addEventListener('scrollend', unlock)
    unlockRef.current = unlock
    setCurrent(id)
    onSelect(id)
  }

  return (
    <GlassDock className="assessment-section-dock">
      <nav ref={navRef} aria-label={pt.clinicalRecord.assessmentSectionMap} className="flex w-full min-w-0">
        <GlassBar variant="glass" activeSelector="[aria-current]" className="w-full">
          <ul className="lg-options">
            {items.map((item) => (
              <li key={item.id} className="flex flex-[1_0_auto]">
                <button
                  type="button"
                  aria-current={item.id === activeId ? 'location' : undefined}
                  onClick={() => select(item.id)}
                  className="lg-item"
                >
                  {item.title}
                </button>
              </li>
            ))}
          </ul>
        </GlassBar>
      </nav>
    </GlassDock>
  )
}

function SectionMapNative({ items, onSelect }: AssessmentSectionMapProps) {
  return (
    <nav
      aria-label={pt.clinicalRecord.assessmentSectionMap}
      className="assessment-section-map sticky top-0 z-20 -mx-1 overflow-x-auto bg-[var(--color-background)] px-1 py-2 shadow-[0_8px_12px_-12px_rgb(7_36_30_/_0.35)]"
    >
      <ul className="flex w-max min-w-full gap-1.5">
        {items.map((item) => (
          <li key={item.id}>
            <button
              type="button"
              onClick={() => onSelect(item.id)}
              className={cn(
                'inline-flex min-h-11 items-center rounded-[0.625rem] border border-[var(--color-border)] bg-[var(--color-card)] px-3 text-sm text-[var(--color-foreground)]',
                'transition-[background-color,border-color,color] duration-150',
                'hover:border-[var(--color-primary)] hover:text-[var(--color-primary)]',
                'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-ring)]'
              )}
            >
              {item.title}
            </button>
          </li>
        ))}
      </ul>
    </nav>
  )
}
