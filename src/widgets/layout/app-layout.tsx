import { Link, Outlet, useLocation, useNavigate } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import {
  LayoutDashboard,
  Calendar,
  User,
  Dumbbell,
  Users,
  ClipboardList,
  LogOut,
  HeartPulse,
  Bell,
  ScrollText,
  HeartHandshake,
  Wallet,
  BarChart3,
  Library,
  CreditCard,
  MoreHorizontal,
} from 'lucide-react'
import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { useAuth } from '@/features/auth/hooks/use-auth'
import { signOut } from '@/features/auth/api/auth-api'
import { ConsentModal } from '@/features/consent/ui/consent-modal'
import { SubscriptionBanner } from '@/features/billing/ui/subscription-banner'
import { getPhysiotherapistByProfileId } from '@/entities/physiotherapist/api/physiotherapist-api'
import { canManagePractice } from '@/entities/physiotherapist/model/subscription-access'
import { getNotifications } from '@/entities/notification/api/notification-api'
import { queryKeys } from '@/shared/api/query-keys'
import { useRealtimeNotifications } from '@/features/notifications/hooks/use-realtime-notifications'
import { useTranslation } from '@/shared/config/i18n/use-translation'
import { cn } from '@/shared/lib/utils'
import { BrandMark } from '@/shared/ui/brand'
import { MotionArc } from '@/shared/ui/motion-arc'
import { pt } from '@/shared/config/i18n/pt'
import { ROUTES } from '@/shared/config/routes'
import type { UserRole } from '@/shared/types/database'
import { isNativeUi } from '@/shared/native'
import { AccountSheet } from './mobile/account-sheet'
import { MobileTabBar } from './mobile/mobile-tab-bar'
import { MobileTopBar } from './mobile/mobile-top-bar'
import type { NavItem, TabItem } from './mobile/types'
import { MobilePhysioShell } from './mobile-physio/mobile-physio-shell'

const navByRole: Record<UserRole, NavItem[]> = {
  patient: [
    { label: pt.patient.home, shortLabel: pt.patient.today, href: ROUTES.patient.dashboard, icon: LayoutDashboard },
    { label: pt.patient.appointments, shortLabel: pt.patient.appointments, href: ROUTES.patient.appointments, icon: Calendar },
    { label: pt.patient.exercises, shortLabel: 'Exercícios', href: ROUTES.patient.exercises, icon: Dumbbell },
    { label: pt.patient.howAmI, shortLabel: pt.patient.howAmI, href: ROUTES.patient.checkIn, icon: HeartPulse },
    { label: pt.patient.notifications, href: ROUTES.patient.notifications, icon: Bell },
    { label: pt.patient.caregivers, href: ROUTES.patient.caregivers, icon: Users },
    { label: pt.patient.profile, href: ROUTES.patient.profile, icon: User },
  ],
  physiotherapist: [
    { label: pt.physio.dashboard, shortLabel: pt.patient.today, href: ROUTES.physio.dashboard, icon: LayoutDashboard },
    { label: pt.physio.agenda, href: ROUTES.physio.agenda, icon: Calendar },
    { label: pt.physio.patients, shortLabel: 'Pacientes', href: ROUTES.physio.patients, icon: Users },
    { label: pt.tools.nav, shortLabel: pt.tools.nav, href: ROUTES.physio.tools, icon: Library },
    { label: pt.physio.billing, href: ROUTES.physio.billing, icon: Wallet },
    { label: pt.physio.reports, href: ROUTES.physio.reports, icon: BarChart3 },
    { label: pt.patient.notifications, href: ROUTES.physio.notifications, icon: Bell },
    { label: pt.saas.status, href: ROUTES.physio.subscription, icon: CreditCard },
    { label: pt.patient.profile, href: ROUTES.physio.profile, icon: User },
  ],
  caregiver: [
    { label: pt.caregiver.dashboard, href: ROUTES.caregiver.dashboard, icon: HeartHandshake },
  ],
  admin: [
    { label: pt.admin.dashboard, href: ROUTES.admin.dashboard, icon: LayoutDashboard },
    { label: pt.admin.users, href: ROUTES.admin.users, icon: Users },
    { label: pt.admin.appointments, href: ROUTES.admin.appointments, icon: ClipboardList },
    { label: pt.admin.auditLogs, href: ROUTES.admin.auditLogs, icon: ScrollText },
  ],
}

const physioHubNav: NavItem[] = [
  { label: pt.physio.dashboard, shortLabel: 'Painel', href: ROUTES.physio.dashboard, icon: LayoutDashboard },
  { label: pt.saas.status, shortLabel: 'Assinatura', href: ROUTES.physio.subscription, icon: CreditCard },
  { label: pt.patient.notifications, shortLabel: 'Alertas', href: ROUTES.physio.notifications, icon: Bell },
  { label: pt.patient.profile, shortLabel: 'Perfil', href: ROUTES.physio.profile, icon: User },
]

const patientTabHrefs = [
  ROUTES.patient.dashboard,
  ROUTES.patient.appointments,
  ROUTES.patient.exercises,
  ROUTES.patient.checkIn,
] as const

const patientSheetHrefs = [
  ROUTES.patient.caregivers,
  ROUTES.patient.profile,
] as const

const physioTabHrefs = [
  ROUTES.physio.dashboard,
  ROUTES.physio.agenda,
  ROUTES.physio.patients,
] as const

const physioSheetHrefs = [
  ROUTES.physio.tools,
  ROUTES.physio.billing,
  ROUTES.physio.reports,
  ROUTES.physio.notifications,
  ROUTES.physio.subscription,
  ROUTES.physio.profile,
] as const

function pageTitleForPath(pathname: string, role: UserRole): string | undefined {
  const all = role === 'physiotherapist'
    ? [...navByRole.physiotherapist, ...physioHubNav]
    : navByRole[role]
  const match = all.find((item) => pathname.startsWith(item.href))
  if (!match) return undefined
  if (match.href === ROUTES.patient.dashboard || match.href === ROUTES.physio.dashboard) {
    return pt.patient.today
  }
  return match.shortLabel ?? match.label
}

export function AppLayout({ children }: { children?: ReactNode }) {
  const { profile, user } = useAuth()
  const location = useLocation()
  const navigate = useNavigate()
  const physioQuery = useQuery({
    queryKey: queryKeys.physiotherapist(user?.id ?? ''),
    queryFn: () => getPhysiotherapistByProfileId(user!.id),
    enabled: profile?.role === 'physiotherapist' && !!user?.id,
  })
  const notificationsQuery = useQuery({
    queryKey: queryKeys.notifications(user?.id ?? ''),
    queryFn: () => getNotifications(user!.id),
    enabled: !!user?.id && !!profile,
  })
  const clinicOpen = profile?.role !== 'physiotherapist'
    || physioQuery.isLoading
    || !physioQuery.data
    || canManagePractice(physioQuery.data)
  const mainRef = useRef<HTMLElement>(null)
  const [accountOpen, setAccountOpen] = useState(false)
  const { locale, setLocale } = useTranslation()
  useRealtimeNotifications()
  const content = children ?? <Outlet />

  useEffect(() => {
    setAccountOpen(false)
    mainRef.current?.scrollTo({ top: 0 })
  }, [location.pathname])

  const unreadCount = useMemo(
    () => notificationsQuery.data?.filter((n) => !n.read_at).length ?? 0,
    [notificationsQuery.data]
  )

  if (!profile) return <>{content}</>

  const navItems = profile.role === 'physiotherapist' && !clinicOpen
    ? physioHubNav
    : navByRole[profile.role]
  const isPatient = profile.role === 'patient'
  const isPhysio = profile.role === 'physiotherapist'
  const notificationsHref = isPatient
    ? ROUTES.patient.notifications
    : isPhysio
      ? ROUTES.physio.notifications
      : navItems.find((item) => item.href.includes('notific'))?.href ?? navItems[0]?.href ?? '/'

  const mobileTabs: TabItem[] = (() => {
    if (isPatient) {
      return navItems
        .filter((item) => (patientTabHrefs as readonly string[]).includes(item.href))
        .map((item) => ({ ...item, kind: 'link' as const }))
    }
    if (isPhysio && clinicOpen) {
      const links = navItems
        .filter((item) => (physioTabHrefs as readonly string[]).includes(item.href))
        .map((item) => ({ ...item, kind: 'link' as const }))
      return [
        ...links,
        {
          kind: 'action' as const,
          id: 'more',
          label: pt.patient.more,
          shortLabel: pt.patient.more,
          icon: MoreHorizontal,
        },
      ]
    }
    if (isPhysio && !clinicOpen) {
      return physioHubNav.map((item) => ({ ...item, kind: 'link' as const }))
    }
    return navItems.slice(0, 4).map((item) => ({ ...item, kind: 'link' as const }))
  })()

  const sheetItems: NavItem[] = (() => {
    if (isPatient) {
      return navItems.filter((item) => (patientSheetHrefs as readonly string[]).includes(item.href))
    }
    if (isPhysio && clinicOpen) {
      return navItems.filter((item) => (physioSheetHrefs as readonly string[]).includes(item.href))
    }
    return navItems.filter((item) => item.href === ROUTES.physio.profile || item.href.includes('perfil'))
  })()

  const handleLogout = async () => {
    await signOut()
    navigate('/auth/login')
  }

  const isActive = (href: string) => {
    const onPatientReport = location.pathname.endsWith('/relatorio')
    if (href === ROUTES.physio.reports) return location.pathname.startsWith(href) || onPatientReport
    if (href === ROUTES.physio.patients) return location.pathname.startsWith(href) && !onPatientReport
    return location.pathname.startsWith(href)
  }

  const topTitle = pageTitleForPath(location.pathname, profile.role)

  if (isPhysio && isNativeUi()) {
    return (
      <MobilePhysioShell
        profileName={profile.full_name}
        clinicOpen={clinicOpen}
        unreadCount={unreadCount}
        notificationsHref={notificationsHref}
      >
        <ConsentModal />
        <SubscriptionBanner />
        {content}
      </MobilePhysioShell>
    )
  }

  const NavLinks = ({ surface }: { surface: 'dock' }) => (
    <>
      {navItems.map((item) => {
        const Icon = item.icon
        const active = isActive(item.href)
        return (
          <Link
            key={item.href}
            to={item.href}
            className={cn(
              'flex items-center gap-2.5 rounded-xl px-3 py-2 text-sm font-bold transition-colors',
              surface === 'dock' && active && 'relative bg-white/10 text-[var(--color-ink-foreground)] before:absolute before:inset-y-2 before:left-0 before:w-1 before:rounded-full before:bg-[var(--color-primary)]',
              surface === 'dock' && !active && 'text-[var(--color-ink-foreground)]/65 hover:bg-white/8 hover:text-[var(--color-ink-foreground)]'
            )}
          >
            <Icon className="h-4 w-4 shrink-0" />
            {item.label}
          </Link>
        )
      })}
    </>
  )

  return (
    <div className="app-shell flex h-dvh overflow-hidden print:h-auto print:overflow-visible">
      <ConsentModal />
      <aside className="studio-field relative hidden h-full w-64 shrink-0 flex-col overflow-hidden text-[var(--color-ink-foreground)] md:flex">
        <MotionArc
          key={location.pathname}
          className="pointer-events-none absolute -right-16 -bottom-16 w-56 text-[var(--color-primary)] opacity-50"
        />
        <div className="relative flex h-16 shrink-0 items-center px-5">
          <BrandMark size="sm" layout="horizontal" tone="onDark" className="max-w-[12.5rem]" />
        </div>
        <nav className="relative flex min-h-0 flex-1 flex-col gap-1 overflow-y-auto p-3">
          <NavLinks surface="dock" />
        </nav>
        <div className="relative shrink-0 p-4">
          <p className="mb-3 truncate text-sm font-bold">{profile.full_name}</p>
          <div className="mb-2 flex gap-2">
            <button
              type="button"
              className={cn(
                'flex-1 rounded-xl px-3 py-2 text-xs font-bold',
                locale === 'pt' ? 'bg-white/14' : 'text-[var(--color-ink-foreground)]/60 hover:bg-white/8'
              )}
              onClick={() => setLocale('pt')}
            >
              PT
            </button>
            <button
              type="button"
              className={cn(
                'flex-1 rounded-xl px-3 py-2 text-xs font-bold',
                locale === 'en' ? 'bg-white/14' : 'text-[var(--color-ink-foreground)]/60 hover:bg-white/8'
              )}
              onClick={() => setLocale('en')}
            >
              EN
            </button>
          </div>
          <button
            type="button"
            className="flex w-full items-center justify-start gap-2 rounded-xl px-3 py-2 text-sm font-bold text-[var(--color-ink-foreground)]/70 hover:bg-white/8 hover:text-[var(--color-ink-foreground)]"
            onClick={handleLogout}
          >
            <LogOut className="h-4 w-4" />
            {pt.auth.logout}
          </button>
        </div>
      </aside>

      <div className="flex min-h-0 flex-1 flex-col overflow-hidden print:overflow-visible">
        <MobileTopBar
          title={topTitle}
          notificationsHref={notificationsHref}
          unreadCount={unreadCount}
          onOpenAccount={() => setAccountOpen(true)}
          userName={profile.full_name}
        />

        <main
          ref={mainRef}
          key={location.pathname}
          className="app-main min-h-0 flex-1 overflow-y-auto overscroll-y-contain px-3 py-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] md:p-8 lg:p-10 print:overflow-visible"
        >
          <SubscriptionBanner />
          {content}
        </main>

        <MobileTabBar
          items={mobileTabs}
          isActive={isActive}
          onAction={(id) => {
            if (id === 'more') setAccountOpen(true)
          }}
        />
      </div>

      <AccountSheet
        open={accountOpen}
        onClose={() => setAccountOpen(false)}
        title={profile.full_name}
        subtitle={isPhysio ? pt.physio.accountLabel : pt.patient.account}
        items={sheetItems}
        isActive={isActive}
        locale={locale}
        onLocaleChange={setLocale}
        onLogout={handleLogout}
      />
    </div>
  )
}
