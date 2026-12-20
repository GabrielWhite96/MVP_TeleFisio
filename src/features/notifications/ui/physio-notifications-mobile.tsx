import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useNavigate } from 'react-router-dom'
import {
  getNotifications,
  markAllNotificationsRead,
  markNotificationRead,
} from '@/entities/notification/api/notification-api'
import { useAuth } from '@/features/auth/hooks/use-auth'
import { notificationHref } from '@/features/notifications/ui/notification-inbox'
import { queryKeys } from '@/shared/api/query-keys'
import { pt } from '@/shared/config/i18n/pt'
import { formatDateTime } from '@/shared/lib/dates'
import { cn } from '@/shared/lib/utils'
import { RichButton } from '@/shared/ui/spell/rich-button'
import type { Notification } from '@/shared/types/database'
import {
  MobileEmptyState,
  MobileErrorState,
  MobileFirstPaintLoader,
} from '@/widgets/layout/mobile-physio/mobile-states'
import { MP_MOTION, prefersReducedMotion } from '@/widgets/layout/mobile-physio/motion'

export function PhysioNotificationsMobile({ userId }: { userId: string }) {
  const queryClient = useQueryClient()
  const navigate = useNavigate()
  const { profile } = useAuth()
  const reduce = prefersReducedMotion()

  const query = useQuery({
    queryKey: queryKeys.notifications(userId),
    queryFn: () => getNotifications(userId),
  })

  const markOne = useMutation({
    mutationFn: markNotificationRead,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: queryKeys.notifications(userId) }),
  })

  const markAll = useMutation({
    mutationFn: () => markAllNotificationsRead(userId),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: queryKeys.notifications(userId) }),
  })

  if (query.isLoading) return <MobileFirstPaintLoader label="Carregando notificações" />

  if (query.isError) {
    return (
      <MobileErrorState
        message="Não foi possível carregar as notificações"
        onRetry={() => {
          void query.refetch()
        }}
      />
    )
  }

  const items = query.data ?? []
  const unread = items.filter((n) => !n.read_at).length

  const openNotification = (notification: Notification) => {
    if (!notification.read_at) markOne.mutate(notification.id)
    const href = notificationHref(profile?.role, notification.metadata)
    if (href) navigate(href)
  }

  return (
    <div className="flex flex-col gap-4">
      {unread > 0 ? (
        <RichButton
          color="default"
          className="min-h-[var(--mp-hit,2.75rem)] self-start rounded-xl px-4"
          onClick={() => markAll.mutate()}
          disabled={markAll.isPending}
        >
          {pt.notifications.markAllRead}
        </RichButton>
      ) : null}

      {!items.length ? (
        <div className="rounded-[1.35rem] bg-[var(--color-card)]">
          <MobileEmptyState title={pt.notifications.empty} />
        </div>
      ) : (
        <ul className="divide-y divide-[var(--color-border)]/60 overflow-hidden rounded-[1.35rem] bg-[var(--color-card)]">
          {items.map((n) => (
            <li key={n.id}>
              <button
                type="button"
                className={cn(
                  'flex min-h-[var(--mp-hit,2.75rem)] w-full touch-manipulation items-start gap-3 px-4 py-3.5 text-left',
                  'transition-transform active:scale-[0.97]',
                )}
                style={{ transitionDuration: reduce ? '0ms' : `${MP_MOTION.uiMs}ms` }}
                onClick={() => openNotification(n as Notification)}
              >
                <div className="min-w-0 flex-1">
                  <div className="flex items-start justify-between gap-2">
                    <p className="text-[0.9375rem] font-semibold text-[var(--color-ink)]">{n.title}</p>
                    {!n.read_at ? (
                      <span className="mt-1.5 size-2 shrink-0 rounded-full bg-[var(--color-primary)]" />
                    ) : null}
                  </div>
                  <p className="text-sm text-[var(--color-muted-foreground)]">{n.body}</p>
                  <p className="mt-0.5 text-xs tabular-nums text-[var(--color-muted-foreground)]">
                    {formatDateTime(n.created_at)}
                  </p>
                </div>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
