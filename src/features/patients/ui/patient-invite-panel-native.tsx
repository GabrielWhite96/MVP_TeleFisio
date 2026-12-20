import { useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import {
  buildPatientInviteUrl,
  createPatientInvite,
  getLatestPatientInvite,
  resendPatientInvite,
} from '@/entities/patient/api/patient-invite-api'
import { sendInviteEmail } from '@/entities/notification/api/invite-email-api'
import { queryKeys } from '@/shared/api/query-keys'
import { Input } from '@/shared/ui/input'
import { Badge } from '@/shared/ui/badge'
import { ACCOUNT_STATUS_LABELS } from '@/shared/config/routes'
import { pt } from '@/shared/config/i18n/pt'
import { formatDate } from '@/shared/lib/dates'
import type { PatientAccountStatus } from '@/shared/types/database'
import {
  MobileField,
  MobilePanel,
  MobilePrimaryButton,
  MobileSecondaryButton,
} from '@/widgets/layout/mobile-physio/mobile-controls'

async function copyToClipboard(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text)
    return true
  } catch {
    return false
  }
}

export function PatientInvitePanelNative({
  patientId,
  physiotherapistId,
  invitedBy,
  email,
  accountStatus,
}: {
  patientId: string
  physiotherapistId: string
  invitedBy: string
  email: string | null
  accountStatus: PatientAccountStatus
}) {
  const queryClient = useQueryClient()
  const [inviteEmail, setInviteEmail] = useState(email ?? '')
  const [copied, setCopied] = useState<boolean | null>(null)
  const [emailNotice, setEmailNotice] = useState<'sent' | 'failed' | null>(null)

  const inviteQuery = useQuery({
    queryKey: queryKeys.patientInvites(patientId),
    queryFn: () => getLatestPatientInvite(patientId),
    enabled: accountStatus !== 'active',
  })

  const mutation = useMutation({
    mutationFn: () =>
      (accountStatus === 'invite_pending' ? resendPatientInvite : createPatientInvite)({
        patientId,
        physiotherapistId,
        email: inviteEmail.trim(),
        invitedBy,
      }),
    onSuccess: async (invite) => {
      await queryClient.invalidateQueries({ queryKey: queryKeys.patientInvites(patientId) })
      await queryClient.invalidateQueries({ queryKey: queryKeys.physioPatients(physiotherapistId) })
      setCopied(await copyToClipboard(buildPatientInviteUrl(invite.invite_token)))
      const result = await sendInviteEmail({ inviteId: invite.id, kind: 'patient' })
      setEmailNotice(result.sent ? 'sent' : 'failed')
    },
  })

  if (accountStatus === 'active') {
    return (
      <MobilePanel title="Convite">
        <div className="flex items-center gap-2">
          <Badge variant="success">{ACCOUNT_STATUS_LABELS.active}</Badge>
        </div>
        <p className="text-sm text-[var(--color-muted-foreground)]">
          O paciente já tem acesso ao aplicativo. Não é preciso enviar um novo convite.
        </p>
      </MobilePanel>
    )
  }

  const pendingInvite = inviteQuery.data?.status === 'pending' ? inviteQuery.data : null

  return (
    <MobilePanel title="Convite">
      <div className="flex flex-wrap items-center gap-2">
        <Badge variant={accountStatus === 'invite_pending' ? 'secondary' : 'outline'}>
          {ACCOUNT_STATUS_LABELS[accountStatus]}
        </Badge>
        {pendingInvite ? (
          <span className="text-sm text-[var(--color-muted-foreground)]">
            Expira em {formatDate(pendingInvite.expires_at)}
          </span>
        ) : null}
      </div>

      <MobileField
        label="E-mail do convite"
        htmlFor="invite-email"
        hint="O paciente recebe o link de acesso neste e-mail."
      >
        <Input
          id="invite-email"
          type="email"
          inputMode="email"
          autoComplete="off"
          autoCapitalize="none"
          value={inviteEmail}
          onChange={(e) => setInviteEmail(e.target.value)}
          placeholder="paciente@email.com"
        />
      </MobileField>

      <div className="flex flex-col gap-2">
        <MobilePrimaryButton
          type="button"
          disabled={!inviteEmail.trim() || mutation.isPending}
          onClick={() => mutation.mutate()}
        >
          {mutation.isPending
            ? pt.common.loading
            : accountStatus === 'invite_pending'
              ? pt.physio.resendInvite
              : pt.physio.sendInvite}
        </MobilePrimaryButton>
        {pendingInvite ? (
          <MobileSecondaryButton
            type="button"
            onClick={async () => {
              setCopied(await copyToClipboard(buildPatientInviteUrl(pendingInvite.invite_token)))
            }}
          >
            {pt.physio.copyInviteLink}
          </MobileSecondaryButton>
        ) : null}
      </div>

      <div aria-live="polite" className="space-y-1">
        {copied === true ? <p className="text-sm text-green-700">{pt.physio.inviteLinkCopied}</p> : null}
        {copied === false ? (
          <p className="text-sm text-amber-700">Não foi possível copiar o link. Tente novamente.</p>
        ) : null}
        {emailNotice === 'sent' ? <p className="text-sm text-green-700">{pt.physio.inviteEmailSent}</p> : null}
        {emailNotice === 'failed' ? (
          <p className="text-sm text-amber-700">{pt.physio.inviteEmailNotSent}</p>
        ) : null}
      </div>
      {mutation.error ? (
        <p role="alert" className="text-sm text-[var(--color-destructive)]">
          {(mutation.error as Error).message}
        </p>
      ) : null}
    </MobilePanel>
  )
}
