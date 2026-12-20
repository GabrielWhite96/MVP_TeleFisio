import { readFileSync } from 'node:fs'
import path from 'node:path'
import { describe, expect, it } from 'vitest'
import {
  NETLIFY_LEGACY_HOST,
  NETLIFY_WWW_HOST,
  buildNetlifyHostRedirects,
  buildNetlifyRedirectsFile,
} from '@/shared/seo/netlify-redirects-file'

const repoRoot = path.resolve(__dirname, '..')

describe('Netlify host redirects', () => {
  it('forces the legacy Netlify host and www onto the canonical domain before the SPA fallback', () => {
    const redirects = buildNetlifyRedirectsFile()
    const hostBlock = buildNetlifyHostRedirects()
    const spaFallback = '/*    /index.html   200'

    expect(hostBlock).toContain(
      `https://${NETLIFY_LEGACY_HOST}/*  https://fisionotes.com.br/:splat  301!`
    )
    expect(hostBlock).toContain(
      `http://${NETLIFY_LEGACY_HOST}/*  https://fisionotes.com.br/:splat  301!`
    )
    expect(hostBlock).toContain(
      `https://${NETLIFY_WWW_HOST}/*  https://fisionotes.com.br/:splat  301!`
    )
    expect(redirects.indexOf(`https://${NETLIFY_LEGACY_HOST}/*`)).toBeGreaterThan(-1)
    expect(redirects.indexOf(`https://${NETLIFY_LEGACY_HOST}/*`)).toBeLessThan(
      redirects.indexOf(spaFallback)
    )
    expect(redirects.indexOf(`https://${NETLIFY_WWW_HOST}/*`)).toBeLessThan(
      redirects.indexOf(spaFallback)
    )
    expect(redirects).toContain(spaFallback)
  })

  it('keeps public/_redirects aligned with the generated host rules', () => {
    const published = readFileSync(path.join(repoRoot, 'public/_redirects'), 'utf8')
    expect(published).toContain(
      `https://${NETLIFY_LEGACY_HOST}/*  https://fisionotes.com.br/:splat  301!`
    )
    expect(published.indexOf(`https://${NETLIFY_LEGACY_HOST}/*`)).toBeLessThan(
      published.indexOf('/*    /index.html   200')
    )
  })
})
