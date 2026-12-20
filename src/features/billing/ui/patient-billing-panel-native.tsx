import { useId } from 'react'
import type { UseFormReturn } from 'react-hook-form'
import { chargeRemainingCents } from '@/entities/billing/api/billing-api'
import {
  BILLING_MODE_OPTIONS,
  METHOD_OPTIONS,
  agreementSummary,
  chargeLabel,
  formatWeekLabel,
  money,
  usePatientBilling,
  type AgreementForm,
  type ExtraChargeForm,
  type PaymentForm,
} from '@/features/billing/model/patient-billing-state'
import { formatDateTime } from '@/shared/lib/dates'
import { cn } from '@/shared/lib/utils'
import { BANKNOTE_METHOD_LABELS } from '@/shared/config/routes'
import { Badge } from '@/shared/ui/badge'
import { Input, Textarea } from '@/shared/ui/input'
import {
  MobileConfirmSheet,
  MobileField,
  MobilePanel,
  MobilePrimaryButton,
  MobileSecondaryButton,
  MobileSegmented,
  MobileSheetActions,
} from '@/widgets/layout/mobile-physio/mobile-controls'
import { MobileSheet } from '@/widgets/layout/mobile-physio/mobile-sheet'
import {
  MobileEmptyState,
  MobileErrorState,
  MobileFirstPaintLoader,
} from '@/widgets/layout/mobile-physio/mobile-states'

interface PatientBillingPanelNativeProps {
  patientId: string
  physiotherapistId: string
}

function MutationError({ error }: { error: unknown }) {
  if (!error) return null
  return (
    <p role="alert" className="text-sm text-[var(--color-destructive)]">
      {(error as Error).message}
    </p>
  )
}

function AgreementFieldsNative({ form }: { form: UseFormReturn<AgreementForm> }) {
  const priceId = useId()
  const notesId = useId()
  const billingMode = form.watch('billingMode')
  const preferredMethod = form.watch('preferredMethod')

  return (
    <div className="flex flex-col gap-4">
      <MobileField
        label="Quanto cobra por sessão?"
        htmlFor={priceId}
        error={form.formState.errors.sessionPrice?.message}
      >
        <Input
          id={priceId}
          type="number"
          inputMode="decimal"
          step="0.01"
          min="0"
          autoComplete="off"
          spellCheck={false}
          {...form.register('sessionPrice')}
        />
      </MobileField>
      <div className="space-y-1.5">
        <p className="text-sm font-medium">Como o paciente paga</p>
        <MobileSegmented
          label="Como o paciente paga"
          value={billingMode}
          options={BILLING_MODE_OPTIONS}
          onChange={(value) => form.setValue('billingMode', value)}
        />
      </div>
      <div className="space-y-1.5">
        <p className="text-sm font-medium">Forma mais comum</p>
        <MobileSegmented
          label="Forma mais comum"
          value={preferredMethod}
          options={METHOD_OPTIONS}
          onChange={(value) => form.setValue('preferredMethod', value)}
        />
      </div>
      <MobileField label="Observação (opcional)" htmlFor={notesId}>
        <Textarea
          id={notesId}
          rows={2}
          autoComplete="off"
          placeholder="Ex.: paga toda sexta no Pix"
          {...form.register('notes')}
        />
      </MobileField>
    </div>
  )
}

function PaymentSheet({
  open,
  onClose,
  form,
  balanceLabel,
  isPending,
  error,
  onSubmit,
}: {
  open: boolean
  onClose: () => void
  form: UseFormReturn<PaymentForm>
  balanceLabel: string
  isPending: boolean
  error: unknown
  onSubmit: (data: PaymentForm) => void
}) {
  const amountId = useId()
  const paidAtId = useId()
  const noteId = useId()
  const method = form.watch('method')

  return (
    <MobileSheet
      open={open}
      onClose={onClose}
      title="Registrar pagamento"
      subtitle={`Em aberto agora: ${balanceLabel}`}
    >
      <form className="flex flex-col gap-4" onSubmit={form.handleSubmit(onSubmit)}>
        <p className="text-sm text-[var(--color-muted-foreground)]">
          O valor é abatido das sessões mais antigas em aberto.
        </p>
        <MobileField label="Quanto recebeu" htmlFor={amountId} error={form.formState.errors.amount?.message}>
          <Input
            id={amountId}
            type="number"
            inputMode="decimal"
            step="0.01"
            min="0.01"
            autoComplete="off"
            spellCheck={false}
            {...form.register('amount')}
          />
        </MobileField>
        <div className="space-y-1.5">
          <p className="text-sm font-medium">Como pagou</p>
          <MobileSegmented
            label="Como pagou"
            value={method}
            options={METHOD_OPTIONS}
            onChange={(value) => form.setValue('method', value)}
          />
        </div>
        <MobileField label="Quando recebeu" htmlFor={paidAtId} error={form.formState.errors.paidAt?.message}>
          <Input id={paidAtId} type="datetime-local" autoComplete="off" {...form.register('paidAt')} />
        </MobileField>
        <MobileField label="Observação (opcional)" htmlFor={noteId}>
          <Input id={noteId} autoComplete="off" placeholder="Ex.: pagou metade hoje" {...form.register('note')} />
        </MobileField>
        <MutationError error={error} />
        <MobileSheetActions>
          <MobilePrimaryButton type="submit" disabled={isPending}>
            {isPending ? 'Registrando…' : 'Registrar pagamento'}
          </MobilePrimaryButton>
          <MobileSecondaryButton type="button" variant="ghost" onClick={onClose}>
            Cancelar
          </MobileSecondaryButton>
        </MobileSheetActions>
      </form>
    </MobileSheet>
  )
}

function ExtraChargeSheet({
  open,
  onClose,
  form,
  isPending,
  error,
  onSubmit,
}: {
  open: boolean
  onClose: () => void
  form: UseFormReturn<ExtraChargeForm>
  isPending: boolean
  error: unknown
  onSubmit: (data: ExtraChargeForm) => void
}) {
  const amountId = useId()
  const descriptionId = useId()

  return (
    <MobileSheet
      open={open}
      onClose={onClose}
      title="Cobrança extra"
      subtitle="Para valores que não vêm de uma sessão"
    >
      <form className="flex flex-col gap-4" onSubmit={form.handleSubmit(onSubmit)}>
        <p className="text-sm text-[var(--color-muted-foreground)]">
          Use para material, deslocamento ou outro valor avulso.
        </p>
        <MobileField label="Valor" htmlFor={amountId} error={form.formState.errors.amount?.message}>
          <Input
            id={amountId}
            type="number"
            inputMode="decimal"
            step="0.01"
            min="0.01"
            autoComplete="off"
            spellCheck={false}
            {...form.register('amount')}
          />
        </MobileField>
        <MobileField label="O que é (opcional)" htmlFor={descriptionId}>
          <Input
            id={descriptionId}
            autoComplete="off"
            placeholder="Ex.: deslocamento"
            {...form.register('description')}
          />
        </MobileField>
        <MutationError error={error} />
        <MobileSheetActions>
          <MobilePrimaryButton type="submit" disabled={isPending}>
            {isPending ? 'Adicionando…' : 'Adicionar cobrança'}
          </MobilePrimaryButton>
          <MobileSecondaryButton type="button" variant="ghost" onClick={onClose}>
            Cancelar
          </MobileSecondaryButton>
        </MobileSheetActions>
      </form>
    </MobileSheet>
  )
}

export function PatientBillingPanelNative({ patientId, physiotherapistId }: PatientBillingPanelNativeProps) {
  const {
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
  } = usePatientBilling(patientId, physiotherapistId)

  if (summaryQuery.isLoading) {
    return <MobileFirstPaintLoader label="Carregando financeiro" />
  }

  if (summaryQuery.error) {
    return (
      <MobileErrorState
        message="Não foi possível carregar o financeiro."
        onRetry={() => summaryQuery.refetch()}
      />
    )
  }

  const summary = summaryQuery.data!
  const agreement = summary.agreement

  if (!agreement) {
    return (
      <MobilePanel
        title="Valor da sessão"
        description="Defina quanto este paciente paga. Depois, é só marcar quando receber."
      >
        <form
          className="flex flex-col gap-4"
          onSubmit={agreementForm.handleSubmit((data) => saveAgreement.mutate(data))}
        >
          <AgreementFieldsNative form={agreementForm} />
          <MutationError error={saveAgreement.error} />
          <MobilePrimaryButton type="submit" disabled={saveAgreement.isPending}>
            {saveAgreement.isPending ? 'Salvando…' : 'Salvar valor da sessão'}
          </MobilePrimaryButton>
        </form>
      </MobilePanel>
    )
  }

  const hasBalance = summary.balanceCents > 0

  return (
    <div className="flex flex-col gap-4">
      <MobilePanel>
        <div>
          <p className="text-sm text-[var(--color-muted-foreground)]">
            {hasBalance ? 'Falta receber' : 'Tudo em dia'}
          </p>
          <p
            className={cn(
              'text-3xl font-semibold tabular-nums tracking-tight',
              hasBalance && 'text-[var(--color-destructive)]'
            )}
            aria-live="polite"
          >
            {money(summary.balanceCents, currency)}
          </p>
          <p className="mt-1 text-sm text-[var(--color-muted-foreground)]">
            {hasBalance
              ? `${summary.openChargesCount} ${summary.openChargesCount === 1 ? 'item em aberto' : 'itens em aberto'}`
              : 'Nenhuma sessão em aberto'}
            {summary.paidCents > 0 && ` · já recebeu ${money(summary.paidCents, currency)}`}
          </p>
        </div>
        {hasBalance ? (
          <MobilePrimaryButton type="button" onClick={openPaymentDialog}>
            Registrar pagamento
          </MobilePrimaryButton>
        ) : null}
        <div className="flex items-center justify-between gap-2 border-t border-[color-mix(in_oklab,var(--color-ink)_8%,transparent)] pt-3">
          <p className="min-w-0 text-sm text-[var(--color-muted-foreground)]">
            {agreementSummary(agreement, currency)}
            {agreement.notes ? ` · ${agreement.notes}` : ''}
          </p>
          <MobileSecondaryButton
            type="button"
            variant="ghost"
            className="w-auto shrink-0"
            onClick={openAgreementEditor}
          >
            Alterar valor
          </MobileSecondaryButton>
        </div>
      </MobilePanel>

      <MobilePanel
        title="A receber"
        description="Toque em Recebi quando o paciente pagar aquela sessão."
      >
        {!weekGroups.length ? (
          <MobileEmptyState
            className="py-6"
            title="Nada em aberto"
            description="Ao agendar uma sessão, o valor aparece aqui para você marcar como pago."
          />
        ) : (
          weekGroups.map((group) => (
            <div key={group.weekOf} className="flex flex-col gap-2">
              <div className="flex items-baseline justify-between gap-2">
                <p className="text-sm font-medium">{formatWeekLabel(group.weekOf)}</p>
                <p className="text-xs tabular-nums text-[var(--color-muted-foreground)]">
                  {money(group.dueCents, currency)} nesta semana
                </p>
              </div>
              {agreement.billing_mode === 'weekly' && group.charges.length > 1 ? (
                <MobileSecondaryButton
                  type="button"
                  disabled={paying || group.dueCents <= 0}
                  onClick={() => weekPayMutation.mutate(group.weekOf)}
                >
                  {weekPayMutation.isPending ? 'Registrando…' : 'Recebi a semana'}
                </MobileSecondaryButton>
              ) : null}
              {group.charges.map((charge) => {
                const remaining = chargeRemainingCents(charge)
                return (
                  <div
                    key={charge.id}
                    className="flex items-center justify-between gap-3 rounded-2xl bg-[color-mix(in_oklab,var(--color-ink)_4%,transparent)] py-1.5 pl-3 pr-1.5"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium">{chargeLabel(charge)}</p>
                      <p className="text-xs tabular-nums text-[var(--color-muted-foreground)]">
                        {money(charge.amount_cents, currency)}
                        {charge.amount_paid_cents > 0 && (
                          <> · pago {money(charge.amount_paid_cents, currency)} · falta {money(remaining, currency)}</>
                        )}
                      </p>
                      {charge.status === 'partial' ? (
                        <Badge variant="secondary" className="mt-1">
                          Pago em parte
                        </Badge>
                      ) : null}
                    </div>
                    <MobileSecondaryButton
                      type="button"
                      className="w-auto shrink-0"
                      disabled={paying || remaining <= 0}
                      aria-label={`Recebi ${chargeLabel(charge)}`}
                      onClick={() => payChargeMutation.mutate(charge.id)}
                    >
                      {payChargeMutation.isPending ? 'Registrando…' : 'Recebi'}
                    </MobileSecondaryButton>
                  </div>
                )
              })}
            </div>
          ))
        )}
        <MobileSecondaryButton type="button" onClick={openExtraChargeDialog}>
          Cobrança extra
        </MobileSecondaryButton>
      </MobilePanel>

      <MobilePanel
        title="Pagamentos"
        description="O que você já registrou. Dá para desfazer se marcou por engano."
      >
        {!summary.receipts.length ? (
          <MobileEmptyState
            className="py-6"
            title="Nenhum pagamento ainda"
            description="Quando o paciente pagar, o registro aparece aqui."
          />
        ) : (
          summary.receipts.map((receipt) => (
            <div key={receipt.id} className="flex items-center justify-between gap-2">
              <div className="min-w-0">
                <p className="font-medium tabular-nums">{money(receipt.amount_cents, currency)}</p>
                <p className="text-sm text-[var(--color-muted-foreground)]">
                  {BANKNOTE_METHOD_LABELS[receipt.method]} · {formatDateTime(receipt.paid_at)}
                  {receipt.note ? ` · ${receipt.note}` : ''}
                </p>
              </div>
              <MobileSecondaryButton
                type="button"
                variant="ghost"
                className="w-auto shrink-0"
                onClick={() => setReceiptToUndo(receipt)}
              >
                Desfazer
              </MobileSecondaryButton>
            </div>
          ))
        )}
      </MobilePanel>

      <MobileSheet
        open={agreementOpen}
        onClose={() => setAgreementOpen(false)}
        title="Valor da sessão"
        subtitle="Vale para as próximas sessões"
      >
        <form
          className="flex flex-col gap-4"
          onSubmit={agreementForm.handleSubmit((data) => saveAgreement.mutate(data))}
        >
          <AgreementFieldsNative form={agreementForm} />
          <MutationError error={saveAgreement.error} />
          <MobileSheetActions>
            <MobilePrimaryButton type="submit" disabled={saveAgreement.isPending}>
              {saveAgreement.isPending ? 'Salvando…' : 'Salvar'}
            </MobilePrimaryButton>
            <MobileSecondaryButton type="button" variant="ghost" onClick={() => setAgreementOpen(false)}>
              Cancelar
            </MobileSecondaryButton>
          </MobileSheetActions>
        </form>
      </MobileSheet>

      <PaymentSheet
        open={paymentOpen}
        onClose={() => setPaymentOpen(false)}
        form={paymentForm}
        balanceLabel={money(summary.balanceCents, currency)}
        isPending={partialPayMutation.isPending}
        error={partialPayMutation.error}
        onSubmit={(data) => partialPayMutation.mutate(data)}
      />

      <ExtraChargeSheet
        open={extraChargeOpen}
        onClose={() => setExtraChargeOpen(false)}
        form={extraChargeForm}
        isPending={manualChargeMutation.isPending}
        error={manualChargeMutation.error}
        onSubmit={(data) => manualChargeMutation.mutate(data)}
      />

      <MobileConfirmSheet
        open={!!receiptToUndo}
        onClose={() => setReceiptToUndo(null)}
        title="Desfazer este pagamento?"
        description={
          receiptToUndo
            ? `${money(receiptToUndo.amount_cents, currency)} volta para o que falta receber.`
            : 'O valor volta para o que falta receber.'
        }
        confirmLabel={deleteReceiptMutation.isPending ? 'Desfazendo…' : 'Desfazer pagamento'}
        cancelLabel="Manter pagamento"
        pending={deleteReceiptMutation.isPending}
        error={deleteReceiptMutation.isError ? (deleteReceiptMutation.error as Error).message : null}
        onConfirm={() => receiptToUndo && deleteReceiptMutation.mutate(receiptToUndo.id)}
      />
    </div>
  )
}
