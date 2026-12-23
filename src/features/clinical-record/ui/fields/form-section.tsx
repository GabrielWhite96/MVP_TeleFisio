import { useId, type ReactNode } from 'react'
import { ChevronDown } from 'lucide-react'
import { cn } from '@/shared/lib/utils'

interface FormSectionProps {
  sectionId: string
  title: string
  description?: string
  children: ReactNode
  className?: string
  open: boolean
  onOpenChange: (open: boolean) => void
}

/** Clinical form block. The name of the block is the main mark, and the body can collapse. */
export function FormSection({
  sectionId,
  title,
  description,
  children,
  className,
  open,
  onOpenChange,
}: FormSectionProps) {
  const headingId = useId()

  return (
    <details
      id={sectionId}
      open={open}
      onToggle={(event) => onOpenChange(event.currentTarget.open)}
      className={cn(
        'form-section group scroll-mt-[var(--app-sticky-stack,5rem)] overflow-hidden rounded-[0.875rem] border border-[var(--color-border)] bg-[var(--color-card)]',
        className
      )}
    >
      <summary
        className="flex min-h-11 cursor-pointer list-none items-start gap-3 px-4 py-3 sm:px-5 [&::-webkit-details-marker]:hidden"
        aria-labelledby={headingId}
      >
        <div className="min-w-0 flex-1">
          <h3 id={headingId} className="text-base font-medium tracking-tight text-[var(--color-foreground)]">
            {title}
          </h3>
          {description ? (
            <p className="mt-1 text-sm text-[var(--color-muted-foreground)]">{description}</p>
          ) : null}
        </div>
        <ChevronDown
          aria-hidden
          className="mt-0.5 size-4 shrink-0 text-[var(--color-muted-foreground)] transition-transform duration-150 ease-[var(--ease-out,cubic-bezier(0.23,1,0.32,1))] group-open:rotate-180 motion-reduce:transition-none"
          strokeWidth={1.5}
        />
      </summary>
      <div className="assessment-section-body space-y-4 border-t border-[var(--color-border)] px-4 py-3 sm:px-5 sm:py-4">{children}</div>
    </details>
  )
}
