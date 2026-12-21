import type {
  FunctionalLevelItem,
  GlasgowExam,
  NeuroBalanceExam,
  NeuroFunctionalExam,
  NeuroGaitExam,
  NeuroMotorExam,
  NeuroReflexExam,
  NeuroRomExam,
  NeuroSensoryExam,
  NeurofunctionalRespiratoryExam,
  NeurofunctionalSheetData,
  SidePair,
  SideTestNotes,
  StatusNotes,
  YesNotes,
} from './assessment-schema'
import { emptyNeurofunctionalSheetData } from './assessment-sheets'

function asRecord(value: unknown): Record<string, unknown> {
  return value && typeof value === 'object' && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : {}
}

function asString(value: unknown): string {
  return typeof value === 'string' ? value : ''
}

function asBool(value: unknown): boolean | null {
  return value === true || value === false ? value : null
}

function asSide(value: unknown, fallback: SidePair): SidePair {
  const raw = asRecord(value)
  return {
    left: asString(raw.left) || fallback.left,
    right: asString(raw.right) || fallback.right,
  }
}

function asStatusNotes(value: unknown, fallback: StatusNotes): StatusNotes {
  const raw = asRecord(value)
  return {
    status: asString(raw.status) || fallback.status,
    notes: asString(raw.notes) || fallback.notes,
  }
}

function asSideTest(value: unknown, fallback: SideTestNotes): SideTestNotes {
  const raw = asRecord(value)
  return {
    left: asString(raw.left) || fallback.left,
    right: asString(raw.right) || fallback.right,
    notes: asString(raw.notes) || fallback.notes,
  }
}

function asYesNotes(value: unknown, fallback: YesNotes): YesNotes {
  const raw = asRecord(value)
  return {
    yes: asBool(raw.yes) ?? fallback.yes,
    notes: asString(raw.notes) || fallback.notes,
  }
}

function asLevelItem(value: unknown, fallback: FunctionalLevelItem): FunctionalLevelItem {
  const raw = asRecord(value)
  return {
    level: asString(raw.level) || fallback.level,
    notes: asString(raw.notes) || fallback.notes,
  }
}

function mergeConsciousness(raw: unknown, fallback: GlasgowExam): GlasgowExam {
  if (typeof raw === 'string') {
    return { ...fallback, legacyNotes: raw }
  }
  const data = asRecord(raw)
  return {
    eye: asString(data.eye) || fallback.eye,
    verbal: asString(data.verbal) || fallback.verbal,
    motor: asString(data.motor) || fallback.motor,
    legacyNotes: asString(data.legacyNotes) || fallback.legacyNotes,
  }
}

function mergeMotor(raw: unknown, fallback: NeuroMotorExam): NeuroMotorExam {
  if (typeof raw === 'string') {
    return { ...fallback, legacyNotes: raw }
  }
  const data = asRecord(raw)
  return {
    tone: asString(data.tone) || fallback.tone,
    ashworth: asString(data.ashworth) || fallback.ashworth,
    otherCompartments: asString(data.otherCompartments) || fallback.otherCompartments,
    legacyNotes: asString(data.legacyNotes) || fallback.legacyNotes,
  }
}

function mergeRom(raw: unknown, fallback: NeuroRomExam): NeuroRomExam {
  if (typeof raw === 'string') {
    return { ...fallback, findings: raw, legacyNotes: raw }
  }
  const data = asRecord(raw)
  return {
    findings: asString(data.findings) || fallback.findings,
    contractures: asBool(data.contractures) ?? fallback.contractures,
    observations: asString(data.observations) || fallback.observations,
    legacyNotes: asString(data.legacyNotes) || fallback.legacyNotes,
  }
}

function mergeSensory(raw: unknown, fallback: NeuroSensoryExam): NeuroSensoryExam {
  if (typeof raw === 'string') {
    return { ...fallback, legacyNotes: raw }
  }
  const data = asRecord(raw)
  return {
    superficial: asString(data.superficial) || fallback.superficial,
    deep: asString(data.deep) || fallback.deep,
    nociceptive: asString(data.nociceptive) || fallback.nociceptive,
    nociceptiveNotes: asString(data.nociceptiveNotes) || fallback.nociceptiveNotes,
    proprioception: asString(data.proprioception) || fallback.proprioception,
    proprioceptionNotes: asString(data.proprioceptionNotes) || fallback.proprioceptionNotes,
    legacyNotes: asString(data.legacyNotes) || fallback.legacyNotes,
  }
}

function mergeReflexes(raw: unknown, fallback: NeuroReflexExam): NeuroReflexExam {
  if (typeof raw === 'string') {
    return { ...fallback, legacyNotes: raw }
  }
  const data = asRecord(raw)
  const deep = asRecord(data.deep)
  const superficial = asRecord(data.superficial)
  return {
    deep: {
      biceps: asSide(deep.biceps, fallback.deep.biceps),
      brachioradialis: asSide(deep.brachioradialis, fallback.deep.brachioradialis),
      triceps: asSide(deep.triceps, fallback.deep.triceps),
      patellar: asSide(deep.patellar, fallback.deep.patellar),
      achilles: asSide(deep.achilles, fallback.deep.achilles),
    },
    superficial: {
      abdominalUpper: asSide(superficial.abdominalUpper, fallback.superficial.abdominalUpper),
      abdominalLower: asSide(superficial.abdominalLower, fallback.superficial.abdominalLower),
      cremasteric: asSide(superficial.cremasteric, fallback.superficial.cremasteric),
      plantar: asSide(superficial.plantar, fallback.superficial.plantar),
      anal: asSide(superficial.anal, fallback.superficial.anal),
    },
    babinski: asString(data.babinski) || fallback.babinski,
    clonus: asString(data.clonus) || fallback.clonus,
    clonusNotes: asString(data.clonusNotes) || fallback.clonusNotes,
    legacyNotes: asString(data.legacyNotes) || fallback.legacyNotes,
  }
}

function mergeBalance(raw: unknown, fallback: NeuroBalanceExam): NeuroBalanceExam {
  if (typeof raw === 'string') {
    return { ...fallback, legacyNotes: raw }
  }
  const data = asRecord(raw)
  return {
    staticBalance: asStatusNotes(data.staticBalance, fallback.staticBalance),
    dynamicBalance: asStatusNotes(data.dynamicBalance, fallback.dynamicBalance),
    coordination: asStatusNotes(data.coordination, fallback.coordination),
    fingerNose: asSideTest(data.fingerNose, fallback.fingerNose),
    heelShin: asSideTest(data.heelShin, fallback.heelShin),
    legacyNotes: asString(data.legacyNotes) || fallback.legacyNotes,
  }
}

function mergeFunctional(raw: unknown, fallback: NeuroFunctionalExam): NeuroFunctionalExam {
  if (typeof raw === 'string') {
    return { ...fallback, legacyNotes: raw }
  }
  const data = asRecord(raw)
  return {
    cervicalControl: asYesNotes(data.cervicalControl, fallback.cervicalControl),
    trunkControl: asYesNotes(data.trunkControl, fallback.trunkControl),
    rolling: asLevelItem(data.rolling, fallback.rolling),
    sitToStandFromLying: asLevelItem(data.sitToStandFromLying, fallback.sitToStandFromLying),
    sitting: asLevelItem(data.sitting, fallback.sitting),
    standing: asLevelItem(data.standing, fallback.standing),
    transfers: asLevelItem(data.transfers, fallback.transfers),
    gait: asLevelItem(data.gait, fallback.gait),
    assistiveDevice: asString(data.assistiveDevice) || fallback.assistiveDevice,
    assistiveDeviceOther: asString(data.assistiveDeviceOther) || fallback.assistiveDeviceOther,
    assistanceLevel: asString(data.assistanceLevel) || fallback.assistanceLevel,
    legacyNotes: asString(data.legacyNotes) || fallback.legacyNotes,
  }
}

function mergeGait(raw: unknown, fallback: NeuroGaitExam): NeuroGaitExam {
  if (typeof raw === 'string') {
    return { ...fallback, pattern: raw, legacyNotes: raw }
  }
  const data = asRecord(raw)
  return {
    pattern: asString(data.pattern) || fallback.pattern,
    speed: asString(data.speed) || fallback.speed,
    stepLength: asString(data.stepLength) || fallback.stepLength,
    symmetry: asString(data.symmetry) || fallback.symmetry,
    baseOfSupport: asString(data.baseOfSupport) || fallback.baseOfSupport,
    stancePhase: asString(data.stancePhase) || fallback.stancePhase,
    swingPhase: asString(data.swingPhase) || fallback.swingPhase,
    tugResult: asString(data.tugResult) || fallback.tugResult,
    tugNotes: asString(data.tugNotes) || fallback.tugNotes,
    legacyNotes: asString(data.legacyNotes) || fallback.legacyNotes,
  }
}

function mergeRespiratory(raw: unknown, fallback: NeurofunctionalRespiratoryExam): NeurofunctionalRespiratoryExam {
  const data = asRecord(raw)
  const indicated =
    asBool(data.indicated) ??
    (asString(data.pattern) ||
    asString(data.chestExpansion) ||
    asString(data.cough) ||
    asString(data.sputum) ||
    asString(data.notes)
      ? true
      : fallback.indicated)
  return {
    indicated,
    pattern: asString(data.pattern) || fallback.pattern,
    chestExpansion: asString(data.chestExpansion) || fallback.chestExpansion,
    cough: asString(data.cough) || fallback.cough,
    sputum: asString(data.sputum) || fallback.sputum,
    notes: asString(data.notes) || fallback.notes,
  }
}

export function normalizeNeurofunctionalSheet(raw: unknown): NeurofunctionalSheetData {
  const empty = emptyNeurofunctionalSheetData()
  const data = asRecord(raw)
  const neurological = asRecord(data.neurological)
  return {
    neurological: {
      consciousness: mergeConsciousness(neurological.consciousness, empty.neurological.consciousness),
      motor: mergeMotor(neurological.motor, empty.neurological.motor),
      rom: mergeRom(neurological.rom, empty.neurological.rom),
      sensory: mergeSensory(neurological.sensory, empty.neurological.sensory),
      reflexes: mergeReflexes(neurological.reflexes, empty.neurological.reflexes),
      balanceCoordination: mergeBalance(
        neurological.balanceCoordination,
        empty.neurological.balanceCoordination
      ),
      functional: mergeFunctional(neurological.functional, empty.neurological.functional),
      gait: mergeGait(neurological.gait, empty.neurological.gait),
    },
    respiratory: mergeRespiratory(data.respiratory, empty.respiratory),
  }
}
