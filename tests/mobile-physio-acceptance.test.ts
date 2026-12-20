import { readFileSync } from 'node:fs'
import path from 'node:path'
import { describe, expect, it } from 'vitest'
import { MP_MOTION } from '@/widgets/layout/mobile-physio/motion'

const tokensCss = readFileSync(
  path.resolve('src/widgets/layout/mobile-physio/mobile-tokens.css'),
  'utf8'
)

describe('mobile physio acceptance guards', () => {
  it('keeps motion budgets and exposes pressScale', () => {
    expect(MP_MOTION.uiMs).toBeLessThan(300)
    expect(MP_MOTION.acknowledgeMs).toBeLessThan(400)
    expect(MP_MOTION.pressScale).toBe(0.97)
    expect(MP_MOTION.indicatorMs).toBeLessThanOrEqual(300)
    expect(MP_MOTION.sheetMs).toBeLessThanOrEqual(300)
  })

  it('disables press-scale under prefers-reduced-motion', () => {
    expect(tokensCss).toMatch(/prefers-reduced-motion:\s*reduce/)
    expect(tokensCss).toMatch(/:active[\s\S]*transform:\s*none/)
  })

  it('defines Android opaque glass fallback beyond backdrop-filter @supports', () => {
    expect(tokensCss).toContain('--mp-glass-fallback')
    expect(tokensCss).toContain('mp-android-opaque-glass')
    expect(tokensCss).toMatch(/@supports not[\s\S]*backdrop-filter/)
    expect(tokensCss).toMatch(
      /\.mobile-physio-shell\.mp-android-opaque-glass[\s\S]*backdrop-filter:\s*none/
    )
  })

  it('keeps the inactive practice hub page title visible', () => {
    expect(tokensCss).toContain('mp-inactive-hub')
    expect(tokensCss).toMatch(
      /\.mobile-physio-shell\.mp-inactive-hub \.page-title:not\(\.app-keep-title\):not\(\.hidden\)[\s\S]*display:\s*block/
    )
    expect(tokensCss).toMatch(
      /\.mobile-physio-shell\.mp-inactive-hub \.page-title:not\(\.app-keep-title\):not\(\.hidden\)[\s\S]*letter-spacing:\s*0/
    )
    expect(tokensCss).not.toMatch(
      /\.mobile-physio-shell\.mp-practice-inactive \.page-kicker:not\(\.hidden\)[\s\S]*display:\s*block/
    )
  })
})
