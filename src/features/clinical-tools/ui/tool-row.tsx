import { Star } from 'lucide-react'
import { Link } from 'react-router-dom'
import { pt } from '@/shared/config/i18n/pt'
import { ROUTES } from '@/shared/config/routes'
import { getToolGroup } from '../model/categories'
import type { ClinicalTool } from '../model/types'

interface ToolRowProps {
  tool: ClinicalTool
  /** Search or topic in use. Travels with the link so that going back restores it. */
  view: object
  favorite: boolean
  onToggleFavorite: () => void
  /** Results mix the groups, so each row says where it belongs. */
  showGroup?: boolean
  /** The row that Enter opens from the search field. */
  first?: boolean
}

export function ToolRow({ tool, view, favorite, onToggleFavorite, showGroup, first }: ToolRowProps) {
  return (
    <li className="tool-row" data-favorite={favorite || undefined} data-first={first || undefined}>
      <Link to={ROUTES.physio.tool(tool.slug)} state={view}>
        <span className="tool-row-text">
          <span className="tool-row-name">{tool.name}</span>
          <span className="tool-row-hint">{tool.hint}</span>
        </span>
        {first ? <kbd className="tools-key" aria-hidden="true">{pt.tools.enterOpens}</kbd> : null}
        {showGroup ? <span className="tool-row-group">{getToolGroup(tool.categoryId)?.label}</span> : null}
        {tool.output || showGroup ? <span className="tool-row-output">{tool.output}</span> : null}
      </Link>
      <button
        type="button"
        data-compact=""
        className="tool-row-star"
        aria-pressed={favorite}
        aria-label={(favorite ? pt.tools.removeFavorite : pt.tools.addFavorite).replace('{name}', tool.name)}
        onClick={onToggleFavorite}
      >
        <Star className="h-4 w-4" fill={favorite ? 'currentColor' : 'none'} aria-hidden="true" />
      </button>
    </li>
  )
}
