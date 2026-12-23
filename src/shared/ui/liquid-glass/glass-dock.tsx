import { useEffect, useRef, type HTMLAttributes } from 'react'
import { cn } from '@/shared/lib/utils'

/** Sticky holder for a glass bar. Marks itself with `data-stuck` while content runs under it. */
export function GlassDock({ className, children, ...props }: HTMLAttributes<HTMLDivElement>) {
  const ref = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const dock = ref.current
    const scroller = dock?.closest<HTMLElement>('.app-main')
    if (!dock || !scroller) return
    let frame = 0
    const update = () => {
      frame = 0
      if (getComputedStyle(dock).position !== 'sticky') {
        dock.removeAttribute('data-stuck')
        return
      }
      const top = Number.parseFloat(getComputedStyle(dock).top) || 0
      // Chromium and Safari measure the sticky offset from inside the scroller padding.
      const padding = Number.parseFloat(getComputedStyle(scroller).paddingTop) || 0
      const offset = dock.getBoundingClientRect().top - scroller.getBoundingClientRect().top
      dock.toggleAttribute('data-stuck', scroller.scrollTop > 0 && offset <= top + padding + 1)
    }
    const schedule = () => {
      if (!frame) frame = window.requestAnimationFrame(update)
    }
    update()
    scroller.addEventListener('scroll', schedule, { passive: true })
    window.addEventListener('resize', schedule)
    return () => {
      window.cancelAnimationFrame(frame)
      scroller.removeEventListener('scroll', schedule)
      window.removeEventListener('resize', schedule)
    }
  }, [])

  return (
    <div ref={ref} className={cn('glass-dock', className)} {...props}>
      {children}
    </div>
  )
}
