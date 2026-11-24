import { Bell, UserRound } from 'lucide-react'
import { Link } from 'react-router-dom'
import { BrandMark } from '@/shared/ui/brand'
import { cn } from '@/shared/lib/utils'
import { pt } from '@/shared/config/i18n/pt'

export function MobileTopBar({
  title,
  notificationsHref,
  unreadCount,
  onOpenAccount,
  userName,
}: {
  title?: string
  notificationsHref: string
  unreadCount: number
  onOpenAccount: () => void
  userName: string
}) {
  const initials = userName
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? '')
    .join('')

  return (
    <header className="app-top-bar studio-field flex min-h-12 shrink-0 items-center justify-between gap-3 px-3 pt-[env(safe-area-inset-top)] pb-1.5 text-[var(--color-ink-foreground)] md:hidden">
      <div className="min-w-0 flex-1">
        {title ? (
          <h1 className="truncate font-display text-base font-semibold tracking-tight">{title}</h1>
        ) : (
          <BrandMark size="sm" layout="horizontal" tone="onDark" className="max-w-[9rem]" />
        )}
      </div>

      <div className="flex shrink-0 items-center gap-1">
        <Link
          to={notificationsHref}
          className="app-chrome-btn relative flex size-10 items-center justify-center rounded-xl text-[var(--color-ink-foreground)]"
          aria-label={pt.patient.notifications}
        >
          <Bell className="size-5" aria-hidden="true" />
          {unreadCount > 0 ? (
            <span className="absolute top-1.5 right-1.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-[var(--color-primary)] px-1 text-[10px] font-bold text-[var(--color-primary-foreground)]">
              {unreadCount > 9 ? '9+' : unreadCount}
            </span>
          ) : null}
        </Link>

        <button
          type="button"
          onClick={onOpenAccount}
          className={cn(
            'app-chrome-btn flex size-10 items-center justify-center rounded-xl',
            'bg-white/10 text-[var(--color-ink-foreground)]'
          )}
          aria-label={pt.patient.account}
        >
          {initials ? (
            <span className="text-xs font-bold tracking-wide">{initials}</span>
          ) : (
            <UserRound className="size-5" aria-hidden="true" />
          )}
        </button>
      </div>
    </header>
  )
}
