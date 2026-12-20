import { describe, expect, it } from 'vitest'
import { clinicDateTimeToIso, formatClinicTime, toClinicDateKey } from '@/shared/lib/dates'

describe('clinicDateTimeToIso', () => {
  it('round-trips a Sao Paulo civil date and clock time', () => {
    const iso = clinicDateTimeToIso('2026-06-15', '14:30')
    expect(toClinicDateKey(iso)).toBe('2026-06-15')
    expect(formatClinicTime(iso)).toBe('14:30')
  })
})
