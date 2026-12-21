/**
 * Short outpatient catalogs for Brazilian physiotherapy.
 * Findings and body regions only — not treatment protocols.
 * Free-text "Outro" is added in the checklist UI.
 */

export const AUSCULTA_OPTIONS = [
  'Murmúrio vesicular presente',
  'Murmúrio vesicular diminuído',
  'Roncos',
  'Sibilos',
  'Estertores',
  'Crepitações',
  'Bulhas rítmicas',
  'Sopro',
]

/** MRC muscle strength grades (Medical Research Council, 0–5). */
export const MRC_GRADES = [0, 1, 2, 3, 4, 5] as const

export type MrcGrade = (typeof MRC_GRADES)[number]

/** Fixed MRC sum-score movements (6 × max 5 = 30 per side). */
export const MRC_MOVEMENTS = [
  { id: 'shoulder_abduction', label: 'Abdução do ombro' },
  { id: 'elbow_flexion', label: 'Flexão do cotovelo' },
  { id: 'wrist_extension', label: 'Extensão do punho' },
  { id: 'hip_flexion', label: 'Flexão do quadril' },
  { id: 'knee_extension', label: 'Extensão do joelho' },
  { id: 'ankle_dorsiflexion', label: 'Dorsiflexão do tornozelo' },
] as const

export type MrcMovementId = (typeof MRC_MOVEMENTS)[number]['id']

export const MRC_MAX_SIDE_SCORE = MRC_MOVEMENTS.length * 5

export const MRC_GRADE_MEANINGS: Array<{ grade: MrcGrade; meaning: string }> = [
  { grade: 0, meaning: 'Nenhuma contração muscular visível ou palpável.' },
  { grade: 1, meaning: 'Contração visível ou palpável, mas sem produzir movimento articular.' },
  { grade: 2, meaning: 'Movimento em amplitude completa com a gravidade eliminada (por exemplo, no plano horizontal).' },
  { grade: 3, meaning: 'Movimento em amplitude completa contra a gravidade, sem resistência adicional.' },
  { grade: 4, meaning: 'Movimento contra a gravidade e contra alguma resistência, porém com força reduzida.' },
  { grade: 5, meaning: 'Força normal esperada contra resistência total (considerando idade, constituição e comparação bilateral).' },
]

export const GONIOMETRY_JOINTS = [
  'Cervical',
  'Ombro',
  'Cotovelo',
  'Punho',
  'Coluna toracolombar',
  'Quadril',
  'Joelho',
  'Tornozelo',
]

export const POSTURAL_CHANGE_OPTIONS = [
  'Anteriorização de cabeça',
  'Protração de ombros',
  'Hipercifose',
  'Hiperlordose lombar',
  'Escoliose',
  'Inclinação pélvica',
  'Geno valgo',
  'Geno varo',
  'Pé plano',
  'Pé cavo',
]

export const GAIT_CHANGE_OPTIONS = [
  'Claudicação',
  'Passada curta',
  'Base alargada',
  'Trendelenburg',
  'Pé caído',
  'Circundução',
  'Apoio em calcâneo',
  'Apoio em antepé',
]

export const SUPERFICIAL_REFLEX_OPTIONS = [
  'Abdominal',
  'Cremastérico',
  'Plantar em flexão',
  'Plantar em extensão',
]

export const DEEP_REFLEX_OPTIONS = [
  'Bicipital',
  'Tricipital',
  'Estilorradial',
  'Patelar',
  'Aquileu',
]

export const STATIC_BALANCE_OPTIONS = [
  'Romberg',
  'Pés juntos',
  'Semitandem',
  'Apoio unipodal',
]

export const DYNAMIC_BALANCE_OPTIONS = [
  'Marcha habitual',
  'Marcha tandem',
  'Timed up and go',
  'Alcance funcional',
]

export const SPECIAL_TEST_OPTIONS = [
  'Lasègue',
  'Thomas',
  'Patrick (FABER)',
  'Neer',
  'Hawkins',
  'Phalen',
  'Tinel',
  'Gaveta anterior',
  'McMurray',
]

export const STRENGTH_LOSS_MUSCLE_GROUPS = [
  'Cervical',
  'Ombro',
  'Cotovelo',
  'Punho',
  'Tronco',
  'Quadril',
  'Joelho',
  'Tornozelo',
]

export const MOBILITY_LOSS_SEGMENTS = [
  'Cervical',
  'Ombro',
  'Cotovelo',
  'Punho',
  'Toracolombar',
  'Quadril',
  'Joelho',
  'Tornozelo',
]

export const SHORTENING_DEFORMITY_OPTIONS = [
  'Isquiotibiais',
  'Iliopsoas',
  'Reto femoral',
  'Tríceps sural',
  'Peitoral',
  'Trapézio superior',
  'Piriforme',
]

export const EVOLUTION_PERFORMED_OPTIONS = [
  'Cinesioterapia',
  'Mobilização articular',
  'Alongamento',
  'Fortalecimento',
  'Treino de marcha',
  'Treino de equilíbrio',
  'Exercícios respiratórios',
]

export const EVOLUTION_EXERCISE_OPTIONS = [
  'Ativo livre',
  'Ativo assistido',
  'Resistido',
  'Alongamento',
  'Funcional',
]

export const EVOLUTION_TRAINING_OPTIONS = [
  'Marcha',
  'Escadas',
  'Transferências',
  'Equilíbrio',
  'AVD',
]

export const EVOLUTION_STRENGTHENING_OPTIONS = [
  'Membros superiores',
  'Core',
  'Membros inferiores',
  'Respiratório',
]

export const EVOLUTION_CHANGES_OPTIONS = [
  'Dor',
  'Amplitude',
  'Força',
  'Marcha',
  'Equilíbrio',
]

export const EVOLUTION_CONDUCT_OPTIONS = [
  'Manter conduta',
  'Progredir carga',
  'Reavaliar',
  'Orientação domiciliar',
]
