import { Star } from 'lucide-react'
import { cn } from '@/shared/lib/utils'
import { pt } from '@/shared/config/i18n/pt'
import { isNativeUi } from '@/shared/native'

export function FavoriteButton({
  active,
  name,
  onToggle,
}: {
  active: boolean
  name: string
  onToggle: () => void
}) {
  const native = isNativeUi()
  return (
    <button
      type="button"
      aria-pressed={active}
      aria-label={active ? pt.tools.removeFavorite.replace('{name}', name) : pt.tools.addFavorite.replace('{name}', name)}
      onClick={onToggle}
      className={cn(
        'inline-flex shrink-0 items-center justify-center rounded-lg hover:bg-[var(--color-accent)]',
        native
          ? 'min-h-[var(--mp-hit,2.75rem)] min-w-[var(--mp-hit,2.75rem)] touch-manipulation'
          : 'size-9 md:size-10',
        active ? 'text-[var(--color-primary)]' : 'text-[var(--color-muted-foreground)]',
      )}
    >
      <Star className={cn('h-4 w-4', active && 'fill-current')} />
    </button>
  )
}
