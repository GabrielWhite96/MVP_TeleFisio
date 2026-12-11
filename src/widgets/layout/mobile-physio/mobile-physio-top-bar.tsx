import { Bell, ChevronLeft, MoreHorizontal } from 'lucide-react'
import { Link } from 'react-router-dom'
import { BrandMark } from '@/shared/ui/brand'
import { cn } from '@/shared/lib/utils'
import { pt } from '@/shared/config/i18n/pt'
import { prefersReducedMotion, pressScaleClass, pressTransitionStyle } from './motion'

export function MobilePhysioTopBar({
  title,
  showBack = false,
  onBack,
  notificationsHref,
  unreadCount,
  onOpenMais,
}: {
  title?: string
  showBack?: boolean
  onBack?: () => void
  notificationsHref: string
  unreadCount: number
  onOpenMais: () => void
}) {
  const reduce = prefersReducedMotion()
  const pressClass = pressScaleClass(reduce)
  const pressStyle = pressTransitionStyle(reduce)

  return (
    <header
      className={cn(
        'mp-top-bar flex min-h-12 shrink-0 items-center justify-between gap-2',
        'border-b border-[color-mix(in_oklab,var(--color-ink)_6%,transparent)]',
        'bg-[color-mix(in_oklab,white_88%,var(--color-secondary)_12%)]',
        'px-2 pt-[env(safe-area-inset-top)] pb-1.5 text-[var(--color-ink)]'
      )}
    >
      <div className="flex min-w-0 flex-1 items-center gap-0.5">
        {showBack ? (
          <button
            type="button"
            onClick={onBack}
            className={cn(
              'flex min-h-[var(--mp-hit)] min-w-[var(--mp-hit)] items-center justify-center rounded-xl text-[var(--color-ink)] transition-transform',
              pressClass
            )}
            style={pressStyle}
            aria-label={pt.common.back}
          >
            <ChevronLeft className="size-5" aria-hidden="true" />
          </button>
        ) : null}

        <div className="min-w-0 flex-1 px-1">
          {title ? (
            <h1 className="truncate font-display text-base font-semibold tracking-tight">{title}</h1>
          ) : (
            <BrandMark size="sm" layout="horizontal" tone="default" className="max-w-[9rem]" />
          )}
        </div>
      </div>

      <div className="flex shrink-0 items-center gap-0.5">
        <Link
          to={notificationsHref}
          className={cn(
            'relative flex min-h-[var(--mp-hit)] min-w-[var(--mp-hit)] items-center justify-center rounded-xl text-[var(--color-ink)] transition-transform',
            pressClass
          )}
          style={pressStyle}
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
          onClick={onOpenMais}
          className={cn(
            'flex min-h-[var(--mp-hit)] min-w-[var(--mp-hit)] items-center justify-center rounded-xl text-[var(--color-ink)] transition-transform',
            pressClass
          )}
          style={pressStyle}
          aria-label={pt.patient.more}
        >
          <MoreHorizontal className="size-5" aria-hidden="true" />
        </button>
      </div>
    </header>
  )
}
