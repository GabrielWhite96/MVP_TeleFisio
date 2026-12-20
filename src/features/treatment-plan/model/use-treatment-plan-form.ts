import { useFieldArray, useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { createTreatmentPlan, createTreatmentGoal } from '@/entities/treatment-plan/api/treatment-plan-api'
import type { GoalMetricType } from '@/entities/treatment-plan/api/treatment-plan-api'
import { queryKeys } from '@/shared/api/query-keys'
import { GOAL_METRIC_LABELS } from '@/shared/config/routes'

const goalSchema = z.object({
  title: z.string().min(2, 'Informe o título da meta'),
  metricType: z.enum(['distance', 'reps', 'pain_scale', 'custom']),
  targetValue: z.coerce.number().optional(),
  unit: z.string().optional(),
})

const planSchema = z.object({
  primaryGoal: z.string().min(3, 'Informe o objetivo principal'),
  condition: z.string().optional(),
  durationWeeks: z.coerce.number().min(1).max(52),
  frequency: z.string().min(1, 'Informe a frequência'),
  goals: z.array(goalSchema).min(1, 'Adicione ao menos uma meta'),
})

export type PlanFormData = z.infer<typeof planSchema>

export const METRIC_TYPES = Object.keys(GOAL_METRIC_LABELS) as GoalMetricType[]

export const EMPTY_GOAL = {
  title: '',
  metricType: 'custom' as GoalMetricType,
  targetValue: undefined,
  unit: '',
}

interface UseTreatmentPlanFormOptions {
  patientId: string
  physiotherapistId: string
  onSuccess?: () => void
}

export function useTreatmentPlanForm({
  patientId,
  physiotherapistId,
  onSuccess,
}: UseTreatmentPlanFormOptions) {
  const queryClient = useQueryClient()
  const form = useForm<PlanFormData>({
    resolver: zodResolver(planSchema),
    defaultValues: {
      primaryGoal: '',
      condition: '',
      durationWeeks: 8,
      frequency: '2 sessões/semana',
      goals: [{ ...EMPTY_GOAL }],
    },
  })

  const goals = useFieldArray({ control: form.control, name: 'goals' })

  const mutation = useMutation({
    mutationFn: async (data: PlanFormData) => {
      const plan = await createTreatmentPlan({
        patientId,
        physiotherapistId,
        primaryGoal: data.primaryGoal,
        condition: data.condition || undefined,
        durationWeeks: data.durationWeeks,
        frequency: data.frequency,
      })
      await Promise.all(
        data.goals.map((goal) =>
          createTreatmentGoal({
            treatmentPlanId: plan.id,
            title: goal.title,
            metricType: goal.metricType,
            targetValue: goal.targetValue,
            unit: goal.unit || undefined,
          })
        )
      )
      return plan
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.treatmentPlans(patientId) })
      queryClient.invalidateQueries({ queryKey: queryKeys.activeTreatmentPlan(patientId) })
      onSuccess?.()
    },
  })

  return { form, goals, mutation }
}
