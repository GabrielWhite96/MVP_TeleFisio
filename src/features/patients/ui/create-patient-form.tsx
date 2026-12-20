import { useId } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useNavigate } from 'react-router-dom'
import { createPatientForPhysio } from '@/entities/patient/api/patient-api'
import { createPatientInvite } from '@/entities/patient/api/patient-invite-api'
import { sendInviteEmail } from '@/entities/notification/api/invite-email-api'
import { useAuth } from '@/features/auth/hooks/use-auth'
import { queryKeys } from '@/shared/api/query-keys'
import { Input, Label } from '@/shared/ui/input'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/shared/ui/select'
import { selectItemClass } from '@/shared/ui/select-item-class'
import { FormError, FormSubmitButton, FormSurface } from '@/shared/ui/form-surface'
import { BRAZILIAN_UFS, ROUTES } from '@/shared/config/routes'
import { pt } from '@/shared/config/i18n/pt'

const schema = z.object({
  fullName: z.string().min(2, 'Nome obrigatório'),
  email: z.string().email('E-mail inválido').optional().or(z.literal('')),
  phone: z.string().optional(),
  dateOfBirth: z.string().optional(),
  addressLine1: z.string().optional(),
  city: z.string().optional(),
  province: z.string().optional(),
  postalCode: z.string().optional(),
})

type FormData = z.infer<typeof schema>

export function CreatePatientForm({ physiotherapistId }: { physiotherapistId: string }) {
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const { user } = useAuth()
  const baseId = useId()
  const fieldId = (name: string) => `${baseId}-${name}`
  const { register, handleSubmit, setValue, watch, formState: { errors } } = useForm<FormData>({
    resolver: zodResolver(schema),
  })

  const mutation = useMutation({
    mutationFn: async (data: FormData) => {
      const patient = await createPatientForPhysio({
        physiotherapistId,
        fullName: data.fullName,
        email: data.email || null,
        phone: data.phone || null,
        dateOfBirth: data.dateOfBirth || null,
        addressLine1: data.addressLine1 || null,
        city: data.city || null,
        province: data.province || null,
        postalCode: data.postalCode || null,
      })
      const email = data.email?.trim()
      if (!email || !user) return { patient, inviteSent: undefined as boolean | undefined }
      try {
        const invite = await createPatientInvite({
          patientId: patient.id,
          physiotherapistId,
          email,
          invitedBy: user.id,
        })
        const sent = await sendInviteEmail({ inviteId: invite.id, kind: 'patient' })
        return { patient, inviteSent: sent.sent }
      } catch {
        return { patient, inviteSent: false }
      }
    },
    onSuccess: ({ patient, inviteSent }) => {
      queryClient.invalidateQueries({ queryKey: queryKeys.physioPatients(physiotherapistId) })
      queryClient.invalidateQueries({ queryKey: queryKeys.physioPatientStats(physiotherapistId) })
      queryClient.invalidateQueries({ queryKey: queryKeys.patientInvites(patient.id) })
      navigate(ROUTES.physio.patient(patient.id), { state: { inviteSent } })
    },
  })

  return (
    <FormSurface title={pt.physio.newPatient} className="space-y-4">
      <form onSubmit={handleSubmit((d) => mutation.mutate(d))} className="space-y-4">
        <div className="space-y-2">
          <Label htmlFor={fieldId('fullName')}>Nome completo *</Label>
          <Input
            id={fieldId('fullName')}
            autoComplete="name"
            autoCapitalize="words"
            aria-invalid={!!errors.fullName}
            aria-describedby={errors.fullName ? fieldId('fullName-error') : undefined}
            {...register('fullName')}
          />
          {errors.fullName && <FormError id={fieldId('fullName-error')}>{errors.fullName.message}</FormError>}
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-2">
            <Label htmlFor={fieldId('email')}>E-mail</Label>
            <Input
              id={fieldId('email')}
              type="email"
              inputMode="email"
              autoComplete="email"
              autoCapitalize="none"
              spellCheck={false}
              aria-invalid={!!errors.email}
              aria-describedby={`${fieldId('email-hint')}${errors.email ? ` ${fieldId('email-error')}` : ''}`}
              {...register('email')}
            />
            <p id={fieldId('email-hint')} className="text-xs text-[var(--color-muted-foreground)]">
              {pt.physio.emailCreatesInvite}
            </p>
            {errors.email && <FormError id={fieldId('email-error')}>{errors.email.message}</FormError>}
          </div>
          <div className="space-y-2">
            <Label htmlFor={fieldId('phone')}>{pt.clinicalRecord.phone}</Label>
            <Input id={fieldId('phone')} type="tel" inputMode="tel" autoComplete="tel" {...register('phone')} />
          </div>
        </div>
        <div className="space-y-2">
          <Label htmlFor={fieldId('dateOfBirth')}>{pt.clinicalRecord.dateOfBirth}</Label>
          <Input id={fieldId('dateOfBirth')} type="date" autoComplete="bday" {...register('dateOfBirth')} />
        </div>
        <div className="space-y-2">
          <Label htmlFor={fieldId('addressLine1')}>{pt.clinicalRecord.address}</Label>
          <Input id={fieldId('addressLine1')} autoComplete="street-address" {...register('addressLine1')} />
        </div>
        <div className="grid gap-4 sm:grid-cols-3">
          <div className="space-y-2">
            <Label htmlFor={fieldId('city')}>{pt.clinicalRecord.city}</Label>
            <Input id={fieldId('city')} autoComplete="address-level2" {...register('city')} />
          </div>
          <div className="space-y-2">
            <Label htmlFor={fieldId('province')}>{pt.clinicalRecord.province}</Label>
            <Select value={watch('province') ?? ''} onValueChange={(v) => setValue('province', v)}>
              <SelectTrigger id={fieldId('province')}>
                <SelectValue placeholder={pt.common.select} />
              </SelectTrigger>
              <SelectContent>
                {BRAZILIAN_UFS.map((uf) => (
                  <SelectItem key={uf.code} value={uf.code} className={selectItemClass()}>
                    {uf.code} · {uf.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-2">
            <Label htmlFor={fieldId('postalCode')}>{pt.clinicalRecord.postalCode}</Label>
            <Input
              id={fieldId('postalCode')}
              inputMode="numeric"
              autoComplete="postal-code"
              {...register('postalCode')}
            />
          </div>
        </div>
        {mutation.error && <FormError>{(mutation.error as Error).message}</FormError>}
        <FormSubmitButton type="submit" disabled={mutation.isPending} aria-busy={mutation.isPending}>
          {mutation.isPending ? pt.common.loading : pt.physio.createPatient}
        </FormSubmitButton>
      </form>
    </FormSurface>
  )
}
