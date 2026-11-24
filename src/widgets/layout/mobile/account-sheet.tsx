import { useEffect } from 'react'
import { Link } from 'react-router-dom'
import { LogOut, X } from 'lucide-react'
import { cn } from '@/shared/lib/utils'
import { pt } from '@/shared/config/i18n/pt'
import type { NavItem } from './types'

export function AccountSheet({
  open,
  onClose,
  title,
  subtitle,
  items,
  isActive,
  locale,
  onLocaleChange,
  onLogout,
}: {
  open: boolean
  onClose: () => void
  title: string
  subtitle?: string
  items: NavItem[]
  isActive: (href: string) => boolean
  locale: string
  onLocaleChange: (locale: 'pt' | 'en') => void
  onLogout: () => void
}) {
  useEffect(() => {
    if (!open) return
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose()
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [open, onClose])

  useEffect(() => {
    if (!open) return
    const previous = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.body.style.overflow = previous
    }
  }, [open])

  return (
    <div
      className={cn('app-sheet fixed inset-0 z-50 md:hidden', open ? 'is-open' : 'pointer-events-none')}
      aria-hidden={!open}
    >
      <button
        type="button"
        className={cn('app-sheet-backdrop absolute inset-0 bg-black/45', open && 'is-visible')}
        aria-label={pt.common.close}
        onClick={onClose}
      />

      <div
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className={cn(
          'app-sheet-panel absolute inset-x-0 bottom-0 flex max-h-[82dvh] flex-col rounded-t-[1.5rem] bg-[var(--color-card)] text-[var(--color-foreground)] shadow-[var(--shadow-lift)]',
          open && 'is-visible'
        )}
      >
        <div className="flex items-center justify-between gap-3 px-4 pt-3 pb-2">
          <div className="mx-auto h-1 w-10 rounded-full bg-[var(--color-muted)]" aria-hidden="true" />
        </div>

        <div className="flex items-start justify-between gap-3 px-4 pb-3">
          <div className="min-w-0">
            <p className="truncate font-display text-lg font-semibold">{title}</p>
            {subtitle ? (
              <p className="mt-0.5 truncate text-sm text-[var(--color-muted-foreground)]">{subtitle}</p>
            ) : null}
          </div>
          <button
            type="button"
            onClick={onClose}
            className="app-chrome-btn flex size-9 items-center justify-center rounded-xl text-[var(--color-muted-foreground)]"
            aria-label={pt.common.close}
          >
            <X className="size-4" aria-hidden="true" />
          </button>
        </div>

        <nav className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-3 pb-2">
          <ul className="flex flex-col gap-0.5">
            {items.map((item) => {
              const Icon = item.icon
              const active = isActive(item.href)
              return (
                <li key={item.href}>
                  <Link
                    to={item.href}
                    onClick={onClose}
                    className={cn(
                      'app-sheet-link flex min-h-11 items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-bold',
                      active
                        ? 'bg-[var(--color-secondary)] text-[var(--color-secondary-foreground)]'
                        : 'text-[var(--color-foreground)] hover:bg-[var(--color-accent)]'
                    )}
                  >
                    <Icon className="size-4 shrink-0" aria-hidden="true" />
                    {item.label}
                  </Link>
                </li>
              )
            })}
          </ul>
        </nav>

        <div className="shrink-0 border-t border-[var(--color-border)]/60 px-4 pt-3 pb-[max(1rem,env(safe-area-inset-bottom))]">
          <div className="mb-2 flex gap-2">
            <button
              type="button"
              className={cn(
                'flex-1 rounded-xl px-3 py-2 text-xs font-bold',
                locale === 'pt'
                  ? 'bg-[var(--color-secondary)] text-[var(--color-secondary-foreground)]'
                  : 'bg-[var(--color-muted)] text-[var(--color-muted-foreground)]'
              )}
              onClick={() => onLocaleChange('pt')}
            >
              PT
            </button>
            <button
              type="button"
              className={cn(
                'flex-1 rounded-xl px-3 py-2 text-xs font-bold',
                locale === 'en'
                  ? 'bg-[var(--color-secondary)] text-[var(--color-secondary-foreground)]'
                  : 'bg-[var(--color-muted)] text-[var(--color-muted-foreground)]'
              )}
              onClick={() => onLocaleChange('en')}
            >
              EN
            </button>
          </div>
          <button
            type="button"
            className="app-sheet-link flex min-h-11 w-full items-center justify-center gap-2 rounded-xl bg-[var(--color-muted)] px-3 py-2.5 text-sm font-bold text-[var(--color-foreground)]"
            onClick={() => {
              onClose()
              onLogout()
            }}
          >
            <LogOut className="size-4" aria-hidden="true" />
            {pt.auth.logout}
          </button>
        </div>
      </div>
    </div>
  )
}
