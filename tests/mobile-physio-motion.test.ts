import { describe, expect, it } from 'vitest'
import { MP_MOTION, prefersReducedMotion } from '@/widgets/layout/mobile-physio/motion'

describe('mobile physio motion constants', () => {
  it('keeps UI transitions under 300ms and acknowledge under 400ms', () => {
    expect(MP_MOTION.uiMs).toBeLessThan(300)
    expect(MP_MOTION.acknowledgeMs).toBeLessThan(400)
  })

  it('exposes prefersReducedMotion without throwing', () => {
    expect(typeof prefersReducedMotion()).toBe('boolean')
  })
})
