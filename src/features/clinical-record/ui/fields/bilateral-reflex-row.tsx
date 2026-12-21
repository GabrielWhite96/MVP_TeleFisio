import type { SidePair } from '@/entities/clinical-record/model/assessment-schema'
import { REFLEX_GRADE_OPTIONS } from '@/entities/clinical-record/model/neurofunctional-options'
import { Label } from '@/shared/ui/input'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/shared/ui/select'

interface BilateralReflexRowProps {
  label: string
  value: SidePair
  onChange: (next: SidePair) => void
}

function SideSelect({
  label,
  value,
  onChange,
}: {
  label: string
  value: string
  onChange: (value: string) => void
}) {
  return (
    <div className="space-y-1">
      <Label className="text-xs text-[var(--color-muted-foreground)]">{label}</Label>
      <Select value={value || undefined} onValueChange={onChange}>
        <SelectTrigger className="h-9 md:h-9">
          <SelectValue placeholder="Selecionar" />
        </SelectTrigger>
        <SelectContent>
          {REFLEX_GRADE_OPTIONS.map((option) => (
            <SelectItem key={option.value} value={option.value}>
              {option.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  )
}

export function BilateralReflexRow({ label, value, onChange }: BilateralReflexRowProps) {
  return (
    <div className="grid gap-2 rounded-lg border border-[var(--color-border)] p-3 sm:grid-cols-[minmax(0,1.4fr)_1fr_1fr] sm:items-end">
      <p className="text-sm font-medium">{label}</p>
      <SideSelect
        label="Direito"
        value={value.right}
        onChange={(right) => onChange({ ...value, right })}
      />
      <SideSelect
        label="Esquerdo"
        value={value.left}
        onChange={(left) => onChange({ ...value, left })}
      />
    </div>
  )
}
