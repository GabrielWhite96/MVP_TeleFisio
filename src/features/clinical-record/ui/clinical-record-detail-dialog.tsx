import type { ClinicalRecord, ClinicalRecordType } from '@/shared/types/database'
import type { AssessmentStructuredData, ExamFinding, PhysicalExamFindingKey } from '@/entities/clinical-record/model/assessment-schema'
import { getAssessmentSheet } from '@/entities/clinical-record/model/assessment-sheets'
import { NeurofunctionalSheetView } from './neurofunctional-sheet-view'
import { ageFromDateOfBirth, normalizeAssessmentData } from '@/entities/clinical-record/model/normalize-assessment'
import { ComplementaryExamsFields } from './fields/complementary-exams-fields'
import { updateClinicalRecord } from '@/entities/clinical-record/api/clinical-record-api'
import { summarizeAssessment, summarizeTreatmentPlan } from '@/entities/clinical-record/model/summaries'
import { useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import { queryKeys } from '@/shared/api/query-keys'
import type { EvolutionStructuredData } from '@/entities/clinical-record/model/evolution-schema'
import type { VitalSigns } from '@/entities/clinical-record/model/vital-signs'
import { hasMrcContent, normalizeMrcFinding, sumMrcSide } from '@/entities/clinical-record/model/mrc'
import { MRC_MAX_SIDE_SCORE, MRC_MOVEMENTS } from '@/entities/clinical-record/model/clinical-options'
import { Badge } from '@/shared/ui/badge'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from '@/shared/ui/dialog'
import { formatDateTime, formatDate } from '@/shared/lib/dates'
import { pt } from '@/shared/config/i18n/pt'

const TYPE_LABEL: Record<ClinicalRecordType, string> = {
  initial_assessment: pt.clinicalRecord.initialAssessment,
  evolution: pt.clinicalRecord.evolution,
  reassessment: pt.clinicalRecord.reassessment,
}

const FINDING_LABELS: Array<{ key: PhysicalExamFindingKey; label: string }> = [
  { key: 'ausculta', label: pt.clinicalRecord.ausculta },
  { key: 'goniometria', label: pt.clinicalRecord.goniometria },
  { key: 'posturalChanges', label: pt.clinicalRecord.posturalChanges },
  { key: 'gaitChanges', label: pt.clinicalRecord.gaitChanges },
  { key: 'superficialReflexes', label: pt.clinicalRecord.superficialReflexes },
  { key: 'deepReflexes', label: pt.clinicalRecord.deepReflexes },
  { key: 'staticBalance', label: pt.clinicalRecord.staticBalance },
  { key: 'dynamicBalance', label: pt.clinicalRecord.dynamicBalance },
  { key: 'specialTests', label: pt.clinicalRecord.specialTests },
]

const ACTIVITY_LABELS: Array<{
  key: keyof Pick<
    EvolutionStructuredData,
    'performed' | 'exercises' | 'training' | 'strengthening' | 'changes' | 'conduct'
  >
  label: string
}> = [
  { key: 'performed', label: pt.clinicalRecord.performed },
  { key: 'exercises', label: pt.clinicalRecord.exercises },
  { key: 'training', label: pt.clinicalRecord.training },
  { key: 'strengthening', label: pt.clinicalRecord.strengthening },
  { key: 'changes', label: pt.clinicalRecord.changesObserved },
  { key: 'conduct', label: pt.clinicalRecord.conduct },
]

interface ClinicalRecordDetailDialogProps {
  record: ClinicalRecord | null
  open: boolean
  onOpenChange: (open: boolean) => void
}

function asAssessment(raw: unknown): AssessmentStructuredData | null {
  return normalizeAssessmentData(raw)
}

function asEvolution(raw: unknown): EvolutionStructuredData | null {
  if (!raw || typeof raw !== 'object') return null
  const data = raw as EvolutionStructuredData
  if (!data.vitals) return null
  if (!('sessionConducts' in data) && !('performed' in data)) return null
  return data
}

function Field({ label, value }: { label: string; value?: string | null }) {
  if (!value) return null
  return (
    <div className="space-y-0.5">
      <p className="text-xs font-medium uppercase tracking-wide text-[var(--color-muted-foreground)]">
        {label}
      </p>
      <p className="whitespace-pre-wrap text-sm">{value}</p>
    </div>
  )
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="space-y-3 rounded-lg border border-[var(--color-border)] p-3.5">
      <h4 className="text-sm font-semibold">{title}</h4>
      <div className="space-y-3">{children}</div>
    </section>
  )
}

function formatVitals(v: VitalSigns): string {
  const parts: string[] = []
  if (v.hr != null) parts.push(`FC ${v.hr}`)
  if (v.rr != null) parts.push(`FR ${v.rr}`)
  if (v.spo2 != null) parts.push(`SpO₂ ${v.spo2}%`)
  if (v.bpSystolic != null || v.bpDiastolic != null) {
    parts.push(`PA ${v.bpSystolic ?? '-'}/${v.bpDiastolic ?? '-'}`)
  }
  if (v.temperature != null) parts.push(`Temp ${v.temperature}°C`)
  return parts.join(' · ')
}

function FindingBlock({ label, finding }: { label: string; finding: ExamFinding }) {
  if (!finding.notes && !finding.items?.length) return null
  return (
    <div className="space-y-1 rounded-md bg-[var(--color-muted)]/30 p-2.5 text-sm">
      <span className="font-medium">{label}</span>
      {finding.items?.length > 0 && (
        <p className="text-[var(--color-muted-foreground)]">{finding.items.join(', ')}</p>
      )}
      {finding.notes && <p className="whitespace-pre-wrap">{finding.notes}</p>}
    </div>
  )
}

function MrcSideView({
  label,
  scores,
}: {
  label: string
  scores: ReturnType<typeof normalizeMrcFinding>['left']
}) {
  const filled = MRC_MOVEMENTS.filter((m) => scores[m.id] != null)
  if (!filled.length) return null
  return (
    <div className="space-y-1">
      <p className="text-xs font-medium uppercase tracking-wide text-[var(--color-muted-foreground)]">
        {label} · {sumMrcSide(scores)}/{MRC_MAX_SIDE_SCORE}
      </p>
      <p className="text-[var(--color-muted-foreground)]">
        {filled.map((m) => `${m.label}: ${scores[m.id]}`).join(', ')}
      </p>
    </div>
  )
}

function MrcBlock({ finding }: { finding: unknown }) {
  const mrc = normalizeMrcFinding(finding)
  if (!hasMrcContent(mrc)) return null
  return (
    <div className="space-y-2 rounded-md bg-[var(--color-muted)]/30 p-2.5 text-sm">
      <span className="font-medium">{pt.clinicalRecord.mrc}</span>
      <MrcSideView label={pt.clinicalRecord.mrcLeft} scores={mrc.left} />
      <MrcSideView label={pt.clinicalRecord.mrcRight} scores={mrc.right} />
      {mrc.notes && <p className="whitespace-pre-wrap">{mrc.notes}</p>}
    </div>
  )
}

function AssessmentView({
  data,
  record,
}: {
  data: AssessmentStructuredData
  record: ClinicalRecord
}) {
  const queryClient = useQueryClient()
  const [complementaryExams, setComplementaryExams] = useState(data.complementaryExams)
  const p = data.personalData
  const address = [p.addressLine1, p.addressLine2, p.city, p.province, p.postalCode]
    .filter(Boolean)
    .join(', ')
  const sheet = getAssessmentSheet(data.sheetType)
  const sexLabel =
    p.sex === 'female' ? pt.clinicalRecord.sexFemale : p.sex === 'male' ? pt.clinicalRecord.sexMale : ''
  const careLabel =
    p.careLocation === 'home'
      ? pt.clinicalRecord.careLocationHome
      : p.careLocation === 'clinic'
        ? pt.clinicalRecord.careLocationClinic
        : ''
  const professionals =
    data.anamnese.otherProfessionals.yes == null
      ? null
      : data.anamnese.otherProfessionals.yes
        ? `Sim${data.anamnese.otherProfessionals.detail ? `: ${data.anamnese.otherProfessionals.detail}` : ''}`
        : 'Não'

  const persistAttachments = async (attachments: AssessmentStructuredData['complementaryExams']['attachments']) => {
    const next = {
      ...data,
      complementaryExams: {
        ...complementaryExams,
        attachments,
      },
    }
    setComplementaryExams(next.complementaryExams)
    await updateClinicalRecord(record.id, {
      structured_data: next as unknown as Record<string, unknown>,
      assessment: summarizeAssessment(next),
      treatment_plan: summarizeTreatmentPlan(next),
    })
    await queryClient.invalidateQueries({ queryKey: queryKeys.clinicalRecords(record.patient_id) })
  }

  return (
    <div className="space-y-4">
      <Section title={pt.clinicalRecord.personalData}>
        <Field label={pt.clinicalRecord.fullName} value={p.fullName} />
        <Field label={pt.clinicalRecord.dateOfBirth} value={p.dateOfBirth} />
        <Field label={pt.clinicalRecord.age} value={ageFromDateOfBirth(p.dateOfBirth)} />
        <Field label={pt.clinicalRecord.sex} value={sexLabel} />
        <Field label={pt.clinicalRecord.profession} value={p.profession} />
        <Field label={pt.clinicalRecord.medicalDiagnosis} value={p.medicalDiagnosis} />
        <Field label={pt.clinicalRecord.careLocation} value={careLabel} />
        <Field label={pt.clinicalRecord.phone} value={p.phone} />
        <Field label={pt.clinicalRecord.identity} value={p.identityDocument} />
        <Field label={pt.clinicalRecord.address} value={address} />
      </Section>

      <Section title={pt.clinicalRecord.anamnese}>
        <Field label={pt.clinicalRecord.chiefComplaint} value={data.anamnese.chiefComplaint} />
        <Field label={pt.clinicalRecord.hda} value={data.anamnese.currentIllnessHistory} />
        <Field label={pt.clinicalRecord.hpp} value={data.anamnese.pastMedicalHistory} />
        <Field label={pt.clinicalRecord.medications} value={data.anamnese.medications} />
        <Field label={pt.clinicalRecord.comorbidities} value={data.anamnese.comorbidities} />
        <Field label={pt.clinicalRecord.previousSurgeries} value={data.anamnese.previousSurgeries} />
        <Field label={pt.clinicalRecord.otherProfessionals} value={professionals} />
      </Section>

      <Section title={pt.clinicalRecord.complementaryExams}>
        <ComplementaryExamsFields
          physiotherapistId={record.physiotherapist_id}
          patientId={record.patient_id}
          storageKey={complementaryExams.storageKey || record.id}
          notes={complementaryExams.notes}
          attachments={complementaryExams.attachments}
          notesReadOnly
          onNotesChange={() => undefined}
          onAttachmentsChange={(attachments) => {
            void persistAttachments(attachments)
          }}
        />
      </Section>

      <Section title={pt.clinicalRecord.physicalExam}>
        <Field label={pt.clinicalRecord.vitalSigns} value={formatVitals(data.physicalExam.vitals) || null} />
        <MrcBlock finding={data.physicalExam.mrc} />
        {FINDING_LABELS.map(({ key, label }) => (
          <FindingBlock key={key} label={label} finding={data.physicalExam[key]} />
        ))}
      </Section>

      {sheet?.id === 'neurofunctional'
        ? sheet.blocks.map((block) => (
            <Section key={block.id} title={block.title}>
              <NeurofunctionalSheetView
                blockId={block.id as 'neurological' | 'respiratory'}
                data={data.sheetData.neurofunctional}
              />
            </Section>
          ))
        : null}

      <Section title={pt.clinicalRecord.therapeuticPlan}>
        <Field label={pt.clinicalRecord.shortTermGoal} value={data.therapeuticPlan.shortTermGoal} />
        <Field label={pt.clinicalRecord.longTermGoal} value={data.therapeuticPlan.longTermGoal} />
      </Section>
    </div>
  )
}

function EvolutionView({ data }: { data: EvolutionStructuredData }) {
  const sessionConductsText =
    data.sessionConducts?.trim() ||
    null

  return (
    <div className="space-y-4">
      <Section title={pt.clinicalRecord.vitalSigns}>
        <p className="text-sm">{formatVitals(data.vitals) || 'Não informado'}</p>
      </Section>

      <Section title={pt.clinicalRecord.sessionConducts}>
        {sessionConductsText ? (
          <p className="whitespace-pre-wrap text-sm">{sessionConductsText}</p>
        ) : (
          ACTIVITY_LABELS.map(({ key, label }) => {
            const act = data[key]
            if (!act?.done && !act?.notes && !(act?.items?.length)) return null
            return (
              <div key={key} className="space-y-1 rounded-md bg-[var(--color-muted)]/30 p-2.5 text-sm">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-medium">{label}</span>
                  {act.done && <Badge variant="success">{pt.clinicalRecord.yes}</Badge>}
                </div>
                {act.items?.length > 0 && (
                  <p className="text-[var(--color-muted-foreground)]">{act.items.join(', ')}</p>
                )}
                {act.notes && <p className="whitespace-pre-wrap">{act.notes}</p>}
              </div>
            )
          })
        )}
      </Section>

      <Field label={pt.clinicalRecord.observations} value={data.observations} />
    </div>
  )
}

function LegacyView({ record }: { record: ClinicalRecord }) {
  return (
    <div className="space-y-3 text-sm">
      <Field label={pt.clinicalRecord.initialAssessment} value={record.assessment} />
      <Field label={pt.clinicalRecord.evolution} value={record.evolution} />
      <Field label={pt.clinicalRecord.therapeuticPlan} value={record.treatment_plan} />
      <Field label={pt.clinicalRecord.observations} value={record.observations} />
      <Field label={pt.clinicalRecord.conduct} value={record.recommendations} />
    </div>
  )
}

export function recordTypeLabel(record: ClinicalRecord): string {
  return TYPE_LABEL[(record.record_type ?? 'evolution') as ClinicalRecordType]
}

export function recordNextEvaluationHint(record: ClinicalRecord): string {
  return record.next_evaluation_at
    ? `${pt.clinicalRecord.nextEvaluation}: ${formatDate(record.next_evaluation_at)}`
    : pt.clinicalRecord.recordDetailHint
}

export function ClinicalRecordDetailBody({ record }: { record: ClinicalRecord }) {
  const type = (record.record_type ?? 'evolution') as ClinicalRecordType
  const assessment = asAssessment(record.structured_data)
  const evolution = asEvolution(record.structured_data)

  if (assessment && (type === 'initial_assessment' || type === 'reassessment')) {
    return <AssessmentView key={record.id} data={assessment} record={record} />
  }
  if (evolution && type === 'evolution') {
    return <EvolutionView data={evolution} />
  }
  return <LegacyView record={record} />
}

export function ClinicalRecordDetailDialog({
  record,
  open,
  onOpenChange,
}: ClinicalRecordDetailDialogProps) {
  if (!record) return null

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] max-w-2xl overflow-y-auto">
        <DialogHeader>
          <div className="flex flex-wrap items-center gap-2 pr-6">
            <DialogTitle>{recordTypeLabel(record)}</DialogTitle>
            <Badge variant="secondary">{formatDateTime(record.created_at)}</Badge>
          </div>
          <DialogDescription>{recordNextEvaluationHint(record)}</DialogDescription>
        </DialogHeader>

        <ClinicalRecordDetailBody record={record} />
      </DialogContent>
    </Dialog>
  )
}
