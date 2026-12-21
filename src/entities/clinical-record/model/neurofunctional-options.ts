export const GLASGOW_EYE_OPTIONS = [
  { value: '4', label: '4 Espontânea' },
  { value: '3', label: '3 Ao chamado' },
  { value: '2', label: '2 À dor' },
  { value: '1', label: '1 Ausente' },
] as const

export const GLASGOW_VERBAL_OPTIONS = [
  { value: '5', label: '5 Orientado' },
  { value: '4', label: '4 Confuso' },
  { value: '3', label: '3 Palavras' },
  { value: '2', label: '2 Sons' },
  { value: '1', label: '1 Ausente' },
] as const

export const GLASGOW_MOTOR_OPTIONS = [
  { value: '6', label: '6 Obedece' },
  { value: '5', label: '5 Localiza' },
  { value: '4', label: '4 Flexão' },
  { value: '3', label: '3 Flexão anormal' },
  { value: '2', label: '2 Extensão' },
  { value: '1', label: '1 Ausente' },
] as const

export const MUSCLE_TONE_OPTIONS = [
  { value: 'normal', label: 'Normal' },
  { value: 'hypotonia', label: 'Hipotonia' },
  { value: 'spasticity', label: 'Espasticidade' },
] as const

export const ASHWORTH_OPTIONS = [
  { value: '0', label: '0' },
  { value: '1', label: '1' },
  { value: '1+', label: '+1' },
  { value: '2', label: '2' },
  { value: '3', label: '3' },
  { value: '4', label: '4' },
] as const

export const ASHWORTH_HELP = [
  '0 Tônus normal.',
  '1 Aumento do tônus no início ou no final do arco de movimento.',
  '+1 Aumento do tônus em menos da metade do arco de movimento.',
  '2 Aumento do tônus em mais da metade do arco de movimento.',
  '3 Partes em flexão ou extensão e movidos com dificuldade.',
  '4 Partes rígidas em flexão ou extensão.',
] as const

export const SENSORY_LEVEL_OPTIONS = [
  { value: 'preserved', label: 'Preservada' },
  { value: 'reduced', label: 'Reduzida' },
  { value: 'absent', label: 'Ausente' },
] as const

export const SENSORY_ALTERED_OPTIONS = [
  { value: 'preserved', label: 'Preservada' },
  { value: 'altered', label: 'Alterada' },
] as const

export const REFLEX_GRADE_OPTIONS = [
  { value: 'absent', label: 'Ausente' },
  { value: 'diminished', label: 'Diminuído' },
  { value: 'normal', label: 'Normal' },
  { value: 'increased', label: 'Aumentado' },
  { value: 'very_increased', label: 'Muito aumentado' },
] as const

export const DEEP_REFLEXES = [
  {
    id: 'biceps',
    label: 'Bicipital',
    roots: 'C5-C6',
    response: 'Flexão do cotovelo',
  },
  {
    id: 'brachioradialis',
    label: 'Braquiorradial/estilorradial',
    roots: 'C5-C6',
    response: 'Flexão do cotovelo e supinação discreta',
  },
  {
    id: 'triceps',
    label: 'Tricipital',
    roots: 'C7-C8 (predomínio C7)',
    response: 'Extensão do cotovelo',
  },
  {
    id: 'patellar',
    label: 'Patelar',
    roots: 'L2-L4 (predomínio L4)',
    response: 'Extensão do joelho',
  },
  {
    id: 'achilles',
    label: 'Aquileu',
    roots: 'S1-S2 (predomínio S1)',
    response: 'Flexão plantar do pé',
  },
] as const

export type DeepReflexId = (typeof DEEP_REFLEXES)[number]['id']

export const SUPERFICIAL_REFLEXES = [
  { id: 'abdominalUpper', label: 'Abdominal superior' },
  { id: 'abdominalLower', label: 'Abdominal inferior' },
  { id: 'cremasteric', label: 'Cremastérico' },
  { id: 'plantar', label: 'Cutâneo plantar' },
  { id: 'anal', label: 'Cutâneo anal' },
] as const

export type SuperficialReflexId = (typeof SUPERFICIAL_REFLEXES)[number]['id']

export const BABINSKI_OPTIONS = [
  { value: 'absent_bilateral', label: 'Ausente bilateralmente' },
  { value: 'present_right', label: 'Presente à direita' },
  { value: 'present_left', label: 'Presente à esquerda' },
  { value: 'present_bilateral', label: 'Presente bilateralmente' },
] as const

export const PRESENT_ABSENT_OPTIONS = [
  { value: 'present', label: 'Presente' },
  { value: 'absent', label: 'Ausente' },
] as const

export const PRESERVED_ALTERED_OPTIONS = [
  { value: 'preserved', label: 'Preservado' },
  { value: 'altered', label: 'Alterado' },
] as const

export const COORDINATION_TEST_OPTIONS = [
  { value: 'normal', label: 'Normal' },
  { value: 'dysmetria', label: 'Dismetria' },
  { value: 'hypermetria', label: 'Hipermetria' },
  { value: 'hypometria', label: 'Hipometria' },
  { value: 'intention_tremor', label: 'Tremor de intenção' },
  { value: 'decomposition', label: 'Decomposição do movimento' },
  { value: 'difficulty', label: 'Dificuldade de execução' },
] as const

export const FUNCTIONAL_LEVEL_OPTIONS = [
  { value: 'independent', label: 'Independente' },
  { value: 'assisted', label: 'Assistido' },
  { value: 'unable', label: 'Não realiza' },
] as const

export const ASSISTIVE_DEVICE_OPTIONS = [
  { value: 'none', label: 'Nenhum' },
  { value: 'cane', label: 'Bengala' },
  { value: 'walker', label: 'Andador' },
  { value: 'crutches', label: 'Muletas' },
  { value: 'wheelchair', label: 'Cadeira de rodas' },
  { value: 'other', label: 'Outros' },
] as const

export const ASSISTANCE_LEVEL_OPTIONS = [
  { value: 'independent', label: 'Independente' },
  { value: 'supervision', label: 'Supervisão' },
  { value: 'min_assist', label: 'Assistência mínima' },
  { value: 'mod_assist', label: 'Assistência moderada' },
  { value: 'max_assist', label: 'Assistência máxima' },
  { value: 'dependent', label: 'Dependente' },
] as const

export const COUGH_OPTIONS = [
  { value: 'effective', label: 'Eficaz' },
  { value: 'ineffective', label: 'Ineficaz' },
] as const

export const TUG_HELP =
  'O paciente inicia sentado, levanta, caminha três metros, volta, retorna e senta. Registrar o tempo total em segundos.'

export function optionLabel(
  options: ReadonlyArray<{ value: string; label: string }>,
  value: string
): string {
  return options.find((option) => option.value === value)?.label ?? value
}
