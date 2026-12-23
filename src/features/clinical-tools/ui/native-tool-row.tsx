import { useRef, type PointerEvent } from 'react'
import { ChevronRight, Star } from 'lucide-react'
import { Link } from 'react-router-dom'
import { pt } from '@/shared/config/i18n/pt'
import { ROUTES } from '@/shared/config/routes'
import type { ClinicalTool } from '../model/types'

/** Distance that turns a swipe into a toggle, and where the row starts to resist. */
const SWIPE_COMMIT = 64
const SWIPE_LIMIT = 88

interface Swipe {
  x: number
  y: number
  moving: boolean
}

interface NativeToolRowProps {
  tool: ClinicalTool
  /** Search or topic in use. Travels with the link so that going back restores it. */
  view: object
  favorite: boolean
  onToggleFavorite: () => void
  onOpen: () => void
}

/**
 * Tap opens, swipe to the left adds or removes the favorite. The same star is a button
 * on the tool's own screen, for anyone who can not swipe.
 */
export function NativeToolRow({ tool, view, favorite, onToggleFavorite, onOpen }: NativeToolRowProps) {
  const rowRef = useRef<HTMLLIElement>(null)
  const linkRef = useRef<HTMLAnchorElement>(null)
  const swipe = useRef<Swipe | null>(null)
  const swiped = useRef(false)

  const start = (event: PointerEvent) => {
    swiped.current = false
    if (event.pointerType === 'mouse' || !event.isPrimary) return
    swipe.current = { x: event.clientX, y: event.clientY, moving: false }
  }

  const move = (event: PointerEvent) => {
    const current = swipe.current
    const link = linkRef.current
    if (!current || !link) return
    const pulled = current.x - event.clientX
    if (!current.moving) {
      if (pulled < 10 || pulled < Math.abs(event.clientY - current.y)) return
      current.moving = true
      swiped.current = true
      rowRef.current?.setAttribute('data-swiping', '')
      link.setPointerCapture?.(event.pointerId)
    }
    const distance = Math.max(0, pulled)
    const shown = distance <= SWIPE_LIMIT ? distance : SWIPE_LIMIT + (distance - SWIPE_LIMIT) * 0.2
    link.style.transform = `translateX(${-shown}px)`
    rowRef.current?.toggleAttribute('data-armed', distance >= SWIPE_COMMIT)
  }

  const finish = (commit: boolean) => {
    const row = rowRef.current
    const moving = swipe.current?.moving
    swipe.current = null
    if (!row || !moving) return
    const armed = row.hasAttribute('data-armed')
    row.removeAttribute('data-swiping')
    row.removeAttribute('data-armed')
    if (linkRef.current) linkRef.current.style.transform = ''
    if (commit && armed) onToggleFavorite()
  }

  return (
    <li ref={rowRef} className="mp-tool-row">
      <span className="mp-tool-action" aria-hidden="true">
        <Star fill={favorite ? 'none' : 'currentColor'} />
      </span>
      <Link
        ref={linkRef}
        to={ROUTES.physio.tool(tool.slug)}
        state={view}
        draggable={false}
        onPointerDown={start}
        onPointerMove={move}
        onPointerUp={() => finish(true)}
        onPointerCancel={() => finish(false)}
        onClick={(event) => {
          if (swiped.current) event.preventDefault()
          else onOpen()
        }}
      >
        <span className="mp-tool-text">
          <span className="mp-tool-name">
            {tool.name}
            {favorite ? (
              <>
                <Star fill="currentColor" aria-hidden="true" />
                <span className="sr-only">{pt.tools.favorite}</span>
              </>
            ) : null}
          </span>
          <span className="mp-tool-hint">{tool.hint}</span>
        </span>
        {tool.output ? <span className="mp-tool-output">{tool.output}</span> : null}
        <ChevronRight className="mp-tool-chevron" aria-hidden="true" />
      </Link>
    </li>
  )
}
