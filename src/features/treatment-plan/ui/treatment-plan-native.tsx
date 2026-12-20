import { useState, type ReactNode } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Plus } from 'lucide-react'
import { differenceInCalendarWeeks, parseISO } from 'date-fns'
import {
  dischargeTreatmentPlan,
  getActiveTreatmentPlan,
  getTreatmentGoals,
} from '@/entities/treatment-plan/api/treatment-plan-api'
import type { GoalMetricType } from '@/entities/treatment-plan/api/treatment-plan-api'
import {
  EMPTY_GOAL,
  METRIC_TYPES,
  useTreatmentPlanForm,
} from '@/features/treatment-plan/model/use-treatment-plan-form'
import { queryKeys } from '@/shared/api/query-keys'
import { GOAL_METRIC_LABELS } from '@/shared/config/routes'
import { pt } from '@/shared/config/i18n/pt'
import { Badge } from '@/shared/ui/badge'
import { Input } from '@/shared/ui/input'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/shared/ui/select'
import {
  MobileConfirmSheet,
  MobileField,
  MobilePanel,
  MobilePrimaryButton,
  MobileSecondaryButton,
} from '@/widgets/layout/mobile-physio/mobile-controls'
import { MobileSheet } from '@/widgets/layout/mobile-physio/mobile-sheet'
import {
  MobileEmptyState,
  MobileErrorState,
  MobileFirstPaintLoader,
} from '@/widgets/layout/mobile-physio/mobile-states'

const STATUS_LABELS: Record<string, string> = {
  active: pt.treatmentPlan.active,
  completed: pt.treatmentPlan.completed,
  paused: pt.treatmentPlan.paused,
  discharged: 'Alta',
}

function goalProgress(current: number | null, target: number | null): number {
  if (target == null || target <= 0) return 0
  return Math.min(100, Math.round(((current ?? 0) / target) * 100))
}

function useActivePlan(patientId: string) {
  return useQuery({
    queryKey: queryKeys.activeTreatmentPlan(patientId),
    queryFn: () => getActiveTreatmentPlan(patientId),
    enabled: !!patientId,
  })
}

export function TreatmentPlanCardNative({
  patientId,
  emptyAction,
}: {
  patientId: string
  emptyAction?: ReactNode
}) {
  const planQuery = useActivePlan(patientId)
  const goalsQuery = useQuery({
    queryKey: queryKeys.treatmentGoals(planQuery.data?.id ?? ''),
    queryFn: () => getTreatmentGoals(planQuery.data!.id),
    enabled: !!planQuery.data?.id,
  })

  if (planQuery.isLoading) return <MobileFirstPaintLoader label="Carregando plano" />
  if (planQuery.error) {
    return (
      <MobileErrorState
        message="Não foi possível carregar o plano de tratamento."
        onRetry={() => planQuery.refetch()}
      />
    )
  }

  const plan = planQuery.data
  if (!plan) {
    return (
      <MobileEmptyState
        title={pt.treatmentPlan.noPlan}
        description="Crie um plano com objetivo e metas para acompanhar a evolução."
        action={emptyAction}
      />
    )
  }

  const elapsed = differenceInCalendarWeeks(new Date(), parseISO(plan.started_at)) + 1
  const currentWeek = Math.min(Math.max(elapsed, 1), plan.duration_weeks)

  return (
    <MobilePanel
      title={pt.treatmentPlan.title}
      description={plan.primary_goal}
      action={<Badge variant="success">{STATUS_LABELS[plan.status] ?? plan.status}</Badge>}
    >
      {plan.condition ? (
        <p className="text-sm">
          <span className="font-medium">{pt.treatmentPlan.condition}: </span>
          {plan.condition}
        </p>
      ) : null}
      <p className="text-sm text-[var(--color-muted-foreground)]">
        {pt.treatmentPlan.weekOf} {currentWeek} {pt.treatmentPlan.of} {plan.duration_weeks} · {plan.frequency}
      </p>

      <div className="space-y-3">
        <h3 className="text-sm font-medium">{pt.treatmentPlan.progress}</h3>
        {goalsQuery.isLoading ? (
          <MobileFirstPaintLoader label="Carregando metas" className="py-6" />
        ) : goalsQuery.error ? (
          <MobileErrorState
            message="Não foi possível carregar as metas."
            onRetry={() => goalsQuery.refetch()}
            className="py-4"
          />
        ) : !goalsQuery.data?.length ? (
          <p className="text-sm text-[var(--color-muted-foreground)]">Nenhuma meta cadastrada neste plano.</p>
        ) : (
          goalsQuery.data.map((goal) => {
            const pct = goalProgress(goal.current_value, goal.target_value)
            return (
              <div key={goal.id} className="space-y-1.5">
                <p className="text-sm font-medium">{goal.title}</p>
                <p className="text-xs text-[var(--color-muted-foreground)]">
                  {goal.current_value ?? 0}
                  {goal.target_value != null ? ` / ${goal.target_value}` : ''}
                  {goal.unit ? ` ${goal.unit}` : ''}
                  {' · '}
                  {GOAL_METRIC_LABELS[goal.metric_type] ?? goal.metric_type}
                </p>
                <div
                  role="progressbar"
                  aria-label={goal.title}
                  aria-valuemin={0}
                  aria-valuemax={100}
                  aria-valuenow={pct}
                  className="h-2 overflow-hidden rounded-full bg-[var(--color-muted)]"
                >
                  <div className="h-full rounded-full bg-[var(--color-primary)]" style={{ width: `${pct}%` }} />
                </div>
              </div>
            )
          })
        )}
      </div>
    </MobilePanel>
  )
}

export function DischargePlanActionNative({ patientId }: { patientId: string }) {
  const [open, setOpen] = useState(false)
  const queryClient = useQueryClient()
  const planQuery = useActivePlan(patientId)

  const mutation = useMutation({
    mutationFn: () => dischargeTreatmentPlan(planQuery.data!.id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.activeTreatmentPlan(patientId) })
      queryClient.invalidateQueries({ queryKey: queryKeys.treatmentPlans(patientId) })
      queryClient.invalidateQueries({ queryKey: ['physio-patient-stats'] })
      setOpen(false)
    },
  })

  if (!planQuery.data) return null

  return (
    <>
      <MobileSecondaryButton type="button" onClick={() => setOpen(true)}>
        Registrar alta
      </MobileSecondaryButton>
      <MobileConfirmSheet
        open={open}
        onClose={() => setOpen(false)}
        title="Registrar alta"
        description="O plano de tratamento será encerrado e o paciente deixa de ter um plano ativo. Deseja continuar?"
        confirmLabel="Registrar alta"
        pending={mutation.isPending}
        error={mutation.error ? (mutation.error as Error).message : null}
        onConfirm={() => mutation.mutate()}
      />
    </>
  )
}

function TreatmentPlanFormNative({
  patientId,
  physiotherapistId,
  onSuccess,
}: {
  patientId: string
  physiotherapistId: string
  onSuccess: () => void
}) {
  const {
    form: {
      register,
      handleSubmit,
      setValue,
      watch,
      formState: { errors },
    },
    goals: { fields, append, remove },
    mutation,
  } = useTreatmentPlanForm({ patientId, physiotherapistId, onSuccess })

  return (
    <form onSubmit={handleSubmit((d) => mutation.mutate(d))} className="space-y-4" noValidate>
      <MobileField label={pt.treatmentPlan.primaryGoal} htmlFor="primaryGoal" error={errors.primaryGoal?.message}>
        <Input id="primaryGoal" {...register('primaryGoal')} />
      </MobileField>
      <MobileField label={pt.treatmentPlan.condition} htmlFor="condition">
        <Input id="condition" {...register('condition')} />
      </MobileField>
      <div className="grid grid-cols-2 gap-3">
        <MobileField label="Semanas" htmlFor="durationWeeks">
          <Input id="durationWeeks" type="number" inputMode="numeric" min={1} max={52} {...register('durationWeeks')} />
        </MobileField>
        <MobileField label={pt.treatmentPlan.frequency} htmlFor="frequency">
          <Input id="frequency" {...register('frequency')} />
        </MobileField>
      </div>

      <div className="space-y-3">
        <h3 className="text-sm font-medium">{pt.treatmentPlan.goals}</h3>
        {fields.map((field, index) => (
          <div key={field.id} className="space-y-3 rounded-2xl border border-[var(--color-border)] p-3">
            <MobileField
              label={pt.treatmentPlan.goalTitle}
              htmlFor={`goals.${index}.title`}
              error={errors.goals?.[index]?.title?.message}
            >
              <Input id={`goals.${index}.title`} {...register(`goals.${index}.title`)} />
            </MobileField>
            <MobileField label={pt.treatmentPlan.metricType} htmlFor={`goals.${index}.metricType`}>
              <Select
                value={watch(`goals.${index}.metricType`)}
                onValueChange={(v) => setValue(`goals.${index}.metricType`, v as GoalMetricType)}
              >
                <SelectTrigger id={`goals.${index}.metricType`}>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {METRIC_TYPES.map((type) => (
                    <SelectItem key={type} value={type}>
                      {GOAL_METRIC_LABELS[type]}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </MobileField>
            <div className="grid grid-cols-2 gap-3">
              <MobileField label={pt.treatmentPlan.targetValue} htmlFor={`goals.${index}.targetValue`}>
                <Input
                  id={`goals.${index}.targetValue`}
                  type="number"
                  inputMode="decimal"
                  {...register(`goals.${index}.targetValue`)}
                />
              </MobileField>
              <MobileField label={pt.treatmentPlan.unit} htmlFor={`goals.${index}.unit`}>
                <Input id={`goals.${index}.unit`} {...register(`goals.${index}.unit`)} />
              </MobileField>
            </div>
            {fields.length > 1 ? (
              <MobileSecondaryButton type="button" variant="ghost" onClick={() => remove(index)}>
                Remover meta
              </MobileSecondaryButton>
            ) : null}
          </div>
        ))}
        {typeof errors.goals?.message === 'string' ? (
          <p role="alert" className="text-sm text-[var(--color-destructive)]">
            {errors.goals.message}
          </p>
        ) : null}
        <MobileSecondaryButton type="button" onClick={() => append({ ...EMPTY_GOAL })}>
          <Plus className="size-4" aria-hidden />
          {pt.treatmentPlan.addGoal}
        </MobileSecondaryButton>
      </div>

      {mutation.error ? (
        <p role="alert" className="text-sm text-[var(--color-destructive)]">
          {(mutation.error as Error).message}
        </p>
      ) : null}
      <MobilePrimaryButton type="submit" disabled={mutation.isPending}>
        {mutation.isPending ? pt.common.loading : pt.treatmentPlan.create}
      </MobilePrimaryButton>
    </form>
  )
}

export function PatientPlanSectionNative({
  patientId,
  physiotherapistId,
}: {
  patientId: string
  physiotherapistId: string
}) {
  const [formOpen, setFormOpen] = useState(false)
  const planQuery = useActivePlan(patientId)
  const hasPlan = !!planQuery.data

  return (
    <div className="space-y-4">
      <TreatmentPlanCardNative
        patientId={patientId}
        emptyAction={
          <MobilePrimaryButton type="button" onClick={() => setFormOpen(true)}>
            {pt.treatmentPlan.create}
          </MobilePrimaryButton>
        }
      />
      {hasPlan ? (
        <div className="flex flex-col gap-2">
          <MobilePrimaryButton type="button" onClick={() => setFormOpen(true)}>
            Novo plano
          </MobilePrimaryButton>
          <DischargePlanActionNative patientId={patientId} />
        </div>
      ) : null}

      <MobileSheet
        open={formOpen}
        onClose={() => setFormOpen(false)}
        title={pt.treatmentPlan.create}
        subtitle="Defina o objetivo, a duração e as metas."
      >
        {formOpen ? (
          <TreatmentPlanFormNative
            patientId={patientId}
            physiotherapistId={physiotherapistId}
            onSuccess={() => setFormOpen(false)}
          />
        ) : null}
      </MobileSheet>
    </div>
  )
}
