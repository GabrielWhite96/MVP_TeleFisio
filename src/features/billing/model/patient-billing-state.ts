import { useMemo, useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import {
  createManualCharge,
  deleteReceipt,
  getPatientBillingSummary,
  groupOpenChargesByWeek,
  markChargesPaid,
  markWeekPaid,
  registerPayment,
  upsertBillingAgreement,
  weekEndOf,
  type BillingAgreement,
  type BillingCharge,
  type BillingMode,
  type PaymentMethodKind,
  type PaymentReceipt,
} from '@/entities/billing/api/billing-api'
import { queryKeys } from '@/shared/api/query-keys'
import { formatDate, formatDateTime } from '@/shared/lib/dates'
import { formatMoney } from '@/shared/lib/money'
import { BANKNOTE_METHOD_LABELS } from '@/shared/config/routes'

export const agreementSchema = z.object({
  billingMode: z.enum(['per_session', 'weekly']),
  sessionPrice: z.coerce.number().min(0, 'Informe o valor da sessão'),
  preferredMethod: z.enum(['pix', 'cash', 'other']),
  notes: z.string().optional(),
})

export const paymentSchema = z.object({
  amount: z.coerce.number().positive('Informe um valor maior que zero'),
  method: z.enum(['pix', 'cash', 'other']),
  paidAt: z.string().min(1, 'Informe quando recebeu'),
  note: z.string().optional(),
})

export const extraChargeSchema = z.object({
  amount: z.coerce.number().positive('Informe um valor maior que zero'),
  description: z.string().optional(),
})

export type AgreementForm = z.infer<typeof agreementSchema>
export type PaymentForm = z.infer<typeof paymentSchema>
export type ExtraChargeForm = z.infer<typeof extraChargeSchema>

export const METHOD_OPTIONS: Array<{ value: PaymentMethodKind; label: string }> = [
  { value: 'pix', label: 'Pix' },
  { value: 'cash', label: 'Dinheiro' },
  { value: 'other', label: 'Outro' },
]

export const BILLING_MODE_OPTIONS: Array<{ value: BillingMode; label: string; hint: string }> = [
  { value: 'per_session', label: 'Cada sessão', hint: 'Marca o pagamento depois de cada consulta' },
  { value: 'weekly', label: 'A semana', hint: 'Recebe as sessões da semana de uma vez' },
]

export function money(cents: number, currency = 'BRL') {
  return formatMoney(cents, currency, 'pt-BR')
}

export function localDateTimeValue(date = new Date()) {
  const pad = (value: number) => String(value).padStart(2, '0')
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`
}

export function formatWeekLabel(weekOf: string) {
  return `${formatDate(`${weekOf}T12:00:00`, 'd MMM')} a ${formatDate(`${weekEndOf(weekOf)}T12:00:00`, 'd MMM')}`
}

export function chargeLabel(charge: BillingCharge) {
  if (charge.kind === 'manual') {
    const description = charge.description?.trim()
    if (description && !['Cobrança avulsa', 'Cobrança manual'].includes(description)) {
      return description
    }
    return 'Cobrança extra'
  }
  if (charge.appointment?.scheduled_at) {
    return `Sessão · ${formatDateTime(charge.appointment.scheduled_at)}`
  }
  return charge.description?.trim() || 'Sessão'
}

export function agreementSummary(agreement: BillingAgreement, currency: string) {
  const method = agreement.preferred_method
    ? BANKNOTE_METHOD_LABELS[agreement.preferred_method]
    : null
  const parts = [
    `${money(agreement.session_price_cents, currency)} por sessão`,
    agreement.billing_mode === 'weekly' ? 'Paga a semana' : 'Paga cada sessão',
  ]
  if (method) parts.splice(1, 0, method)
  return parts.join(' · ')
}

export function usePatientBilling(patientId: string, physiotherapistId: string) {
  const queryClient = useQueryClient()
  const [agreementOpen, setAgreementOpen] = useState(false)
  const [paymentOpen, setPaymentOpen] = useState(false)
  const [extraChargeOpen, setExtraChargeOpen] = useState(false)
  const [receiptToUndo, setReceiptToUndo] = useState<PaymentReceipt | null>(null)

  const summaryQuery = useQuery({
    queryKey: queryKeys.patientBilling(patientId),
    queryFn: () => getPatientBillingSummary(patientId),
  })

  const invalidate = () => {
    queryClient.invalidateQueries({ queryKey: queryKeys.patientBilling(patientId) })
    queryClient.invalidateQueries({ queryKey: queryKeys.physioBillingOverview(physiotherapistId) })
  }

  const agreementForm = useForm<AgreementForm>({
    resolver: zodResolver(agreementSchema),
    defaultValues: {
      billingMode: 'weekly',
      sessionPrice: 150,
      preferredMethod: 'pix',
      notes: '',
    },
  })

  const paymentForm = useForm<PaymentForm>({
    resolver: zodResolver(paymentSchema),
    defaultValues: {
      amount: undefined as unknown as number,
      method: 'pix',
      paidAt: localDateTimeValue(),
      note: '',
    },
  })

  const extraChargeForm = useForm<ExtraChargeForm>({
    resolver: zodResolver(extraChargeSchema),
    defaultValues: {
      amount: undefined as unknown as number,
      description: '',
    },
  })

  const saveAgreement = useMutation({
    mutationFn: (data: AgreementForm) =>
      upsertBillingAgreement({
        patientId,
        physiotherapistId,
        billingMode: data.billingMode,
        sessionPriceCents: Math.round(data.sessionPrice * 100),
        preferredMethod: data.preferredMethod,
        notes: data.notes || null,
      }),
    onSuccess: () => {
      setAgreementOpen(false)
      invalidate()
    },
  })

  const weekPayMutation = useMutation({
    mutationFn: (weekOf: string) =>
      markWeekPaid({
        patientId,
        physiotherapistId,
        weekOf,
        method: summaryQuery.data?.agreement?.preferred_method ?? 'pix',
      }),
    onSuccess: invalidate,
  })

  const payChargeMutation = useMutation({
    mutationFn: (chargeId: string) =>
      markChargesPaid({
        patientId,
        physiotherapistId,
        chargeIds: [chargeId],
        method: summaryQuery.data?.agreement?.preferred_method ?? 'pix',
      }),
    onSuccess: invalidate,
  })

  const partialPayMutation = useMutation({
    mutationFn: (data: PaymentForm) =>
      registerPayment({
        patientId,
        physiotherapistId,
        amountCents: Math.round(data.amount * 100),
        method: data.method,
        paidAt: new Date(data.paidAt).toISOString(),
        note: data.note || undefined,
      }),
    onSuccess: () => {
      setPaymentOpen(false)
      invalidate()
    },
  })

  const manualChargeMutation = useMutation({
    mutationFn: (data: ExtraChargeForm) =>
      createManualCharge({
        patientId,
        physiotherapistId,
        amountCents: Math.round(data.amount * 100),
        description: data.description?.trim() || 'Cobrança extra',
      }),
    onSuccess: () => {
      setExtraChargeOpen(false)
      extraChargeForm.reset({ amount: undefined as unknown as number, description: '' })
      invalidate()
    },
  })

  const deleteReceiptMutation = useMutation({
    mutationFn: deleteReceipt,
    onSuccess: () => {
      setReceiptToUndo(null)
      invalidate()
    },
  })

  const currency = summaryQuery.data?.agreement?.currency ?? 'BRL'
  const weekGroups = useMemo(
    () => groupOpenChargesByWeek(summaryQuery.data?.charges ?? []),
    [summaryQuery.data?.charges]
  )
  const paying = payChargeMutation.isPending || weekPayMutation.isPending

  function fillAgreementForm(current?: BillingAgreement | null) {
    agreementForm.reset(
      current
        ? {
            billingMode: current.billing_mode,
            sessionPrice: current.session_price_cents / 100,
            preferredMethod: current.preferred_method ?? 'pix',
            notes: current.notes ?? '',
          }
        : {
            billingMode: 'weekly',
            sessionPrice: 150,
            preferredMethod: 'pix',
            notes: '',
          }
    )
  }

  function openAgreementEditor() {
    fillAgreementForm(summaryQuery.data?.agreement)
    setAgreementOpen(true)
  }

  function openPaymentDialog() {
    const summary = summaryQuery.data
    paymentForm.reset({
      amount: (summary?.balanceCents ?? 0) / 100,
      method: summary?.agreement?.preferred_method ?? 'pix',
      paidAt: localDateTimeValue(),
      note: '',
    })
    setPaymentOpen(true)
  }

  function openExtraChargeDialog() {
    extraChargeForm.reset({ amount: undefined as unknown as number, description: '' })
    setExtraChargeOpen(true)
  }

  return {
    summaryQuery,
    agreementForm,
    paymentForm,
    extraChargeForm,
    agreementOpen,
    setAgreementOpen,
    paymentOpen,
    setPaymentOpen,
    extraChargeOpen,
    setExtraChargeOpen,
    receiptToUndo,
    setReceiptToUndo,
    saveAgreement,
    weekPayMutation,
    payChargeMutation,
    partialPayMutation,
    manualChargeMutation,
    deleteReceiptMutation,
    currency,
    weekGroups,
    paying,
    openAgreementEditor,
    openPaymentDialog,
    openExtraChargeDialog,
  }
}
