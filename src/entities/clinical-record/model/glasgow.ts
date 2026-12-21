import type { GlasgowExam } from './assessment-schema'

function asScore(value: string): number | null {
  if (!/^[1-6]$/.test(value)) return null
  return Number(value)
}

/** Glasgow total is eye + verbal + motor. Valid range is 3 to 15. */
export function glasgowTotal(exam: Pick<GlasgowExam, 'eye' | 'verbal' | 'motor'>): number | null {
  const eye = asScore(exam.eye)
  const verbal = asScore(exam.verbal)
  const motor = asScore(exam.motor)
  if (eye == null || verbal == null || motor == null) return null
  if (eye < 1 || eye > 4 || verbal < 1 || verbal > 5 || motor < 1 || motor > 6) return null
  return eye + verbal + motor
}
