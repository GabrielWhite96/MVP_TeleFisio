import {
  LayoutDashboard,
  Calendar,
  Users,
  MoreHorizontal,
  Library,
  Wallet,
  BarChart3,
  Bell,
  CreditCard,
  User,
} from 'lucide-react'
import { pt } from '@/shared/config/i18n/pt'
import { ROUTES } from '@/shared/config/routes'
import type { NavItem, TabItem } from '@/widgets/layout/mobile/types'

export const physioPrimaryTabs: TabItem[] = [
  {
    kind: 'link',
    label: pt.physio.dashboard,
    shortLabel: 'Painel',
    href: ROUTES.physio.dashboard,
    icon: LayoutDashboard,
  },
  {
    kind: 'link',
    label: pt.physio.agenda,
    shortLabel: 'Agenda',
    href: ROUTES.physio.agenda,
    icon: Calendar,
  },
  {
    kind: 'link',
    label: pt.physio.patients,
    shortLabel: 'Pacientes',
    href: ROUTES.physio.patients,
    icon: Users,
  },
  {
    kind: 'action',
    id: 'more',
    label: pt.patient.more,
    shortLabel: 'Mais',
    icon: MoreHorizontal,
  },
]

export const physioMaisItems: NavItem[] = [
  { label: pt.tools.nav, href: ROUTES.physio.tools, icon: Library },
  { label: pt.physio.billing, href: ROUTES.physio.billing, icon: Wallet },
  { label: pt.physio.reports, href: ROUTES.physio.reports, icon: BarChart3 },
  { label: pt.patient.notifications, href: ROUTES.physio.notifications, icon: Bell },
  { label: pt.saas.status, href: ROUTES.physio.subscription, icon: CreditCard },
  { label: pt.patient.profile, href: ROUTES.physio.profile, icon: User },
]
