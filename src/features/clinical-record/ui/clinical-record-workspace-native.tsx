import { useState } from 'react'
import { useClinicalRecordWorkspace } from '@/features/clinical-record/model/use-clinical-record-workspace'
import { pt } from '@/shared/config/i18n/pt'
import { MobileSegmented } from '@/widgets/layout/mobile-physio/mobile-controls'
import { MobileErrorState, MobileFirstPaintLoader } from '@/widgets/layout/mobile-physio/mobile-states'
import { AssessmentComparison } from './assessment-comparison'
import { AssessmentForm } from './assessment-form'
import { ClinicalRecordListNative } from './clinical-record-list-native'
import { EvolutionForm } from './evolution-form'

interface ClinicalRecordWorkspaceNativeProps {
  physiotherapistId: string
  patientId: string
  appointmentId?: string
}

type WorkspaceTab = 'form' | 'history' | 'comparison'

const TAB_OPTIONS = [
  { value: 'form', label: pt.clinicalRecord.tabForm },
  { value: 'history', label: pt.clinicalRecord.tabHistory },
  { value: 'comparison', label: pt.clinicalRecord.tabComparison },
] as const satisfies ReadonlyArray<{ value: WorkspaceTab; label: string }>

const REGISTER_OPTIONS = [
  { value: 'evolution', label: pt.clinicalRecord.evolution },
  { value: 'reassessment', label: pt.clinicalRecord.newReassessment },
] as const

export function ClinicalRecordWorkspaceNative({
  physiotherapistId,
  patientId,
  appointmentId,
}: ClinicalRecordWorkspaceNativeProps) {
  const [tab, setTab] = useState<WorkspaceTab>('form')
  const {
    hasInitialQuery,
    recordsQuery,
    comparisonQuery,
    patientQuery,
    mode,
    setModeOverride,
    assessmentPrefill,
    summaryData,
    lockedSheetType,
  } = useClinicalRecordWorkspace(patientId)

  if (hasInitialQuery.isLoading || patientQuery.isLoading) {
    return <MobileFirstPaintLoader label="Carregando prontuário" />
  }

  if (hasInitialQuery.error || patientQuery.error) {
    return (
      <MobileErrorState
        message="Não foi possível carregar o prontuário."
        onRetry={() => {
          void hasInitialQuery.refetch()
          void patientQuery.refetch()
        }}
      />
    )
  }

  return (
    <div className="assessment-workspace-native space-y-2">
      <MobileSegmented
        label="Seção do prontuário"
        value={tab}
        options={TAB_OPTIONS}
        onChange={setTab}
      />

      {tab === 'form' ? (
        <div className="space-y-2">
          {hasInitialQuery.data ? (
            <div className="space-y-1.5">
              <p className="text-sm text-[var(--color-muted-foreground)]">
                {pt.clinicalRecord.registerTypeHint}
              </p>
              <MobileSegmented
                label={pt.clinicalRecord.registerTypeHint}
                value={mode === 'reassessment' ? 'reassessment' : 'evolution'}
                options={REGISTER_OPTIONS}
                onChange={setModeOverride}
              />
            </div>
          ) : null}

          {mode === 'initial' ? (
            <AssessmentForm
              physiotherapistId={physiotherapistId}
              patientId={patientId}
              appointmentId={appointmentId}
              recordType="initial_assessment"
              defaultValues={assessmentPrefill}
              lockedSheetType={lockedSheetType}
              onSuccess={() => setModeOverride('evolution')}
            />
          ) : null}
          {mode === 'reassessment' ? (
            <AssessmentForm
              physiotherapistId={physiotherapistId}
              patientId={patientId}
              appointmentId={appointmentId}
              recordType="reassessment"
              defaultValues={assessmentPrefill}
              lockedSheetType={lockedSheetType}
              onSuccess={() => setModeOverride('evolution')}
            />
          ) : null}
          {mode === 'evolution' ? (
            <EvolutionForm
              physiotherapistId={physiotherapistId}
              patientId={patientId}
              appointmentId={appointmentId}
              assessmentSummary={summaryData}
              onSuccess={() => {
                void recordsQuery.refetch()
              }}
            />
          ) : null}
        </div>
      ) : null}

      {tab === 'history' ? (
        recordsQuery.isLoading ? (
          <MobileFirstPaintLoader label="Carregando histórico" />
        ) : recordsQuery.error ? (
          <MobileErrorState
            message="Não foi possível carregar o histórico."
            onRetry={() => recordsQuery.refetch()}
          />
        ) : (
          <ClinicalRecordListNative records={recordsQuery.data ?? []} />
        )
      ) : null}

      {tab === 'comparison' ? (
        comparisonQuery.isLoading ? (
          <MobileFirstPaintLoader label="Carregando comparação" />
        ) : comparisonQuery.error ? (
          <MobileErrorState
            message="Não foi possível carregar a comparação."
            onRetry={() => comparisonQuery.refetch()}
          />
        ) : (
          <AssessmentComparison assessments={comparisonQuery.data ?? []} />
        )
      ) : null}
    </div>
  )
}
