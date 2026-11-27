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
}

export interface Anamnese {
  chiefComplaint: string
  currentIllnessHistory: string
  pastMedicalHistory: string
  medications: string
  previousSurgeries: string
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

export interface AssessmentStructuredData {
  personalData: PersonalData
  anamnese: Anamnese
  physicalExam: PhysicalExam
  findings: SpecificFindings
  therapeuticPlan: TherapeuticPlan
}

export type PhysicalExamFindingKey = Exclude<keyof PhysicalExam, 'vitals' | 'mrc'>
