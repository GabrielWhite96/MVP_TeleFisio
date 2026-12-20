import { Link, Navigate } from 'react-router-dom'
import { useAuth } from '@/features/auth/hooks/use-auth'
import { getDashboardRoute } from '@/features/auth/api/auth-api'
import { LandingPage } from '@/pages/landing/landing-page'
import { NativeAuthBootScreen } from '@/pages/auth/native-auth-layout'
import { isNativeUi } from '@/shared/native'
import { ROUTES } from '@/shared/config/routes'
import { pt } from '@/shared/config/i18n/pt'
import { BrandMark } from '@/shared/ui/brand'
import { buttonVariants } from '@/shared/ui/button'
import { cn } from '@/shared/lib/utils'

export function HomePage() {
  const { isAuthenticated, profile, isLoading } = useAuth()

  if (isLoading && isNativeUi()) {
    return <NativeAuthBootScreen />
  }

  if (isAuthenticated && profile) {
    return <Navigate to={getDashboardRoute(profile.role)} replace />
  }

  if (isNativeUi()) {
    return <Navigate to={ROUTES.login} replace />
  }

  return <LandingPage />
}

function NativeNotFoundPage() {
  return (
    <div className="native-auth flex min-h-dvh w-full flex-col bg-[var(--color-ink)] text-[var(--color-ink-foreground)]">
      <header className="flex shrink-0 flex-col items-center gap-3 px-6 pt-[max(1.25rem,env(safe-area-inset-top))] pb-8">
        <BrandMark size="lg" layout="stacked" tone="onDark" alt={pt.app.name} className="mx-auto self-center" />
      </header>
      <div className="flex flex-1 flex-col items-center rounded-t-[2rem] bg-[var(--color-card)] px-6 pt-10 pb-[max(1.5rem,env(safe-area-inset-bottom))] text-center text-[var(--color-foreground)]">
        <p className="font-display text-sm font-medium text-[var(--color-muted-foreground)]">404</p>
        <h1 className="mt-2 font-display text-2xl font-semibold tracking-tight">{pt.landing.notFoundTitle}</h1>
        <p className="mt-3 max-w-sm text-[var(--color-muted-foreground)]">{pt.landing.notFoundBody}</p>
        <Link
          to={ROUTES.login}
          className={cn(buttonVariants({ size: 'lg' }), 'mt-8 w-full max-w-sm')}
        >
          {pt.auth.login}
        </Link>
      </div>
    </div>
  )
}

function WebNotFoundPage() {
  return (
    <div className="landing-root flex min-h-screen flex-col bg-[var(--landing-paper)] font-[family-name:var(--font-landing-sans)] text-[var(--landing-ink)] antialiased">
      <header className="border-b border-[color-mix(in_oklab,var(--landing-teal)_14%,transparent)] bg-[color-mix(in_oklab,var(--landing-paper)_92%,white)]">
        <div className="mx-auto flex max-w-3xl items-center justify-between gap-4 px-4 py-4 sm:px-6">
          <Link to={ROUTES.home} className="min-w-0">
            <BrandMark layout="horizontal" size="md" className="max-h-9" />
          </Link>
          <Link
            to={ROUTES.home}
            className="text-sm font-medium text-[var(--landing-ink-muted)] transition-colors hover:text-[var(--landing-ink)]"
          >
            {pt.landing.notFoundHome}
          </Link>
        </div>
      </header>
      <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col items-start justify-center px-4 py-16 sm:px-6">
        <p className="text-sm font-medium text-[var(--landing-teal)]">404</p>
        <h1 className="mt-3 font-[family-name:var(--font-landing-display)] text-3xl font-semibold tracking-tight sm:text-4xl">
          {pt.landing.notFoundTitle}
        </h1>
        <p className="mt-4 max-w-md text-lg text-[var(--landing-ink-muted)]">{pt.landing.notFoundBody}</p>
        <Link
          to={ROUTES.home}
          className={cn(
            buttonVariants({ size: 'lg' }),
            'landing-cta landing-cta-primary mt-8 bg-[var(--landing-teal)] text-white hover:opacity-90'
          )}
        >
          {pt.landing.notFoundHome}
        </Link>
      </main>
    </div>
  )
}

export function NotFoundPage() {
  if (isNativeUi()) {
    return <NativeNotFoundPage />
  }
  return <WebNotFoundPage />
}
