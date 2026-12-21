import { useId, useState, type ReactNode } from 'react'
import { cn } from '@/shared/lib/utils'

interface FieldHelpProps {
  label: string
  children: ReactNode
}

/** Compact help mark. Hover or click shows the explanation without keeping it on screen. */
export function FieldHelp({ label, children }: FieldHelpProps) {
  const id = useId()
  const [open, setOpen] = useState(false)

  return (
    <span
      className="relative inline-flex"
      onMouseEnter={() => setOpen(true)}
      onMouseLeave={() => setOpen(false)}
    >
      <button
        type="button"
        className="mrc-help-btn"
        aria-label={label}
        aria-expanded={open}
        aria-controls={id}
        onClick={() => setOpen((value) => !value)}
      >
        ?
      </button>
      {open ? (
        <span
          id={id}
          role="tooltip"
          className={cn(
            'absolute left-0 top-[calc(100%+0.4rem)] z-20 w-72 rounded-lg border border-[var(--color-border)] bg-[var(--color-card)] p-3 text-left text-xs leading-5 text-[var(--color-foreground)] shadow-sm',
            'origin-top transition-[opacity,transform] duration-150 ease-[var(--ease-out)]'
          )}
        >
          {children}
        </span>
      ) : null}
    </span>
  )
}
