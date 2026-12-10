import { describe, expect, it } from 'vitest'
import { ROUTES } from '@/shared/config/routes'
import { physioPrimaryTabs, physioMaisItems } from '@/widgets/layout/mobile-physio/nav-config'
import { shouldHidePhysioTabBar } from '@/widgets/layout/mobile-physio/hide-tab-bar'

describe('physio mobile nav', () => {
  it('exposes four primary tabs ending with Mais action', () => {
    expect(physioPrimaryTabs).toHaveLength(4)
    expect(physioPrimaryTabs[3]).toMatchObject({ kind: 'action', id: 'more' })
  })

  it('lists Mais destinations without dashboard/agenda/patients', () => {
    const hrefs = physioMaisItems.map((i) => i.href)
    expect(hrefs).toContain(ROUTES.physio.tools)
    expect(hrefs).toContain(ROUTES.physio.billing)
    expect(hrefs).not.toContain(ROUTES.physio.dashboard)
  })

  it('hides tab bar on appointment session and tool detail', () => {
    expect(shouldHidePhysioTabBar('/physio/appointments/abc')).toBe(true)
    expect(shouldHidePhysioTabBar('/physio/ferramentas/eva')).toBe(true)
    expect(shouldHidePhysioTabBar(ROUTES.physio.dashboard)).toBe(false)
  })
})
