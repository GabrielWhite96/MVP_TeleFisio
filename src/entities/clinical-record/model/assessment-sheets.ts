import type {
  AssessmentSheetType,
  NeurofunctionalSheetData,
  SidePair,
} from './assessment-schema'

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

function emptySide(): SidePair {
  return { left: '', right: '' }
}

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
          { key: 'rom', label: 'ADM' },
          { key: 'sensory', label: 'Avaliação Sensitiva' },
          { key: 'reflexes', label: 'Reflexos' },
          { key: 'balanceCoordination', label: 'Equilíbrio e Coordenação' },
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

/** Sheets whose clinical fields are defined. Cardiorrespiratória stays off this list. */
export const ASSESSMENT_SHEET_OPTIONS = Object.values(ASSESSMENT_SHEETS)

export function getAssessmentSheet(sheetType: string | null | undefined): AssessmentSheetDefinition | null {
  if (!sheetType) return null
  return ASSESSMENT_SHEETS[sheetType as AssessmentSheetType] ?? null
}

export function isAssessmentSheetType(value: string | null | undefined): value is AssessmentSheetType {
  return Boolean(value && value in ASSESSMENT_SHEETS)
}

export function emptyNeurofunctionalSheetData(): NeurofunctionalSheetData {
  return {
    neurological: {
      consciousness: { eye: '', verbal: '', motor: '', legacyNotes: '' },
      motor: { tone: '', ashworth: '', otherCompartments: '', legacyNotes: '' },
      rom: { findings: '', contractures: null, observations: '', legacyNotes: '' },
      sensory: {
        superficial: '',
        deep: '',
        nociceptive: '',
        nociceptiveNotes: '',
        proprioception: '',
        proprioceptionNotes: '',
        legacyNotes: '',
      },
      reflexes: {
        deep: {
          biceps: emptySide(),
          brachioradialis: emptySide(),
          triceps: emptySide(),
          patellar: emptySide(),
          achilles: emptySide(),
        },
        superficial: {
          abdominalUpper: emptySide(),
          abdominalLower: emptySide(),
          cremasteric: emptySide(),
          plantar: emptySide(),
          anal: emptySide(),
        },
        babinski: '',
        clonus: '',
        clonusNotes: '',
        legacyNotes: '',
      },
      balanceCoordination: {
        staticBalance: { status: '', notes: '' },
        dynamicBalance: { status: '', notes: '' },
        coordination: { status: '', notes: '' },
        fingerNose: { left: '', right: '', notes: '' },
        heelShin: { left: '', right: '', notes: '' },
        legacyNotes: '',
      },
      functional: {
        cervicalControl: { yes: null, notes: '' },
        trunkControl: { yes: null, notes: '' },
        rolling: { level: '', notes: '' },
        sitToStandFromLying: { level: '', notes: '' },
        sitting: { level: '', notes: '' },
        standing: { level: '', notes: '' },
        transfers: { level: '', notes: '' },
        gait: { level: '', notes: '' },
        assistiveDevice: '',
        assistiveDeviceOther: '',
        assistanceLevel: '',
        legacyNotes: '',
      },
      gait: {
        pattern: '',
        speed: '',
        stepLength: '',
        symmetry: '',
        baseOfSupport: '',
        stancePhase: '',
        swingPhase: '',
        tugResult: '',
        tugNotes: '',
        legacyNotes: '',
      },
    },
    respiratory: {
      indicated: null,
      pattern: '',
      chestExpansion: '',
      cough: '',
      sputum: '',
      notes: '',
    },
  }
}

