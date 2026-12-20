import { describe, expect, it } from 'vitest'
import { ROUTES } from '@/shared/config/routes'
import { shouldHidePhysioTabBar } from '@/widgets/layout/mobile-physio/hide-tab-bar'

describe('shouldHidePhysioTabBar', () => {
  it('hides on physio appointment session detail', () => {
    expect(shouldHidePhysioTabBar('/physio/appointments/uuid-123')).toBe(true)
  })

  it('keeps tab bar on new appointment form', () => {
    expect(shouldHidePhysioTabBar(ROUTES.physio.appointmentNew)).toBe(false)
  })

  it('hides on clinical tool detail slug', () => {
    expect(shouldHidePhysioTabBar('/physio/ferramentas/eva')).toBe(true)
  })

  it('keeps tab bar on tools index', () => {
    expect(shouldHidePhysioTabBar(ROUTES.physio.tools)).toBe(false)
  })

  it('keeps tab bar on primary hub routes', () => {
    expect(shouldHidePhysioTabBar(ROUTES.physio.dashboard)).toBe(false)
    expect(shouldHidePhysioTabBar(ROUTES.physio.patients)).toBe(false)
    expect(shouldHidePhysioTabBar('/physio/patients/p1')).toBe(false)
  })

  it('hides on patient report', () => {
    expect(shouldHidePhysioTabBar('/physio/patients/p1/relatorio')).toBe(true)
  })
})