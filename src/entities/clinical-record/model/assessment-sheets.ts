import type { AssessmentSheetType, NeurofunctionalSheetData } from './assessment-schema'

export interface AssessmentSheetField {
  key: string
  label: string
}

export interface AssessmentSheetBlock {
  id: string
  title: string
  fields: AssessmentSheetField[]
}

export interface AssessmentSheetDefinition {
  id: AssessmentSheetType
  label: string
  blocks: AssessmentSheetBlock[]
}

export const DEFAULT_ASSESSMENT_SHEET: AssessmentSheetType = 'neurofunctional'

/** Registry of sheet-specific blocks. Add a type here without changing shared sections. */
export const ASSESSMENT_SHEETS: Record<AssessmentSheetType, AssessmentSheetDefinition> = {
  neurofunctional: {
    id: 'neurofunctional',
    label: 'Fisioterapia Neurofuncional',
    blocks: [
      {
        id: 'neurological',
        title: 'Avaliação Neurológica',
        fields: [
          { key: 'consciousness', label: 'Nível de consciência' },
          { key: 'motor', label: 'Avaliação Motora' },
          { key: 'rom', label: 'Avaliação de Amplitude de Movimento (ADM)' },
          { key: 'sensory', label: 'Avaliação Sensitiva' },
          { key: 'reflexes', label: 'Reflexos' },
          { key: 'balanceCoordination', label: 'Avaliação do Equilíbrio e Coordenação Motora' },
          { key: 'functional', label: 'Avaliação Funcional' },
          { key: 'gait', label: 'Avaliação da Marcha' },
        ],
      },
      {
        id: 'respiratory',
        title: 'Avaliação Respiratória (Se indicada)',
        fields: [
          { key: 'pattern', label: 'Padrão respiratório' },
          { key: 'chestExpansion', label: 'Expansibilidade torácica' },
          { key: 'cough', label: 'Tosse' },
          { key: 'sputum', label: 'Expectoração' },
          { key: 'notes', label: 'Observações' },
        ],
      },
    ],
  },
}

export const ASSESSMENT_SHEET_OPTIONS = Object.values(ASSESSMENT_SHEETS)

export function getAssessmentSheet(sheetType: string | null | undefined): AssessmentSheetDefinition | null {
  if (!sheetType) return null
  return ASSESSMENT_SHEETS[sheetType as AssessmentSheetType] ?? null
}

export function emptyNeurofunctionalSheetData(): NeurofunctionalSheetData {
  return {
    neurological: {
      consciousness: '',
      motor: '',
      rom: '',
      sensory: '',
      reflexes: '',
      balanceCoordination: '',
      functional: '',
      gait: '',
    },
    respiratory: {
      pattern: '',
      chestExpansion: '',
      cough: '',
      sputum: '',
      notes: '',
    },
  }
}

export function sheetBlockRecord(
  sheetData: unknown,
  sheetType: string,
  blockId: string
): Record<string, string> {
  if (!sheetData || typeof sheetData !== 'object') return {}
  const byType = (sheetData as Record<string, unknown>)[sheetType]
  if (!byType || typeof byType !== 'object') return {}
  const block = (byType as Record<string, unknown>)[blockId]
  if (!block || typeof block !== 'object') return {}
  const out: Record<string, string> = {}
  for (const [key, value] of Object.entries(block as Record<string, unknown>)) {
    out[key] = typeof value === 'string' ? value : ''
  }
  return out
}
