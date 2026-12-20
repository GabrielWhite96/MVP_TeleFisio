import { useState } from 'react'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { createExercise, uploadExerciseVideo } from '@/entities/exercise/api/exercise-api'
import { useAuth } from '@/features/auth/hooks/use-auth'
import { queryKeys } from '@/shared/api/query-keys'
import { Input, Textarea } from '@/shared/ui/input'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/shared/ui/select'
import { pt } from '@/shared/config/i18n/pt'
import { MobileField, MobilePrimaryButton } from '@/widgets/layout/mobile-physio/mobile-controls'

const CATEGORIES = ['mobilidade', 'força', 'equilíbrio', 'alongamento', 'marcha', 'respiratório', 'outro']

const LEVELS = [
  { value: 'beginner', label: 'Iniciante' },
  { value: 'intermediate', label: 'Intermediário' },
  { value: 'advanced', label: 'Avançado' },
]

export function ExerciseLibraryEditorNative({ onSaved }: { onSaved: () => void }) {
  const { user } = useAuth()
  const queryClient = useQueryClient()
  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [instructions, setInstructions] = useState('')
  const [category, setCategory] = useState('mobilidade')
  const [level, setLevel] = useState('beginner')
  const [contraindications, setContraindications] = useState('')
  const [file, setFile] = useState<File | null>(null)

  const mutation = useMutation({
    mutationFn: async () => {
      if (!user?.id) throw new Error('Sessão expirada. Entre novamente.')
      const exercise = await createExercise({
        title: title.trim(),
        description,
        instructions,
        createdBy: user.id,
        category,
        level,
        contraindications: contraindications || undefined,
      })
      if (file) await uploadExerciseVideo(exercise.id, file)
      return exercise
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.exerciseLibrary })
      onSaved()
    },
  })

  return (
    <form
      className="space-y-4"
      onSubmit={(e) => {
        e.preventDefault()
        mutation.mutate()
      }}
    >
      <MobileField label="Título" htmlFor="lib-title">
        <Input id="lib-title" value={title} onChange={(e) => setTitle(e.target.value)} />
      </MobileField>
      <div className="grid grid-cols-2 gap-3">
        <MobileField label="Categoria" htmlFor="lib-category">
          <Select value={category} onValueChange={setCategory}>
            <SelectTrigger id="lib-category">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {CATEGORIES.map((c) => (
                <SelectItem key={c} value={c}>
                  {c}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </MobileField>
        <MobileField label="Nível" htmlFor="lib-level">
          <Select value={level} onValueChange={setLevel}>
            <SelectTrigger id="lib-level">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {LEVELS.map((l) => (
                <SelectItem key={l.value} value={l.value}>
                  {l.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </MobileField>
      </div>
      <MobileField label="Descrição" htmlFor="lib-description">
        <Textarea id="lib-description" value={description} onChange={(e) => setDescription(e.target.value)} />
      </MobileField>
      <MobileField label="Instruções" htmlFor="lib-instructions">
        <Textarea id="lib-instructions" value={instructions} onChange={(e) => setInstructions(e.target.value)} />
      </MobileField>
      <MobileField label="Contraindicações e notas clínicas" htmlFor="lib-contra">
        <Textarea id="lib-contra" value={contraindications} onChange={(e) => setContraindications(e.target.value)} />
      </MobileField>
      <MobileField label="Vídeo (mp4 ou webm)" htmlFor="lib-video">
        <Input
          id="lib-video"
          type="file"
          accept="video/mp4,video/webm,video/quicktime"
          onChange={(e) => setFile(e.target.files?.[0] ?? null)}
        />
      </MobileField>
      {mutation.error ? (
        <p role="alert" className="text-sm text-[var(--color-destructive)]">
          {(mutation.error as Error).message}
        </p>
      ) : null}
      <MobilePrimaryButton type="submit" disabled={!title.trim() || mutation.isPending}>
        {mutation.isPending ? pt.common.loading : 'Salvar exercício'}
      </MobilePrimaryButton>
    </form>
  )
}
