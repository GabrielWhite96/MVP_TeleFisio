import { LandingReveal } from '@/widgets/landing/landing-reveal'
import { pt } from '@/shared/config/i18n/pt'

/** Founder portrait: public/landing/dra-isabelli-alvim.png */
export const LANDING_ORIGIN_PHOTO_SRC = '/landing/dra-isabelli-alvim.png'

export function LandingOrigin() {
  return (
    <section id="origem" className="scroll-mt-28 py-16 sm:py-20">
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <LandingReveal>
          <div className="grid items-center gap-10 lg:grid-cols-[minmax(0,0.92fr)_minmax(0,1.08fr)] lg:gap-14">
            <figure className="landing-origin-photo mx-auto w-full max-w-sm lg:mx-0 lg:max-w-none">
              <div className="overflow-hidden rounded-2xl bg-white shadow-[0_20px_48px_-28px_color-mix(in_oklab,var(--landing-teal)_42%,transparent)] ring-1 ring-[color-mix(in_oklab,var(--landing-teal)_16%,transparent)]">
                <img
                  src={LANDING_ORIGIN_PHOTO_SRC}
                  alt={pt.landing.originPhotoAlt}
                  width={1080}
                  height={1440}
                  className="aspect-[3/4] h-auto w-full object-cover object-top"
                  loading="lazy"
                  decoding="async"
                />
              </div>
            </figure>

            <div className="max-w-xl">
              <h2 className="font-[family-name:var(--font-landing-display)] text-3xl font-semibold tracking-tight text-[var(--landing-ink)] sm:text-4xl">
                {pt.landing.originTitle}
              </h2>
              <p className="mt-4 text-lg leading-relaxed text-[var(--landing-ink-muted)]">
                {pt.landing.originBody}
              </p>
              <p className="mt-8 font-[family-name:var(--font-landing-display)] text-xl font-semibold text-[var(--landing-ink)]">
                {pt.landing.originName}
              </p>
              <p className="mt-1 text-[var(--landing-ink-muted)]">{pt.landing.originCredential}</p>
              <p className="mt-0.5 text-sm text-[var(--landing-ink-muted)]">{pt.landing.originCrefito}</p>
            </div>
          </div>
        </LandingReveal>
      </div>
    </section>
  )
}
