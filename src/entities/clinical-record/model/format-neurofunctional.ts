import type { NeurofunctionalSheetData, SidePair } from './assessment-schema'
import { glasgowTotal } from './glasgow'
import {
  ASHWORTH_OPTIONS,
  ASSISTANCE_LEVEL_OPTIONS,
  ASSISTIVE_DEVICE_OPTIONS,
  BABINSKI_OPTIONS,
  COORDINATION_TEST_OPTIONS,
  COUGH_OPTIONS,
  DEEP_REFLEXES,
  FUNCTIONAL_LEVEL_OPTIONS,
  GLASGOW_EYE_OPTIONS,
  GLASGOW_MOTOR_OPTIONS,
  GLASGOW_VERBAL_OPTIONS,
  MUSCLE_TONE_OPTIONS,
  PRESERVED_ALTERED_OPTIONS,
  PRESENT_ABSENT_OPTIONS,
  REFLEX_GRADE_OPTIONS,
  SENSORY_ALTERED_OPTIONS,
  SENSORY_LEVEL_OPTIONS,
  SUPERFICIAL_REFLEXES,
  optionLabel,
} from './neurofunctional-options'

function line(label: string, value: string | null | undefined): string | null {
  const text = value?.trim()
  return text ? `${label}: ${text}` : null
}

function yesNo(value: boolean | null): string {
  if (value === true) return 'Sim'
  if (value === false) return 'Não'
  return ''
}

function sides(label: string, pair: SidePair): string | null {
  const right = optionLabel(REFLEX_GRADE_OPTIONS, pair.right)
  const left = optionLabel(REFLEX_GRADE_OPTIONS, pair.left)
  if (!pair.right && !pair.left) return null
  return `${label}: Direito ${pair.right ? right : 'não informado'}, Esquerdo ${pair.left ? left : 'não informado'}`
}

export function formatNeurofunctionalSummary(sheet: NeurofunctionalSheetData): string[] {
  const lines: string[] = []
  const n = sheet.neurological
  const total = glasgowTotal(n.consciousness)
  if (n.consciousness.eye) {
    lines.push(`Abertura ocular: ${optionLabel(GLASGOW_EYE_OPTIONS, n.consciousness.eye)}`)
  }
  if (n.consciousness.verbal) {
    lines.push(`Resposta verbal: ${optionLabel(GLASGOW_VERBAL_OPTIONS, n.consciousness.verbal)}`)
  }
  if (n.consciousness.motor) {
    lines.push(`Resposta motora: ${optionLabel(GLASGOW_MOTOR_OPTIONS, n.consciousness.motor)}`)
  }
  if (total != null) lines.push(`Total de Glasgow: ${total}`)
  if (n.consciousness.legacyNotes.trim()) lines.push(`Consciência, registro anterior: ${n.consciousness.legacyNotes.trim()}`)

  if (n.motor.tone) lines.push(`Tônus muscular: ${optionLabel(MUSCLE_TONE_OPTIONS, n.motor.tone)}`)
  if (n.motor.ashworth) lines.push(`Ashworth: ${optionLabel(ASHWORTH_OPTIONS, n.motor.ashworth)}`)
  const other = line('Força de outros compartimentos', n.motor.otherCompartments)
  if (other) lines.push(other)
  if (n.motor.legacyNotes.trim()) lines.push(`Avaliação motora, registro anterior: ${n.motor.legacyNotes.trim()}`)

  const rom = line('ADM', n.rom.findings)
  if (rom) lines.push(rom)
  if (n.rom.contractures != null) {
    lines.push(`Contraturas ou deformidades: ${yesNo(n.rom.contractures)}`)
    if (n.rom.contractures && n.rom.observations.trim()) {
      lines.push(`Observações de contraturas: ${n.rom.observations.trim()}`)
    }
  }

  if (n.sensory.superficial) {
    lines.push(`Sensibilidade superficial: ${optionLabel(SENSORY_LEVEL_OPTIONS, n.sensory.superficial)}`)
  }
  if (n.sensory.deep) {
    lines.push(`Sensibilidade profunda: ${optionLabel(SENSORY_LEVEL_OPTIONS, n.sensory.deep)}`)
  }
  if (n.sensory.nociceptive) {
    lines.push(`Sensibilidade nociceptiva: ${optionLabel(SENSORY_ALTERED_OPTIONS, n.sensory.nociceptive)}`)
    if (n.sensory.nociceptive === 'altered' && n.sensory.nociceptiveNotes.trim()) {
      lines.push(`Observações nociceptivas: ${n.sensory.nociceptiveNotes.trim()}`)
    }
  }
  if (n.sensory.proprioception) {
    lines.push(`Propriocepção: ${optionLabel(SENSORY_ALTERED_OPTIONS, n.sensory.proprioception)}`)
    if (n.sensory.proprioception === 'altered' && n.sensory.proprioceptionNotes.trim()) {
      lines.push(`Observações de propriocepção: ${n.sensory.proprioceptionNotes.trim()}`)
    }
  }

  for (const reflex of DEEP_REFLEXES) {
    const item = sides(reflex.label, n.reflexes.deep[reflex.id])
    if (item) lines.push(item)
  }
  for (const reflex of SUPERFICIAL_REFLEXES) {
    const item = sides(reflex.label, n.reflexes.superficial[reflex.id])
    if (item) lines.push(item)
  }
  if (n.reflexes.babinski) {
    lines.push(`Babinski: ${optionLabel(BABINSKI_OPTIONS, n.reflexes.babinski)}`)
  }
  if (n.reflexes.clonus) {
    lines.push(`Clônus: ${optionLabel(PRESENT_ABSENT_OPTIONS, n.reflexes.clonus)}`)
    if (n.reflexes.clonus === 'present' && n.reflexes.clonusNotes.trim()) {
      lines.push(`Observações de clônus: ${n.reflexes.clonusNotes.trim()}`)
    }
  }

  const balancePairs: Array<[string, { status: string; notes: string }]> = [
    ['Equilíbrio estático', n.balanceCoordination.staticBalance],
    ['Equilíbrio dinâmico', n.balanceCoordination.dynamicBalance],
    ['Coordenação motora', n.balanceCoordination.coordination],
  ]
  for (const [label, item] of balancePairs) {
    if (!item.status) continue
    lines.push(`${label}: ${optionLabel(PRESERVED_ALTERED_OPTIONS, item.status)}`)
    if (item.status === 'altered' && item.notes.trim()) lines.push(`${label}, observações: ${item.notes.trim()}`)
  }
  if (n.balanceCoordination.fingerNose.left || n.balanceCoordination.fingerNose.right) {
    lines.push(
      `Index-Index: Direito ${optionLabel(COORDINATION_TEST_OPTIONS, n.balanceCoordination.fingerNose.right) || 'não informado'}, Esquerdo ${optionLabel(COORDINATION_TEST_OPTIONS, n.balanceCoordination.fingerNose.left) || 'não informado'}`
    )
  }
  if (n.balanceCoordination.fingerNose.notes.trim()) {
    lines.push(`Index-Index, observações: ${n.balanceCoordination.fingerNose.notes.trim()}`)
  }
  if (n.balanceCoordination.heelShin.left || n.balanceCoordination.heelShin.right) {
    lines.push(
      `Calcanhar-Joelho: Direito ${optionLabel(COORDINATION_TEST_OPTIONS, n.balanceCoordination.heelShin.right) || 'não informado'}, Esquerdo ${optionLabel(COORDINATION_TEST_OPTIONS, n.balanceCoordination.heelShin.left) || 'não informado'}`
    )
  }
  if (n.balanceCoordination.heelShin.notes.trim()) {
    lines.push(`Calcanhar-Joelho, observações: ${n.balanceCoordination.heelShin.notes.trim()}`)
  }

  if (n.functional.cervicalControl.yes != null) {
    lines.push(`Controle cervical: ${yesNo(n.functional.cervicalControl.yes)}`)
    if (n.functional.cervicalControl.notes.trim()) {
      lines.push(`Controle cervical, observações: ${n.functional.cervicalControl.notes.trim()}`)
    }
  }
  if (n.functional.trunkControl.yes != null) {
    lines.push(`Controle de tronco: ${yesNo(n.functional.trunkControl.yes)}`)
    if (n.functional.trunkControl.notes.trim()) {
      lines.push(`Controle de tronco, observações: ${n.functional.trunkControl.notes.trim()}`)
    }
  }
  const functionalItems: Array<[string, { level: string; notes: string }]> = [
    ['Rolar', n.functional.rolling],
    ['Passar de deitado para sentado', n.functional.sitToStandFromLying],
    ['Sedestação', n.functional.sitting],
    ['Ortostatismo', n.functional.standing],
    ['Transferências', n.functional.transfers],
    ['Marcha', n.functional.gait],
  ]
  for (const [label, item] of functionalItems) {
    if (!item.level && !item.notes.trim()) continue
    if (item.level) lines.push(`${label}: ${optionLabel(FUNCTIONAL_LEVEL_OPTIONS, item.level)}`)
    if (item.notes.trim()) lines.push(`${label}, observações: ${item.notes.trim()}`)
  }
  if (n.functional.assistiveDevice) {
    const device = optionLabel(ASSISTIVE_DEVICE_OPTIONS, n.functional.assistiveDevice)
    const extra =
      n.functional.assistiveDevice === 'other' && n.functional.assistiveDeviceOther.trim()
        ? `, ${n.functional.assistiveDeviceOther.trim()}`
        : ''
    lines.push(`Dispositivo auxiliar: ${device}${extra}`)
  }
  if (n.functional.assistanceLevel) {
    lines.push(`Nível de assistência: ${optionLabel(ASSISTANCE_LEVEL_OPTIONS, n.functional.assistanceLevel)}`)
  }

  const gaitFields: Array<[string, string]> = [
    ['Padrão de marcha', n.gait.pattern],
    ['Velocidade', n.gait.speed],
    ['Comprimento do passo', n.gait.stepLength],
    ['Simetria', n.gait.symmetry],
    ['Base de suporte', n.gait.baseOfSupport],
    ['Fase de apoio', n.gait.stancePhase],
    ['Fase de balanço', n.gait.swingPhase],
    ['TUG', n.gait.tugResult],
    ['TUG, observações', n.gait.tugNotes],
  ]
  for (const [label, value] of gaitFields) {
    const item = line(label, value)
    if (item) lines.push(item)
  }

  if (sheet.respiratory.indicated === false) {
    lines.push('Avaliação respiratória: não indicada')
  } else if (sheet.respiratory.indicated === true) {
    const respiratory: Array<[string, string]> = [
      ['Padrão respiratório', sheet.respiratory.pattern],
      ['Expansibilidade torácica', sheet.respiratory.chestExpansion],
      [
        'Tosse',
        sheet.respiratory.cough ? optionLabel(COUGH_OPTIONS, sheet.respiratory.cough) : '',
      ],
      ['Expectoração', yesNo(sheet.respiratory.sputum === 'yes' ? true : sheet.respiratory.sputum === 'no' ? false : null)],
      ['Observações respiratórias', sheet.respiratory.notes],
    ]
    for (const [label, value] of respiratory) {
      const item = line(label, value)
      if (item) lines.push(item)
    }
  }

  return lines
}
