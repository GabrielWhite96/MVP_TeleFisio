import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useNavigate } from 'react-router-dom'
import {
  appointmentIdFromNotification,
  getNotifications,
  markAllNotificationsRead,
  markNotificationRead,
  patientIdFromNotification,
} from '@/entities/notification/api/notification-api'
import { useAuth } from '@/features/auth/hooks/use-auth'
import { queryKeys } from '@/shared/api/query-keys'
import { ROUTES } from '@/shared/config/routes'
import { pt } from '@/shared/config/i18n/pt'
import { formatDateTime } from '@/shared/lib/dates'
import { Button } from '@/shared/ui/button'
import { EmptyState, ErrorState, LoadingSpinner } from '@/shared/ui/states'
import type { Notification } from '@/shared/types/database'

export function notificationHref(role: string | undefined, metadata: unknown) {
  const appointmentId = appointmentIdFromNotification(metadata)
  if (appointmentId) {
    if (role === 'physiotherapist') return ROUTES.physio.appointment(appointmentId)
    if (role === 'patient') return ROUTES.patient.appointment(appointmentId)
    return null
  }
  const patientId = patientIdFromNotification(metadata)
  if (patientId && role === 'physiotherapist') return ROUTES.physio.patient(patientId)
  return null
}

export function NotificationInbox({ userId }: { userId: string }) {
  const queryClient = useQueryClient()
  const navigate = useNavigate()
  const { profile } = useAuth()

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

  const unread = query.data?.filter((n) => !n.read_at).length ?? 0

  const openNotification = (notification: Notification) => {
    if (!notification.read_at) markOne.mutate(notification.id)
    const href = notificationHref(profile?.role, notification.metadata)
    if (href) navigate(href)
  }

  return (
    <div className="space-y-3 md:space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-2 md:gap-4">
        <h1 className="page-title hidden md:block">{pt.notifications.title}</h1>
        {unread > 0 && (
          <Button variant="outline" size="sm" className="ml-auto" onClick={() => markAll.mutate()} disabled={markAll.isPending}>
            {pt.notifications.markAllRead}
          </Button>
        )}
      </div>
      {query.isLoading && <LoadingSpinner />}
      {query.isError && !query.isLoading && (
        <ErrorState
          message="Não foi possível carregar as notificações"
          onRetry={() => {
            void query.refetch()
          }}
        />
      )}
      {!query.data?.length && !query.isLoading && !query.isError && (
        <EmptyState title={pt.notifications.empty} />
      )}
      <div className="overflow-hidden rounded-2xl bg-[var(--color-card)] md:space-y-3 md:rounded-none md:bg-transparent">
        {query.data?.map((n) => (
          <button
            key={n.id}
            type="button"
            className="app-list-row w-full border-b border-[var(--color-border)]/50 text-left last:border-0 hover:bg-[var(--color-accent)] md:rounded-xl md:border-0 md:bg-[var(--color-card)] md:p-4"
            onClick={() => openNotification(n as Notification)}
          >
            <div className="min-w-0 flex-1">
              <div className="flex items-start justify-between gap-2">
                <p className="text-sm font-medium md:text-base">{n.title}</p>
                {!n.read_at && <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-[var(--color-primary)]" />}
              </div>
              <p className="text-sm text-[var(--color-muted-foreground)]">{n.body}</p>
              <p className="mt-0.5 text-xs tabular-nums text-[var(--color-muted-foreground)]">
                {formatDateTime(n.created_at)}
              </p>
            </div>
          </button>
        ))}
      </div>
    </div>
  )
}
