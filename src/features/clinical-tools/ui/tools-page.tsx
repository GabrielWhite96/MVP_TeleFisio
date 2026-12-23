import { useEffect, useRef, type FormEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import { Search, X } from 'lucide-react'
import { pt } from '@/shared/config/i18n/pt'
import { ROUTES } from '@/shared/config/routes'
import { isNativeUi } from '@/shared/native'
import { Button } from '@/shared/ui/button'
import { GlassBar } from '@/shared/ui/liquid-glass'
import type { ClinicalTool } from '../model/types'
import { NativeToolsPage } from './native-tools-page'
import { ToolRow } from './tool-row'
import { ToolShortcuts } from './tool-shortcuts'
import { useToolPrefs } from './use-tool-prefs'
import { searchSummary, TOOL_INDEX, toolCount, TOPIC_OPTIONS, useToolsLibrary } from './use-tools-library'

function ToolsLibrary() {
  const navigate = useNavigate()
  const searchRef = useRef<HTMLInputElement>(null)
  const { view, text, topic, matches, direction, selectTopic, search, reset } = useToolsLibrary()
  const { favorites, recents, toggle } = useToolPrefs()

  useEffect(() => {
    const focusSearch = (event: KeyboardEvent) => {
      if (event.key !== '/' || event.ctrlKey || event.metaKey || event.altKey) return
      const target = event.target as HTMLElement | null
      if (target?.closest?.('input, textarea, select, [contenteditable], [role="dialog"]')) return
      event.preventDefault()
      searchRef.current?.focus()
    }
    window.addEventListener('keydown', focusSearch)
    return () => window.removeEventListener('keydown', focusSearch)
  }, [])

  const openFirst = (event: FormEvent) => {
    event.preventDefault()
    const first = text ? matches[0] : undefined
    if (first) void navigate(ROUTES.physio.tool(first.slug), { state: view })
  }

  const row = (tool: ClinicalTool, props?: { showGroup?: boolean; first?: boolean }) => (
    <ToolRow
      key={tool.id}
      tool={tool}
      view={view}
      favorite={favorites.includes(tool.id)}
      onToggleFavorite={() => toggle(tool.id)}
      {...props}
    />
  )

  return (
    <div className="tools-library">
      <header className="hidden md:block">
        <h1 className="page-title">{pt.tools.title}</h1>
        <p className="page-kicker">{pt.tools.subtitle}</p>
      </header>

      <form role="search" className="tools-search" onSubmit={openFirst}>
        <Search className="tools-search-icon" aria-hidden="true" />
        <label htmlFor="tool-search" className="sr-only">{pt.tools.searchLabel}</label>
        <input
          ref={searchRef}
          id="tool-search"
          type="text"
          enterKeyHint="go"
          autoComplete="off"
          spellCheck={false}
          value={view.text}
          placeholder={pt.tools.searchPlaceholder}
          onChange={(event) => search(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === 'Escape' && view.text) search('')
          }}
        />
        {view.text ? (
          <button
            type="button"
            className="tools-search-clear"
            aria-label={pt.tools.clearSearch}
            onClick={() => {
              search('')
              searchRef.current?.focus()
            }}
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        ) : (
          <kbd className="tools-key" aria-hidden="true">/</kbd>
        )}
      </form>

      <GlassBar variant="glass" activeSelector="[aria-pressed='true']" className="w-full">
        <div role="group" aria-label={pt.tools.topics} className="lg-options">
          {TOPIC_OPTIONS.map((item) => (
            <button
              key={item.id}
              type="button"
              className="lg-item"
              aria-pressed={!text && view.topicId === item.id}
              onClick={() => selectTopic(item.id)}
            >
              {item.label}
            </button>
          ))}
        </div>
      </GlassBar>

      <div className="tools-sheet" data-direction={direction}>
        {!text && !topic ? (
          <div key="index" className="tools-view">
            <ToolShortcuts favorites={favorites} recents={recents} view={view} />
            <div className="tools-index">
              {TOOL_INDEX.map((group) => (
                <section key={group.id} aria-labelledby={`tools-${group.id}`}>
                  <h2 id={`tools-${group.id}`}>{group.label}</h2>
                  <ul>{group.tools.map((tool) => row(tool))}</ul>
                </section>
              ))}
            </div>
          </div>
        ) : (
          <div key={topic?.id ?? 'search'} className="tools-view">
            <div className="tools-results-head">
              <h2 role="status">
                {topic ? topic.label : searchSummary(matches.length, text)}
              </h2>
              {topic ? <p>{toolCount(matches.length)}</p> : null}
            </div>
            {matches.length > 0 ? (
              <ul>{matches.map((tool, index) => row(tool, { showGroup: true, first: Boolean(text) && index === 0 }))}</ul>
            ) : (
              <div className="space-y-4">
                <p className="text-sm text-[var(--color-muted-foreground)]">{pt.tools.noMatchDescription}</p>
                <Button type="button" variant="outline" onClick={reset}>{pt.tools.seeAll}</Button>
              </div>
            )}
          </div>
        )}
      </div>

      <p className="tools-note">{pt.tools.note}</p>
    </div>
  )
}

export function PhysioToolsPage() {
  return isNativeUi() ? <NativeToolsPage /> : <ToolsLibrary />
}
