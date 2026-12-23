import { getCategory, getPurpose, getSpecialty, getSubcategory, getToolGroup } from './categories'
import { TOOL_KIND_LABELS } from './labels'
import type { ToolTopic } from './categories'
import type { ClinicalTool } from './types'

export interface ToolQuery {
  text?: string
  categoryId?: string
  subcategoryId?: string
  specialtyId?: string
  purposeId?: string
  favoriteIds?: string[]
  favoritesOnly?: boolean
}

export function normalizeSearch(value: string): string {
  return value.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().trim()
}

export function toolMatchesCategory(tool: ClinicalTool, categoryId: string): boolean {
  if (categoryId === 'application_protocols') {
    return tool.kind === 'clinical_test' && (tool.steps?.length ?? 0) > 0
  }
  return tool.categoryId === categoryId
}

export function toolMatchesTopic(tool: ClinicalTool, topic: ToolTopic): boolean {
  return Boolean(
    topic.purposeIds?.some((id) => tool.clinicalPurposes.includes(id))
      || topic.bodyRegions?.some((region) => tool.bodyRegions.includes(region)),
  )
}

/** Joining words that people type and that say nothing about the tool. */
const FILLER_WORDS = new Set(['a', 'as', 'com', 'da', 'das', 'de', 'do', 'dos', 'e', 'em', 'no', 'na', 'o', 'os', 'para', 'por'])

function words(value: string): string[] {
  return normalizeSearch(value).split(/[^a-z0-9]+/).filter(Boolean)
}

function searchWords(value: string): string[] {
  const all = words(value)
  const useful = all.filter((word) => !FILLER_WORDS.has(word))
  return useful.length > 0 ? useful : all
}

/** Matches from the start of a word, so "dor" does not find "calculadora". */
function matchesWords(text: string, wanted: string[]): boolean {
  const available = words(text)
  return wanted.every((word) => available.some((candidate) => candidate.startsWith(word)))
}

function haystack(tool: ClinicalTool): string {
  const category = getCategory(tool.categoryId)
  const subcategory = getSubcategory(tool.categoryId, tool.subcategoryId)
  const parts = [
    tool.name,
    tool.shortDescription,
    tool.hint,
    tool.purpose,
    TOOL_KIND_LABELS[tool.kind],
    category?.label ?? '',
    getToolGroup(tool.categoryId)?.label ?? '',
    subcategory?.label ?? '',
    ...tool.searchTerms,
    ...tool.bodyRegions,
    ...tool.clinicalPurposes.flatMap((id) => [id, getPurpose(id)?.label ?? '']),
    ...tool.specialties.flatMap((id) => [id, getSpecialty(id)?.label ?? '', getSpecialty(id)?.keywords ?? '']),
  ]
  return parts.join(' ')
}

/** Name first, then the terms people know the tool by, then everything else. */
function rank(tool: ClinicalTool, wanted: string[]): number {
  if (matchesWords(tool.name, wanted)) return 0
  return matchesWords([tool.name, ...tool.searchTerms].join(' '), wanted) ? 1 : 2
}

export function filterTools(tools: ClinicalTool[], query: ToolQuery): ClinicalTool[] {
  const wanted = searchWords(query.text ?? '')
  const favoriteIds = new Set(query.favoriteIds ?? [])

  const matched = tools.filter((tool) => {
    if (query.categoryId && !toolMatchesCategory(tool, query.categoryId)) return false
    if (query.subcategoryId && tool.subcategoryId !== query.subcategoryId) return false
    if (query.specialtyId && !tool.specialties.includes(query.specialtyId)) return false
    if (query.purposeId && !tool.clinicalPurposes.includes(query.purposeId)) return false
    if (query.favoritesOnly && !favoriteIds.has(tool.id)) return false
    if (wanted.length > 0 && !matchesWords(haystack(tool), wanted)) return false
    return true
  })

  return matched.sort((a, b) => {
    if (wanted.length > 0) {
      const byRank = rank(a, wanted) - rank(b, wanted)
      if (byRank !== 0) return byRank
    }
    return a.name.localeCompare(b.name, 'pt')
  })
}
