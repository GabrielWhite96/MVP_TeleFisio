import type { ExamFinding, MrcFinding, MrcSideScores, AssessmentStructuredData } from './assessment-schema'
import type { EvolutionStructuredData } from './evolution-schema'
import { MRC_MOVEMENTS } from './clinical-options'
import { EMPTY_VITAL_SIGNS } from './vital-signs'
import { DEFAULT_ASSESSMENT_SHEET, emptyNeurofunctionalSheetData } from './assessment-sheets'

export function emptyExamFinding(): ExamFinding {
  return {
    status: 'nao_avaliado',
    notes: '',
    items: [],
    values: {},
  }
}

export function emptyMrcSideScores(): MrcSideScores {
  return Object.fromEntries(MRC_MOVEMENTS.map((m) => [m.id, null])) as MrcSideScores
}

export function emptyMrcFinding(): MrcFinding {
  return {
    status: 'nao_avaliado',
    notes: '',
    left: emptyMrcSideScores(),
    right: emptyMrcSideScores(),
  }
}

export function emptyAssessmentData(
  prefill?: Partial<AssessmentStructuredData['personalData']>
): AssessmentStructuredData {
  return {
    personalData: {
      fullName: prefill?.fullName ?? '',
      phone: prefill?.phone ?? '',
      identityDocument: prefill?.identityDocument ?? '',
      dateOfBirth: prefill?.dateOfBirth ?? '',
      addressLine1: prefill?.addressLine1 ?? '',
      addressLine2: prefill?.addressLine2 ?? '',
      city: prefill?.city ?? '',
      province: prefill?.province ?? '',
      postalCode: prefill?.postalCode ?? '',
      sex: prefill?.sex ?? '',
      profession: prefill?.profession ?? '',
      medicalDiagnosis: prefill?.medicalDiagnosis ?? '',
      careLocation: prefill?.careLocation ?? '',
    },
    anamnese: {
      chiefComplaint: '',
      currentIllnessHistory: '',
      pastMedicalHistory: '',
      medications: '',
      comorbidities: '',
      previousSurgeries: '',
      otherProfessionals: { yes: null, detail: '' },
    },
    complementaryExams: {
      notes: '',
      attachments: [],
      storageKey: '',
    },
    physicalExam: {
      vitals: { ...EMPTY_VITAL_SIGNS },
      ausculta: emptyExamFinding(),
      mrc: emptyMrcFinding(),
      goniometria: emptyExamFinding(),
      posturalChanges: emptyExamFinding(),
      gaitChanges: emptyExamFinding(),
      superficialReflexes: emptyExamFinding(),
      deepReflexes: emptyExamFinding(),
      staticBalance: emptyExamFinding(),
      dynamicBalance: emptyExamFinding(),
      specialTests: emptyExamFinding(),
    },
    findings: {
      shorteningsDeformities: { yes: null, detail: '', items: [] },
      muscleStrengthLoss: { yes: null, detail: '', items: [] },
      mobilityLoss: { yes: null, detail: '', items: [] },
    },
    therapeuticPlan: {
      shortTermGoal: '',
      longTermGoal: '',
    },
    sheetType: DEFAULT_ASSESSMENT_SHEET,
    sheetData: {
      neurofunctional: emptyNeurofunctionalSheetData(),
    },
  }
}

export function emptyEvolutionData(): EvolutionStructuredData {
  return {
    vitals: { ...EMPTY_VITAL_SIGNS },
    sessionConducts: '',
    observations: '',
  }
}
