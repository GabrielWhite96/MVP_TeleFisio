import { useState } from 'react'
import { useClinicalRecordWorkspace } from '@/features/clinical-record/model/use-clinical-record-workspace'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/shared/ui/tabs'
import { LoadingSpinner } from '@/shared/ui/states'
import { cn } from '@/shared/lib/utils'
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
      <TabsList className="w-full justify-start sm:w-auto">
        <TabsTrigger value="form">{pt.clinicalRecord.tabForm}</TabsTrigger>
        <TabsTrigger value="history">{pt.clinicalRecord.tabHistory}</TabsTrigger>
        <TabsTrigger value="comparison">{pt.clinicalRecord.tabComparison}</TabsTrigger>
      </TabsList>

      <TabsContent value="form" className="mt-0 space-y-4">
        {hasInitialQuery.data && (
          <div className="flex flex-col gap-2 rounded-lg border border-[var(--color-border)] bg-[var(--color-muted)]/30 p-2 sm:flex-row sm:items-center sm:justify-between sm:gap-3 sm:px-3">
            <p className="px-1 text-xs text-[var(--color-muted-foreground)] sm:text-sm">
              {pt.clinicalRecord.registerTypeHint}
            </p>
            <div
              role="group"
              aria-label={pt.clinicalRecord.registerTypeHint}
              className="inline-flex w-full rounded-md bg-[var(--color-muted)] p-1 sm:w-auto"
            >
              <button
                type="button"
                onClick={() => setModeOverride('evolution')}
                className={cn(
                  'flex-1 rounded-sm px-3 py-1.5 text-sm font-medium transition-all sm:flex-none',
                  mode === 'evolution'
                    ? 'bg-[var(--color-card)] shadow-sm'
                    : 'text-[var(--color-muted-foreground)] hover:text-[var(--color-foreground)]'
                )}
              >
                {pt.clinicalRecord.evolution}
              </button>
              <button
                type="button"
                onClick={() => setModeOverride('reassessment')}
                className={cn(
                  'flex-1 rounded-sm px-3 py-1.5 text-sm font-medium transition-all sm:flex-none',
                  mode === 'reassessment'
                    ? 'bg-[var(--color-card)] shadow-sm'
                    : 'text-[var(--color-muted-foreground)] hover:text-[var(--color-foreground)]'
                )}
              >
                {pt.clinicalRecord.newReassessment}
              </button>
            </div>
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
