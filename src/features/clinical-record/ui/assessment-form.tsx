import { useEffect, useMemo, useRef, useState } from 'react'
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
import { Input, Label, Textarea } from '@/shared/ui/input'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/shared/ui/select'
import { FormSubmitButton } from '@/shared/ui/form-surface'
import { pt } from '@/shared/config/i18n/pt'
import { cn } from '@/shared/lib/utils'
import { isNativeUi } from '@/shared/native'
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
import { deleteFormDraft, readFormDraft, saveFormDraft } from '@/shared/lib/form-drafts'
import { DraftNotice } from './draft-notice'
import { NextEvaluationPicker } from './next-evaluation-picker'
import type { ClinicalRecordType } from '@/shared/types/database'
import { isAssessmentSheetType } from '@/entities/clinical-record/model/assessment-sheets'
import { NeurofunctionalSheetFields } from './fields/neurofunctional-sheet-fields'
import { AssessmentSectionMap } from './fields/assessment-section-map'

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

const SECTION_IDS = {
  personal: 'assessment-section-personal',
  anamnese: 'assessment-section-anamnese',
  exams: 'assessment-section-exams',
  physical: 'assessment-section-physical',
  neurological: 'assessment-section-neurological',
  respiratory: 'assessment-section-respiratory',
  plan: 'assessment-section-plan',
} as const

type SectionKey = keyof typeof SECTION_IDS

const INITIAL_OPEN: Record<SectionKey, boolean> = {
  personal: true,
  anamnese: true,
  exams: true,
  physical: false,
  neurological: false,
  respiratory: false,
  plan: false,
}

interface AssessmentDraft {
  values: AssessmentStructuredData
  nextEvaluationAt: string | null
}

interface AssessmentFormProps {
  physiotherapistId: string
  patientId: string
  appointmentId?: string
  recordType: Extract<ClinicalRecordType, 'initial_assessment' | 'reassessment'>
  defaultValues?: AssessmentStructuredData
  lockedSheetType?: string | null
  onSuccess?: () => void
}

function prefersReducedMotion() {
  return typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches
}

function scrollSectionIntoView(id: string) {
  const section = document.getElementById(id)
  if (!section) return
  const scroller = section.closest('.app-main, .mp-shell-main')
  const behavior = prefersReducedMotion() ? 'auto' : 'smooth'
  if (!(scroller instanceof HTMLElement)) {
    section.scrollIntoView({ behavior, block: 'start' })
    return
  }
  const margin = Number.parseFloat(getComputedStyle(section).scrollMarginTop) || 0
  const top =
    section.getBoundingClientRect().top - scroller.getBoundingClientRect().top + scroller.scrollTop - margin
  scroller.scrollTo({ top: Math.max(0, top), behavior })
}

function visibleScrollerBottom(scroller: HTMLElement) {
  const scrollerBottom = scroller.getBoundingClientRect().bottom
  const tabs = document.querySelector('.mp-floating-tab-bar')
  if (!(tabs instanceof HTMLElement)) return scrollerBottom
  return Math.min(scrollerBottom, tabs.getBoundingClientRect().top)
}

function keepFocusedFieldVisible(target: HTMLElement) {
  const scroller = target.closest('.app-main, .mp-shell-main')
  if (!(scroller instanceof HTMLElement)) return
  const field = target.closest('.space-y-1\\.5, .space-y-1') ?? target
  const box = field.getBoundingClientRect()
  const scrollerTop = scroller.getBoundingClientRect().top
  const limit = visibleScrollerBottom(scroller)
  // Space taken by the sticky bars, kept in CSS as the scroller's scroll padding.
  const topGap = Number.parseFloat(getComputedStyle(scroller).scrollPaddingTop) || 72
  const bottomGap = 16
  const behavior = prefersReducedMotion() ? 'auto' : 'smooth'
  if (box.bottom > limit - bottomGap) {
    scroller.scrollBy({ top: box.bottom - (limit - bottomGap), behavior })
    return
  }
  if (box.top < scrollerTop + topGap) {
    scroller.scrollBy({ top: box.top - (scrollerTop + topGap), behavior })
  }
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
  const formRef = useRef<HTMLFormElement>(null)
  const queryClient = useQueryClient()

  useEffect(() => {
    const form = formRef.current
    if (!form) return
    const onFocusIn = (event: FocusEvent) => {
      const target = event.target
      if (!(target instanceof HTMLElement)) return
      if (!target.matches('input, textarea, select, button, [role="combobox"]')) return
      window.requestAnimationFrame(() => keepFocusedFieldVisible(target))
    }
    form.addEventListener('focusin', onFocusIn)
    return () => form.removeEventListener('focusin', onFocusIn)
  }, [])
  const draftKey = ['assessment', recordType, physiotherapistId, patientId, appointmentId ?? ''].join(':')
  const [draft, setDraft] = useState(() => readFormDraft<AssessmentDraft>(draftKey))
  const [nextEvaluationAt, setNextEvaluationAt] = useState<string | null>(draft?.nextEvaluationAt ?? null)
  const [openSections, setOpenSections] = useState(INITIAL_OPEN)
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
  const { register, control, handleSubmit, watch, setValue, getValues, reset } = useForm<AssessmentStructuredData>({
    defaultValues: draft ? { ...draft.values, sheetType: lockedType || draft.values.sheetType } : initialValues,
  })

  useEffect(() => {
    const subscription = watch(() => {
      saveFormDraft(draftKey, { values: getValues(), nextEvaluationAt } satisfies AssessmentDraft)
    })
    return () => subscription.unsubscribe()
  }, [draftKey, getValues, nextEvaluationAt, watch])

  const changeNextEvaluation = (value: string | null) => {
    setNextEvaluationAt(value)
    saveFormDraft(draftKey, { values: getValues(), nextEvaluationAt: value } satisfies AssessmentDraft)
  }

  const discardDraft = () => {
    reset(initialValues)
    setNextEvaluationAt(null)
    setDraft(null)
    // Last, because the reset itself counts as a change.
    deleteFormDraft(draftKey)
  }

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
      deleteFormDraft(draftKey)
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
  const mapItems = useMemo(() => [
    { id: SECTION_IDS.personal, title: pt.clinicalRecord.personalData },
    { id: SECTION_IDS.anamnese, title: pt.clinicalRecord.anamnese },
    { id: SECTION_IDS.exams, title: pt.clinicalRecord.complementaryExams },
    { id: SECTION_IDS.physical, title: pt.clinicalRecord.physicalExam },
    ...(sheet?.blocks ?? []).map((block) => ({
      id: block.id === 'neurological' ? SECTION_IDS.neurological : SECTION_IDS.respiratory,
      title: block.title,
    })),
    { id: SECTION_IDS.plan, title: pt.clinicalRecord.therapeuticPlan },
  ], [sheet])

  const setSectionOpen = (key: SectionKey, open: boolean) => {
    setOpenSections((current) => (current[key] === open ? current : { ...current, [key]: open }))
  }

  const saveBar = (
    <div
      className={cn(
        'assessment-save-bar z-10 flex flex-col gap-2 border-t border-[var(--color-border)] bg-[var(--color-card)] px-1 py-3 sm:flex-row sm:items-center sm:justify-between',
        native && 'assessment-save-bar-native'
      )}
    >
      {mutation.error ? (
        <p className="text-sm text-[var(--color-destructive)]">{(mutation.error as Error).message}</p>
      ) : (
        <p className="text-sm text-[var(--color-muted-foreground)]">
          {pt.clinicalRecord.saveHint}
        </p>
      )}
      <FormSubmitButton
        type="submit"
        disabled={mutation.isPending}
        className={cn('sm:min-w-44', native && 'w-full')}
      >
        {mutation.isPending ? pt.common.loading : pt.clinicalRecord.saveRecord}
      </FormSubmitButton>
    </div>
  )

  const openSectionFromMap = (id: string) => {
    const entry = (Object.entries(SECTION_IDS) as Array<[SectionKey, string]>).find(([, value]) => value === id)
    // The block has to reach its full height at once, or the scroll would stop short of it.
    const section = document.getElementById(id)
    section?.setAttribute('data-instant', '')
    if (entry) setSectionOpen(entry[0], true)
    window.requestAnimationFrame(() => {
      window.requestAnimationFrame(() => {
        scrollSectionIntoView(id)
        section?.removeAttribute('data-instant')
      })
    })
  }

  return (
    <form
      ref={formRef}
      onSubmit={handleSubmit((d) => mutation.mutate(d))}
      className={cn('assessment-sheet flex flex-col gap-3', native && 'assessment-sheet-native gap-2')}
    >
      <div className="space-y-1">
        <h2 className="font-display text-xl font-medium tracking-tight">{title}</h2>
        {native ? null : (
          <p className="text-sm text-[var(--color-muted-foreground)]">
            {pt.clinicalRecord.assessmentFormHint}
          </p>
        )}
      </div>

      {draft ? <DraftNotice onDiscard={discardDraft} /> : null}

      <div className="assessment-sheet-type space-y-1.5 rounded-[0.875rem] border border-[var(--color-border)] bg-[var(--color-card)] px-4 py-3">
        <Label htmlFor="sheetType">{pt.clinicalRecord.sheetType}</Label>
        {lockedType ? (
          <p id="sheetType" className="text-sm text-[var(--color-foreground)]">
            {getAssessmentSheet(lockedType)?.label}
            {native ? null : (
              <span className="mt-0.5 block text-xs text-[var(--color-muted-foreground)]">
                {pt.clinicalRecord.sheetTypeLocked}
              </span>
            )}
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

      <AssessmentSectionMap items={mapItems} onSelect={openSectionFromMap} />

      <FormSection
        sectionId={SECTION_IDS.personal}
        title={pt.clinicalRecord.personalData}
        description={pt.clinicalRecord.personalDataHint}
        open={openSections.personal}
        onOpenChange={(open) => setSectionOpen('personal', open)}
      >
        <div className={cn('grid gap-3 sm:grid-cols-2', native && 'gap-2')}>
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
            <Input id="age" className="assessment-age-input" value={age} readOnly tabIndex={-1} />
            <p className="text-xs text-[var(--color-muted-foreground)]">{pt.clinicalRecord.ageHint}</p>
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
        sectionId={SECTION_IDS.anamnese}
        title={pt.clinicalRecord.anamnese}
        description={pt.clinicalRecord.anamneseHint}
        open={openSections.anamnese}
        onOpenChange={(open) => setSectionOpen('anamnese', open)}
      >
        <div className="flex flex-col gap-4">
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
              <Textarea id={name} rows={3} {...register(name)} />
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
        sectionId={SECTION_IDS.exams}
        title={pt.clinicalRecord.complementaryExams}
        description={pt.clinicalRecord.complementaryExamsHint}
        open={openSections.exams}
        onOpenChange={(open) => setSectionOpen('exams', open)}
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
        sectionId={SECTION_IDS.physical}
        title={pt.clinicalRecord.physicalExam}
        description={pt.clinicalRecord.physicalExamHint}
        open={openSections.physical}
        onOpenChange={(open) => setSectionOpen('physical', open)}
      >
        <div className="space-y-3 rounded-[0.625rem] border border-[var(--color-border)] bg-[var(--color-card)] p-4">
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
            <div className="space-y-3 rounded-[0.625rem] border border-[var(--color-border)] bg-[var(--color-card)] p-4 lg:col-span-2">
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
              className="space-y-3 rounded-[0.625rem] border border-[var(--color-border)] bg-[var(--color-card)] p-4"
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
        ? sheetBlocks.map((block) => {
            const key: SectionKey = block.id === 'neurological' ? 'neurological' : 'respiratory'
            return (
              <FormSection
                key={block.id}
                sectionId={SECTION_IDS[key]}
                title={block.title}
                open={openSections[key]}
                onOpenChange={(open) => setSectionOpen(key, open)}
              >
                <NeurofunctionalSheetFields
                  blockId={block.id as 'neurological' | 'respiratory'}
                  value={watch('sheetData.neurofunctional')}
                  onChange={(next) => setValue('sheetData.neurofunctional', next, { shouldDirty: true })}
                  mrc={watch('physicalExam.mrc')}
                  onMrcChange={(next) => setValue('physicalExam.mrc', next, { shouldDirty: true })}
                />
              </FormSection>
            )
          })
        : null}

      <FormSection
        sectionId={SECTION_IDS.plan}
        title={pt.clinicalRecord.therapeuticPlan}
        description={pt.clinicalRecord.therapeuticPlanHint}
        open={openSections.plan}
        onOpenChange={(open) => setSectionOpen('plan', open)}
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

        <div className="space-y-3 rounded-[0.625rem] border border-[var(--color-border)] bg-[var(--color-card)] p-4">
          <NextEvaluationPicker value={nextEvaluationAt} onChange={changeNextEvaluation} />
        </div>
      </FormSection>

      {saveBar}
    </form>
  )
}
