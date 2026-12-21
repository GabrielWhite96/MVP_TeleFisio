import { useMemo, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import {
  getAssessmentsForComparison,
  getClinicalRecords,
  getLatestInitialOrReassessment,
  hasInitialAssessment,
} from '@/entities/clinical-record/api/clinical-record-api'
import { getPatientWithProfile } from '@/entities/patient/api/patient-api'
import type { AssessmentStructuredData } from '@/entities/clinical-record/model/assessment-schema'
import { emptyAssessmentData } from '@/entities/clinical-record/model/defaults'
import { normalizeAssessmentData } from '@/entities/clinical-record/model/normalize-assessment'
import { isAssessmentSheetType } from '@/entities/clinical-record/model/assessment-sheets'
import { queryKeys } from '@/shared/api/query-keys'

export type RecordMode = 'initial' | 'evolution' | 'reassessment'

function parseAssessment(raw: unknown): AssessmentStructuredData | null {
  return normalizeAssessmentData(raw)
}

export function useClinicalRecordWorkspace(patientId: string) {
  const [modeOverride, setModeOverride] = useState<RecordMode | null>(null)

  const hasInitialQuery = useQuery({
    queryKey: [...queryKeys.clinicalRecords(patientId), 'has-initial'],
    queryFn: () => hasInitialAssessment(patientId),
  })

  const recordsQuery = useQuery({
    queryKey: queryKeys.clinicalRecords(patientId),
    queryFn: () => getClinicalRecords(patientId),
  })

  const latestAssessmentQuery = useQuery({
    queryKey: [...queryKeys.clinicalRecords(patientId), 'latest-assessment'],
    queryFn: () => getLatestInitialOrReassessment(patientId),
    enabled: !!hasInitialQuery.data,
  })

  const comparisonQuery = useQuery({
    queryKey: [...queryKeys.clinicalRecords(patientId), 'comparison'],
    queryFn: () => getAssessmentsForComparison(patientId),
  })

  const patientQuery = useQuery({
    queryKey: ['patient-with-profile', patientId],
    queryFn: () => getPatientWithProfile(patientId),
  })

  const mode: RecordMode = useMemo(() => {
    if (hasInitialQuery.data === false) return 'initial'
    if (modeOverride) return modeOverride
    return 'evolution'
  }, [hasInitialQuery.data, modeOverride])

  const assessmentPrefill = useMemo(() => {
    const p = patientQuery.data
    const profile = p?.profiles
    return emptyAssessmentData({
      fullName: profile?.full_name ?? '',
      phone: profile?.phone ?? '',
      identityDocument: p?.identity_document ?? '',
      dateOfBirth: p?.date_of_birth ?? '',
      addressLine1: p?.address_line1 ?? '',
      addressLine2: p?.address_line2 ?? '',
      city: p?.city ?? '',
      province: p?.province ?? '',
      postalCode: p?.postal_code ?? '',
    })
  }, [patientQuery.data])

  const summaryData = parseAssessment(latestAssessmentQuery.data?.structured_data)
  const lockedSheetType = isAssessmentSheetType(patientQuery.data?.assessment_sheet_type)
    ? patientQuery.data.assessment_sheet_type
    : isAssessmentSheetType(summaryData?.sheetType)
      ? summaryData.sheetType
      : ''

  return {
    hasInitialQuery,
    recordsQuery,
    comparisonQuery,
    patientQuery,
    mode,
    setModeOverride,
    assessmentPrefill,
    summaryData,
    lockedSheetType,
  }
}
