import { cn } from '@/shared/lib/utils'
import { pt } from '@/shared/config/i18n/pt'

export interface AssessmentSectionMapItem {
  id: string
  title: string
}

interface AssessmentSectionMapProps {
  items: AssessmentSectionMapItem[]
  onSelect: (id: string) => void
}

/** Short map of the clinical blocks. A tap opens the block and scrolls to it. */
export function AssessmentSectionMap({ items, onSelect }: AssessmentSectionMapProps) {
  if (!items.length) return null

  return (
    <nav
      aria-label={pt.clinicalRecord.assessmentSectionMap}
      className="assessment-section-map sticky top-0 z-20 -mx-1 overflow-x-auto bg-[var(--color-background)] px-1 py-2 shadow-[0_8px_12px_-12px_rgb(7_36_30_/_0.35)]"
    >
      <ul className="flex w-max min-w-full gap-1.5">
        {items.map((item) => (
          <li key={item.id}>
            <button
              type="button"
              onClick={() => onSelect(item.id)}
              className={cn(
                'inline-flex min-h-11 items-center rounded-[0.625rem] border border-[var(--color-border)] bg-[var(--color-card)] px-3 text-sm text-[var(--color-foreground)]',
                'transition-[background-color,border-color,color] duration-150',
                'hover:border-[var(--color-primary)] hover:text-[var(--color-primary)]',
                'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-ring)]'
              )}
            >
              {item.title}
            </button>
          </li>
        ))}
      </ul>
    </nav>
  )
}
