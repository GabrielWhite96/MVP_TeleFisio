import { History, Star } from 'lucide-react'
import { Link } from 'react-router-dom'
import { pt } from '@/shared/config/i18n/pt'
import { ROUTES } from '@/shared/config/routes'
import { shortcutTools } from './use-tools-library'

/** Hidden until there is something to show. */
export function ToolShortcuts({ favorites, recents, view }: { favorites: string[]; recents: string[]; view: object }) {
  const tools = shortcutTools(favorites, recents)
  if (tools.length === 0) return null

  return (
    <nav aria-label={pt.tools.shortcuts} className="tools-shortcuts">
      <ul>
        {tools.map((tool) => {
          const favorite = favorites.includes(tool.id)
          return (
            <li key={tool.id}>
              <Link to={ROUTES.physio.tool(tool.slug)} state={view}>
                {favorite ? <Star fill="currentColor" aria-hidden="true" /> : <History aria-hidden="true" />}
                <span className="sr-only">{favorite ? pt.tools.favorite : pt.tools.recent}: </span>
                {tool.name}
              </Link>
            </li>
          )
        })}
      </ul>
    </nav>
  )
}
