import { Button } from '@/shared/ui/button'
import { pt } from '@/shared/config/i18n/pt'

/** Says that unsaved values came back, and lets the person start over. */
export function DraftNotice({ onDiscard }: { onDiscard: () => void }) {
  return (
    <div
      role="status"
      className="flex flex-wrap items-center justify-between gap-2 rounded-2xl bg-[var(--color-secondary)] py-1.5 pr-1.5 pl-4 text-sm text-[var(--color-secondary-foreground)]"
    >
      <span>{pt.clinicalRecord.draftRestored}</span>
      <Button type="button" variant="ghost" size="sm" onClick={onDiscard}>
        {pt.clinicalRecord.draftDiscard}
      </Button>
    </div>
  )
}
