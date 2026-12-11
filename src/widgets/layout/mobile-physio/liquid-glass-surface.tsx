import { useEffect, useId, useLayoutEffect, useRef, useState, type CSSProperties } from 'react'

type GlassSize = { w: number; h: number }

/**
 * Bevel displacement map (lookbk / Apple liquid-glass rim).
 * Red = horizontal push, green = vertical; 128 = flat middle.
 * Rim samples further inward so the edge magnifies like thick glass.
 */
function bevelMapDataUrl(w: number, h: number, bevel: number): string {
  const hex = (v: number) => v.toString(16).padStart(2, '0')
  const ramp = (id: string, size: number, vertical: boolean) => {
    const t = Math.min(bevel, size / 2) / size
    const stops: Array<[number, number]> = [
      [0, 255],
      [t / 3, 185],
      [(t * 2) / 3, 142],
      [t, 128],
      [1 - t, 128],
      [1 - (t * 2) / 3, 113],
      [1 - t / 3, 70],
      [1, 0],
    ]
    const color = (v: number) => (vertical ? `#00${hex(v)}00` : `#${hex(v)}0000`)
    return (
      `<linearGradient id='${id}' x2='${vertical ? 0 : 1}' y2='${vertical ? 1 : 0}'>` +
      stops.map(([o, v]) => `<stop offset='${o}' stop-color='${color(v)}'/>`).join('') +
      '</linearGradient>'
    )
  }
  const svg =
    `<svg xmlns='http://www.w3.org/2000/svg' width='${w}' height='${h}'>` +
    ramp('x', w, false) +
    ramp('y', h, true) +
    `<rect width='${w}' height='${h}' fill='url(#x)'/>` +
    `<rect width='${w}' height='${h}' fill='url(#y)' style='mix-blend-mode:screen'/></svg>`
  return `data:image/svg+xml,${encodeURIComponent(svg)}`
}

function usePrefersReducedTransparency(): boolean {
  const [reduced, setReduced] = useState(false)
  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return
    const mq = window.matchMedia('(prefers-reduced-transparency: reduce)')
    const update = () => setReduced(mq.matches)
    update()
    mq.addEventListener('change', update)
    return () => mq.removeEventListener('change', update)
  }, [])
  return reduced
}

function usePrefersMoreContrast(): boolean {
  const [more, setMore] = useState(false)
  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return
    const mq = window.matchMedia('(prefers-contrast: more)')
    const update = () => setMore(mq.matches)
    update()
    mq.addEventListener('change', update)
    return () => mq.removeEventListener('change', update)
  }, [])
  return more
}

/**
 * Chromium-only SVG refraction layer. Frost / specular / tint live on the
 * parent `.mp-liquid-glass` via CSS so Safari/Firefox keep a finished look
 * when they ignore `backdrop-filter: url(...)`.
 *
 * Mount as the first child of an element with `.mp-liquid-glass`.
 */
export function LiquidGlassLayers({
  bevel = 28,
  strength = 36,
  disabled = false,
}: {
  bevel?: number
  strength?: number
  /** Force-off (Android opaque shell, etc.) */
  disabled?: boolean
}) {
  const hostRef = useRef<HTMLSpanElement>(null)
  const reactId = useId().replace(/[^a-zA-Z0-9]/g, '')
  const filterId = `mp-liquid-lens-${reactId}`
  const [size, setSize] = useState<GlassSize | null>(null)
  const reducedTransparency = usePrefersReducedTransparency()
  const moreContrast = usePrefersMoreContrast()

  useLayoutEffect(() => {
    if (disabled || reducedTransparency || moreContrast) {
      setSize(null)
      return
    }
    const host = hostRef.current?.parentElement
    if (!host || typeof ResizeObserver === 'undefined') return
    const measure = () => {
      const w = Math.max(1, Math.round(host.offsetWidth))
      const h = Math.max(1, Math.round(host.offsetHeight))
      setSize((prev) => (prev && prev.w === w && prev.h === h ? prev : { w, h }))
    }
    measure()
    const ro = new ResizeObserver(measure)
    ro.observe(host)
    return () => ro.disconnect()
  }, [disabled, reducedTransparency, moreContrast])

  const skipLens = disabled || reducedTransparency || moreContrast || !size

  return (
    <>
      <span ref={hostRef} className="pointer-events-none absolute size-0 overflow-hidden" aria-hidden="true" />
      {!skipLens ? (
        <>
          <svg width={0} height={0} className="pointer-events-none absolute" aria-hidden="true">
            <filter
              id={filterId}
              x={0}
              y={0}
              width={size.w}
              height={size.h}
              filterUnits="userSpaceOnUse"
              primitiveUnits="userSpaceOnUse"
              colorInterpolationFilters="sRGB"
            >
              <feImage
                href={bevelMapDataUrl(size.w, size.h, Math.min(bevel, Math.min(size.w, size.h) / 2))}
                x={0}
                y={0}
                width={size.w}
                height={size.h}
                result="map"
              />
              <feDisplacementMap
                in="SourceGraphic"
                in2="map"
                scale={strength}
                xChannelSelector="R"
                yChannelSelector="G"
              />
            </filter>
          </svg>
          <span
            className="mp-liquid-glass-lens pointer-events-none absolute inset-0 z-0 rounded-[inherit]"
            style={{ backdropFilter: `url(#${filterId})` } as CSSProperties}
            aria-hidden="true"
          />
        </>
      ) : null}
    </>
  )
}
