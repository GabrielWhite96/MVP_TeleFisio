export const PATIENT_HUB_SECTIONS = [
  { id: 'summary', label: 'Resumo' },
  { id: 'records', label: 'Prontuário' },
  { id: 'plan', label: 'Plano' },
  { id: 'appointments', label: 'Consultas' },
  { id: 'billing', label: 'Cobrança' },
  { id: 'timeline', label: 'Linha do tempo' },
  { id: 'exercises', label: 'Exercícios' },
  { id: 'assign', label: 'Atribuir exercício' },
  { id: 'invite', label: 'Convite' },
] as const

export type PatientHubSectionId = (typeof PATIENT_HUB_SECTIONS)[number]['id']

export function findPatientHubSection(value: string | null | undefined) {
  return PATIENT_HUB_SECTIONS.find((section) => section.id === value) ?? null
}

export function patientHubSectionHref(patientPath: string, id: PatientHubSectionId) {
  return `${patientPath}?tab=${id}`
}
