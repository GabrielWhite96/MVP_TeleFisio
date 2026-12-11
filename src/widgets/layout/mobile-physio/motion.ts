export const MP_MOTION = {
  uiMs: 240,
  acknowledgeMs: 360,
  pressScale: 0.97,
  indicatorMs: 280,
  sheetMs: 280,
  enterMs: 280,
  staggerMs: 48,
} as const

export function prefersReducedMotion(): boolean {
  if (typeof window === 'undefined' || !window.matchMedia) return false
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches
}

/** Tailwind press-scale class; empty when reduced motion is preferred. */
export function pressScaleClass(reduce = prefersReducedMotion()): string {
  return reduce ? '' : 'active:scale-[0.97]'
}

export function pressTransitionStyle(reduce = prefersReducedMotion()) {
  return {
    transitionDuration: reduce ? '0ms' : `${MP_MOTION.uiMs}ms`,
  } as const
}
