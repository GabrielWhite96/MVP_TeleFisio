import { useEffect, useId, useLayoutEffect, useRef, useState, type ReactNode, type Ref } from 'react'
import { cn } from '@/shared/lib/utils'
import { lensMapImage } from './lens-map'
import { useGlidingIndicator } from './use-gliding-indicator'

export type GlassBarVariant = 'glass' | 'segmented'

const MOVING_LENS = { width: 140, height: 44, radius: 22, bezel: 13, depth: 9, magnify: 0.12 } as const

/**
 * Only Chromium runs an SVG filter over the backdrop. Safari can accept the syntax
 * and draw nothing, so the check is for the engine and not for the CSS value.
 */
function supportsBackdropRefraction() {
  if (typeof navigator === 'undefined' || !('userAgentData' in navigator)) return false
  if (typeof CSS === 'undefined' || !CSS.supports?.('backdrop-filter', 'url(#a) blur(1px)')) return false
  return !window.matchMedia?.('(prefers-reduced-transparency: reduce), (prefers-contrast: more)').matches
}

function RefractionFilter({
  id,
  ref,
  map,
  width,
  height,
}: {
  id: string
  ref?: Ref<SVGFilterElement>
  map: { href: string; scale: number }
  width: number
  height: number
}) {
  return (
    <filter
      id={id}
      ref={ref}
      x={0}
      y={0}
      width={width}
      height={height}
      filterUnits="userSpaceOnUse"
      primitiveUnits="userSpaceOnUse"
      colorInterpolationFilters="sRGB"
    >
      <feImage href={map.href} x={0} y={0} width={width} height={height} preserveAspectRatio="none" result="map" />
      <feDisplacementMap in="SourceGraphic" in2="map" scale={map.scale} xChannelSelector="R" yChannelSelector="G" />
    </filter>
  )
}

interface GlassBarProps {
  children: ReactNode
  /** Finds the selected option inside `children`. */
  activeSelector: string
  /** `glass` floats over content. `segmented` is the opaque version for use inside a panel. */
  variant?: GlassBarVariant
  className?: string
}

/**
 * Capsule with one highlight that travels between options.
 *
 * The layers are siblings on purpose. An element with `backdrop-filter` hides the page
 * from its descendants, so a lens nested in the frosted layer would refract nothing.
 */
export function GlassBar({ children, activeSelector, variant = 'segmented', className }: GlassBarProps) {
  const rootRef = useRef<HTMLDivElement>(null)
  const scrollerRef = useRef<HTMLDivElement>(null)
  const contentRef = useRef<HTMLDivElement>(null)
  const pillRef = useRef<HTMLSpanElement>(null)
  const lensRef = useRef<HTMLSpanElement>(null)
  const lensBodyRef = useRef<HTMLSpanElement>(null)
  const lensFilterRef = useRef<SVGFilterElement>(null)
  const glowRef = useRef<HTMLSpanElement>(null)
  const filterId = `lg-${useId().replace(/[^a-zA-Z0-9]/g, '')}`
  const [refracts] = useState(supportsBackdropRefraction)
  const [size, setSize] = useState<{ width: number; height: number } | null>(null)

  useGlidingIndicator({ contentRef, scrollerRef, pillRef, lensRef, lensBodyRef, lensFilterRef }, activeSelector)

  useLayoutEffect(() => {
    const root = rootRef.current
    if (!root || !refracts || variant !== 'glass' || typeof ResizeObserver === 'undefined') return
    const measure = () => {
      const width = root.offsetWidth
      const height = root.offsetHeight
      if (!width || !height) return
      setSize((current) => (current?.width === width && current.height === height ? current : { width, height }))
    }
    measure()
    const observer = new ResizeObserver(measure)
    observer.observe(root)
    return () => observer.disconnect()
  }, [refracts, variant])

  // Fades the ends while there are options out of view.
  useEffect(() => {
    const root = rootRef.current
    const scroller = scrollerRef.current
    if (!root || !scroller) return
    const update = () => {
      const hidden = scroller.scrollWidth - scroller.clientWidth
      root.toggleAttribute('data-more-start', scroller.scrollLeft > 4)
      root.toggleAttribute('data-more-end', hidden - scroller.scrollLeft > 4)
    }
    update()
    scroller.addEventListener('scroll', update, { passive: true })
    const observer = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(update)
    observer?.observe(scroller)
    if (contentRef.current) observer?.observe(contentRef.current)
    return () => {
      scroller.removeEventListener('scroll', update)
      observer?.disconnect()
    }
  }, [])

  // The light follows the pointer. It writes to the node directly to avoid a render per move.
  useEffect(() => {
    const root = rootRef.current
    const glow = glowRef.current
    if (!root || !glow || variant !== 'glass') return
    const follow = (event: PointerEvent) => {
      const box = root.getBoundingClientRect()
      glow.style.transform = `translate(${event.clientX - box.left}px, ${event.clientY - box.top}px)`
    }
    const press = (event: PointerEvent) => {
      follow(event)
      root.setAttribute('data-pressed', '')
    }
    const release = () => root.removeAttribute('data-pressed')
    root.addEventListener('pointermove', follow, { passive: true })
    root.addEventListener('pointerdown', press, { passive: true })
    window.addEventListener('pointerup', release, { passive: true })
    window.addEventListener('pointercancel', release, { passive: true })
    return () => {
      root.removeEventListener('pointermove', follow)
      root.removeEventListener('pointerdown', press)
      window.removeEventListener('pointerup', release)
      window.removeEventListener('pointercancel', release)
    }
  }, [variant])

  const paneMap =
    refracts && size
      ? lensMapImage({ ...size, radius: size.height / 2, bezel: Math.min(20, size.height / 2), depth: 22 })
      : null
  const movingMap = refracts ? lensMapImage(MOVING_LENS) : null

  return (
    <div ref={rootRef} data-variant={variant} className={cn('lg-bar', className)}>
      {paneMap || movingMap ? (
        <svg width={0} height={0} className="lg-filters" aria-hidden="true">
          {paneMap && size ? <RefractionFilter id={`${filterId}-pane`} map={paneMap} {...size} /> : null}
          {movingMap ? (
            <RefractionFilter
              id={`${filterId}-lens`}
              ref={lensFilterRef}
              map={movingMap}
              width={MOVING_LENS.width}
              height={MOVING_LENS.height}
            />
          ) : null}
        </svg>
      ) : null}
      {variant === 'glass' ? (
        <>
          <span className="lg-shadow" aria-hidden="true" />
          <span
            className="lg-material"
            style={paneMap ? { backdropFilter: `blur(var(--lg-blur)) url(#${filterId}-pane) saturate(var(--lg-saturate))` } : undefined}
            aria-hidden="true"
          />
          <span className="lg-light" aria-hidden="true">
            <span ref={glowRef} className="lg-glow" />
          </span>
        </>
      ) : null}
      <div ref={scrollerRef} className="lg-scroller">
        <div ref={contentRef} className="lg-content">
          <span ref={pillRef} className="lg-pill" aria-hidden="true" />
          {children}
          <span ref={lensRef} className="lg-lens" aria-hidden="true">
            <span
              ref={lensBodyRef}
              className="lg-lens-body"
              style={movingMap ? { backdropFilter: `url(#${filterId}-lens)` } : undefined}
            />
          </span>
        </div>
      </div>
      <span className="lg-more lg-more-start" aria-hidden="true" />
      <span className="lg-more lg-more-end" aria-hidden="true" />
      {variant === 'glass' ? <span className="lg-rim" aria-hidden="true" /> : null}
    </div>
  )
}
