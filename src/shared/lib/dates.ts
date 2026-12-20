import { format, parseISO, addMinutes, isAfter } from 'date-fns'
import { ptBR, enCA } from 'date-fns/locale'
import { getLocale } from '@/shared/config/i18n'

export const DEFAULT_TZ = 'America/Sao_Paulo'

export type ZonedDateTimeParts = {
  year: number
  month: number
  day: number
  hour: number
  minute: number
  second: number
}

function asDate(date: string | Date): Date {
  return typeof date === 'string' ? parseISO(date) : date
}

/** Calendar and clock parts of an instant in the clinic timezone. */
export function getZonedDateTimeParts(
  date: string | Date,
  timeZone = DEFAULT_TZ
): ZonedDateTimeParts {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hourCycle: 'h23',
  }).formatToParts(asDate(date))

  const values: Record<string, string> = {}
  for (const part of parts) {
    if (part.type !== 'literal') values[part.type] = part.value
  }

  const hour = Number(values.hour)
  return {
    year: Number(values.year),
    month: Number(values.month),
    day: Number(values.day),
    hour: hour === 24 ? 0 : hour,
    minute: Number(values.minute),
    second: Number(values.second),
  }
}

export function toClinicDateKey(date: string | Date, timeZone = DEFAULT_TZ): string {
  const parts = getZonedDateTimeParts(date, timeZone)
  return `${parts.year}-${String(parts.month).padStart(2, '0')}-${String(parts.day).padStart(2, '0')}`
}

/** Local-noon Date whose device calendar day matches the clinic civil date. */
export function clinicDateFromInstant(date: string | Date, timeZone = DEFAULT_TZ): Date {
  const parts = getZonedDateTimeParts(date, timeZone)
  return new Date(parts.year, parts.month - 1, parts.day, 12, 0, 0, 0)
}

export function formatClinicTime(date: string | Date, timeZone = DEFAULT_TZ): string {
  const parts = getZonedDateTimeParts(date, timeZone)
  return `${String(parts.hour).padStart(2, '0')}:${String(parts.minute).padStart(2, '0')}`
}

export function isSameClinicDay(
  left: string | Date,
  right: string | Date,
  timeZone = DEFAULT_TZ
): boolean {
  return toClinicDateKey(left, timeZone) === toClinicDateKey(right, timeZone)
}

/** Format an ISO/UTC instant in a user timezone via Intl (stores remain UTC). */
export function formatInTimeZone(
  date: string | Date,
  timeZone = DEFAULT_TZ,
  options: Intl.DateTimeFormatOptions = {
    dateStyle: 'short',
    timeStyle: 'short',
  }
): string {
  const d = asDate(date)
  const locale = getLocale() === 'en' ? 'en-CA' : 'pt-BR'
  try {
    return new Intl.DateTimeFormat(locale, { ...options, timeZone }).format(d)
  } catch {
    return format(d, "dd/MM/yyyy HH:mm", { locale: getLocale() === 'en' ? enCA : ptBR })
  }
}

export function formatDate(date: string | Date, pattern = 'dd/MM/yyyy') {
  const d = typeof date === 'string' ? parseISO(date) : date
  const locale = getLocale() === 'en' ? enCA : ptBR
  return format(d, pattern, { locale })
}

export function formatDateTime(date: string | Date, timeZone = DEFAULT_TZ) {
  return formatInTimeZone(date, timeZone, {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  })
}

export function formatTime(time: string) {
  return time.slice(0, 5)
}

export function generateTimeSlots(
  startTime: string,
  endTime: string,
  intervalMinutes = 60,
  existingSlots: string[] = []
): string[] {
  const slots: string[] = []
  const [startH, startM] = startTime.split(':').map(Number)
  const [endH, endM] = endTime.split(':').map(Number)
  let current = startH * 60 + startM
  const end = endH * 60 + endM

  while (current + intervalMinutes <= end) {
    const h = Math.floor(current / 60).toString().padStart(2, '0')
    const m = (current % 60).toString().padStart(2, '0')
    const slot = `${h}:${m}`
    if (!existingSlots.includes(slot)) {
      slots.push(slot)
    }
    current += intervalMinutes
  }
  return slots
}

export function combineDateAndTime(date: Date, time: string): Date {
  const [h, m] = time.split(':').map(Number)
  const result = new Date(date)
  result.setHours(h, m, 0, 0)
  return result
}

/** Instant for a clinic civil date (`YYYY-MM-DD`) and clock time (`HH:MM`). */
export function clinicDateTimeToIso(
  dateKey: string,
  time: string,
  timeZone = DEFAULT_TZ,
): string {
  const [year, month, day] = dateKey.split('-').map(Number)
  const [hour, minute] = time.split(':').map(Number)
  let utc = Date.UTC(year, month - 1, day, hour, minute, 0)
  for (let i = 0; i < 4; i++) {
    const parts = getZonedDateTimeParts(new Date(utc), timeZone)
    const asUtc = Date.UTC(parts.year, parts.month - 1, parts.day, parts.hour, parts.minute, 0)
    const wanted = Date.UTC(year, month - 1, day, hour, minute, 0)
    const delta = wanted - asUtc
    if (delta === 0) break
    utc += delta
  }
  return new Date(utc).toISOString()
}

export function isUpcoming(date: string) {
  return isAfter(parseISO(date), new Date())
}

export function isToday(date: string | Date, now = new Date(), timeZone = DEFAULT_TZ) {
  return isSameClinicDay(date, now, timeZone)
}

export function isSameCalendarDay(date: string | Date, now = new Date()) {
  return isSameClinicDay(date, now)
}

export function getDayName(dayOfWeek: number): string {
  const days = ['Domingo', 'Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado']
  return days[dayOfWeek] ?? ''
}

export function addDuration(date: string, minutes: number) {
  return addMinutes(parseISO(date), minutes).toISOString()
}
