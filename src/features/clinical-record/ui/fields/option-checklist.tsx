import { useState } from 'react'
import { cn } from '@/shared/lib/utils'
import { pt } from '@/shared/config/i18n/pt'
import { Button } from '@/shared/ui/button'
import { Input } from '@/shared/ui/input'
import { isNativeUi } from '@/shared/native'
import { NATIVE_TOUCH } from '@/widgets/layout/mobile-physio/mobile-controls'

interface OptionChecklistProps {
  options: string[]
  selected: string[]
  onChange: (next: string[]) => void
}

export function OptionChecklist({ options, selected, onChange }: OptionChecklistProps) {
  const native = isNativeUi()
  const [custom, setCustom] = useState('')
  const extras = selected.filter((item) => !options.includes(item))
  const chips = [...options, ...extras]

  const toggle = (opt: string) => {
    if (selected.includes(opt)) {
      onChange(selected.filter((s) => s !== opt))
    } else {
      onChange([...selected, opt])
    }
  }

  const addCustom = () => {
    const value = custom.trim()
    if (!value || selected.includes(value)) {
      setCustom('')
      return
    }
    onChange([...selected, value])
    setCustom('')
  }

  if (!chips.length && !options.length) {
    return (
      <div className="flex gap-2">
        <Input
          value={custom}
          placeholder={pt.clinicalRecord.other}
          onChange={(e) => setCustom(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              e.preventDefault()
              addCustom()
            }
          }}
        />
        <Button
          type="button"
          size={native ? 'default' : 'sm'}
          variant="outline"
          className={cn(native && NATIVE_TOUCH)}
          onClick={addCustom}
        >
          {pt.common.add}
        </Button>
      </div>
    )
  }

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap gap-2">
        {chips.map((opt) => {
          const active = selected.includes(opt)
          return (
            <button
              key={opt}
              type="button"
              onClick={() => toggle(opt)}
              className={cn(
                'rounded-[0.625rem] border px-2.5 py-1.5 text-sm',
                'min-h-10',
                native && 'min-h-[var(--mp-hit,2.75rem)] px-4 touch-manipulation',
                active
                  ? 'border-[var(--color-primary)] bg-[var(--color-primary)] text-[var(--color-primary-foreground)]'
                  : 'border-[var(--color-border)]'
              )}
            >
              {opt}
            </button>
          )
        })}
      </div>
      <div className="flex gap-2">
        <Input
          value={custom}
          placeholder={pt.clinicalRecord.other}
          onChange={(e) => setCustom(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              e.preventDefault()
              addCustom()
            }
          }}
        />
        <Button
          type="button"
          size={native ? 'default' : 'sm'}
          variant="outline"
          className={cn(native && NATIVE_TOUCH)}
          onClick={addCustom}
        >
          {pt.common.add}
        </Button>
      </div>
    </div>
  )
}
