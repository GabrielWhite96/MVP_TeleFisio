import { Link } from 'react-router-dom'
import { cn } from '@/shared/lib/utils'
import type { TabItem } from './types'

export function MobileTabBar({
  items,
  isActive,
  onAction,
}: {
  items: TabItem[]
  isActive: (href: string) => boolean
  onAction?: (id: string) => void
}) {
  return (
    <nav
      className="app-tab-bar flex shrink-0 border-t border-white/8 bg-[var(--color-ink)] pb-[env(safe-area-inset-bottom)] text-[var(--color-ink-foreground)] md:hidden"
      aria-label="Navegação principal"
    >
      {items.map((item) => {
        if (item.kind === 'action') {
          const Icon = item.icon
          const active = false
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onAction?.(item.id)}
              className={cn(
                'app-tab-item flex min-h-12 flex-1 flex-col items-center justify-center gap-0.5 px-1 py-1.5 text-[11px] font-bold leading-tight',
                active ? 'text-[var(--color-primary)]' : 'text-[var(--color-ink-foreground)]/55'
              )}
            >
              <span className="relative flex size-6 items-center justify-center">
                <Icon className="size-[1.35rem]" aria-hidden="true" />
              </span>
              <span className="truncate px-0.5">{item.shortLabel ?? item.label}</span>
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
              'app-tab-item relative flex min-h-12 flex-1 flex-col items-center justify-center gap-0.5 px-1 py-1.5 text-[11px] font-bold leading-tight',
              active ? 'text-[var(--color-primary)]' : 'text-[var(--color-ink-foreground)]/55'
            )}
          >
            {active ? (
              <span
                className="absolute inset-x-3 top-0 h-0.5 rounded-full bg-[var(--color-primary)]"
                aria-hidden="true"
              />
            ) : null}
            <span className="relative flex size-6 items-center justify-center">
              <Icon className="size-[1.35rem]" aria-hidden="true" />
            </span>
            <span className="truncate px-0.5">{item.shortLabel ?? item.label.split(' ')[0]}</span>
          </Link>
        )
      })}
    </nav>
  )
}
