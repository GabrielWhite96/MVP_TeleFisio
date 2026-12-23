import { useState } from 'react'
import { useClinicalRecordWorkspace } from '@/features/clinical-record/model/use-clinical-record-workspace'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/shared/ui/tabs'
import { LoadingSpinner } from '@/shared/ui/states'
import { GlassBar } from '@/shared/ui/liquid-glass'
import { pt } from '@/shared/config/i18n/pt'
import { AssessmentForm } from './assessment-form'
import { EvolutionForm } from './evolution-form'
import { ClinicalRecordList } from './clinical-record-list'
import { AssessmentComparison } from './assessment-comparison'

interface ClinicalRecordWorkspaceProps {
  physiotherapistId: string
  patientId: string
  appointmentId?: string
}

type WorkspaceTab = 'form' | 'history' | 'comparison'

export function ClinicalRecordWorkspace({
  physiotherapistId,
  patientId,
  appointmentId,
}: ClinicalRecordWorkspaceProps) {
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
    return <LoadingSpinner className="mx-auto h-8 w-8" />
  }

  return (
    <Tabs
      value={tab}
      onValueChange={(value) => setTab(value as WorkspaceTab)}
      className="space-y-4"
    >
      <TabsList className="w-full sm:w-auto">
        <TabsTrigger value="form">{pt.clinicalRecord.tabForm}</TabsTrigger>
        <TabsTrigger value="history">{pt.clinicalRecord.tabHistory}</TabsTrigger>
        <TabsTrigger value="comparison">{pt.clinicalRecord.tabComparison}</TabsTrigger>
      </TabsList>

      <TabsContent value="form" className="mt-0 space-y-4">
        {hasInitialQuery.data && (
          <div className="flex flex-col gap-2 rounded-2xl border border-[var(--color-border)] bg-[var(--color-card)] p-2 sm:flex-row sm:items-center sm:justify-between sm:gap-3 sm:px-3">
            <p className="px-1 text-xs text-[var(--color-muted-foreground)] sm:text-sm">
              {pt.clinicalRecord.registerTypeHint}
            </p>
            <GlassBar activeSelector="[aria-pressed='true']" className="w-full sm:w-auto">
              <div role="group" aria-label={pt.clinicalRecord.registerTypeHint} className="lg-options">
                <button
                  type="button"
                  aria-pressed={mode === 'evolution'}
                  onClick={() => setModeOverride('evolution')}
                  className="lg-item"
                >
                  {pt.clinicalRecord.evolution}
                </button>
                <button
                  type="button"
                  aria-pressed={mode === 'reassessment'}
                  onClick={() => setModeOverride('reassessment')}
                  className="lg-item"
                >
                  {pt.clinicalRecord.newReassessment}
                </button>
              </div>
            </GlassBar>
          </div>
        )}

        {mode === 'initial' && (
          <AssessmentForm
            physiotherapistId={physiotherapistId}
            patientId={patientId}
            appointmentId={appointmentId}
            recordType="initial_assessment"
            defaultValues={assessmentPrefill}
            lockedSheetType={lockedSheetType}
            onSuccess={() => setModeOverride('evolution')}
          />
        )}
        {mode === 'reassessment' && (
          <AssessmentForm
            physiotherapistId={physiotherapistId}
            patientId={patientId}
            appointmentId={appointmentId}
            recordType="reassessment"
            defaultValues={assessmentPrefill}
            lockedSheetType={lockedSheetType}
            onSuccess={() => setModeOverride('evolution')}
          />
        )}
        {mode === 'evolution' && (
          <EvolutionForm
            physiotherapistId={physiotherapistId}
            patientId={patientId}
            appointmentId={appointmentId}
            assessmentSummary={summaryData}
            onSuccess={() => {
              void recordsQuery.refetch()
            }}
          />
        )}
      </TabsContent>

      <TabsContent value="history" className="mt-0">
        {recordsQuery.isLoading ? (
          <LoadingSpinner className="mx-auto h-8 w-8" />
        ) : (
          <ClinicalRecordList records={recordsQuery.data ?? []} />
        )}
      </TabsContent>

      <TabsContent value="comparison" className="mt-0">
        {comparisonQuery.isLoading ? (
          <LoadingSpinner className="mx-auto h-8 w-8" />
        ) : (
          <AssessmentComparison assessments={comparisonQuery.data ?? []} />
        )}
      </TabsContent>
    </Tabs>
  )
}

/** @deprecated Use ClinicalRecordWorkspace — kept as thin re-export for existing imports. */
export { ClinicalRecordWorkspace as ClinicalRecordForm }
