import { useMemo } from 'react'
import { useForm, Controller } from 'react-hook-form'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { createClinicalRecord } from '@/entities/clinical-record/api/clinical-record-api'
import type { AssessmentStructuredData, CareLocation, PatientSex, PhysicalExamFindingKey } from '@/entities/clinical-record/model/assessment-schema'
import { emptyAssessmentData } from '@/entities/clinical-record/model/defaults'
import { normalizeAssessmentData, ageFromDateOfBirth } from '@/entities/clinical-record/model/normalize-assessment'
import {
  ASSESSMENT_SHEET_OPTIONS,
  getAssessmentSheet,
} from '@/entities/clinical-record/model/assessment-sheets'
import { queryKeys } from '@/shared/api/query-keys'
import { Button } from '@/shared/ui/button'
import { Input, Label, Textarea } from '@/shared/ui/input'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/shared/ui/select'
import { pt } from '@/shared/config/i18n/pt'
import { cn } from '@/shared/lib/utils'
import { isNativeUi } from '@/shared/native'
import { NATIVE_TOUCH } from '@/widgets/layout/mobile-physio/mobile-controls'
import {
  AUSCULTA_OPTIONS,
  GONIOMETRY_JOINTS,
  POSTURAL_CHANGE_OPTIONS,
  GAIT_CHANGE_OPTIONS,
  SUPERFICIAL_REFLEX_OPTIONS,
  DEEP_REFLEX_OPTIONS,
  STATIC_BALANCE_OPTIONS,
  DYNAMIC_BALANCE_OPTIONS,
  SPECIAL_TEST_OPTIONS,
} from '@/entities/clinical-record/model/clinical-options'
import { YesNoDetail } from './fields/yes-no-detail'
import { VitalSignsFields } from './fields/vital-signs-fields'
import { OptionChecklist } from './fields/option-checklist'
import { MrcBilateralField } from './fields/mrc-bilateral-field'
import { FormSection } from './fields/form-section'
import { ComplementaryExamsFields } from './fields/complementary-exams-fields'
import { NextEvaluationPicker } from './next-evaluation-picker'
import { useState } from 'react'
import type { ClinicalRecordType } from '@/shared/types/database'
import { isAssessmentSheetType } from '@/entities/clinical-record/model/assessment-sheets'
import { NeurofunctionalSheetFields } from './fields/neurofunctional-sheet-fields'

const EXAM_FINDINGS: Array<{ key: PhysicalExamFindingKey; label: string; options: string[] }> = [
  { key: 'ausculta', label: pt.clinicalRecord.ausculta, options: AUSCULTA_OPTIONS },
  { key: 'goniometria', label: pt.clinicalRecord.goniometria, options: GONIOMETRY_JOINTS },
  { key: 'posturalChanges', label: pt.clinicalRecord.posturalChanges, options: POSTURAL_CHANGE_OPTIONS },
  { key: 'gaitChanges', label: pt.clinicalRecord.gaitChanges, options: GAIT_CHANGE_OPTIONS },
  { key: 'superficialReflexes', label: pt.clinicalRecord.superficialReflexes, options: SUPERFICIAL_REFLEX_OPTIONS },
  { key: 'deepReflexes', label: pt.clinicalRecord.deepReflexes, options: DEEP_REFLEX_OPTIONS },
  { key: 'staticBalance', label: pt.clinicalRecord.staticBalance, options: STATIC_BALANCE_OPTIONS },
  { key: 'dynamicBalance', label: pt.clinicalRecord.dynamicBalance, options: DYNAMIC_BALANCE_OPTIONS },
  { key: 'specialTests', label: pt.clinicalRecord.specialTests, options: SPECIAL_TEST_OPTIONS },
]

interface AssessmentFormProps {
  physiotherapistId: string
  patientId: string
  appointmentId?: string
  recordType: Extract<ClinicalRecordType, 'initial_assessment' | 'reassessment'>
  defaultValues?: AssessmentStructuredData
  lockedSheetType?: string | null
  onSuccess?: () => void
}

export function AssessmentForm({
  physiotherapistId,
  patientId,
  appointmentId,
  recordType,
  defaultValues,
  lockedSheetType,
  onSuccess,
}: AssessmentFormProps) {
  const native = isNativeUi()
  const queryClient = useQueryClient()
  const [nextEvaluationAt, setNextEvaluationAt] = useState<string | null>(null)
  const lockedType = isAssessmentSheetType(lockedSheetType) ? lockedSheetType : ''
  const initialValues = useMemo(() => {
    const data = normalizeAssessmentData(defaultValues) ?? defaultValues ?? emptyAssessmentData()
    const sheetType = lockedType || data.sheetType
    const next = {
      ...data,
      sheetType,
    }
    if (!next.complementaryExams.storageKey) {
      return {
        ...next,
        complementaryExams: {
          ...next.complementaryExams,
          storageKey: crypto.randomUUID(),
        },
      }
    }
    return next
  }, [defaultValues, lockedType])
  const { register, control, handleSubmit, watch, setValue } = useForm<AssessmentStructuredData>({
    defaultValues: initialValues,
  })

  const storageKey = watch('complementaryExams.storageKey')

  const mutation = useMutation({
    mutationFn: (data: AssessmentStructuredData) => {
      const sheetType = lockedType || data.sheetType
      if (!isAssessmentSheetType(sheetType)) {
        throw new Error(pt.clinicalRecord.sheetTypeRequired)
      }
      return createClinicalRecord({
        appointmentId,
        physiotherapistId,
        patientId,
        recordType,
        structuredData: { ...data, sheetType },
        nextEvaluationAt,
      })
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.clinicalRecords(patientId) })
      queryClient.invalidateQueries({ queryKey: ['patient-with-profile', patientId] })
      onSuccess?.()
    },
  })

  const title =
    recordType === 'initial_assessment'
      ? pt.clinicalRecord.initialAssessment
      : pt.clinicalRecord.reassessment

  const dateOfBirth = watch('personalData.dateOfBirth')
  const age = ageFromDateOfBirth(dateOfBirth)
  const sheetType = watch('sheetType')
  const sheet = getAssessmentSheet(sheetType)
  const sheetBlocks = sheet?.blocks ?? []

  return (
    <form onSubmit={handleSubmit((d) => mutation.mutate(d))} className="space-y-5">
      <div className="space-y-1">
        <h2 className="text-xl font-semibold tracking-tight">{title}</h2>
        <p className="text-sm text-[var(--color-muted-foreground)]">
          {pt.clinicalRecord.assessmentFormHint}
        </p>
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="sheetType">{pt.clinicalRecord.sheetType}</Label>
        {lockedType ? (
          <p id="sheetType" className="rounded-2xl bg-[var(--color-muted)] px-3.5 py-2.5 text-sm">
            {getAssessmentSheet(lockedType)?.label}
            <span className="mt-0.5 block text-xs text-[var(--color-muted-foreground)]">
              {pt.clinicalRecord.sheetTypeLocked}
            </span>
          </p>
        ) : (
          <Controller
            name="sheetType"
            control={control}
            render={({ field }) => (
              <Select
                value={field.value || undefined}
                onValueChange={(value) => field.onChange(value)}
              >
                <SelectTrigger id="sheetType">
                  <SelectValue placeholder={pt.common.select} />
                </SelectTrigger>
                <SelectContent>
                  {ASSESSMENT_SHEET_OPTIONS.map((option) => (
                    <SelectItem key={option.id} value={option.id}>
                      {option.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}
          />
        )}
        {!lockedType ? (
          <p className="text-xs text-[var(--color-muted-foreground)]">{pt.clinicalRecord.sheetTypeHint}</p>
        ) : null}
      </div>

      <FormSection
        step={1}
        title={pt.clinicalRecord.personalData}
        description={pt.clinicalRecord.personalDataHint}
      >
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-1.5 sm:col-span-2">
            <Label htmlFor="fullName">{pt.clinicalRecord.fullName}</Label>
            <Input id="fullName" {...register('personalData.fullName')} />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="dob">{pt.clinicalRecord.dateOfBirth}</Label>
            <Input id="dob" type="date" {...register('personalData.dateOfBirth')} />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="age">{pt.clinicalRecord.age}</Label>
            <Input id="age" value={age} readOnly tabIndex={-1} />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="sex">{pt.clinicalRecord.sex}</Label>
            <Controller
              name="personalData.sex"
              control={control}
              render={({ field }) => (
                <Select
                  value={field.value || undefined}
                  onValueChange={(value) => field.onChange(value as PatientSex)}
                >
                  <SelectTrigger id="sex">
                    <SelectValue placeholder={pt.common.select} />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="female">{pt.clinicalRecord.sexFemale}</SelectItem>
                    <SelectItem value="male">{pt.clinicalRecord.sexMale}</SelectItem>
                  </SelectContent>
                </Select>
              )}
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="profession">{pt.clinicalRecord.profession}</Label>
            <Input id="profession" {...register('personalData.profession')} />
          </div>
          <div className="space-y-1.5 sm:col-span-2">
            <Label htmlFor="medicalDiagnosis">{pt.clinicalRecord.medicalDiagnosis}</Label>
            <Input id="medicalDiagnosis" {...register('personalData.medicalDiagnosis')} />
          </div>
          <div className="space-y-1.5 sm:col-span-2">
            <Label htmlFor="careLocation">{pt.clinicalRecord.careLocation}</Label>
            <Controller
              name="personalData.careLocation"
              control={control}
              render={({ field }) => (
                <Select
                  value={field.value || undefined}
                  onValueChange={(value) => field.onChange(value as CareLocation)}
                >
                  <SelectTrigger id="careLocation">
                    <SelectValue placeholder={pt.common.select} />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="home">{pt.clinicalRecord.careLocationHome}</SelectItem>
                    <SelectItem value="clinic">{pt.clinicalRecord.careLocationClinic}</SelectItem>
                  </SelectContent>
                </Select>
              )}
            />
          </div>
        </div>
      </FormSection>

      <FormSection
        step={2}
        title={pt.clinicalRecord.anamnese}
        description={pt.clinicalRecord.anamneseHint}
      >
        <div className="space-y-4">
          {(
            [
              ['anamnese.chiefComplaint', pt.clinicalRecord.chiefComplaint],
              ['anamnese.currentIllnessHistory', pt.clinicalRecord.hda],
              ['anamnese.pastMedicalHistory', pt.clinicalRecord.hpp],
              ['anamnese.medications', pt.clinicalRecord.medications],
              ['anamnese.comorbidities', pt.clinicalRecord.comorbidities],
              ['anamnese.previousSurgeries', pt.clinicalRecord.previousSurgeries],
            ] as const
          ).map(([name, label]) => (
            <div key={name} className="space-y-1.5">
              <Label htmlFor={name}>{label}</Label>
              <Textarea id={name} rows={2} {...register(name)} />
            </div>
          ))}
          <YesNoDetail
            label={pt.clinicalRecord.otherProfessionals}
            yes={watch('anamnese.otherProfessionals.yes')}
            detail={watch('anamnese.otherProfessionals.detail')}
            detailPlaceholder={pt.clinicalRecord.otherProfessionalsDetail}
            onYesChange={(v) => setValue('anamnese.otherProfessionals.yes', v)}
            onDetailChange={(v) => setValue('anamnese.otherProfessionals.detail', v)}
          />
        </div>
      </FormSection>

      <FormSection
        step={3}
        title={pt.clinicalRecord.complementaryExams}
        description={pt.clinicalRecord.complementaryExamsHint}
      >
        <ComplementaryExamsFields
          physiotherapistId={physiotherapistId}
          patientId={patientId}
          storageKey={storageKey || 'pending'}
          notes={watch('complementaryExams.notes') ?? ''}
          attachments={watch('complementaryExams.attachments') ?? []}
          onNotesChange={(notes) => setValue('complementaryExams.notes', notes, { shouldDirty: true })}
          onAttachmentsChange={(attachments) =>
            setValue('complementaryExams.attachments', attachments, { shouldDirty: true })
          }
        />
      </FormSection>

      <FormSection
        step={4}
        title={pt.clinicalRecord.physicalExam}
        description={pt.clinicalRecord.physicalExamHint}
      >
        <div className="space-y-3 rounded-lg border border-[var(--color-border)] bg-[var(--color-muted)]/20 p-4">
          <p className="text-sm font-medium">{pt.clinicalRecord.vitalSigns}</p>
          <Controller
            name="physicalExam.vitals"
            control={control}
            render={({ field }) => (
              <VitalSignsFields value={field.value} onChange={field.onChange} />
            )}
          />
        </div>

        <div className="grid gap-3 lg:grid-cols-2">
          {sheetType === 'neurofunctional' ? null : (
            <div className="space-y-3 rounded-lg border border-[var(--color-border)] p-3.5 lg:col-span-2">
              <MrcBilateralField
                value={watch('physicalExam.mrc')}
                onChange={(next) => setValue('physicalExam.mrc', next, { shouldDirty: true })}
              />
              <Textarea
                rows={2}
                placeholder={pt.clinicalRecord.notes}
                {...register('physicalExam.mrc.notes')}
              />
            </div>
          )}

          {EXAM_FINDINGS.map(({ key, label, options }) => (
            <div
              key={key}
              className="space-y-3 rounded-lg border border-[var(--color-border)] p-3.5"
            >
              <p className="text-sm font-medium">{label}</p>
              <OptionChecklist
                options={options}
                selected={watch(`physicalExam.${key}.items`) ?? []}
                onChange={(next) => setValue(`physicalExam.${key}.items`, next)}
              />
              <Textarea
                rows={2}
                placeholder={pt.clinicalRecord.notes}
                {...register(`physicalExam.${key}.notes`)}
              />
            </div>
          ))}
        </div>
      </FormSection>

      {sheet?.id === 'neurofunctional'
        ? sheetBlocks.map((block, index) => (
            <FormSection key={block.id} step={5 + index} title={block.title}>
              <NeurofunctionalSheetFields
                blockId={block.id as 'neurological' | 'respiratory'}
                value={watch('sheetData.neurofunctional')}
                onChange={(next) => setValue('sheetData.neurofunctional', next, { shouldDirty: true })}
                mrc={watch('physicalExam.mrc')}
                onMrcChange={(next) => setValue('physicalExam.mrc', next, { shouldDirty: true })}
              />
            </FormSection>
          ))
        : null}

      <FormSection
        step={5 + sheetBlocks.length}
        title={pt.clinicalRecord.therapeuticPlan}
        description={pt.clinicalRecord.therapeuticPlanHint}
      >
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Label htmlFor="shortGoal">{pt.clinicalRecord.shortTermGoal}</Label>
            <Textarea id="shortGoal" rows={3} {...register('therapeuticPlan.shortTermGoal')} />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="longGoal">{pt.clinicalRecord.longTermGoal}</Label>
            <Textarea id="longGoal" rows={3} {...register('therapeuticPlan.longTermGoal')} />
          </div>
        </div>

        <div className="rounded-lg border border-dashed border-[var(--color-border)] p-4">
          <NextEvaluationPicker value={nextEvaluationAt} onChange={setNextEvaluationAt} />
        </div>
      </FormSection>

      <div className="sticky bottom-0 z-10 -mx-1 flex flex-col gap-2 border-t border-[var(--color-border)] bg-[var(--color-background)]/95 px-1 py-4 backdrop-blur sm:flex-row sm:items-center sm:justify-between">
        {mutation.error ? (
          <p className="text-sm text-red-600">{(mutation.error as Error).message}</p>
        ) : (
          <p className="text-sm text-[var(--color-muted-foreground)]">
            {pt.clinicalRecord.saveHint}
          </p>
        )}
        <Button
          type="submit"
          disabled={mutation.isPending}
          className={cn('sm:min-w-44', native && NATIVE_TOUCH)}
        >
          {mutation.isPending ? pt.common.loading : pt.clinicalRecord.saveRecord}
        </Button>
      </div>
    </form>
  )
}
