import { Link, useSearchParams } from 'react-router-dom'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useEffect } from 'react'
import { Check } from 'lucide-react'
import { useAuth } from '@/features/auth/hooks/use-auth'
import { getPhysiotherapistByProfileId } from '@/entities/physiotherapist/api/physiotherapist-api'
import { startSaasBillingPortal, startSaasCheckout } from '@/entities/physiotherapist/api/saas-checkout-api'
import { resolveBillingCheckoutAction } from '@/entities/physiotherapist/model/saas-entitlement'
import {
  canManagePractice,
  isInTrial,
  trialDaysLeft,
} from '@/entities/physiotherapist/model/subscription-access'
import { queryKeys } from '@/shared/api/query-keys'
import { SAAS_PLAN } from '@/shared/config/saas-plan'
import { ROUTES } from '@/shared/config/routes'
import { pt } from '@/shared/config/i18n/pt'
import {
  isNativeApp,
  isNativeUi,
  isRevenueCatConfiguredInEnv,
  purchaseDefaultRevenueCatPackage,
  restoreRevenueCatPurchases,
} from '@/shared/native'
import { Button } from '@/shared/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/shared/ui/card'
import { PageHeader } from '@/shared/ui/page-header'
import { ErrorState, LoadingSpinner } from '@/shared/ui/states'
import { MobileErrorState, MobileFirstPaintLoader } from '@/widgets/layout/mobile-physio/mobile-states'

function subscriptionPageDescription(active: boolean, trialing: boolean) {
  if (!active) return pt.saas.pageDescription
  if (trialing) {
    return 'O teste grátis está em andamento. Agenda, pacientes, prontuário e ferramentas estão disponíveis.'
  }
  return 'Agenda, pacientes, prontuário e ferramentas estão disponíveis.'
}

const planBullets = [
  pt.landing.pricingBullet1,
  pt.landing.pricingBullet2,
  pt.landing.pricingBullet3,
] as const

export function PhysioSubscriptionPage() {
  const { user } = useAuth()
  const [params] = useSearchParams()
  const queryClient = useQueryClient()
  const checkoutState = params.get('checkout')
  const native = isNativeApp()

  const physioQuery = useQuery({
    queryKey: queryKeys.physiotherapist(user?.id ?? ''),
    queryFn: () => getPhysiotherapistByProfileId(user!.id),
    enabled: !!user?.id,
    refetchInterval: checkoutState === 'success' ? 2500 : false,
  })

  useEffect(() => {
    if (checkoutState === 'success') {
      void queryClient.invalidateQueries({ queryKey: queryKeys.physiotherapist(user?.id ?? '') })
    }
  }, [checkoutState, queryClient, user?.id])

  const checkout = useMutation({
    mutationFn: startSaasCheckout,
  })
  const portal = useMutation({
    mutationFn: startSaasBillingPortal,
  })
  const storePurchase = useMutation({
    mutationFn: purchaseDefaultRevenueCatPackage,
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.physiotherapist(user?.id ?? '') })
    },
  })
  const storeRestore = useMutation({
    mutationFn: restoreRevenueCatPurchases,
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.physiotherapist(user?.id ?? '') })
    },
  })

  if (!user || physioQuery.isLoading) {
    if (isNativeUi()) return <MobileFirstPaintLoader label="Carregando assinatura" />
    return (
      <div className="flex min-h-[40vh] items-center justify-center">
        <LoadingSpinner className="h-8 w-8" />
      </div>
    )
  }

  if (physioQuery.isError) {
    const retry = () => {
      void physioQuery.refetch()
    }
    if (isNativeUi()) {
      return (
        <MobileErrorState
          message="Não foi possível carregar a assinatura"
          onRetry={retry}
        />
      )
    }
    return (
      <ErrorState
        message="Não foi possível carregar a assinatura"
        onRetry={retry}
      />
    )
  }

  const physio = physioQuery.data
  const active = physio ? canManagePractice(physio) : false
  const trialing = physio ? isInTrial(physio) : false
  const daysLeft = physio ? trialDaysLeft(physio.trial_ends_at) : null
  const pageDescription = subscriptionPageDescription(active, trialing)
  const action = resolveBillingCheckoutAction({
    isNative: native,
    entitled: active,
    billingProvider: physio?.billing_provider ?? null,
  })
  const storeReady = isRevenueCatConfiguredInEnv()
  const storeBusy = storePurchase.isPending || storeRestore.isPending
  const nativeUi = isNativeUi()
  const actionSize = nativeUi ? 'lg' : 'default'

  return (
    <div className={nativeUi ? 'mx-auto flex w-full max-w-lg flex-col gap-4' : 'mx-auto flex w-full max-w-lg flex-col gap-6'}>
      {nativeUi ? (
        <p className="text-sm leading-relaxed text-[var(--color-muted-foreground)]">{pageDescription}</p>
      ) : (
        <PageHeader.Root>
          <PageHeader.Copy>
            <PageHeader.Title>{pt.saas.pageTitle}</PageHeader.Title>
            <PageHeader.Description>{pageDescription}</PageHeader.Description>
          </PageHeader.Copy>
        </PageHeader.Root>
      )}

      {checkoutState === 'success' && !active ? (
        <p className="rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-900">
          {pt.saas.checkoutSuccess}
        </p>
      ) : null}
      {checkoutState === 'cancel' ? (
        <p className="rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-950">
          {pt.saas.checkoutCancel}
        </p>
      ) : null}
      {(storePurchase.isSuccess || storeRestore.isSuccess) && !active ? (
        <p className="rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-900">
          {pt.saas.storePending}
        </p>
      ) : null}

      <Card>
        <CardHeader>
          <CardTitle>{SAAS_PLAN.name}</CardTitle>
          <CardDescription>
            <span className="text-3xl font-bold text-[var(--color-foreground)]">{SAAS_PLAN.amountLabel}</span>
            <span className="text-[var(--color-muted-foreground)]">/{SAAS_PLAN.interval}</span>
            <span className="mt-1 block text-sm text-[var(--color-muted-foreground)]">
              {pt.saas.trialBadge} · {pt.landing.pricingTrialHint}
            </span>
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <p className="text-sm font-medium">{pt.saas.planIncludes}</p>
          <ul className="space-y-2">
            {planBullets.map((item) => (
              <li key={item} className="flex gap-2 text-sm">
                <Check className="mt-0.5 h-4 w-4 shrink-0 text-[var(--color-primary)]" aria-hidden />
                <span>{item}</span>
              </li>
            ))}
          </ul>

          {active ? (
            <div className="space-y-3">
              {trialing && daysLeft !== null ? (
                <p className="rounded-lg border border-sky-200 bg-sky-50 px-3 py-2 text-sm text-sky-950">
                  {pt.saas.trialDays.replace('{days}', String(daysLeft))}
                </p>
              ) : null}
              <p className="text-sm text-emerald-700">
                {trialing ? pt.saas.alreadyTrialing : pt.saas.alreadyActive}
              </p>
              <Button asChild className="w-full" size={actionSize}>
                <Link to={ROUTES.physio.dashboard}>{pt.saas.goToDashboard}</Link>
              </Button>
              {action === 'stripe_portal' ? (
                <>
                  <Button
                    variant="outline"
                    className="w-full"
                    size={actionSize}
                    onClick={() => portal.mutate()}
                    disabled={portal.isPending}
                  >
                    {portal.isPending ? pt.common.loading : pt.saas.manage}
                  </Button>
                  <p className="text-xs text-[var(--color-muted-foreground)]">{pt.saas.manageHint}</p>
                  {portal.error ? (
                    <p className="text-sm text-red-600">{(portal.error as Error).message}</p>
                  ) : null}
                </>
              ) : null}
              {action === 'manage_on_store' ? (
                <p className="text-sm text-[var(--color-muted-foreground)]">{pt.saas.manageOnStore}</p>
              ) : null}
              {action === 'manage_on_web' ? (
                <p className="text-sm text-[var(--color-muted-foreground)]">{pt.saas.manageOnWeb}</p>
              ) : null}
              {native ? (
                <Button
                  variant="outline"
                  className="w-full"
                  size={actionSize}
                  onClick={() => storeRestore.mutate()}
                  disabled={storeBusy || !storeReady}
                >
                  {storeRestore.isPending ? pt.common.loading : pt.saas.storeRestore}
                </Button>
              ) : null}
            </div>
          ) : (
            <div className="space-y-3">
              {action === 'stripe_checkout' ? (
                <>
                  <Button
                    className="w-full"
                    size={actionSize}
                    onClick={() => checkout.mutate()}
                    disabled={checkout.isPending}
                  >
                    {checkout.isPending
                      ? pt.common.loading
                      : physio?.stripe_customer_id
                        ? pt.saas.hubCta
                        : pt.saas.subscribeTrial}
                  </Button>
                  {checkout.error ? (
                    <p className="text-sm text-red-600">{(checkout.error as Error).message}</p>
                  ) : null}
                </>
              ) : null}
              {action === 'revenuecat_purchase' ? (
                <>
                  {!storeReady ? (
                    <p className="text-sm text-amber-800">{pt.saas.storeUnavailable}</p>
                  ) : null}
                  <Button
                    className="w-full"
                    size={actionSize}
                    onClick={() => storePurchase.mutate()}
                    disabled={storeBusy || !storeReady}
                  >
                    {storePurchase.isPending ? pt.common.loading : pt.saas.storeSubscribe}
                  </Button>
                  <Button
                    variant="outline"
                    className="w-full"
                    size={actionSize}
                    onClick={() => storeRestore.mutate()}
                    disabled={storeBusy || !storeReady}
                  >
                    {storeRestore.isPending ? pt.common.loading : pt.saas.storeRestore}
                  </Button>
                  {storePurchase.error ? (
                    <p className="text-sm text-red-600">{(storePurchase.error as Error).message}</p>
                  ) : null}
                  {storeRestore.error ? (
                    <p className="text-sm text-red-600">{(storeRestore.error as Error).message}</p>
                  ) : null}
                </>
              ) : null}
              {action === 'manage_on_store' ? (
                <p className="text-sm text-[var(--color-muted-foreground)]">{pt.saas.manageOnStore}</p>
              ) : null}
              {action === 'manage_on_web' ? (
                <p className="text-sm text-[var(--color-muted-foreground)]">{pt.saas.manageOnWeb}</p>
              ) : null}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
