import { DEFAULT_SITE_URL } from '../config/site'
import { buildNetlifyRedirects } from './pages'

/** Default Netlify hostname that still served the site on 20 Dec 2026. */
export const NETLIFY_LEGACY_HOST = 'tele-fisio.netlify.app'

/** www alias; Netlify already 301s this host, kept here so the rule stays in repo. */
export const NETLIFY_WWW_HOST = 'www.fisionotes.com.br'

/**
 * Domain-level 301s. These must be emitted into `_redirects`, not only
 * `netlify.toml`: Netlify reads `_redirects` first, and the SPA `/*` rewrite
 * would otherwise match every path and skip later host rules.
 *
 * `301!` forces the redirect even when `index.html` or a Pretty URL file exists.
 * Preview hosts such as `deploy-preview-12--tele-fisio.netlify.app` stay unmatched.
 */
export function buildNetlifyHostRedirects(): string {
  const canonical = DEFAULT_SITE_URL
  return [
    '# Canonical host redirects. Keep these above the SPA fallback.',
    `https://${NETLIFY_LEGACY_HOST}/*  ${canonical}/:splat  301!`,
    `http://${NETLIFY_LEGACY_HOST}/*  ${canonical}/:splat  301!`,
    `https://${NETLIFY_WWW_HOST}/*  ${canonical}/:splat  301!`,
    `http://${NETLIFY_WWW_HOST}/*  ${canonical}/:splat  301!`,
    '',
  ].join('\n')
}

/** Full `_redirects` body written at build time. */
export function buildNetlifyRedirectsFile(): string {
  return `${buildNetlifyHostRedirects()}${buildNetlifyRedirects()}`
}
