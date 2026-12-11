export const MP_MOTION = {
  uiMs: 240,
  acknowledgeMs: 360,
  pressScale: 0.97,
  indicatorMs: 280,
  sheetMs: 280,
} as const

export function prefersReducedMotion(): boolean {
  if (typeof window === 'undefined' || !window.matchMedia) return false
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches
}
