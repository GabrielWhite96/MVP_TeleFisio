import { formatNeurofunctionalSummary } from '@/entities/clinical-record/model/format-neurofunctional'
import { glasgowTotal } from '@/entities/clinical-record/model/glasgow'
import { normalizeNeurofunctionalSheet } from '@/entities/clinical-record/model/normalize-neurofunctional'
import { pt } from '@/shared/config/i18n/pt'

export function NeurofunctionalSheetView({
  blockId,
  data,
}: {
  blockId: 'neurological' | 'respiratory'
  data: unknown
}) {
  const sheet = normalizeNeurofunctionalSheet(data)
  const lines = formatNeurofunctionalSummary(sheet)
  const total = glasgowTotal(sheet.neurological.consciousness)

  if (blockId === 'neurological') {
    const neuroLines = lines.filter(
      (line) =>
        !line.startsWith('Padrão respiratório') &&
        !line.startsWith('Expansibilidade') &&
        !line.startsWith('Tosse') &&
        !line.startsWith('Expectoração') &&
        !line.startsWith('Observações respiratórias') &&
        !line.startsWith('Avaliação respiratória')
    )
    if (!neuroLines.length) return null
    return (
      <div className="space-y-2 text-sm">
        {total != null ? (
          <p className="font-medium">
            {pt.clinicalRecord.glasgowTotal}: <span className="tabular-nums">{total}</span>
          </p>
        ) : null}
        {neuroLines
          .filter((line) => !line.startsWith('Total de Glasgow'))
          .map((line) => (
            <p key={line} className="whitespace-pre-wrap">
              {line}
            </p>
          ))}
      </div>
    )
  }

  const respiratoryLines = lines.filter(
    (line) =>
      line.startsWith('Padrão respiratório') ||
      line.startsWith('Expansibilidade') ||
      line.startsWith('Tosse') ||
      line.startsWith('Expectoração') ||
      line.startsWith('Observações respiratórias') ||
      line.startsWith('Avaliação respiratória')
  )
  if (!respiratoryLines.length) return null
  return (
    <div className="space-y-2 text-sm">
      {respiratoryLines.map((line) => (
        <p key={line} className="whitespace-pre-wrap">
          {line}
        </p>
      ))}
    </div>
  )
}
