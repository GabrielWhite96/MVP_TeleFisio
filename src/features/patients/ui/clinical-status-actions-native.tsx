import { useMutation, useQueryClient } from '@tanstack/react-query'
import { updatePatientClinicalStatus } from '@/entities/patient/api/patient-api'
import { queryKeys } from '@/shared/api/query-keys'
import { pt } from '@/shared/config/i18n/pt'
import type { PatientClinicalStatus } from '@/shared/types/database'
import {
  MobilePrimaryButton,
  MobileSecondaryButton,
} from '@/widgets/layout/mobile-physio/mobile-controls'

export function ClinicalStatusActionsNative({
  patientId,
  physiotherapistId,
  status,
}: {
  patientId: string
  physiotherapistId: string
  status: PatientClinicalStatus
}) {
  const queryClient = useQueryClient()
  const mutation = useMutation({
    mutationFn: (next: PatientClinicalStatus) => updatePatientClinicalStatus(patientId, next),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: queryKeys.patientDetail(patientId) })
      await queryClient.invalidateQueries({ queryKey: queryKeys.physioPatients(physiotherapistId) })
      await queryClient.invalidateQueries({ queryKey: queryKeys.physioPatientStats(physiotherapistId) })
    },
  })

  const canPause = status === 'in_treatment' || status === 'reassessment'
  const canResume = status === 'paused'
  const canReturn = status === 'reassessment'

  if (!canPause && !canResume && !canReturn) return null

  return (
    <div className="mt-3 flex flex-col gap-2">
      {canReturn ? (
        <MobilePrimaryButton
          type="button"
          disabled={mutation.isPending}
          onClick={() => mutation.mutate('in_treatment')}
        >
          {pt.physio.returnToTreatment}
        </MobilePrimaryButton>
      ) : null}
      {canResume ? (
        <MobilePrimaryButton
          type="button"
          disabled={mutation.isPending}
          onClick={() => mutation.mutate('in_treatment')}
        >
          {pt.physio.resumeTreatment}
        </MobilePrimaryButton>
      ) : null}
      {canPause ? (
        <MobileSecondaryButton
          type="button"
          disabled={mutation.isPending}
          onClick={() => mutation.mutate('paused')}
        >
          {pt.physio.pauseTreatment}
        </MobileSecondaryButton>
      ) : null}
      {mutation.error ? (
        <p role="alert" className="text-sm text-[var(--color-destructive)]">
          {(mutation.error as Error).message}
        </p>
      ) : null}
    </div>
  )
}
