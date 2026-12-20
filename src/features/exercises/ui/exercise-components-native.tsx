import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import {
  assignExercise,
  getExerciseLibrary,
  getPatientExercises,
} from '@/entities/exercise/api/exercise-api'
import { queryKeys } from '@/shared/api/query-keys'
import { Badge } from '@/shared/ui/badge'
import { Input } from '@/shared/ui/input'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/shared/ui/select'
import { pt } from '@/shared/config/i18n/pt'
import { formatDate } from '@/shared/lib/dates'
import {
  MOBILE_SURFACE,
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
import { wasCompletedToday } from './exercise-components'
import { ExerciseLibraryEditorNative } from './exercise-library-editor-native'

type CompletionRow = { completed_at: string }

interface ExerciseInfo {
  title: string
  instructions: string | null
  category?: string | null
}

function lastCompletion(completions: CompletionRow[]): string | null {
  let latest: string | null = null
  for (const completion of completions) {
    if (!latest || completion.completed_at > latest) latest = completion.completed_at
  }
  return latest
}

export function PatientExerciseListNative({
  patientId,
  assignHref,
}: {
  patientId: string
  assignHref: string
}) {
  const query = useQuery({
    queryKey: queryKeys.patientExercises(patientId),
    queryFn: () => getPatientExercises(patientId),
  })

  if (query.isLoading) return <MobileFirstPaintLoader label="Carregando exercícios" />
  if (query.error) {
    return (
      <MobileErrorState
        message="Não foi possível carregar os exercícios do paciente."
        onRetry={() => query.refetch()}
      />
    )
  }
  if (!query.data?.length) {
    return (
      <MobileEmptyState
        title="Nenhum exercício prescrito"
        description="Prescreva exercícios para acompanhar a adesão deste paciente."
        action={
          <MobilePrimaryButton asChild>
            <Link to={assignHref}>Prescrever exercício</Link>
          </MobilePrimaryButton>
        }
      />
    )
  }

  return (
    <div className="space-y-4">
      <ul className="space-y-3">
        {query.data.map((row) => {
          const exercise = row.exercise as ExerciseInfo | null
          const completions = (row.completions as CompletionRow[] | null) ?? []
          const last = lastCompletion(completions)
          const doneToday = wasCompletedToday(completions)
          const prescription = pt.exercise.setsReps
            .replace('{sets}', String(row.sets ?? 0))
            .replace('{reps}', String(row.reps ?? 0))
          return (
            <li key={row.id} className={`${MOBILE_SURFACE} space-y-1.5 p-4`}>
              <div className="flex items-start justify-between gap-2">
                <h3 className="min-w-0 break-words font-medium text-[var(--color-ink)]">
                  {exercise?.title ?? 'Exercício removido da biblioteca'}
                </h3>
                {doneToday ? <Badge variant="success">{pt.exercise.doneToday}</Badge> : null}
              </div>
              <p className="text-sm">{prescription}</p>
              {row.frequency ? (
                <p className="text-sm text-[var(--color-muted-foreground)]">Frequência: {row.frequency}</p>
              ) : null}
              <p className="text-sm text-[var(--color-muted-foreground)]">
                {completions.length === 0
                  ? 'Nenhuma conclusão registrada'
                  : `${completions.length} ${completions.length === 1 ? 'conclusão' : 'conclusões'}${last ? ` · última em ${formatDate(last)}` : ''}`}
              </p>
            </li>
          )
        })}
      </ul>
      <MobileSecondaryButton asChild>
        <Link to={assignHref}>Prescrever exercício</Link>
      </MobileSecondaryButton>
    </div>
  )
}

export function ExerciseAssignSectionNative({
  patientId,
  physiotherapistId,
}: {
  patientId: string
  physiotherapistId: string
}) {
  const queryClient = useQueryClient()
  const [libraryOpen, setLibraryOpen] = useState(false)
  const [exerciseId, setExerciseId] = useState('')
  const [sets, setSets] = useState('3')
  const [reps, setReps] = useState('10')
  const [frequency, setFrequency] = useState('Diário')
  const [success, setSuccess] = useState(false)

  const libraryQuery = useQuery({
    queryKey: queryKeys.exerciseLibrary,
    queryFn: () => getExerciseLibrary(true),
  })

  const mutation = useMutation({
    mutationFn: () =>
      assignExercise({
        patientId,
        physiotherapistId,
        exerciseId,
        sets: Math.max(1, Number(sets) || 1),
        reps: Math.max(1, Number(reps) || 1),
        frequency: frequency.trim() || 'Diário',
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.patientExercises(patientId) })
      setExerciseId('')
      setSuccess(true)
    },
  })

  if (libraryQuery.isLoading) return <MobileFirstPaintLoader label="Carregando biblioteca" />
  if (libraryQuery.error) {
    return (
      <MobileErrorState
        message="Não foi possível carregar a biblioteca de exercícios."
        onRetry={() => libraryQuery.refetch()}
      />
    )
  }

  const library = libraryQuery.data ?? []

  return (
    <div className="space-y-4">
      <MobilePanel title="Prescrever exercício">
        {library.length === 0 ? (
          <p className="text-sm text-[var(--color-muted-foreground)]">
            A biblioteca está vazia. Adicione um exercício antes de prescrever.
          </p>
        ) : (
          <form
            className="space-y-4"
            onSubmit={(e) => {
              e.preventDefault()
              setSuccess(false)
              mutation.mutate()
            }}
          >
            <MobileField label="Exercício" htmlFor="assign-exercise">
              <Select
                value={exerciseId}
                onValueChange={(value) => {
                  setExerciseId(value)
                  setSuccess(false)
                }}
              >
                <SelectTrigger id="assign-exercise">
                  <SelectValue placeholder="Selecione um exercício" />
                </SelectTrigger>
                <SelectContent>
                  {library.map((e) => (
                    <SelectItem key={e.id} value={e.id}>
                      {e.title}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </MobileField>
            <div className="grid grid-cols-2 gap-3">
              <MobileField label="Séries" htmlFor="assign-sets">
                <Input
                  id="assign-sets"
                  type="number"
                  inputMode="numeric"
                  min={1}
                  value={sets}
                  onChange={(e) => setSets(e.target.value)}
                />
              </MobileField>
              <MobileField label="Repetições" htmlFor="assign-reps">
                <Input
                  id="assign-reps"
                  type="number"
                  inputMode="numeric"
                  min={1}
                  value={reps}
                  onChange={(e) => setReps(e.target.value)}
                />
              </MobileField>
            </div>
            <MobileField label="Frequência" htmlFor="assign-frequency">
              <Input id="assign-frequency" value={frequency} onChange={(e) => setFrequency(e.target.value)} />
            </MobileField>
            <div aria-live="polite">
              {success ? <p className="text-sm text-green-700">Exercício prescrito ao paciente.</p> : null}
              {mutation.error ? (
                <p role="alert" className="text-sm text-[var(--color-destructive)]">
                  {(mutation.error as Error).message}
                </p>
              ) : null}
            </div>
            <MobilePrimaryButton type="submit" disabled={!exerciseId || mutation.isPending}>
              {mutation.isPending ? pt.common.loading : 'Prescrever'}
            </MobilePrimaryButton>
          </form>
        )}
      </MobilePanel>

      <MobileSecondaryButton type="button" onClick={() => setLibraryOpen(true)}>
        Adicionar à biblioteca
      </MobileSecondaryButton>

      <MobileSheet
        open={libraryOpen}
        onClose={() => setLibraryOpen(false)}
        title="Adicionar à biblioteca"
        subtitle="O exercício fica disponível para todos os pacientes."
      >
        {libraryOpen ? <ExerciseLibraryEditorNative onSaved={() => setLibraryOpen(false)} /> : null}
      </MobileSheet>
    </div>
  )
}
