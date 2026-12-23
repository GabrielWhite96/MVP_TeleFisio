import { useEffect, useRef, useState, type FormEvent } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { Search, X } from 'lucide-react'
import { pt } from '@/shared/config/i18n/pt'
import { ROUTES } from '@/shared/config/routes'
import { GlassBar } from '@/shared/ui/liquid-glass'
import { MobileSecondaryButton } from '@/widgets/layout/mobile-physio/mobile-controls'
import { MobileEmptyState } from '@/widgets/layout/mobile-physio/mobile-states'
import type { ClinicalTool } from '../model/types'
import { NativeToolRow } from './native-tool-row'
import { ToolShortcuts } from './tool-shortcuts'
import { useToolPrefs } from './use-tool-prefs'
import { searchSummary, shortcutTools, TOOL_INDEX, toolCount, TOPIC_OPTIONS, useToolsLibrary } from './use-tools-library'

/** Where the list was when a tool was opened. The shell scrolls to the top on every route change. */
let leftAt: { entry: string; top: number } | null = null

/** Tools library of the iOS and Android apps: the same index as the browser, laid out for one hand. */
export function NativeToolsPage() {
  const navigate = useNavigate()
  const { key: entry } = useLocation()
  const rootRef = useRef<HTMLDivElement>(null)
  const searchRef = useRef<HTMLInputElement>(null)
  const { view, text, topic, matches, direction, selectTopic, search, reset } = useToolsLibrary()
  const [searching, setSearching] = useState(Boolean(view.text))
  const { favorites, recents, toggle } = useToolPrefs()
  const shortcuts = shortcutTools(favorites, recents)

  useEffect(() => {
    if (leftAt?.entry !== entry) return
    // After the shell's own scroll to the top, before the next paint.
    const frame = window.requestAnimationFrame(() => {
      rootRef.current?.closest('main')?.scrollTo({ top: leftAt?.top ?? 0 })
      leftAt = null
    })
    return () => window.cancelAnimationFrame(frame)
  }, [entry])

  // The keyboard covers half of the results, so dragging the page puts it away.
  useEffect(() => {
    const scroller = rootRef.current?.closest('main')
    const hideKeyboard = () => searchRef.current?.blur()
    scroller?.addEventListener('touchmove', hideKeyboard, { passive: true })
    return () => scroller?.removeEventListener('touchmove', hideKeyboard)
  }, [])

  const rememberPlace = () => {
    leftAt = { entry, top: rootRef.current?.closest('main')?.scrollTop ?? 0 }
  }

  const cancelSearch = () => {
    reset()
    setSearching(false)
    searchRef.current?.blur()
  }

  const submit = (event: FormEvent) => {
    event.preventDefault()
    searchRef.current?.blur()
    const only = text && matches.length === 1 ? matches[0] : undefined
    if (only) void navigate(ROUTES.physio.tool(only.slug), { state: view })
  }

  const list = (tools: ClinicalTool[]) => (
    <ul className="mp-tools-panel">
      {tools.map((tool) => (
        <NativeToolRow
          key={tool.id}
          tool={tool}
          view={view}
          favorite={favorites.includes(tool.id)}
          onToggleFavorite={() => toggle(tool.id)}
          onOpen={rememberPlace}
        />
      ))}
    </ul>
  )

  return (
    <div ref={rootRef} className="mp-tools">
      <form role="search" className="mp-tools-search" data-searching={searching || undefined} onSubmit={submit}>
        <div className="mp-tools-field">
          <Search aria-hidden="true" />
          <label htmlFor="tool-search" className="sr-only">{pt.tools.searchLabel}</label>
          <input
            ref={searchRef}
            id="tool-search"
            type="text"
            enterKeyHint="search"
            autoComplete="off"
            autoCorrect="off"
            autoCapitalize="none"
            spellCheck={false}
            value={view.text}
            placeholder={pt.tools.searchPlaceholder}
            onFocus={() => setSearching(true)}
            onChange={(event) => search(event.target.value)}
          />
          {view.text ? (
            <button
              type="button"
              aria-label={pt.tools.clearSearch}
              onClick={() => {
                search('')
                searchRef.current?.focus()
              }}
            >
              <X aria-hidden="true" />
            </button>
          ) : null}
        </div>
        <button type="button" className="mp-tools-cancel" inert={!searching} onClick={cancelSearch}>
          {pt.common.cancel}
        </button>
      </form>

      {searching ? null : (
        <GlassBar activeSelector="[aria-pressed='true']" className="mp-tools-topics">
          <div role="group" aria-label={pt.tools.topics} className="lg-options">
            {TOPIC_OPTIONS.map((item) => (
              <button
                key={item.id}
                type="button"
                className="lg-item"
                aria-pressed={view.topicId === item.id}
                onClick={() => selectTopic(item.id)}
              >
                {item.label}
              </button>
            ))}
          </div>
        </GlassBar>
      )}

      <div data-direction={direction}>
        {text || topic ? (
          <section key={topic?.id ?? 'search'} className="tools-view">
            {matches.length > 0 ? (
              <h2 role="status">{topic ? topic.label : searchSummary(matches.length, text)}</h2>
            ) : null}
            {topic ? <p className="mp-tools-count">{toolCount(matches.length)}</p> : null}
            {matches.length > 0 ? list(matches) : (
              <div className="mp-tools-panel" role="status">
                <MobileEmptyState
                  title={searchSummary(0, text)}
                  description={pt.tools.noMatchDescription}
                  action={<MobileSecondaryButton type="button" onClick={cancelSearch}>{pt.tools.seeAll}</MobileSecondaryButton>}
                />
              </div>
            )}
          </section>
        ) : searching && shortcuts.length > 0 ? (
          <section key="shortcuts" className="tools-view">
            <h2>{pt.tools.shortcuts}</h2>
            {list(shortcuts)}
          </section>
        ) : (
          <div key="index" className="tools-view">
            {searching ? null : <ToolShortcuts favorites={favorites} recents={recents} view={view} />}
            {favorites.length === 0 ? <p className="mp-tools-hint">{pt.tools.swipeHint}</p> : null}
            {TOOL_INDEX.map((group) => (
              <section key={group.id} aria-labelledby={`tools-${group.id}`}>
                <h2 id={`tools-${group.id}`} className="mp-tools-pinned">{group.label}</h2>
                {list(group.tools)}
              </section>
            ))}
            <p className="mp-tools-hint">{pt.tools.note}</p>
          </div>
        )}
      </div>
    </div>
  )
}
