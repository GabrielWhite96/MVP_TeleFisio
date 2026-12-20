import { Link } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { getPhysioBillingOverview } from '@/entities/billing/api/billing-api'
import { queryKeys } from '@/shared/api/query-keys'
import { formatMoney } from '@/shared/lib/money'
import { ROUTES, BILLING_MODE_LABELS, BANKNOTE_METHOD_LABELS } from '@/shared/config/routes'
import { isNativeUi } from '@/shared/native'
import { cn } from '@/shared/lib/utils'
import { Badge } from '@/shared/ui/badge'
import { EmptyState, ErrorState, LoadingSpinner } from '@/shared/ui/states'
import { ChevronRight } from 'lucide-react'
import {
  MobileEmptyState,
  MobileErrorState,
  MobileFirstPaintLoader,
} from '@/widgets/layout/mobile-physio/mobile-states'
import { MP_MOTION, prefersReducedMotion } from '@/widgets/layout/mobile-physio/motion'

export function PhysioBillingOverview({ physiotherapistId }: { physiotherapistId: string }) {
  const query = useQuery({
    queryKey: queryKeys.physioBillingOverview(physiotherapistId),
    queryFn: () => getPhysioBillingOverview(physiotherapistId),
  })

  if (query.isLoading) {
    if (isNativeUi()) return <MobileFirstPaintLoader label="Carregando financeiro" />
    return <LoadingSpinner />
  }

  if (query.isError) {
    if (isNativeUi()) {
      return (
        <MobileErrorState
          message="Não foi possível carregar o financeiro"
          onRetry={() => {
            void query.refetch()
          }}
        />
      )
    }
    return (
      <ErrorState
        message="Não foi possível carregar o financeiro"
        onRetry={() => {
          void query.refetch()
        }}
      />
    )
  }

  const rows = query.data ?? []
  const withBalance = rows.filter((r) => r.balanceCents > 0)
  const totalOpen = rows.reduce((sum, r) => sum + r.balanceCents, 0)
  const totalReceived = rows.reduce((sum, r) => sum + r.paidCents, 0)

  if (isNativeUi()) {
    const reduce = prefersReducedMotion()
    return (
      <div className="flex flex-col gap-4">
        <ul className="divide-y divide-[var(--color-border)]/60 overflow-hidden rounded-[1.35rem] bg-[var(--color-card)]">
          <li className="flex items-center justify-between gap-3 px-4 py-3">
            <span className="text-sm text-[var(--color-muted-foreground)]">Em aberto (todos)</span>
            <span className="text-base font-semibold tabular-nums text-[var(--color-destructive)]">
              {formatMoney(totalOpen, 'BRL', 'pt-BR')}
            </span>
          </li>
          <li className="flex items-center justify-between gap-3 px-4 py-3">
            <span className="text-sm text-[var(--color-muted-foreground)]">Já recebido</span>
            <span className="text-base font-semibold tabular-nums text-[var(--color-ink)]">
              {formatMoney(totalReceived, 'BRL', 'pt-BR')}
            </span>
          </li>
          <li className="flex items-center justify-between gap-3 px-4 py-3">
            <span className="text-sm text-[var(--color-muted-foreground)]">Pacientes com pendência</span>
            <span className="text-base font-semibold tabular-nums text-[var(--color-ink)]">{withBalance.length}</span>
          </li>
        </ul>

        {!rows.length ? (
          <div className="rounded-[1.35rem] bg-[var(--color-card)]">
            <MobileEmptyState
              title="Nenhum paciente"
              description="Cadastre pacientes para organizar recebimentos."
            />
          </div>
        ) : (
          <ul className="divide-y divide-[var(--color-border)]/60 overflow-hidden rounded-[1.35rem] bg-[var(--color-card)]">
            {rows.map((row) => (
              <li key={row.patientId}>
                <Link
                  to={`${ROUTES.physio.patient(row.patientId)}?tab=billing`}
                  className={cn(
                    'flex min-h-[var(--mp-hit,2.75rem)] touch-manipulation items-center gap-3 px-4 py-3.5',
                    'transition-transform active:scale-[0.97]',
                  )}
                  style={{ transitionDuration: reduce ? '0ms' : `${MP_MOTION.uiMs}ms` }}
                >
                  <div className="min-w-0 flex-1 space-y-1">
                    <p className="truncate text-[0.9375rem] font-semibold text-[var(--color-ink)]">{row.patientName}</p>
                    <div className="flex flex-wrap gap-1.5">
                      {row.agreement ? (
                        <>
                          <Badge variant="secondary">{BILLING_MODE_LABELS[row.agreement.billing_mode]}</Badge>
                          <Badge variant="outline">
                            {formatMoney(row.agreement.session_price_cents, row.currency, 'pt-BR')}/sessão
                          </Badge>
                          {row.agreement.preferred_method ? (
                            <Badge variant="outline">
                              {BANKNOTE_METHOD_LABELS[row.agreement.preferred_method]}
                            </Badge>
                          ) : null}
                        </>
                      ) : (
                        <Badge variant="outline">Falta definir valor</Badge>
                      )}
                    </div>
                  </div>
                  <div className="text-right">
                    <p className={cn('font-semibold tabular-nums', row.balanceCents > 0 && 'text-[var(--color-destructive)]')}>
                      {formatMoney(row.balanceCents, row.currency, 'pt-BR')}
                    </p>
                    <p className="text-xs text-[var(--color-muted-foreground)]">
                      {row.openChargesCount > 0 ? `${row.openChargesCount} em aberto` : 'Em dia'}
                    </p>
                  </div>
                  <ChevronRight className="size-4 shrink-0 text-[var(--color-muted-foreground)]" aria-hidden />
                </Link>
              </li>
            ))}
          </ul>
        )}
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-3">
        <div className="rounded-lg border p-4">
          <p className="text-sm text-[var(--color-muted-foreground)]">Em aberto (todos)</p>
          <p className="text-2xl font-semibold text-[var(--color-destructive)]">
            {formatMoney(totalOpen, 'BRL', 'pt-BR')}
          </p>
        </div>
        <div className="rounded-lg border p-4">
          <p className="text-sm text-[var(--color-muted-foreground)]">Já recebido</p>
          <p className="text-2xl font-semibold">{formatMoney(totalReceived, 'BRL', 'pt-BR')}</p>
        </div>
        <div className="rounded-lg border p-4">
          <p className="text-sm text-[var(--color-muted-foreground)]">Pacientes com pendência</p>
          <p className="text-2xl font-semibold">{withBalance.length}</p>
        </div>
      </div>

      {!rows.length ? (
        <EmptyState title="Nenhum paciente" description="Cadastre pacientes para organizar recebimentos." />
      ) : (
        <div className="space-y-3">
          {rows.map((row) => (
            <Link
              key={row.patientId}
              to={`${ROUTES.physio.patient(row.patientId)}?tab=billing`}
              className="flex items-center justify-between rounded-lg border p-4 hover:bg-[var(--color-accent)]"
            >
              <div className="space-y-1">
                <p className="font-medium">{row.patientName}</p>
                <div className="flex flex-wrap gap-2">
                  {row.agreement ? (
                    <>
                      <Badge variant="secondary">{BILLING_MODE_LABELS[row.agreement.billing_mode]}</Badge>
                      <Badge variant="outline">
                        {formatMoney(row.agreement.session_price_cents, row.currency, 'pt-BR')}/sessão
                      </Badge>
                      {row.agreement.preferred_method && (
                        <Badge variant="outline">
                          {BANKNOTE_METHOD_LABELS[row.agreement.preferred_method]}
                        </Badge>
                      )}
                    </>
                  ) : (
                    <Badge variant="outline">Falta definir valor</Badge>
                  )}
                </div>
              </div>
              <div className="flex items-center gap-4">
                <div className="text-right">
                  <p className={`font-semibold ${row.balanceCents > 0 ? 'text-[var(--color-destructive)]' : ''}`}>
                    {formatMoney(row.balanceCents, row.currency, 'pt-BR')}
                  </p>
                  <p className="text-xs text-[var(--color-muted-foreground)]">
                    {row.openChargesCount > 0
                      ? `${row.openChargesCount} em aberto`
                      : 'Em dia'}
                  </p>
                </div>
                <ChevronRight className="h-5 w-5 text-[var(--color-muted-foreground)]" />
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  )
}
