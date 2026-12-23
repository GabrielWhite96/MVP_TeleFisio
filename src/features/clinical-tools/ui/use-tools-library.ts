import { useEffect, useMemo, useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { pt } from '@/shared/config/i18n/pt'
import { CLINICAL_TOOLS, getToolBySlug } from '../model/catalog'
import { TOOL_GROUPS, TOOL_TOPICS } from '../model/categories'
import { filterTools, toolMatchesTopic } from '../model/search'
import type { ClinicalTool } from '../model/types'

/** Either a search or a topic, never both, so the two can not add up to an empty page. */
export interface LibraryView {
  text: string
  topicId: string
}

const EVERYTHING: LibraryView = { text: '', topicId: '' }

export const TOOL_INDEX = TOOL_GROUPS.map((group) => ({
  ...group,
  tools: CLINICAL_TOOLS.filter((tool) => group.categoryIds.includes(tool.categoryId)),
}))
const TOOLS_IN_INDEX_ORDER = TOOL_INDEX.flatMap((group) => group.tools)

export const TOPIC_OPTIONS = [{ id: '', label: pt.tools.allTopics }, ...TOOL_TOPICS]

function readView(state: unknown): LibraryView {
  if (!state || typeof state !== 'object') return EVERYTHING
  const { text, topicId } = state as Partial<Record<keyof LibraryView, unknown>>
  return {
    text: typeof text === 'string' ? text : '',
    topicId: TOOL_TOPICS.some((topic) => topic.id === topicId) ? String(topicId) : '',
  }
}

export function toolCount(count: number) {
  return count === 1 ? pt.tools.toolCountOne : pt.tools.toolCount.replace('{count}', String(count))
}

export function searchSummary(count: number, text: string) {
  return count > 0
    ? pt.tools.searchResults.replace('{count}', toolCount(count)).replace('{text}', text)
    : pt.tools.noMatch.replace('{text}', text)
}

const MAX_SHORTCUTS = 6

/** Favorites first, then the last tools opened. */
export function shortcutTools(favorites: string[], recents: string[]) {
  return [...new Set([...favorites, ...recents])]
    .flatMap((id) => getToolBySlug(id) ?? [])
    .slice(0, Math.max(MAX_SHORTCUTS, favorites.length))
}

/** Search and topic of the tools library, shared by the browser and the native screens. */
export function useToolsLibrary() {
  const navigate = useNavigate()
  const { pathname, state: savedState } = useLocation()
  const [view, setView] = useState(() => readView(savedState))
  const [direction, setDirection] = useState<'forward' | 'back'>('forward')

  const text = view.text.trim()
  const topic = TOOL_TOPICS.find((item) => item.id === view.topicId)
  const matches = useMemo<ClinicalTool[]>(() => {
    if (text) return filterTools(CLINICAL_TOOLS, { text })
    return topic ? TOOLS_IN_INDEX_ORDER.filter((tool) => toolMatchesTopic(tool, topic)) : []
  }, [text, topic])

  // Kept with the history entry, so going back finds the list as it was.
  useEffect(() => {
    const saved = readView(savedState)
    if (saved.text === view.text && saved.topicId === view.topicId) return
    void navigate(pathname, { replace: true, state: view })
  }, [navigate, pathname, savedState, view])

  const selectTopic = (topicId: string) => {
    const position = (id: string) => TOPIC_OPTIONS.findIndex((item) => item.id === id)
    setDirection(position(topicId) < position(view.topicId) ? 'back' : 'forward')
    setView({ text: '', topicId })
  }

  return {
    view,
    text,
    topic,
    matches,
    direction,
    selectTopic,
    search: (value: string) => setView({ text: value, topicId: '' }),
    reset: () => setView(EVERYTHING),
  }
}
