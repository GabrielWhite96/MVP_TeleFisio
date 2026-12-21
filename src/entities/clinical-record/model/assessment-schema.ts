import type { MrcMovementId } from './clinical-options'
import type { ExamStatus } from './exam-status'
import type { VitalSigns } from './vital-signs'

/** Generic exam finding. Catalogs live in clinical-options.ts. */
export interface ExamFinding {
  status: ExamStatus
  notes: string
  /** Catalog selections (e.g. ausculta findings). */
  items: string[]
  /** Numeric/structured values (e.g. goniometry degrees). */
  values: Record<string, number | string | null>
}

/** Grades 0–5 for the fixed MRC movements on one body side. */
export type MrcSideScores = Record<MrcMovementId, number | null>

export interface MrcFinding {
  status: ExamStatus
  notes: string
  left: MrcSideScores
  right: MrcSideScores
}

export interface YesNoDetail {
  yes: boolean | null
  detail: string
  items?: string[]
}

export type PatientSex = '' | 'female' | 'male'
export type CareLocation = '' | 'home' | 'clinic'
/** Implemented sheet types. Add a new id here when its clinical fields exist. */
export type AssessmentSheetType = 'neurofunctional'

export interface SidePair {
  left: string
  right: string
}

export interface GlasgowExam {
  eye: string
  verbal: string
  motor: string
  legacyNotes: string
}

export interface NeuroMotorExam {
  tone: string
  ashworth: string
  otherCompartments: string
  legacyNotes: string
}

export interface NeuroRomExam {
  findings: string
  contractures: boolean | null
  observations: string
  legacyNotes: string
}

export interface NeuroSensoryExam {
  superficial: string
  deep: string
  nociceptive: string
  nociceptiveNotes: string
  proprioception: string
  proprioceptionNotes: string
  legacyNotes: string
}

export interface NeuroReflexExam {
  deep: {
    biceps: SidePair
    brachioradialis: SidePair
    triceps: SidePair
    patellar: SidePair
    achilles: SidePair
  }
  superficial: {
    abdominalUpper: SidePair
    abdominalLower: SidePair
    cremasteric: SidePair
    plantar: SidePair
    anal: SidePair
  }
  babinski: string
  clonus: string
  clonusNotes: string
  legacyNotes: string
}

export interface StatusNotes {
  status: string
  notes: string
}

export interface SideTestNotes {
  left: string
  right: string
  notes: string
}

export interface NeuroBalanceExam {
  staticBalance: StatusNotes
  dynamicBalance: StatusNotes
  coordination: StatusNotes
  fingerNose: SideTestNotes
  heelShin: SideTestNotes
  legacyNotes: string
}

export interface FunctionalLevelItem {
  level: string
  notes: string
}

export interface YesNotes {
  yes: boolean | null
  notes: string
}

export interface NeuroFunctionalExam {
  cervicalControl: YesNotes
  trunkControl: YesNotes
  rolling: FunctionalLevelItem
  sitToStandFromLying: FunctionalLevelItem
  sitting: FunctionalLevelItem
  standing: FunctionalLevelItem
  transfers: FunctionalLevelItem
  gait: FunctionalLevelItem
  assistiveDevice: string
  assistiveDeviceOther: string
  assistanceLevel: string
  legacyNotes: string
}

export interface NeuroGaitExam {
  pattern: string
  speed: string
  stepLength: string
  symmetry: string
  baseOfSupport: string
  stancePhase: string
  swingPhase: string
  tugResult: string
  tugNotes: string
  legacyNotes: string
}

export interface PersonalData {
  fullName: string
  phone: string
  identityDocument: string
  dateOfBirth: string
  addressLine1: string
  addressLine2: string
  city: string
  province: string
  postalCode: string
  sex: PatientSex
  profession: string
  medicalDiagnosis: string
  careLocation: CareLocation
}

export interface Anamnese {
  chiefComplaint: string
  currentIllnessHistory: string
  pastMedicalHistory: string
  medications: string
  comorbidities: string
  previousSurgeries: string
  otherProfessionals: YesNoDetail
}

export interface ComplementaryExamAttachment {
  id: string
  name: string
  path: string
  mimeType: string
  size: number
}

export interface ComplementaryExams {
  notes: string
  attachments: ComplementaryExamAttachment[]
  storageKey: string
}

export interface PhysicalExam {
  vitals: VitalSigns
  ausculta: ExamFinding
  mrc: MrcFinding
  goniometria: ExamFinding
  posturalChanges: ExamFinding
  gaitChanges: ExamFinding
  superficialReflexes: ExamFinding
  deepReflexes: ExamFinding
  staticBalance: ExamFinding
  dynamicBalance: ExamFinding
  specialTests: ExamFinding
}

export interface SpecificFindings {
  shorteningsDeformities: YesNoDetail
  muscleStrengthLoss: YesNoDetail
  mobilityLoss: YesNoDetail
}

export interface TherapeuticPlan {
  shortTermGoal: string
  longTermGoal: string
}

export interface NeurofunctionalNeurologicalExam {
  consciousness: GlasgowExam
  motor: NeuroMotorExam
  rom: NeuroRomExam
  sensory: NeuroSensoryExam
  reflexes: NeuroReflexExam
  balanceCoordination: NeuroBalanceExam
  functional: NeuroFunctionalExam
  gait: NeuroGaitExam
}

export interface NeurofunctionalRespiratoryExam {
  indicated: boolean | null
  pattern: string
  chestExpansion: string
  cough: string
  sputum: string
  notes: string
}

export interface NeurofunctionalSheetData {
  neurological: NeurofunctionalNeurologicalExam
  respiratory: NeurofunctionalRespiratoryExam
}

export interface AssessmentSheetData {
  neurofunctional?: NeurofunctionalSheetData
}

export interface AssessmentStructuredData {
  personalData: PersonalData
  anamnese: Anamnese
  complementaryExams: ComplementaryExams
  physicalExam: PhysicalExam
  findings: SpecificFindings
  therapeuticPlan: TherapeuticPlan
  sheetType: AssessmentSheetType | ''
  sheetData: AssessmentSheetData
}

export type PhysicalExamFindingKey = Exclude<keyof PhysicalExam, 'vitals' | 'mrc'>
