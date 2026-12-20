import { useMutation } from '@tanstack/react-query'
import { Link } from 'react-router-dom'
import { startSaasCheckout } from '@/entities/physiotherapist/api/saas-checkout-api'
import { isNativeApp, isNativeUi } from '@/shared/native'
import { ROUTES } from '@/shared/config/routes'
import { pt } from '@/shared/config/i18n/pt'
import { Button } from '@/shared/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/shared/ui/card'
import { PageHeader } from '@/shared/ui/page-header'
import { RichButton } from '@/shared/ui/spell/rich-button'

export function InactivePracticeHub() {
  const nativeApp = isNativeApp()
  const nativeUi = isNativeUi()
  const checkout = useMutation({
    mutationFn: startSaasCheckout,
  })

  const ctaLabel = checkout.isPending ? pt.common.loading : pt.saas.hubCta

  return (
    <div className="space-y-6">
      {nativeUi ? (
        <header className="space-y-1">
          <h1 className="page-title app-keep-title app-page-title font-display text-[1.3125rem] font-semibold tracking-tight">
            {pt.physio.dashboard}
          </h1>
          <p className="text-sm leading-relaxed text-[var(--color-muted-foreground)]">
            {pt.physio.saasTagline}
          </p>
        </header>
      ) : (
        <PageHeader.Root>
          <PageHeader.Copy>
            <PageHeader.Title>{pt.physio.dashboard}</PageHeader.Title>
            <PageHeader.Description>{pt.physio.saasTagline}</PageHeader.Description>
          </PageHeader.Copy>
        </PageHeader.Root>
      )}

      <Card className="border-amber-300 bg-amber-50">
        <CardHeader>
          <CardTitle>{pt.saas.hubTitle}</CardTitle>
          <CardDescription className="text-amber-950/80">{pt.saas.hubBody}</CardDescription>
        </CardHeader>
        <CardContent className="flex flex-wrap gap-2">
          {nativeApp ? (
            <RichButton
              asChild
              color="teal"
              size="lg"
              className="min-h-[var(--mp-hit,2.75rem)] w-full rounded-xl"
            >
              <Link to={ROUTES.physio.subscription}>{pt.saas.hubCta}</Link>
            </RichButton>
          ) : (
            <Button
              className={nativeUi ? 'min-h-[var(--mp-hit,2.75rem)] w-full' : undefined}
              onClick={() => checkout.mutate()}
              disabled={checkout.isPending}
            >
              {ctaLabel}
            </Button>
          )}
          {nativeApp ? null : (
            <Button asChild variant="outline">
              <Link to={ROUTES.physio.subscription}>{pt.saas.status}</Link>
            </Button>
          )}
          {!nativeApp && checkout.error ? (
            <p className="w-full text-sm text-red-700">{(checkout.error as Error).message}</p>
          ) : null}
        </CardContent>
      </Card>
    </div>
  )
}
