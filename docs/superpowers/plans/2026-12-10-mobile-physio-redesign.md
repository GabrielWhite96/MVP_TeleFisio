# Mobile Physio Redesign Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Ship a dedicated Capacitor native-UI shell and redesigned physiotherapist mobile screens (floating glass tabs, Spell UI, motion, unslop craft) while leaving desktop web and patient/caregiver apps unchanged.

**Architecture:** When `isNativeUi()` and role is `physiotherapist`, render `MobilePhysioShell` (safe areas + content + `FloatingGlassTabBar` + `MobileSheet`) instead of the shared responsive chrome in `AppLayout`. Keep the same React Router routes and TanStack Query / Supabase data hooks; introduce mobile screen variants and a patient hub (cards) rather than boolean-prop soup on desktop components. Prefer CSS/WAAPI + Spell motion primitives; add a motion library only if shell needs cannot be met cleanly.

**Tech Stack:** Vite 6 + React 19 + React Router 7 + Tailwind 4 + Capacitor 8 + TanStack Query 5 + Supabase JS + hand-rolled Radix/shadcn under `src/shared/ui/` + Spell UI (registry) + Vitest / Testing Library / Playwright. Preview: `VITE_PREVIEW_NATIVE_UI=1`.

## Global Constraints

- Audience this phase: **physiotherapist only** (patient/caregiver redesign later).
- Desktop web chrome/layout must remain unchanged for non-native / non-preview sessions.
- Navigation: **4 tabs** — Dashboard · Agenda · Pacientes · Mais; floating inset glass bar (not edge-glued).
- Theme: **light default**; brand primary `#1aa7a1`, ink `#07241e`; logos under `public/logos/`; fonts Atkinson Hyperlegible + Bricolage Grotesque (no Inter/Roboto/Arial/system as display).
- Density: airy Dashboard/Agenda; denser patient detail & session; session may **hide** the tab bar.
- Patient detail on native UI: **hub + cards** replacing the ~9-tab strip; desktop may keep Tabs.
- Prefer **Spell UI** whenever a match fits; keep Radix for existing complex forms when Spell would fight UX.
- Apply Project **motion** skill on interactive surfaces: press anticipation, tab indicator arcs, sheet follow-through; UI transitions **<300ms**; acknowledge **<400ms**; respect `prefers-reduced-motion`; high-frequency actions = minimal motion.
- **Unslop:** chrome quiet; ≤1–2 bright moments per screen; no purple gradients, emoji labels, glow chrome, shouty copy, decorative-only motion.
- Inspiration: Refero Styles + Inspora — adapt structure to Fisionotes; never copy foreign branding.
- Composition: dedicated mobile variants / shell; avoid boolean prop proliferation on shared desktop components (Vercel composition patterns).
- Preserve native behaviors already wired: biometrics gate, privacy blur, deep links, Android hardware back, keyboard resize, RevenueCat, share/filesystem.
- No backend / schema changes; no dark mode; no RN/Flutter rewrite.
- Copy: short PT-BR for empty/error states.
- Hit targets ≥44pt; glass uses `backdrop-filter` with solid/translucent Android fallback.
- Skills to load when implementing UI: `unslop`, `motion` / `animate`, Spell UI principle, Refero/Inspora principle, repo frontend skills as needed.

---

## File structure (create / primary modify)

| Path | Responsibility |
|------|----------------|
| `src/widgets/layout/mobile-physio/mobile-tokens.css` | Mobile spacing, radius, glass, type tokens (imported from shell) |
| `src/widgets/layout/mobile-physio/motion.ts` | Duration/easing constants + `prefersReducedMotion()` helper |
| `src/widgets/layout/mobile-physio/mobile-physio-shell.tsx` | Safe frame, content padding, tab mounts, motion provider wrapper |
| `src/widgets/layout/mobile-physio/floating-glass-tab-bar.tsx` | Floating glass 4-tab bar + liquid active indicator |
| `src/widgets/layout/mobile-physio/mobile-physio-top-bar.tsx` | Title / back / actions for physio native |
| `src/widgets/layout/mobile-physio/mobile-sheet.tsx` | Glass bottom sheet (Mais + create flows) |
| `src/widgets/layout/mobile-physio/nav-config.ts` | Physio tab + Mais item definitions |
| `src/widgets/layout/mobile-physio/hide-tab-bar.ts` | Path predicates for session/tools fullscreen |
| `src/widgets/layout/app-layout.tsx` | Early branch: physio+`isNativeUi()` → `MobilePhysioShell`; else existing layout |
| `src/shared/ui/spell/*` (or shadcn-added paths) | Spell UI primitives used by mobile shell/screens |
| `src/features/physio-mobile-dashboard/*` | Airy Dashboard variant used only under native shell |
| `src/features/physio-agenda/ui/physio-agenda-mobile.tsx` | Day/list mobile agenda |
| `src/features/physio-mobile-patients/*` | List + patient hub cards |
| `src/pages/physio/physio-pages.tsx` | Gate: native variants vs existing desktop markup |
| `src/index.css` | Import mobile tokens; optional shell helpers scoped under `.mobile-physio-shell` |
| `tests/mobile-physio-shell.test.tsx` (+ per-feature tests) | Shell routing branch, tab bar, hub, regression guards |
| `components.json` | Only if needed to install Spell via shadcn registry |

Existing keep-as-is for this phase: patient `AppLayout` mobile chrome, landing, admin/caregiver layouts, Supabase APIs.

---

### Task 1: Mobile tokens + motion constants

**Files:**
- Create: `src/widgets/layout/mobile-physio/mobile-tokens.css`
- Create: `src/widgets/layout/mobile-physio/motion.ts`
- Modify: `src/index.css` (import tokens near end of file, after `@theme`)
- Test: `tests/mobile-physio-motion.test.ts`

**Interfaces:**
- Consumes: brand colors already in `@theme` (`--color-primary`, `--color-ink`, etc.)
- Produces: CSS vars `--mp-glass-bg`, `--mp-glass-border`, `--mp-tab-inset`, `--mp-radius-bar`, `--mp-content-pad-bottom`; TS `MP_MOTION = { uiMs: 240, acknowledgeMs: 360, pressScale: 0.97 }` and `prefersReducedMotion(): boolean`

- [ ] **Step 1: Write the failing test**

```ts
// tests/mobile-physio-motion.test.ts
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
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npm test -- tests/mobile-physio-motion.test.ts`
Expected: FAIL — module not found

- [ ] **Step 3: Write minimal implementation**

```ts
// src/widgets/layout/mobile-physio/motion.ts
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
```

```css
/* src/widgets/layout/mobile-physio/mobile-tokens.css */
.mobile-physio-shell {
  --mp-tab-inset: 0.75rem;
  --mp-tab-bottom: max(0.75rem, env(safe-area-inset-bottom));
  --mp-radius-bar: 1.25rem;
  --mp-glass-bg: color-mix(in oklab, white 78%, var(--color-card) 22%);
  --mp-glass-border: color-mix(in oklab, white 55%, var(--color-ink) 8%);
  --mp-glass-fallback: color-mix(in oklab, white 92%, var(--color-secondary) 8%);
  --mp-content-pad-bottom: calc(4.75rem + env(safe-area-inset-bottom));
  --mp-hit: 2.75rem; /* 44px */
}
```

Add to `src/index.css` after existing imports/theme:

```css
@import "./widgets/layout/mobile-physio/mobile-tokens.css";
```

(If Vite CSS `@import` relative to `src/` fails, use `@import "@/widgets/..."` only if project already supports it; otherwise keep path relative from `src/index.css`.)

- [ ] **Step 4: Run test to verify it passes**

Run: `npm test -- tests/mobile-physio-motion.test.ts`
Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add src/widgets/layout/mobile-physio/motion.ts src/widgets/layout/mobile-physio/mobile-tokens.css src/index.css tests/mobile-physio-motion.test.ts
git commit -m "feat(mobile-physio): add tokens and motion timing constants"
```

---

### Task 2: Spell UI bootstrap (first primitives)

**Files:**
- Create: `components.json` (if missing — project currently has none)
- Create/Modify: Spell-installed components under `src/shared/ui/` (exact paths depend on registry output; prefer co-locating without colliding `button.tsx`)
- Create: `src/shared/ui/spell/README.md` listing installed Spell components + brand mapping notes
- Test: `tests/spell-ui-presence.test.ts`

**Interfaces:**
- Consumes: shadcn CLI + `@spell/*` registry per `/cursor/stores/self/principles/spell-ui.md`
- Produces: at least one usable Spell button/loader import path documented for later tasks (e.g. `@/shared/ui/spell/button` or whatever the CLI writes)

- [ ] **Step 1: Write the failing presence test**

```ts
// tests/spell-ui-presence.test.ts
import { describe, expect, it } from 'vitest'
import { existsSync } from 'node:fs'
import path from 'node:path'

describe('Spell UI bootstrap', () => {
  it('documents installed Spell components', () => {
    const readme = path.resolve('src/shared/ui/spell/README.md')
    expect(existsSync(readme)).toBe(true)
  })
})
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npm test -- tests/spell-ui-presence.test.ts`
Expected: FAIL

- [ ] **Step 3: Initialize shadcn config if needed and add Spell components**

```bash
# From repo root. Prefer npm to match package-lock.
npx shadcn@latest init  # only if components.json absent; choose existing aliases (@/* → ./src)
npx shadcn@latest add @spell/button @spell/loader
# If a component name collides with src/shared/ui/button.tsx, install into src/shared/ui/spell/ via CLI path options or move after install.
mkdir -p src/shared/ui/spell
```

Write `src/shared/ui/spell/README.md`:

```md
# Spell UI (mobile physio)

Installed via shadcn `@spell/*` registry. Prefer these for new mobile physio chrome and screens.
Map colors to Fisionotes tokens (`--color-primary`, `--color-ink`); do not keep purple defaults.

List installed components below as they are added.
```

Map any Spell CSS variables to brand in `src/index.css` under `.mobile-physio-shell` (teal/ink only — no purple).

- [ ] **Step 4: Run test to verify it passes**

Run: `npm test -- tests/spell-ui-presence.test.ts`
Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add components.json src/shared/ui/spell src/index.css tests/spell-ui-presence.test.ts package.json package-lock.json
git commit -m "feat(mobile-physio): bootstrap Spell UI primitives"
```

---

### Task 3: Nav config + hide-tab-bar helpers

**Files:**
- Create: `src/widgets/layout/mobile-physio/nav-config.ts`
- Create: `src/widgets/layout/mobile-physio/hide-tab-bar.ts`
- Test: `tests/mobile-physio-nav.test.ts`

**Interfaces:**
- Consumes: `ROUTES` from `src/shared/config/routes.ts`, lucide icons, `pt` strings
- Produces:
  - `physioPrimaryTabs: TabItem[]` (3 links + Mais action)
  - `physioMaisItems: NavItem[]` (tools, billing, reports, notifications, subscription, profile)
  - `shouldHidePhysioTabBar(pathname: string): boolean`

- [ ] **Step 1: Write the failing test**

```ts
// tests/mobile-physio-nav.test.ts
import { describe, expect, it } from 'vitest'
import { ROUTES } from '@/shared/config/routes'
import { physioPrimaryTabs, physioMaisItems } from '@/widgets/layout/mobile-physio/nav-config'
import { shouldHidePhysioTabBar } from '@/widgets/layout/mobile-physio/hide-tab-bar'

describe('physio mobile nav', () => {
  it('exposes four primary tabs ending with Mais action', () => {
    expect(physioPrimaryTabs).toHaveLength(4)
    expect(physioPrimaryTabs[3]).toMatchObject({ kind: 'action', id: 'more' })
  })

  it('lists Mais destinations without dashboard/agenda/patients', () => {
    const hrefs = physioMaisItems.map((i) => i.href)
    expect(hrefs).toContain(ROUTES.physio.tools)
    expect(hrefs).toContain(ROUTES.physio.billing)
    expect(hrefs).not.toContain(ROUTES.physio.dashboard)
  })

  it('hides tab bar on appointment session and tool detail', () => {
    expect(shouldHidePhysioTabBar('/physio/appointments/abc')).toBe(true)
    expect(shouldHidePhysioTabBar('/physio/ferramentas/eva')).toBe(true)
    expect(shouldHidePhysioTabBar(ROUTES.physio.dashboard)).toBe(false)
  })
})
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npm test -- tests/mobile-physio-nav.test.ts`
Expected: FAIL

- [ ] **Step 3: Implement helpers**

```ts
// src/widgets/layout/mobile-physio/hide-tab-bar.ts
import { ROUTES } from '@/shared/config/routes'

export function shouldHidePhysioTabBar(pathname: string): boolean {
  if (pathname.startsWith('/physio/appointments/') && pathname !== ROUTES.physio.appointmentNew) {
    return true
  }
  if (pathname.startsWith('/physio/ferramentas/') && pathname !== ROUTES.physio.tools) {
    return true
  }
  return false
}
```

```ts
// src/widgets/layout/mobile-physio/nav-config.ts
import { LayoutDashboard, Calendar, Users, MoreHorizontal, Library, Wallet, BarChart3, Bell, CreditCard, User } from 'lucide-react'
import { pt } from '@/shared/config/i18n/pt'
import { ROUTES } from '@/shared/config/routes'
import type { NavItem, TabItem } from '@/widgets/layout/mobile/types'

export const physioPrimaryTabs: TabItem[] = [
  { kind: 'link', label: pt.physio.dashboard, shortLabel: 'Painel', href: ROUTES.physio.dashboard, icon: LayoutDashboard },
  { kind: 'link', label: pt.physio.agenda, shortLabel: 'Agenda', href: ROUTES.physio.agenda, icon: Calendar },
  { kind: 'link', label: pt.physio.patients, shortLabel: 'Pacientes', href: ROUTES.physio.patients, icon: Users },
  { kind: 'action', id: 'more', label: pt.patient.more, shortLabel: 'Mais', icon: MoreHorizontal },
]

export const physioMaisItems: NavItem[] = [
  { label: pt.tools.nav, href: ROUTES.physio.tools, icon: Library },
  { label: pt.physio.billing, href: ROUTES.physio.billing, icon: Wallet },
  { label: pt.physio.reports, href: ROUTES.physio.reports, icon: BarChart3 },
  { label: pt.patient.notifications, href: ROUTES.physio.notifications, icon: Bell },
  { label: pt.saas.status, href: ROUTES.physio.subscription, icon: CreditCard },
  { label: pt.patient.profile, href: ROUTES.physio.profile, icon: User },
]
```

Reuse inactive-subscription hub behavior from `AppLayout` (`physioHubNav` / `canManagePractice`) inside the shell in Task 6 — do not change entitlement rules.

- [ ] **Step 4: Run tests**

Run: `npm test -- tests/mobile-physio-nav.test.ts`
Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add src/widgets/layout/mobile-physio/nav-config.ts src/widgets/layout/mobile-physio/hide-tab-bar.ts tests/mobile-physio-nav.test.ts
git commit -m "feat(mobile-physio): add tab and Mais nav config"
```

---

### Task 4: FloatingGlassTabBar

**Files:**
- Create: `src/widgets/layout/mobile-physio/floating-glass-tab-bar.tsx`
- Modify: `src/widgets/layout/mobile-physio/mobile-tokens.css` (glass fallback media if needed)
- Test: `tests/floating-glass-tab-bar.test.tsx`

**Interfaces:**
- Consumes: `TabItem`, `MP_MOTION`, `prefersReducedMotion`
- Produces: `<FloatingGlassTabBar items isActive onAction />` — inset fixed bottom, glass, liquid active indicator, ≥44pt hits

- [ ] **Step 1: Write the failing test**

```tsx
// tests/floating-glass-tab-bar.test.tsx
import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { describe, expect, it, vi } from 'vitest'
import { FloatingGlassTabBar } from '@/widgets/layout/mobile-physio/floating-glass-tab-bar'
import { physioPrimaryTabs } from '@/widgets/layout/mobile-physio/nav-config'

describe('FloatingGlassTabBar', () => {
  it('renders four tabs and Mais action', () => {
    render(
      <MemoryRouter>
        <FloatingGlassTabBar
          items={physioPrimaryTabs}
          isActive={(href) => href.includes('dashboard')}
          onAction={vi.fn()}
        />
      </MemoryRouter>
    )
    expect(screen.getByRole('navigation', { name: /navegação principal/i })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /mais/i })).toBeInTheDocument()
  })
})
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npm test -- tests/floating-glass-tab-bar.test.tsx`
Expected: FAIL

- [ ] **Step 3: Implement bar (glass + indicator; motion skill; unslop — no glow/purple)**

```tsx
// src/widgets/layout/mobile-physio/floating-glass-tab-bar.tsx
import { Link } from 'react-router-dom'
import { cn } from '@/shared/lib/utils'
import type { TabItem } from '@/widgets/layout/mobile/types'
import { MP_MOTION, prefersReducedMotion } from './motion'

export function FloatingGlassTabBar({
  items,
  isActive,
  onAction,
}: {
  items: TabItem[]
  isActive: (href: string) => boolean
  onAction?: (id: string) => void
}) {
  const reduce = prefersReducedMotion()
  return (
    <nav
      aria-label="Navegação principal"
      className={cn(
        'pointer-events-auto fixed z-40 grid grid-cols-4 gap-1',
        'left-[var(--mp-tab-inset)] right-[var(--mp-tab-inset)] bottom-[var(--mp-tab-bottom)]',
        'rounded-[var(--mp-radius-bar)] border border-[var(--mp-glass-border)]',
        'bg-[var(--mp-glass-bg)] shadow-[0_8px_24px_color-mix(in_oklab,var(--color-ink)_12%,transparent)]',
        'backdrop-blur-xl supports-[not(backdrop-filter)]:bg-[var(--mp-glass-fallback)]',
        'px-1.5 py-1.5'
      )}
    >
      {items.map((item) => {
        if (item.kind === 'action') {
          const Icon = item.icon
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onAction?.(item.id)}
              className="flex min-h-[var(--mp-hit)] flex-col items-center justify-center gap-0.5 rounded-xl text-[11px] font-bold text-[var(--color-ink)]/55 transition-transform active:scale-[0.97]"
              style={{ transitionDuration: reduce ? '0ms' : `${MP_MOTION.uiMs}ms` }}
            >
              <Icon className="size-5" aria-hidden />
              <span>{item.shortLabel ?? item.label}</span>
            </button>
          )
        }
        const Icon = item.icon
        const active = isActive(item.href)
        return (
          <Link
            key={item.href}
            to={item.href}
            aria-current={active ? 'page' : undefined}
            className={cn(
              'relative flex min-h-[var(--mp-hit)] flex-col items-center justify-center gap-0.5 rounded-xl text-[11px] font-bold transition-transform active:scale-[0.97]',
              active ? 'text-[var(--color-primary)]' : 'text-[var(--color-ink)]/55'
            )}
            style={{ transitionDuration: reduce ? '0ms' : `${MP_MOTION.uiMs}ms` }}
          >
            {active ? (
              <span
                className="absolute inset-x-3 top-1 h-0.5 rounded-full bg-[var(--color-primary)]"
                style={{
                  transition: reduce ? 'none' : `transform ${MP_MOTION.indicatorMs}ms cubic-bezier(0.22, 1, 0.36, 1)`,
                }}
                aria-hidden
              />
            ) : null}
            <Icon className="size-5" aria-hidden />
            <span className="truncate px-0.5">{item.shortLabel ?? item.label.split(' ')[0]}</span>
          </Link>
        )
      })}
    </nav>
  )
}
```

Refine liquid indicator (shared layout id / WAAPI translate) in polish pass; keep duration ≤ `MP_MOTION.indicatorMs`.

- [ ] **Step 4: Run test**

Run: `npm test -- tests/floating-glass-tab-bar.test.tsx`
Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add src/widgets/layout/mobile-physio/floating-glass-tab-bar.tsx tests/floating-glass-tab-bar.test.tsx
git commit -m "feat(mobile-physio): add floating glass tab bar"
```

---

### Task 5: MobileSheet + MobilePhysioTopBar

**Files:**
- Create: `src/widgets/layout/mobile-physio/mobile-sheet.tsx`
- Create: `src/widgets/layout/mobile-physio/mobile-physio-top-bar.tsx`
- Test: `tests/mobile-physio-sheet.test.tsx`

**Interfaces:**
- Consumes: `NavItem`, motion constants, brand
- Produces:
  - `MobileSheet({ open, onClose, title, subtitle, children })`
  - `MobilePhysioTopBar({ title?, showBack?, onBack?, notificationsHref, unreadCount, onOpenMais })`

- [ ] **Step 1: Write failing sheet test**

```tsx
// tests/mobile-physio-sheet.test.tsx
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { MobileSheet } from '@/widgets/layout/mobile-physio/mobile-sheet'

describe('MobileSheet', () => {
  it('calls onClose when backdrop is activated', async () => {
    const user = userEvent.setup()
    const onClose = vi.fn()
    render(
      <MobileSheet open title="Conta" onClose={onClose}>
        <p>conteúdo</p>
      </MobileSheet>
    )
    await user.click(screen.getByLabelText(/fechar|close/i))
    expect(onClose).toHaveBeenCalled()
  })
})
```

- [ ] **Step 2: Run — expect FAIL**

Run: `npm test -- tests/mobile-physio-sheet.test.tsx`

- [ ] **Step 3: Implement sheet + top bar**

Base sheet behavior on `src/widgets/layout/mobile/account-sheet.tsx` (escape, body scroll lock, backdrop) but:
- glass panel (`backdrop-blur`, hairline border, light tint)
- follow-through open/close using `MP_MOTION.sheetMs` + reduced-motion skip
- render `children` (Mais list links) instead of hard-coding account chrome only

Top bar: light clinical (not ink slab if shell background is light) OR ink strip consistent with brand — match shell visual system (light clinical surfaces). Keep ≥44pt icon buttons. Use `BrandMark` when no title.

- [ ] **Step 4: Run tests — PASS**

- [ ] **Step 5: Commit**

```bash
git add src/widgets/layout/mobile-physio/mobile-sheet.tsx src/widgets/layout/mobile-physio/mobile-physio-top-bar.tsx tests/mobile-physio-sheet.test.tsx
git commit -m "feat(mobile-physio): add glass sheet and top bar"
```

---

### Task 6: MobilePhysioShell + AppLayout branch

**Files:**
- Create: `src/widgets/layout/mobile-physio/mobile-physio-shell.tsx`
- Modify: `src/widgets/layout/app-layout.tsx` (early return for physio + `isNativeUi()`)
- Test: `tests/mobile-physio-shell.test.tsx`
- Keep: existing patient mobile chrome paths untouched

**Interfaces:**
- Consumes: shell children via `<Outlet />`, nav config, hide-tab-bar, auth/profile queries already in `AppLayout`
- Produces: `MobilePhysioShell` mounting top bar, scroll main with `--mp-content-pad-bottom`, floating tab bar (conditionally), Mais sheet

- [ ] **Step 1: Write failing shell branch test**

Mirror auth/query mocking style from `tests/native-auth-routing.test.tsx`. Minimal shape:

```tsx
// tests/mobile-physio-shell.test.tsx
import { describe, expect, it, vi, beforeEach } from 'vitest'
import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'

vi.mock('@/shared/native', async () => {
  const actual = await vi.importActual<typeof import('@/shared/native')>('@/shared/native')
  return { ...actual, isNativeUi: () => true, isNativeApp: () => false }
})

vi.mock('@/features/auth/hooks/use-auth', () => ({
  useAuth: () => ({
    user: { id: 'u1' },
    profile: { id: 'p1', role: 'physiotherapist', full_name: 'Dra. Teste' },
  }),
}))

vi.mock('@tanstack/react-query', async () => {
  const actual = await vi.importActual<typeof import('@tanstack/react-query')>('@tanstack/react-query')
  return {
    ...actual,
    useQuery: () => ({ data: { id: 'physio-1', subscription_status: 'active' }, isLoading: false }),
  }
})

import { AppLayout } from '@/widgets/layout/app-layout'

describe('MobilePhysioShell branch', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('renders floating physio nav and hides desktop aside when isNativeUi', () => {
    const client = new QueryClient()
    render(
      <QueryClientProvider client={client}>
        <MemoryRouter initialEntries={['/physio/dashboard']}>
          <AppLayout>
            <div>dashboard-body</div>
          </AppLayout>
        </MemoryRouter>
      </QueryClientProvider>
    )
    expect(screen.getByRole('navigation', { name: /navegação principal/i })).toBeInTheDocument()
    expect(screen.queryByRole('complementary')).not.toBeInTheDocument()
    expect(screen.getByText('dashboard-body')).toBeInTheDocument()
  })
})
```

Adjust mocks if `canManagePractice` / physiotherapist query shape differs — keep clinicOpen true so the 4-tab bar (not hub-only) renders. Prefer labeling the desktop `<aside>` with a test id only if role queries are ambiguous; do not change desktop markup for the test if the floating nav assertion is enough.

- [ ] **Step 2: Run test to verify it fails**

Run: `npm test -- tests/mobile-physio-shell.test.tsx`
Expected: FAIL (shell/branch not implemented)

- [ ] **Step 3: Implement shell and branch**

```tsx
// In app-layout.tsx, after profile is known:
import { isNativeUi } from '@/shared/native'
import { MobilePhysioShell } from './mobile-physio/mobile-physio-shell'

// inside AppLayout, before the existing return:
if (profile.role === 'physiotherapist' && isNativeUi()) {
  return (
    <MobilePhysioShell
      profileName={profile.full_name}
      clinicOpen={clinicOpen}
      unreadCount={unreadCount}
      notificationsHref={ROUTES.physio.notifications}
    >
      <ConsentModal />
      <SubscriptionBanner />
      {content}
    </MobilePhysioShell>
  )
}
```

`MobilePhysioShell` responsibilities:
1. Root `div.mobile-physio-shell` with `h-dvh` + safe areas
2. Status bar color remains ink via existing Capacitor config — do not break `bootstrap.ts`
3. Content `main` full-bleed scroll; bottom padding `--mp-content-pad-bottom` when tab bar visible
4. `FloatingGlassTabBar` unless `shouldHidePhysioTabBar(pathname)` or inactive-subscription hub mode (reuse `physioHubNav` rules)
5. Mais `MobileSheet` with `physioMaisItems` + logout/locale like `AccountSheet`
6. Android back: existing `NativeHardwareBack` stays in router — do not remove; stack pop remains `navigate(-1)`

Do **not** change patient/caregiver/admin layout branches.

- [ ] **Step 4: Run unit tests + typecheck**

Run:
```bash
npm test -- tests/mobile-physio-shell.test.tsx tests/native-platform.test.ts tests/native-auth-routing.test.tsx
npm run typecheck
```
Expected: PASS

- [ ] **Step 5: Manual preview**

Run: `VITE_PREVIEW_NATIVE_UI=1 npm run dev`  
Open a physio route at phone width — floating inset bar, no desktop sidebar.

- [ ] **Step 6: Commit**

```bash
git add src/widgets/layout/mobile-physio/mobile-physio-shell.tsx src/widgets/layout/app-layout.tsx tests/mobile-physio-shell.test.tsx
git commit -m "feat(mobile-physio): mount dedicated shell for native physio UI"
```

---

### Task 7: Shared mobile empty / error / loading patterns

**Files:**
- Create: `src/widgets/layout/mobile-physio/mobile-states.tsx`
- Modify: `src/shared/ui/states.tsx` only if reusing without breaking desktop
- Test: `tests/mobile-physio-states.test.tsx`

**Interfaces:**
- Produces: `MobileEmptyState`, `MobileErrorState`, `MobileFirstPaintLoader` (Spell loader if available, else branded spinner)

- [ ] **Step 1: Write failing test** for PT-BR copy rendering

```tsx
import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { MobileEmptyState } from '@/widgets/layout/mobile-physio/mobile-states'

describe('MobileEmptyState', () => {
  it('renders short PT-BR title', () => {
    render(<MobileEmptyState title="Nenhuma consulta hoje" description="Que tal agendar a próxima?" />)
    expect(screen.getByText('Nenhuma consulta hoje')).toBeInTheDocument()
  })
})
```

- [ ] **Step 2–4: Implement with Spell loader when present; skeleton for lists remains `Skeleton` from `@/shared/ui/states`**

- [ ] **Step 5: Commit** `feat(mobile-physio): add shared empty error loading states`

---

### Task 8: Dashboard mobile variant (airy)

**Files:**
- Create: `src/features/physio-mobile-dashboard/ui/physio-mobile-dashboard.tsx`
- Modify: `src/pages/physio/physio-pages.tsx` (`PhysioDashboardPage`) — branch `isNativeUi()` to mobile variant; keep existing desktop JSX for non-native
- Reuse data hooks already in `PhysioDashboardPage` (appointments, at-risk, onboarding, etc.)
- Test: `tests/physio-mobile-dashboard.test.tsx`

**Interfaces:**
- Consumes: same query data shapes as current dashboard
- Produces: airy layout — next appointment focal (one teal moment), at-risk, shortcuts; no desktop `PageHeader` / dual stat rails

- [ ] **Step 1: Extract presentational mobile dashboard; write test that next-appointment region renders from fixture props**

- [ ] **Step 2: FAIL → implement → PASS**

Design constraints while implementing:
- Load `unslop` + `motion` skills; Refero/Inspora for hierarchy only
- Prefer Spell button for primary CTA
- Composition: separate `PhysioMobileDashboard` component — do not add `isMobile` boolean soup across dashboard widgets

Gate in page:

```tsx
if (isNativeUi()) {
  return <PhysioMobileDashboard /* pass already-fetched data */ />
}
// existing return
```

- [ ] **Step 3: Preview `VITE_PREVIEW_NATIVE_UI=1` on `/physio/dashboard`**

Acceptance checklist for this screen (from spec): intentional phone layout; tab bar legible; hit targets; motion OK; unslop OK; brand OK.

- [ ] **Step 4: Commit** `feat(mobile-physio): redesign physio dashboard for native UI`

---

### Task 9: Agenda mobile (day / list)

**Files:**
- Create: `src/features/physio-agenda/ui/physio-agenda-mobile.tsx`
- Modify: `src/features/physio-agenda/ui/physio-agenda.tsx` OR `PhysioAgendaPage` to select mobile variant when `isNativeUi()`
- Modify: create/edit flows to open `MobileSheet` instead of wide dialogs on native
- Avoid `agenda-time-grid.tsx` week grid `min-w-[640px]` on native
- Test: `tests/physio-agenda-mobile.test.tsx`

**Interfaces:**
- Default native view: `'day'` or `'list'` (not `'week'`)
- Produces: day list + sheet for create/edit entry points linking to existing appointment routes/forms

- [ ] **Step 1: Test default view is day or list under mobile component**

```ts
import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
// assert week toggle absent or list/day segmented control present
```

- [ ] **Step 2: Implement mobile agenda using `agenda-utils` filters; reuse appointment row patterns from `dashboard-widgets` / list table data, not the wide grid**

- [ ] **Step 3: Manual preview Agenda; ensure FAB/create clears floating tab bar**

- [ ] **Step 4: Commit** `feat(mobile-physio): add day/list agenda for native UI`

---

### Task 10: Pacientes list (dense, large rows)

**Files:**
- Create: `src/features/physio-mobile-patients/ui/physio-patients-mobile-list.tsx`
- Modify: `PhysioPatientsPage` in `src/pages/physio/physio-pages.tsx`
- Test: `tests/physio-patients-mobile-list.test.tsx`

**Interfaces:**
- Search input (Spell input if available) + dense rows (≥44pt) linking to `ROUTES.physio.patient(id)`
- Empty/error via Task 7 components

- [ ] **Steps:** failing test (renders patient name from props) → implement → preview → commit  
  `feat(mobile-physio): dense patients list for native UI`

---

### Task 11: Patient detail hub (replace 9 tabs on native)

**Files:**
- Create: `src/features/physio-mobile-patients/ui/physio-patient-hub.tsx`
- Create: `src/features/physio-mobile-patients/model/patient-hub-sections.ts` (section ids + labels)
- Modify: `PhysioPatientDetailPage` in `src/pages/physio/physio-pages.tsx` — if `isNativeUi()`, render hub; else keep existing `<Tabs>` strip
- Deep links: honor `?tab=` by mapping to hub section routes or expanding the matching card destination (e.g. `tab=records` → clinical record section screen)
- Test: `tests/physio-patient-hub.test.tsx`

**Interfaces:**
- Sections (labels PT-BR): Resumo, Prontuário, Plano, Consultas, Cobrança, Linha do tempo, Exercícios, Atribuir exercício, Convite — same nine clinical areas as current triggers
- Hub home: identity header + card grid; each card navigates to `?tab=` section or nested path under same page
- Prefer cards as **interaction containers** only (allowed per design rules)

- [ ] **Step 1: Failing test — hub renders nine section cards; no TabsList role on native hub**

```tsx
expect(screen.queryByRole('tablist')).not.toBeInTheDocument()
expect(screen.getByText(/prontuário|registro/i)).toBeInTheDocument()
```

- [ ] **Step 2: Implement hub + section views reusing existing feature panels** (`clinical-record`, `treatment-plan`, billing panel, etc.) without rewriting data layer

- [ ] **Step 3: Verify `?tab=records` still opens clinical content on native

- [ ] **Step 4: Commit** `feat(mobile-physio): patient detail hub cards for native UI`

---

### Task 12: Session / tools dense workspace (hide tab bar)

**Files:**
- Modify: `src/features/appointment-session/ui/appointment-session.tsx` (mobile spacing / full-bleed under shell)
- Modify: clinical tools pages as needed for native density
- Rely on `shouldHidePhysioTabBar` from Task 3 (already wired in shell)
- Add back affordance in `MobilePhysioTopBar` when tab bar hidden
- Test: `tests/mobile-physio-hide-tab-bar.test.ts` (extend Task 3) + component test for back control

- [ ] **Steps:** assert tab bar unmounted on `/physio/appointments/:id` in shell test; implement top-bar back; polish session layout; commit  
  `feat(mobile-physio): fullscreen session workspace without tab bar`

---

### Task 13: Mais destinations polish

**Files:**
- Modify destination pages lightly for native readability (not full redesign unless broken):  
  `PhysioProfilePage`, tools list, billing overview, reports hub, notifications, subscription page  
  under `src/pages/physio/*` and related `src/features/*`
- Ensure Mais sheet lists match `physioMaisItems` and closes on navigate (mirror `AccountSheet` pathname effect)
- Test: sheet navigation closes (`mobile-physio-sheet` / shell test)

- [ ] **Steps:** close-on-navigate test → wire → preview each Mais route → commit  
  `feat(mobile-physio): polish Mais destinations under native shell`

---

### Task 14: Native regressions + Android glass fallback

**Files:**
- Modify: `floating-glass-tab-bar.tsx` / tokens if fallback insufficient
- Modify: `tests/deep-links.test.ts` only if paths change (prefer no path changes)
- Manual / Playwright smoke under `tests/e2e/` optional native-preview project
- Document checklist in PR description

**Checklist (every screen):**
1. Phone width looks intentional (not shrunk desktop)
2. Floating glass tab bar inset and legible
3. Hit targets / Fitts-friendly primaries
4. Motion checklist; no constant-speed / decorative noise
5. Unslop audit (no purple / emoji labels / glow / shouty copy)
6. Brand colors + logos preserved
7. Desktop web unchanged when `VITE_PREVIEW_NATIVE_UI` unset and not Capacitor

Also verify: biometrics gate, privacy blur, hardware back, keyboard resize, RevenueCat subscription page still reachable via Mais.

- [ ] **Step 1: Run full unit suite**

```bash
npm test
npm run typecheck
npm run lint
```

- [ ] **Step 2: Desktop regression** — without preview flag, `/physio/dashboard` at `md+` still shows sidebar dock, not floating glass bar

- [ ] **Step 3: Commit** `test(mobile-physio): acceptance and regression coverage`

---

## Task waves (summary)

| Wave | Tasks | Outcome |
|------|-------|---------|
| 0 Foundation | 1–2, 7 | Tokens, motion, Spell bootstrap, shared states |
| 1 Shell | 3–6 | Nav helpers, glass tab bar, sheet, top bar, shell + AppLayout branch |
| 2 Dashboard | 8 | Airy physio home |
| 3 Agenda | 9 | Day/list mobile agenda + sheets |
| 4 Patients | 10–11 | Dense list + hub cards |
| 5 Session | 12 | Fullscreen clinical workspace |
| 6 Mais | 13 | Sheet destinations polish |
| 7 Acceptance | 14 | Unslop/motion/desktop regression |

---

## Self-review (plan author)

**Spec coverage:** Goal, locked decisions, shell architecture, visual system, motion, tabs/screens build order, empty/error/loading, out-of-scope, acceptance, risks (glass fallback, mobile variants, Spell vs Radix, scope gate) each map to tasks above.

**Placeholder scan:** No TBD/TODO feature stubs; Task 6 includes a concrete Testing Library example with auth mocks.

**Type consistency:** `physioPrimaryTabs` / `physioMaisItems` / `shouldHidePhysioTabBar` / `MP_MOTION` / `MobilePhysioShell` names are stable across tasks.

---

## Execution handoff

Plan complete and saved to store + repo mirror paths listed in the handoff message.

**Two execution options:**

1. **Subagent-Driven (recommended)** — fresh subagent per task, review between tasks (`superpowers:subagent-driven-development`)
2. **Inline Execution** — same session with `superpowers:executing-plans` and checkpoints

Which approach?
