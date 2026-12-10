import { describe, expect, it, vi, afterEach } from 'vitest'
import {
  MP_MOTION,
  prefersReducedMotion,
  pressScaleClass,
  pressTransitionStyle,
} from '@/widgets/layout/mobile-physio/motion'

describe('mobile physio motion constants', () => {
  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it('keeps UI transitions under 300ms and acknowledge under 400ms', () => {
    expect(MP_MOTION.uiMs).toBeLessThan(300)
    expect(MP_MOTION.acknowledgeMs).toBeLessThan(400)
  })

  it('exposes prefersReducedMotion without throwing', () => {
    expect(typeof prefersReducedMotion()).toBe('boolean')
  })

  it('omits press-scale class and zeroes duration under reduced motion', () => {
    vi.stubGlobal('matchMedia', (query: string) => ({
      matches: query.includes('prefers-reduced-motion'),
      media: query,
      onchange: null,
      addListener: () => undefined,
      removeListener: () => undefined,
      addEventListener: () => undefined,
      removeEventListener: () => undefined,
      dispatchEvent: () => false,
    }))

    expect(prefersReducedMotion()).toBe(true)
    expect(pressScaleClass()).toBe('')
    expect(pressTransitionStyle().transitionDuration).toBe('0ms')
  })

  it('keeps press-scale class when motion is allowed', () => {
    vi.stubGlobal('matchMedia', (query: string) => ({
      matches: false,
      media: query,
      onchange: null,
      addListener: () => undefined,
      removeListener: () => undefined,
      addEventListener: () => undefined,
      removeEventListener: () => undefined,
      dispatchEvent: () => false,
    }))

    expect(pressScaleClass()).toBe('active:scale-[0.97]')
    expect(pressTransitionStyle().transitionDuration).toBe(`${MP_MOTION.uiMs}ms`)
  })
})
