import { useEffect, useRef, useState, type ReactNode } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { LogOut, LayoutDashboard, CreditCard, Bell, User } from 'lucide-react'
import { signOut } from '@/features/auth/api/auth-api'
import { useTranslation } from '@/shared/config/i18n/use-translation'
import { pt } from '@/shared/config/i18n/pt'
import { ROUTES } from '@/shared/config/routes'
import { getNativePlatform } from '@/shared/native'
import { cn } from '@/shared/lib/utils'
import type { NavItem, TabItem } from '@/widgets/layout/mobile/types'
import { FloatingGlassTabBar } from './floating-glass-tab-bar'
import { shouldHidePhysioTabBar } from './hide-tab-bar'
import { MobilePhysioTopBar } from './mobile-physio-top-bar'
import { MobileSheet } from './mobile-sheet'
import { physioMaisItems, physioPrimaryTabs } from './nav-config'
import { prefersReducedMotion, pressScaleClass, pressTransitionStyle } from './motion'

const physioHubTabs: TabItem[] = [
  {
    kind: 'link',
    label: pt.physio.dashboard,
    shortLabel: 'Painel',
    href: ROUTES.physio.dashboard,
    icon: LayoutDashboard,
  },
  {
    kind: 'link',
    label: pt.saas.status,
    shortLabel: 'Assinatura',
    href: ROUTES.physio.subscription,
    icon: CreditCard,
  },
  {
    kind: 'link',
    label: pt.patient.notifications,
    shortLabel: 'Alertas',
    href: ROUTES.physio.notifications,
    icon: Bell,
  },
  {
    kind: 'link',
    label: pt.patient.profile,
    shortLabel: 'Perfil',
    href: ROUTES.physio.profile,
    icon: User,
  },
]

function pageTitleForPath(pathname: string): string | undefined {
  if (
    pathname.startsWith('/physio/appointments/') &&
    pathname !== ROUTES.physio.appointmentNew
  ) {
    return pt.timeline.appointment
  }
  const all: NavItem[] = [
    ...physioPrimaryTabs.filter((t): t is Extract<TabItem, { kind: 'link' }> => t.kind === 'link'),
    ...physioMaisItems,
    ...physioHubTabs.filter((t): t is Extract<TabItem, { kind: 'link' }> => t.kind === 'link'),
  ]
  const match = all.find((item) => pathname.startsWith(item.href))
  if (!match) return undefined
  if (match.href === ROUTES.physio.dashboard) return pt.patient.today
  return match.shortLabel ?? match.label
}

export function MobilePhysioShell({
  profileName,
  clinicOpen,
  unreadCount,
  notificationsHref,
  children,
}: {
  profileName: string
  clinicOpen: boolean
  unreadCount: number
  notificationsHref: string
  children: ReactNode
}) {
  const location = useLocation()
  const navigate = useNavigate()
  const mainRef = useRef<HTMLElement>(null)
  const [maisOpen, setMaisOpen] = useState(false)
  const { locale, setLocale } = useTranslation()
  const reduce = prefersReducedMotion()
  const androidOpaqueGlass = getNativePlatform() === 'android'

  useEffect(() => {
    setMaisOpen(false)
    mainRef.current?.scrollTo({ top: 0 })
  }, [location.pathname])

  const hideTabBar = shouldHidePhysioTabBar(location.pathname)
  const showTabBar = !hideTabBar
  const tabs: TabItem[] = clinicOpen ? physioPrimaryTabs : physioHubTabs
  const topTitle = pageTitleForPath(location.pathname)
  const pressClass = pressScaleClass(reduce)
  const pressStyle = pressTransitionStyle(reduce)

  const isActive = (href: string) => {
    const onPatientReport = location.pathname.endsWith('/relatorio')
    if (href === ROUTES.physio.reports) return location.pathname.startsWith(href) || onPatientReport
    if (href === ROUTES.physio.patients) return location.pathname.startsWith(href) && !onPatientReport
    return location.pathname.startsWith(href)
  }

  const handleLogout = async () => {
    await signOut()
    navigate('/auth/login')
  }

  return (
    <div
      className={cn(
        'mobile-physio-shell flex h-dvh flex-col overflow-hidden bg-[color-mix(in_oklab,white_94%,var(--color-secondary)_6%)] text-[var(--color-ink)] print:h-auto print:overflow-visible',
        androidOpaqueGlass && 'mp-android-opaque-glass'
      )}
    >
      <MobilePhysioTopBar
        title={topTitle}
        showBack={hideTabBar}
        onBack={() => navigate(-1)}
        notificationsHref={notificationsHref}
        unreadCount={unreadCount}
        onOpenMais={() => setMaisOpen(true)}
      />

      <main
        ref={mainRef}
        key={location.pathname}
        className={cn(
          'mp-shell-main min-h-0 flex-1 overflow-y-auto overscroll-y-contain px-3 py-3 print:overflow-visible',
          showTabBar && 'pb-[var(--mp-content-pad-bottom)]'
        )}
      >
        {children}
      </main>

      {showTabBar ? (
        <FloatingGlassTabBar
          items={tabs}
          isActive={isActive}
          disableRefraction={androidOpaqueGlass}
          onAction={(id) => {
            if (id === 'more') setMaisOpen(true)
          }}
        />
      ) : null}

      {clinicOpen ? (
        <MobileSheet
          open={maisOpen}
          onClose={() => setMaisOpen(false)}
          title={profileName}
          subtitle={pt.physio.accountLabel}
          disableRefraction={androidOpaqueGlass}
        >
          <nav aria-label="Mais">
            <ul className="flex flex-col gap-2">
              {physioMaisItems.map((item) => {
                const Icon = item.icon
                const active = isActive(item.href)
                return (
                  <li key={item.href}>
                    <Link
                      to={item.href}
                      onClick={() => setMaisOpen(false)}
                      className={cn(
                        'flex min-h-[var(--mp-hit)] items-center gap-3.5 rounded-2xl px-4 py-3.5 text-sm font-bold transition-transform',
                        pressClass,
                        active
                          ? 'bg-[color-mix(in_oklab,var(--color-primary)_12%,transparent)] text-[var(--color-primary)]'
                          : 'text-[var(--color-ink)] hover:bg-[color-mix(in_oklab,var(--color-ink)_5%,transparent)]'
                      )}
                      style={pressStyle}
                    >
                      <Icon className="size-[1.125rem] shrink-0" aria-hidden="true" />
                      {item.label}
                    </Link>
                  </li>
                )
              })}
            </ul>
          </nav>

          <div className="mt-5 border-t border-[color-mix(in_oklab,var(--color-ink)_8%,transparent)] pt-5">
            <div className="mb-3 flex gap-2.5">
              <button
                type="button"
                className={cn(
                  'flex-1 rounded-2xl px-3 py-2.5 text-xs font-bold',
                  locale === 'pt'
                    ? 'bg-[color-mix(in_oklab,var(--color-primary)_14%,transparent)] text-[var(--color-ink)]'
                    : 'bg-[color-mix(in_oklab,var(--color-ink)_6%,transparent)] text-[var(--color-ink)]/55'
                )}
                onClick={() => setLocale('pt')}
              >
                PT
              </button>
              <button
                type="button"
                className={cn(
                  'flex-1 rounded-2xl px-3 py-2.5 text-xs font-bold',
                  locale === 'en'
                    ? 'bg-[color-mix(in_oklab,var(--color-primary)_14%,transparent)] text-[var(--color-ink)]'
                    : 'bg-[color-mix(in_oklab,var(--color-ink)_6%,transparent)] text-[var(--color-ink)]/55'
                )}
                onClick={() => setLocale('en')}
              >
                EN
              </button>
            </div>
            <button
              type="button"
              className={cn(
                'flex min-h-[var(--mp-hit)] w-full items-center justify-center gap-2 rounded-2xl bg-[color-mix(in_oklab,var(--color-ink)_6%,transparent)] px-4 py-3 text-sm font-bold text-[var(--color-ink)] transition-transform',
                pressClass
              )}
              style={pressStyle}
              onClick={() => {
                setMaisOpen(false)
                void handleLogout()
              }}
            >
              <LogOut className="size-4" aria-hidden="true" />
              {pt.auth.logout}
            </button>
          </div>
        </MobileSheet>
      ) : null}
    </div>
  )
}
