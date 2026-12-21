import type { AssessmentStructuredData, ExamFinding } from './assessment-schema'
import type { EvolutionStructuredData } from './evolution-schema'
import type { VitalSigns } from './vital-signs'
import { formatMrcFinding, hasMrcContent, normalizeMrcFinding } from './mrc'
import { getAssessmentSheet, sheetBlockRecord } from './assessment-sheets'
import { ageFromDateOfBirth } from './normalize-assessment'

function formatVitals(v: VitalSigns): string {
  const parts: string[] = []
  if (v.hr != null) parts.push(`FC ${v.hr}`)
  if (v.rr != null) parts.push(`FR ${v.rr}`)
  if (v.spo2 != null) parts.push(`SpO2 ${v.spo2}%`)
  if (v.bpSystolic != null || v.bpDiastolic != null) {
    parts.push(`PA ${v.bpSystolic ?? '-'}/${v.bpDiastolic ?? '-'}`)
  }
  if (v.temperature != null) parts.push(`Temp ${v.temperature}°C`)
  return parts.join(', ')
}

function findingLine(label: string, f: ExamFinding): string | null {
  const items = (f.items ?? []).filter(Boolean).join(', ')
  const notes = f.notes?.trim() ?? ''
  if (!items && !notes) return null
  const detail = [items, notes].filter(Boolean).join(' · ')
  return `${label}: ${detail}`
}

function mrcLine(f: unknown): string | null {
  const mrc = normalizeMrcFinding(f)
  if (!hasMrcContent(mrc)) return null
  const detail = [formatMrcFinding(mrc), mrc.notes.trim()].filter(Boolean).join(' · ')
  return `MRC: ${detail}`
}

/** Build legacy TEXT `assessment` from structured assessment/reassessment. */
export function summarizeAssessment(data: AssessmentStructuredData): string {
  const lines: string[] = []
  const { personalData, anamnese, complementaryExams, physicalExam, therapeuticPlan } = data

  if (personalData?.medicalDiagnosis) lines.push(`Diagnóstico médico: ${personalData.medicalDiagnosis}`)
  if (personalData?.profession) lines.push(`Profissão: ${personalData.profession}`)
  const age = personalData?.dateOfBirth ? ageFromDateOfBirth(personalData.dateOfBirth) : ''
  if (age) lines.push(`Idade: ${age}`)

  if (anamnese.chiefComplaint) lines.push(`Queixa: ${anamnese.chiefComplaint}`)
  if (anamnese.currentIllnessHistory) lines.push(`HDA: ${anamnese.currentIllnessHistory}`)
  if (anamnese.pastMedicalHistory) lines.push(`HPP: ${anamnese.pastMedicalHistory}`)
  if (anamnese.medications) lines.push(`Medicações: ${anamnese.medications}`)
  if (anamnese.comorbidities) lines.push(`Comorbidades: ${anamnese.comorbidities}`)
  if (anamnese.previousSurgeries) lines.push(`Cirurgias: ${anamnese.previousSurgeries}`)
  if (anamnese.otherProfessionals?.yes === true) {
    const detail = anamnese.otherProfessionals.detail?.trim()
    lines.push(`Acompanhamento com outros profissionais: Sim${detail ? `: ${detail}` : ''}`)
  } else if (anamnese.otherProfessionals?.yes === false) {
    lines.push('Acompanhamento com outros profissionais: Não')
  }

  if (complementaryExams?.notes?.trim()) {
    lines.push(`Exames complementares: ${complementaryExams.notes.trim()}`)
  }
  if (complementaryExams?.attachments?.length) {
    lines.push(`Anexos: ${complementaryExams.attachments.map((file) => file.name).join(', ')}`)
  }

  const vitals = formatVitals(physicalExam.vitals)
  if (vitals) lines.push(`Sinais vitais: ${vitals}`)

  const mrc = mrcLine(physicalExam.mrc)
  if (mrc) lines.push(mrc)

  const examKeys: Array<[string, ExamFinding]> = [
    ['Ausculta', physicalExam.ausculta],
    ['Goniometria', physicalExam.goniometria],
    ['Postura', physicalExam.posturalChanges],
    ['Marcha', physicalExam.gaitChanges],
    ['Reflexos superficiais', physicalExam.superficialReflexes],
    ['Reflexos profundos', physicalExam.deepReflexes],
    ['Equilíbrio estático', physicalExam.staticBalance],
    ['Equilíbrio dinâmico', physicalExam.dynamicBalance],
    ['Testes especiais', physicalExam.specialTests],
  ]
  for (const [label, finding] of examKeys) {
    const line = findingLine(label, finding)
    if (line) lines.push(line)
  }

  const sheet = getAssessmentSheet(data.sheetType)
  if (sheet) {
    for (const block of sheet.blocks) {
      const values = sheetBlockRecord(data.sheetData, sheet.id, block.id)
      for (const field of block.fields) {
        const value = values[field.key]?.trim()
        if (value) lines.push(`${field.label}: ${value}`)
      }
    }
  }

  if (therapeuticPlan.shortTermGoal) lines.push(`Meta curto prazo: ${therapeuticPlan.shortTermGoal}`)
  if (therapeuticPlan.longTermGoal) lines.push(`Meta longo prazo: ${therapeuticPlan.longTermGoal}`)

  return lines.join('\n')
}

const LEGACY_ACTIVITY_LABELS: Array<[string, keyof Pick<
  EvolutionStructuredData,
  'performed' | 'exercises' | 'training' | 'strengthening' | 'changes' | 'conduct'
>]> = [
  ['Realizado', 'performed'],
  ['Exercícios', 'exercises'],
  ['Treinos', 'training'],
  ['Fortalecimento', 'strengthening'],
  ['Alterações', 'changes'],
  ['Conduta', 'conduct'],
]

/** Plain text for session conducts — prefers free text, falls back to legacy activity blocks. */
export function formatSessionConductsText(data: EvolutionStructuredData): string {
  if (data.sessionConducts?.trim()) return data.sessionConducts.trim()

  const lines: string[] = []
  for (const [label, key] of LEGACY_ACTIVITY_LABELS) {
    const act = data[key]
    if (!act || (!act.done && !act.notes && !(act.items?.length))) continue
    const extras = [act.items?.length ? act.items.join(', ') : '', act.notes]
      .filter(Boolean)
      .join(' · ')
    lines.push(`${label}: ${extras || (act.done ? 'Sim' : '')}`.trim())
  }
  return lines.join('\n')
}

/** Build legacy TEXT `evolution` from structured evolution. */
export function summarizeEvolution(data: EvolutionStructuredData): string {
  const lines: string[] = []
  const vitals = formatVitals(data.vitals)
  if (vitals) lines.push(`Sinais vitais: ${vitals}`)

  const conducts = formatSessionConductsText(data)
  if (conducts) lines.push(`Condutas da sessão:\n${conducts}`)

  if (data.observations) lines.push(`Observações: ${data.observations}`)
  return lines.join('\n')
}

/** Build legacy TEXT `treatment_plan` from assessment therapeutic plan. */
export function summarizeTreatmentPlan(data: AssessmentStructuredData): string {
  const { shortTermGoal, longTermGoal } = data.therapeuticPlan
  const lines: string[] = []
  if (shortTermGoal) lines.push(`Curto prazo: ${shortTermGoal}`)
  if (longTermGoal) lines.push(`Longo prazo: ${longTermGoal}`)
  return lines.join('\n')
}

export function extractDeficitSummary(data: AssessmentStructuredData): string[] {
  const deficits: string[] = []
  const findings = data.findings
  if (!findings) return deficits
  if (findings.shorteningsDeformities.yes) {
    deficits.push(
      findings.shorteningsDeformities.detail
        ? `Encurtamentos/deformidades: ${findings.shorteningsDeformities.detail}`
        : 'Encurtamentos/deformidades'
    )
  }
  if (findings.muscleStrengthLoss.yes) {
    deficits.push(
      findings.muscleStrengthLoss.detail
        ? `Perda de força: ${findings.muscleStrengthLoss.detail}`
        : 'Perda de força muscular'
    )
  }
  if (findings.mobilityLoss.yes) {
    deficits.push(
      findings.mobilityLoss.detail
        ? `Perda de mobilidade: ${findings.mobilityLoss.detail}`
        : 'Perda de mobilidade'
    )
  }
  return deficits
}
