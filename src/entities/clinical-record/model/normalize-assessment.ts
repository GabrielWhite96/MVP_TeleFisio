import type {
  Anamnese,
  AssessmentStructuredData,
  CareLocation,
  ComplementaryExamAttachment,
  ComplementaryExams,
  PatientSex,
  PersonalData,
  SpecificFindings,
  YesNoDetail,
} from './assessment-schema'
import { emptyAssessmentData } from './defaults'
import { DEFAULT_ASSESSMENT_SHEET, emptyNeurofunctionalSheetData } from './assessment-sheets'

function asRecord(value: unknown): Record<string, unknown> {
  return value && typeof value === 'object' ? (value as Record<string, unknown>) : {}
}

function asString(value: unknown): string {
  return typeof value === 'string' ? value : ''
}

function asSex(value: unknown): PatientSex {
  return value === 'female' || value === 'male' ? value : ''
}

function asCareLocation(value: unknown): CareLocation {
  return value === 'home' || value === 'clinic' ? value : ''
}

function asYesNo(value: unknown, fallback: YesNoDetail): YesNoDetail {
  const raw = asRecord(value)
  const yes = raw.yes === true || raw.yes === false ? raw.yes : fallback.yes
  return {
    yes,
    detail: asString(raw.detail) || fallback.detail,
    items: Array.isArray(raw.items) ? raw.items.filter((item): item is string => typeof item === 'string') : fallback.items,
  }
}

function asAttachments(value: unknown): ComplementaryExamAttachment[] {
  if (!Array.isArray(value)) return []
  return value.flatMap((item) => {
    const raw = asRecord(item)
    const path = asString(raw.path)
    const name = asString(raw.name)
    if (!path || !name) return []
    return [
      {
        id: asString(raw.id) || path,
        name,
        path,
        mimeType: asString(raw.mimeType),
        size: typeof raw.size === 'number' ? raw.size : 0,
      },
    ]
  })
}

function mergePersonalData(raw: unknown, fallback: PersonalData): PersonalData {
  const data = asRecord(raw)
  return {
    fullName: asString(data.fullName) || fallback.fullName,
    phone: asString(data.phone) || fallback.phone,
    identityDocument: asString(data.identityDocument) || fallback.identityDocument,
    dateOfBirth: asString(data.dateOfBirth) || fallback.dateOfBirth,
    addressLine1: asString(data.addressLine1) || fallback.addressLine1,
    addressLine2: asString(data.addressLine2) || fallback.addressLine2,
    city: asString(data.city) || fallback.city,
    province: asString(data.province) || fallback.province,
    postalCode: asString(data.postalCode) || fallback.postalCode,
    sex: asSex(data.sex) || fallback.sex,
    profession: asString(data.profession) || fallback.profession,
    medicalDiagnosis: asString(data.medicalDiagnosis) || fallback.medicalDiagnosis,
    careLocation: asCareLocation(data.careLocation) || fallback.careLocation,
  }
}

function mergeAnamnese(raw: unknown, fallback: Anamnese): Anamnese {
  const data = asRecord(raw)
  return {
    chiefComplaint: asString(data.chiefComplaint),
    currentIllnessHistory: asString(data.currentIllnessHistory),
    pastMedicalHistory: asString(data.pastMedicalHistory),
    medications: asString(data.medications),
    comorbidities: asString(data.comorbidities),
    previousSurgeries: asString(data.previousSurgeries),
    otherProfessionals: asYesNo(data.otherProfessionals, fallback.otherProfessionals),
  }
}

function mergeFindings(raw: unknown, fallback: SpecificFindings): SpecificFindings {
  const data = asRecord(raw)
  return {
    shorteningsDeformities: asYesNo(data.shorteningsDeformities, fallback.shorteningsDeformities),
    muscleStrengthLoss: asYesNo(data.muscleStrengthLoss, fallback.muscleStrengthLoss),
    mobilityLoss: asYesNo(data.mobilityLoss, fallback.mobilityLoss),
  }
}

function mergeComplementary(raw: unknown, fallback: ComplementaryExams): ComplementaryExams {
  const data = asRecord(raw)
  return {
    notes: asString(data.notes),
    attachments: asAttachments(data.attachments),
    storageKey: asString(data.storageKey) || fallback.storageKey,
  }
}

/** Fill new keys on saved evaluations without dropping legacy findings or contact data. */
export function normalizeAssessmentData(raw: unknown): AssessmentStructuredData | null {
  if (!raw || typeof raw !== 'object') return null
  const data = raw as Record<string, unknown>
  if (!data.anamnese || !data.physicalExam) return null

  const empty = emptyAssessmentData()
  const sheetType =
    data.sheetType === 'neurofunctional' ? 'neurofunctional' : data.sheetType === '' ? '' : ''
  const incomingSheet = asRecord(data.sheetData)
  const neuroRaw = asRecord(incomingSheet.neurofunctional)
  const emptyNeuro = emptyNeurofunctionalSheetData()

  return {
    personalData: mergePersonalData(data.personalData, empty.personalData),
    anamnese: mergeAnamnese(data.anamnese, empty.anamnese),
    complementaryExams: mergeComplementary(data.complementaryExams, empty.complementaryExams),
    physicalExam: {
      ...empty.physicalExam,
      ...(asRecord(data.physicalExam) as unknown as AssessmentStructuredData['physicalExam']),
    },
    findings: mergeFindings(data.findings, empty.findings),
    therapeuticPlan: {
      shortTermGoal: asString(asRecord(data.therapeuticPlan).shortTermGoal),
      longTermGoal: asString(asRecord(data.therapeuticPlan).longTermGoal),
    },
    sheetType,
    sheetData: {
      ...incomingSheet,
      neurofunctional:
        sheetType === DEFAULT_ASSESSMENT_SHEET || incomingSheet.neurofunctional
          ? {
              neurological: {
                ...emptyNeuro.neurological,
                ...Object.fromEntries(
                  Object.entries(asRecord(neuroRaw.neurological)).map(([key, value]) => [
                    key,
                    asString(value),
                  ])
                ),
              },
              respiratory: {
                ...emptyNeuro.respiratory,
                ...Object.fromEntries(
                  Object.entries(asRecord(neuroRaw.respiratory)).map(([key, value]) => [
                    key,
                    asString(value),
                  ])
                ),
              },
            }
          : undefined,
    },
  }
}

export function ageFromDateOfBirth(dateOfBirth: string, now = new Date()): string {
  if (!dateOfBirth) return ''
  const birth = new Date(`${dateOfBirth}T00:00:00`)
  if (Number.isNaN(birth.getTime())) return ''
  let age = now.getFullYear() - birth.getFullYear()
  const monthDiff = now.getMonth() - birth.getMonth()
  if (monthDiff < 0 || (monthDiff === 0 && now.getDate() < birth.getDate())) age -= 1
  return age >= 0 ? String(age) : ''
}
