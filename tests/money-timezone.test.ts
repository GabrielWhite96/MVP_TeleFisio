import { describe, it, expect } from 'vitest'
import { formatMoney, centsToUnits } from '@/shared/lib/money'
import {
  DEFAULT_TZ,
  formatDateTime,
  formatInTimeZone,
  isToday,
} from '@/shared/lib/dates'
import {
  eventPositionStyle,
  filterAppointmentsForDay,
  toDateParam,
} from '@/features/physio-agenda/model/agenda-utils'
import type { AppointmentWithRelations } from '@/entities/appointment/api/appointment-api'

const CLINIC_INSTANT = '2026-01-15T18:00:00.000Z'

function appointmentAt(scheduledAt: string): AppointmentWithRelations {
  return {
    id: 'appt-1',
    patient_id: 'pat-1',
    physiotherapist_id: 'physio-1',
    modality: 'telehealth',
    status: 'scheduled',
    scheduled_at: scheduledAt,
    duration_minutes: 60,
    home_address: null,
    notes: null,
    cancellation_reason: null,
    price_cents: null,
    patient: { id: 'pat-1', profile_id: 'prof-1', full_name: 'Ana Souza', city: null, province: null },
  }
}

describe('money helpers', () => {
  it('converts cents to units', () => {
    expect(centsToUnits(99900)).toBe(999)
  })

  it('formats currency without hardcoding symbol logic in UI', () => {
    const value = formatMoney(1500, 'CAD', 'en-CA')
    expect(value).toContain('15')
  })
})

describe('timezone helpers', () => {
  it('defaults clinic display to America/Sao_Paulo', () => {
    expect(DEFAULT_TZ).toBe('America/Sao_Paulo')
  })

  it('formats a UTC instant as Sao Paulo wall time', () => {
    const formatted = formatInTimeZone(CLINIC_INSTANT, DEFAULT_TZ)
    expect(formatted).toContain('15:00')
    expect(formatted).not.toContain('11:00')
    expect(formatDateTime(CLINIC_INSTANT)).toContain('15:00')
  })

  it('keeps dashboard, session, notification and agenda hours aligned', () => {
    const dashboard = formatDateTime(CLINIC_INSTANT)
    const session = formatDateTime(CLINIC_INSTANT)
    const notification = formatDateTime(CLINIC_INSTANT)
    const agenda = formatInTimeZone(CLINIC_INSTANT, DEFAULT_TZ, {
      hour: '2-digit',
      minute: '2-digit',
      hourCycle: 'h23',
    })

    expect(dashboard).toBe(session)
    expect(session).toBe(notification)
    expect(dashboard).toContain('15:00')
    expect(agenda).toContain('15:00')
  })

  it('treats today in America/Sao_Paulo even when the device day differs', () => {
    const lateEveningInSaoPaulo = '2026-01-16T02:30:00.000Z'
    const stillSameClinicEvening = new Date('2026-01-16T01:00:00.000Z')
    const nextClinicMorning = new Date('2026-01-16T03:30:00.000Z')

    expect(isToday(lateEveningInSaoPaulo, stillSameClinicEvening)).toBe(true)
    expect(isToday(lateEveningInSaoPaulo, nextClinicMorning)).toBe(false)
  })

  it('groups and places agenda events on the Sao Paulo calendar day', () => {
    const scheduledAt = '2026-01-16T02:30:00.000Z'
    const clinicDay = new Date('2026-01-15T15:00:00.000Z')
    const nextClinicDay = new Date('2026-01-16T15:00:00.000Z')

    expect(filterAppointmentsForDay([appointmentAt(scheduledAt)], clinicDay)).toHaveLength(1)
    expect(filterAppointmentsForDay([appointmentAt(scheduledAt)], nextClinicDay)).toHaveLength(0)
    expect(toDateParam(new Date(scheduledAt))).toBe('2026-01-15')

    const style = eventPositionStyle(CLINIC_INSTANT, 60)
    // 15:00 Sao Paulo is 8h after 07:00, at 56px per hour.
    expect(style.top).toBe(`${8 * 56}px`)
  })
})
