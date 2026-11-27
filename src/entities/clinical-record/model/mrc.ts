import type { MrcFinding, MrcSideScores } from './assessment-schema'
import {
  MRC_MAX_SIDE_SCORE,
  MRC_MOVEMENTS,
  type MrcMovementId,
} from './clinical-options'
import { emptyMrcFinding, emptyMrcSideScores } from './defaults'

function asGrade(value: unknown): number | null {
  return typeof value === 'number' && Number.isFinite(value) ? value : null
}

function normalizeSide(raw: unknown): MrcSideScores {
  const base = emptyMrcSideScores()
  if (!raw || typeof raw !== 'object') return base
  const source = raw as Record<string, unknown>
  for (const movement of MRC_MOVEMENTS) {
    base[movement.id] = asGrade(source[movement.id])
  }
  return base
}

/** Normalize legacy free-text entries / checklist into bilateral fixed movements. */
export function normalizeMrcFinding(raw: unknown): MrcFinding {
  if (!raw || typeof raw !== 'object') return emptyMrcFinding()

  const data = raw as Partial<MrcFinding> & {
    entries?: Array<{ movement?: string; grade?: number | null }>
    items?: string[]
    values?: Record<string, number | string | null>
  }

  const status = data.status ?? 'nao_avaliado'
  const notes = typeof data.notes === 'string' ? data.notes : ''

  if (data.left || data.right) {
    return {
      status,
      notes,
      left: normalizeSide(data.left),
      right: normalizeSide(data.right),
    }
  }

  const left = emptyMrcSideScores()
  const right = emptyMrcSideScores()
  const labelToId = new Map(MRC_MOVEMENTS.map((m) => [m.label.toLowerCase(), m.id]))

  if (Array.isArray(data.entries)) {
    for (const entry of data.entries) {
      const label = entry?.movement?.trim().toLowerCase()
      if (!label) continue
      const id = labelToId.get(label)
      if (!id) continue
      left[id] = asGrade(entry.grade)
    }
  }

  return { status, notes, left, right }
}

export function sumMrcSide(scores: MrcSideScores): number {
  let total = 0
  for (const movement of MRC_MOVEMENTS) {
    const grade = scores[movement.id]
    if (grade != null) total += grade
  }
  return total
}

export function formatMrcSide(scores: MrcSideScores, sideLabel: string): string {
  const parts = MRC_MOVEMENTS.flatMap((movement) => {
    const grade = scores[movement.id]
    return grade == null ? [] : [`${movement.label}: ${grade}`]
  })
  if (!parts.length) return ''
  return `${sideLabel} (${sumMrcSide(scores)}/${MRC_MAX_SIDE_SCORE}): ${parts.join(', ')}`
}

export function formatMrcFinding(finding: MrcFinding): string {
  return [formatMrcSide(finding.left, 'E'), formatMrcSide(finding.right, 'D')]
    .filter(Boolean)
    .join(' · ')
}

export function hasMrcContent(finding: MrcFinding): boolean {
  if (finding.notes.trim()) return true
  return MRC_MOVEMENTS.some(
    (movement) => finding.left[movement.id] != null || finding.right[movement.id] != null
  )
}

export function setMrcGrade(
  finding: MrcFinding,
  side: 'left' | 'right',
  movementId: MrcMovementId,
  grade: number | null
): MrcFinding {
  return {
    ...finding,
    [side]: {
      ...finding[side],
      [movementId]: grade,
    },
  }
}
