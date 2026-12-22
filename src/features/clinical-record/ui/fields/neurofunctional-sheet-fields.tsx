import type { ReactNode } from 'react'
import type {
  MrcFinding,
  NeurofunctionalSheetData,
  SidePair,
} from '@/entities/clinical-record/model/assessment-schema'
import { glasgowTotal } from '@/entities/clinical-record/model/glasgow'
import {
  ASHWORTH_HELP,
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
  SENSORY_ALTERED_OPTIONS,
  SENSORY_LEVEL_OPTIONS,
  SUPERFICIAL_REFLEXES,
  TUG_HELP,
} from '@/entities/clinical-record/model/neurofunctional-options'
import { emptyNeurofunctionalSheetData } from '@/entities/clinical-record/model/assessment-sheets'
import { pt } from '@/shared/config/i18n/pt'
import { Input, Label, Textarea } from '@/shared/ui/input'
import { BilateralReflexRow } from './bilateral-reflex-row'
import { ChoicePills, YesNoPills } from './choice-pills'
import { FieldHelp } from './field-help'
import { MrcBilateralField } from './mrc-bilateral-field'

interface NeurofunctionalSheetFieldsProps {
  blockId: 'neurological' | 'respiratory'
  value: NeurofunctionalSheetData | undefined
  onChange: (next: NeurofunctionalSheetData) => void
  mrc: MrcFinding
  onMrcChange: (next: MrcFinding) => void
}

function sheetOf(value: NeurofunctionalSheetData | undefined): NeurofunctionalSheetData {
  return value ?? emptyNeurofunctionalSheetData()
}

function LegacyNote({ text }: { text: string }) {
  if (!text.trim()) return null
  return (
    <p className="rounded-[0.625rem] bg-[var(--color-muted)]/40 px-3 py-2 text-sm text-[var(--color-muted-foreground)]">
      {pt.clinicalRecord.previousSheetNotes}: {text}
    </p>
  )
}

function SheetGroup({
  title,
  action,
  children,
}: {
  title: string
  action?: ReactNode
  children: ReactNode
}) {
  return (
    <section className="assessment-subgroup space-y-3 border-t border-[var(--color-border)] pt-5 first:border-t-0 first:pt-0">
      <div className="flex items-center gap-2">
        <h4 className="text-sm font-medium text-[var(--color-foreground)]">{title}</h4>
        {action}
      </div>
      {children}
    </section>
  )
}

function NotesField({
  label,
  value,
  onChange,
}: {
  label: string
  value: string
  onChange: (value: string) => void
}) {
  return (
    <div className="space-y-1.5">
      <Label>{label}</Label>
      <Textarea rows={2} value={value} onChange={(event) => onChange(event.target.value)} />
    </div>
  )
}

function SideChoice({
  label,
  value,
  onChange,
}: {
  label: string
  value: SidePair
  onChange: (next: SidePair) => void
}) {
  return (
    <div className="grid gap-3 sm:grid-cols-2">
      <ChoicePills
        label={`${label}, ${pt.clinicalRecord.sideRight}`}
        value={value.right}
        options={COORDINATION_TEST_OPTIONS}
        onChange={(right) => onChange({ ...value, right })}
      />
      <ChoicePills
        label={`${label}, ${pt.clinicalRecord.sideLeft}`}
        value={value.left}
        options={COORDINATION_TEST_OPTIONS}
        onChange={(left) => onChange({ ...value, left })}
      />
    </div>
  )
}

export function NeurofunctionalSheetFields({
  blockId,
  value,
  onChange,
  mrc,
  onMrcChange,
}: NeurofunctionalSheetFieldsProps) {
  const sheet = sheetOf(value)
  const n = sheet.neurological
  const total = glasgowTotal(n.consciousness)

  const patch = (next: NeurofunctionalSheetData) => onChange(next)

  if (blockId === 'respiratory') {
    const indicated = sheet.respiratory.indicated
    return (
      <div className="space-y-4">
        <YesNoPills
          label={pt.clinicalRecord.respiratoryIndicated}
          value={indicated}
          onChange={(next) =>
            patch({ ...sheet, respiratory: { ...sheet.respiratory, indicated: next } })
          }
        />
        {indicated === true ? (
          <div className="space-y-4">
            <NotesField
              label={pt.clinicalRecord.respiratoryPattern}
              value={sheet.respiratory.pattern}
              onChange={(pattern) =>
                patch({ ...sheet, respiratory: { ...sheet.respiratory, pattern } })
              }
            />
            <NotesField
              label={pt.clinicalRecord.chestExpansion}
              value={sheet.respiratory.chestExpansion}
              onChange={(chestExpansion) =>
                patch({ ...sheet, respiratory: { ...sheet.respiratory, chestExpansion } })
              }
            />
            <ChoicePills
              label={pt.clinicalRecord.cough}
              value={sheet.respiratory.cough}
              options={COUGH_OPTIONS}
              onChange={(cough) => patch({ ...sheet, respiratory: { ...sheet.respiratory, cough } })}
            />
            <ChoicePills
              label={pt.clinicalRecord.sputum}
              value={sheet.respiratory.sputum}
              options={[
                { value: 'yes', label: 'Sim' },
                { value: 'no', label: 'Não' },
              ]}
              onChange={(sputum) => patch({ ...sheet, respiratory: { ...sheet.respiratory, sputum } })}
            />
            <NotesField
              label={pt.clinicalRecord.notes}
              value={sheet.respiratory.notes}
              onChange={(notes) => patch({ ...sheet, respiratory: { ...sheet.respiratory, notes } })}
            />
          </div>
        ) : null}
      </div>
    )
  }

  return (
    <div className="space-y-5">
      <SheetGroup title={pt.clinicalRecord.glasgowTitle}>
        <LegacyNote text={n.consciousness.legacyNotes} />
        <ChoicePills
          label={pt.clinicalRecord.glasgowEye}
          value={n.consciousness.eye}
          options={GLASGOW_EYE_OPTIONS}
          onChange={(eye) =>
            patch({
              ...sheet,
              neurological: { ...n, consciousness: { ...n.consciousness, eye } },
            })
          }
        />
        <ChoicePills
          label={pt.clinicalRecord.glasgowVerbal}
          value={n.consciousness.verbal}
          options={GLASGOW_VERBAL_OPTIONS}
          onChange={(verbal) =>
            patch({
              ...sheet,
              neurological: { ...n, consciousness: { ...n.consciousness, verbal } },
            })
          }
        />
        <ChoicePills
          label={pt.clinicalRecord.glasgowMotor}
          value={n.consciousness.motor}
          options={GLASGOW_MOTOR_OPTIONS}
          onChange={(motor) =>
            patch({
              ...sheet,
              neurological: { ...n, consciousness: { ...n.consciousness, motor } },
            })
          }
        />
        <div
          className="flex items-end justify-between gap-3 rounded-[0.625rem] border border-[var(--color-border)] bg-[var(--color-card)] px-3 py-3"
          aria-live="polite"
        >
          <span className="text-sm text-[var(--color-muted-foreground)]">{pt.clinicalRecord.glasgowTotal}</span>
          {total == null ? (
            <span className="text-sm text-[var(--color-muted-foreground)]">{pt.clinicalRecord.glasgowTotalPending}</span>
          ) : (
            <span className="font-display text-2xl font-medium tabular-nums tracking-tight text-[var(--color-foreground)]">
              {total}
            </span>
          )}
        </div>
      </SheetGroup>

      <SheetGroup title="Avaliação Motora">
        <LegacyNote text={n.motor.legacyNotes} />
        <ChoicePills
          label={pt.clinicalRecord.motorTone}
          value={n.motor.tone}
          options={MUSCLE_TONE_OPTIONS}
          onChange={(tone) =>
            patch({ ...sheet, neurological: { ...n, motor: { ...n.motor, tone } } })
          }
        />
        <ChoicePills
          label={pt.clinicalRecord.ashworth}
          value={n.motor.ashworth}
          options={ASHWORTH_OPTIONS}
          onChange={(ashworth) =>
            patch({ ...sheet, neurological: { ...n, motor: { ...n.motor, ashworth } } })
          }
          help={
            <FieldHelp label={pt.clinicalRecord.ashworthHelpAria}>
              <ul className="space-y-1">
                {ASHWORTH_HELP.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            </FieldHelp>
          }
        />
        <div className="space-y-2">
          <p className="text-sm font-medium">{pt.clinicalRecord.muscleStrength}</p>
          <MrcBilateralField value={mrc} onChange={onMrcChange} />
        </div>
        <NotesField
          label={pt.clinicalRecord.otherCompartments}
          value={n.motor.otherCompartments}
          onChange={(otherCompartments) =>
            patch({ ...sheet, neurological: { ...n, motor: { ...n.motor, otherCompartments } } })
          }
        />
      </SheetGroup>

      <SheetGroup title="ADM">
        <LegacyNote text={n.rom.legacyNotes} />
        <NotesField
          label={pt.clinicalRecord.romFindings}
          value={n.rom.findings}
          onChange={(findings) =>
            patch({ ...sheet, neurological: { ...n, rom: { ...n.rom, findings } } })
          }
        />
        <YesNoPills
          label={pt.clinicalRecord.contractures}
          value={n.rom.contractures}
          onChange={(contractures) =>
            patch({
              ...sheet,
              neurological: {
                ...n,
                rom: {
                  ...n.rom,
                  contractures,
                  observations: contractures === true ? n.rom.observations : '',
                },
              },
            })
          }
        />
        {n.rom.contractures === true ? (
          <NotesField
            label={pt.clinicalRecord.notes}
            value={n.rom.observations}
            onChange={(observations) =>
              patch({ ...sheet, neurological: { ...n, rom: { ...n.rom, observations } } })
            }
          />
        ) : null}
      </SheetGroup>

      <SheetGroup title="Avaliação Sensitiva">
        <LegacyNote text={n.sensory.legacyNotes} />
        <ChoicePills
          label={pt.clinicalRecord.sensorySuperficial}
          value={n.sensory.superficial}
          options={SENSORY_LEVEL_OPTIONS}
          onChange={(superficial) =>
            patch({ ...sheet, neurological: { ...n, sensory: { ...n.sensory, superficial } } })
          }
        />
        <ChoicePills
          label={pt.clinicalRecord.sensoryDeep}
          value={n.sensory.deep}
          options={SENSORY_LEVEL_OPTIONS}
          onChange={(deep) =>
            patch({ ...sheet, neurological: { ...n, sensory: { ...n.sensory, deep } } })
          }
        />
        <ChoicePills
          label={pt.clinicalRecord.sensoryNociceptive}
          value={n.sensory.nociceptive}
          options={SENSORY_ALTERED_OPTIONS}
          onChange={(nociceptive) =>
            patch({
              ...sheet,
              neurological: {
                ...n,
                sensory: {
                  ...n.sensory,
                  nociceptive,
                  nociceptiveNotes: nociceptive === 'altered' ? n.sensory.nociceptiveNotes : '',
                },
              },
            })
          }
        />
        {n.sensory.nociceptive === 'altered' ? (
          <NotesField
            label={pt.clinicalRecord.notes}
            value={n.sensory.nociceptiveNotes}
            onChange={(nociceptiveNotes) =>
              patch({ ...sheet, neurological: { ...n, sensory: { ...n.sensory, nociceptiveNotes } } })
            }
          />
        ) : null}
        <ChoicePills
          label={pt.clinicalRecord.proprioception}
          value={n.sensory.proprioception}
          options={SENSORY_ALTERED_OPTIONS}
          onChange={(proprioception) =>
            patch({
              ...sheet,
              neurological: {
                ...n,
                sensory: {
                  ...n.sensory,
                  proprioception,
                  proprioceptionNotes:
                    proprioception === 'altered' ? n.sensory.proprioceptionNotes : '',
                },
              },
            })
          }
        />
        {n.sensory.proprioception === 'altered' ? (
          <NotesField
            label={pt.clinicalRecord.notes}
            value={n.sensory.proprioceptionNotes}
            onChange={(proprioceptionNotes) =>
              patch({
                ...sheet,
                neurological: { ...n, sensory: { ...n.sensory, proprioceptionNotes } },
              })
            }
          />
        ) : null}
      </SheetGroup>

      <SheetGroup
        title={pt.clinicalRecord.deepReflexes}
        action={
          <FieldHelp label={pt.clinicalRecord.deepReflexesHelpAria}>
            <ul className="space-y-1">
              {DEEP_REFLEXES.map((reflex) => (
                <li key={reflex.id}>
                  {reflex.label}: {reflex.roots}. {reflex.response}.
                </li>
              ))}
            </ul>
          </FieldHelp>
        }
      >
        <LegacyNote text={n.reflexes.legacyNotes} />
        {DEEP_REFLEXES.map((reflex) => (
          <BilateralReflexRow
            key={reflex.id}
            label={reflex.label}
            value={n.reflexes.deep[reflex.id]}
            onChange={(pair) =>
              patch({
                ...sheet,
                neurological: {
                  ...n,
                  reflexes: {
                    ...n.reflexes,
                    deep: { ...n.reflexes.deep, [reflex.id]: pair },
                  },
                },
              })
            }
          />
        ))}
        <p className="pt-1 text-sm font-medium">{pt.clinicalRecord.superficialCutaneousReflexes}</p>
        {SUPERFICIAL_REFLEXES.map((reflex) => (
          <BilateralReflexRow
            key={reflex.id}
            label={reflex.label}
            value={n.reflexes.superficial[reflex.id]}
            onChange={(pair) =>
              patch({
                ...sheet,
                neurological: {
                  ...n,
                  reflexes: {
                    ...n.reflexes,
                    superficial: { ...n.reflexes.superficial, [reflex.id]: pair },
                  },
                },
              })
            }
          />
        ))}
        <ChoicePills
          label={pt.clinicalRecord.babinski}
          value={n.reflexes.babinski}
          options={BABINSKI_OPTIONS}
          onChange={(babinski) =>
            patch({ ...sheet, neurological: { ...n, reflexes: { ...n.reflexes, babinski } } })
          }
        />
        <ChoicePills
          label={pt.clinicalRecord.clonus}
          value={n.reflexes.clonus}
          options={PRESENT_ABSENT_OPTIONS}
          onChange={(clonus) =>
            patch({
              ...sheet,
              neurological: {
                ...n,
                reflexes: {
                  ...n.reflexes,
                  clonus,
                  clonusNotes: clonus === 'present' ? n.reflexes.clonusNotes : '',
                },
              },
            })
          }
        />
        {n.reflexes.clonus === 'present' ? (
          <NotesField
            label={pt.clinicalRecord.notes}
            value={n.reflexes.clonusNotes}
            onChange={(clonusNotes) =>
              patch({
                ...sheet,
                neurological: { ...n, reflexes: { ...n.reflexes, clonusNotes } },
              })
            }
          />
        ) : null}
      </SheetGroup>

      <SheetGroup title="Equilíbrio e Coordenação">
        <LegacyNote text={n.balanceCoordination.legacyNotes} />
        {(
          [
            ['staticBalance', pt.clinicalRecord.balanceStatic],
            ['dynamicBalance', pt.clinicalRecord.balanceDynamic],
            ['coordination', pt.clinicalRecord.motorCoordination],
          ] as const
        ).map(([key, label]) => {
          const item = n.balanceCoordination[key]
          return (
            <div key={key} className="space-y-2">
              <ChoicePills
                label={label}
                value={item.status}
                options={PRESERVED_ALTERED_OPTIONS}
                onChange={(status) =>
                  patch({
                    ...sheet,
                    neurological: {
                      ...n,
                      balanceCoordination: {
                        ...n.balanceCoordination,
                        [key]: { status, notes: status === 'altered' ? item.notes : '' },
                      },
                    },
                  })
                }
              />
              {item.status === 'altered' ? (
                <NotesField
                  label={pt.clinicalRecord.notes}
                  value={item.notes}
                  onChange={(notes) =>
                    patch({
                      ...sheet,
                      neurological: {
                        ...n,
                        balanceCoordination: {
                          ...n.balanceCoordination,
                          [key]: { ...item, notes },
                        },
                      },
                    })
                  }
                />
              ) : null}
            </div>
          )
        })}
        <SideChoice
          label={pt.clinicalRecord.fingerNoseTest}
          value={{
            left: n.balanceCoordination.fingerNose.left,
            right: n.balanceCoordination.fingerNose.right,
          }}
          onChange={(pair) =>
            patch({
              ...sheet,
              neurological: {
                ...n,
                balanceCoordination: {
                  ...n.balanceCoordination,
                  fingerNose: { ...n.balanceCoordination.fingerNose, ...pair },
                },
              },
            })
          }
        />
        <NotesField
          label={`${pt.clinicalRecord.fingerNoseTest}, ${pt.clinicalRecord.notes}`}
          value={n.balanceCoordination.fingerNose.notes}
          onChange={(notes) =>
            patch({
              ...sheet,
              neurological: {
                ...n,
                balanceCoordination: {
                  ...n.balanceCoordination,
                  fingerNose: { ...n.balanceCoordination.fingerNose, notes },
                },
              },
            })
          }
        />
        <SideChoice
          label={pt.clinicalRecord.heelShinTest}
          value={{
            left: n.balanceCoordination.heelShin.left,
            right: n.balanceCoordination.heelShin.right,
          }}
          onChange={(pair) =>
            patch({
              ...sheet,
              neurological: {
                ...n,
                balanceCoordination: {
                  ...n.balanceCoordination,
                  heelShin: { ...n.balanceCoordination.heelShin, ...pair },
                },
              },
            })
          }
        />
        <NotesField
          label={`${pt.clinicalRecord.heelShinTest}, ${pt.clinicalRecord.notes}`}
          value={n.balanceCoordination.heelShin.notes}
          onChange={(notes) =>
            patch({
              ...sheet,
              neurological: {
                ...n,
                balanceCoordination: {
                  ...n.balanceCoordination,
                  heelShin: { ...n.balanceCoordination.heelShin, notes },
                },
              },
            })
          }
        />
      </SheetGroup>

      <SheetGroup title="Avaliação Funcional">
        <LegacyNote text={n.functional.legacyNotes} />
        {(
          [
            ['cervicalControl', pt.clinicalRecord.cervicalControl],
            ['trunkControl', pt.clinicalRecord.trunkControl],
          ] as const
        ).map(([key, label]) => (
          <div key={key} className="space-y-2">
            <YesNoPills
              label={label}
              value={n.functional[key].yes}
              onChange={(yes) =>
                patch({
                  ...sheet,
                  neurological: {
                    ...n,
                    functional: { ...n.functional, [key]: { ...n.functional[key], yes } },
                  },
                })
              }
            />
            <NotesField
              label={pt.clinicalRecord.notes}
              value={n.functional[key].notes}
              onChange={(notes) =>
                patch({
                  ...sheet,
                  neurological: {
                    ...n,
                    functional: { ...n.functional, [key]: { ...n.functional[key], notes } },
                  },
                })
              }
            />
          </div>
        ))}
        {(
          [
            ['rolling', pt.clinicalRecord.rolling],
            ['sitToStandFromLying', pt.clinicalRecord.sitFromLying],
            ['sitting', pt.clinicalRecord.sitting],
            ['standing', pt.clinicalRecord.standing],
            ['transfers', pt.clinicalRecord.transfers],
            ['gait', pt.clinicalRecord.gaitFunction],
          ] as const
        ).map(([key, label]) => (
          <div key={key} className="space-y-2">
            <ChoicePills
              label={label}
              value={n.functional[key].level}
              options={FUNCTIONAL_LEVEL_OPTIONS}
              onChange={(level) =>
                patch({
                  ...sheet,
                  neurological: {
                    ...n,
                    functional: { ...n.functional, [key]: { ...n.functional[key], level } },
                  },
                })
              }
            />
            <NotesField
              label={pt.clinicalRecord.notes}
              value={n.functional[key].notes}
              onChange={(notes) =>
                patch({
                  ...sheet,
                  neurological: {
                    ...n,
                    functional: { ...n.functional, [key]: { ...n.functional[key], notes } },
                  },
                })
              }
            />
          </div>
        ))}
        <ChoicePills
          label={pt.clinicalRecord.assistiveDevice}
          value={n.functional.assistiveDevice}
          options={ASSISTIVE_DEVICE_OPTIONS}
          onChange={(assistiveDevice) =>
            patch({
              ...sheet,
              neurological: {
                ...n,
                functional: {
                  ...n.functional,
                  assistiveDevice,
                  assistiveDeviceOther:
                    assistiveDevice === 'other' ? n.functional.assistiveDeviceOther : '',
                },
              },
            })
          }
        />
        {n.functional.assistiveDevice === 'other' ? (
          <div className="space-y-1.5">
            <Label htmlFor="assistiveDeviceOther">{pt.clinicalRecord.assistiveDeviceOther}</Label>
            <Input
              id="assistiveDeviceOther"
              value={n.functional.assistiveDeviceOther}
              onChange={(event) =>
                patch({
                  ...sheet,
                  neurological: {
                    ...n,
                    functional: { ...n.functional, assistiveDeviceOther: event.target.value },
                  },
                })
              }
            />
          </div>
        ) : null}
        <ChoicePills
          label={pt.clinicalRecord.assistanceLevel}
          value={n.functional.assistanceLevel}
          options={ASSISTANCE_LEVEL_OPTIONS}
          onChange={(assistanceLevel) =>
            patch({
              ...sheet,
              neurological: { ...n, functional: { ...n.functional, assistanceLevel } },
            })
          }
        />
      </SheetGroup>

      <SheetGroup title="Avaliação da Marcha">
        <LegacyNote text={n.gait.legacyNotes} />
        {(
          [
            ['pattern', pt.clinicalRecord.gaitPattern],
            ['speed', pt.clinicalRecord.gaitSpeed],
            ['stepLength', pt.clinicalRecord.stepLength],
            ['symmetry', pt.clinicalRecord.gaitSymmetry],
            ['baseOfSupport', pt.clinicalRecord.baseOfSupport],
            ['stancePhase', pt.clinicalRecord.stancePhase],
            ['swingPhase', pt.clinicalRecord.swingPhase],
          ] as const
        ).map(([key, label]) => (
          <NotesField
            key={key}
            label={label}
            value={n.gait[key]}
            onChange={(next) =>
              patch({ ...sheet, neurological: { ...n, gait: { ...n.gait, [key]: next } } })
            }
          />
        ))}
        <div className="space-y-1.5">
          <div className="flex items-center gap-2">
            <Label htmlFor="tugResult">{pt.clinicalRecord.tugResult}</Label>
            <FieldHelp label={pt.clinicalRecord.tugHelpAria}>{TUG_HELP}</FieldHelp>
          </div>
          <Input
            id="tugResult"
            value={n.gait.tugResult}
            onChange={(event) =>
              patch({
                ...sheet,
                neurological: { ...n, gait: { ...n.gait, tugResult: event.target.value } },
              })
            }
          />
        </div>
        <NotesField
          label={pt.clinicalRecord.notes}
          value={n.gait.tugNotes}
          onChange={(tugNotes) =>
            patch({ ...sheet, neurological: { ...n, gait: { ...n.gait, tugNotes } } })
          }
        />
      </SheetGroup>
    </div>
  )
}
