import { useId, useState, type ReactNode } from 'react'
import { CircleHelp } from 'lucide-react'
import { cn } from '@/shared/lib/utils'
import { isNativeUi } from '@/shared/native'

interface FieldHelpProps {
  label: string
  children: ReactNode
}

/** Compact help mark. Hover or click shows the explanation without keeping it on screen. */
export function FieldHelp({ label, children }: FieldHelpProps) {
  const id = useId()
  const [open, setOpen] = useState(false)
  const native = isNativeUi()

  return (
    <span
      className="relative inline-flex"
      onMouseEnter={() => setOpen(true)}
      onMouseLeave={() => setOpen(false)}
    >
      <button
        type="button"
        className={cn('mrc-help-btn', native && 'mrc-help-btn-touch')}
        aria-label={label}
        aria-expanded={open}
        aria-controls={id}
        onClick={() => setOpen((value) => !value)}
      >
        <CircleHelp aria-hidden className="size-4" strokeWidth={1.5} />
      </button>
      {open ? (
        <span
          id={id}
          role="tooltip"
          className={cn(
            'absolute left-0 top-[calc(100%+0.5rem)] z-20 w-72 rounded-[0.625rem] border border-[var(--color-border)] bg-[var(--color-card)] p-3 text-left text-xs leading-5 text-[var(--color-foreground)] shadow-sm',
            'origin-top transition-[opacity,transform] duration-150 ease-[var(--ease-out,cubic-bezier(0.23,1,0.32,1))] motion-reduce:transition-none'
          )}
        >
          {children}
        </span>
      ) : null}
    </span>
  )
}
