import { Mic, MicOff, Video, VideoOff, PhoneOff } from 'lucide-react'
import { Button } from '@/shared/ui/button'
import { RichButton } from '@/shared/ui/spell/rich-button'
import { Card, CardContent, CardHeader, CardTitle } from '@/shared/ui/card'
import { Badge } from '@/shared/ui/badge'
import { MODALITY_LABELS, APPOINTMENT_STATUS_LABELS } from '@/shared/config/routes'
import { formatDateTime } from '@/shared/lib/dates'
import { pt } from '@/shared/config/i18n/pt'
import type { AppointmentModality, AppointmentStatus } from '@/shared/types/database'
const cardSurface =
  'overflow-hidden rounded-[1.35rem] border border-[color-mix(in_oklab,var(--color-ink)_8%,transparent)] bg-[var(--color-card)] shadow-none'

export interface AppointmentSessionPhysioMobileProps {
  appointment: {
    id: string
    modality: AppointmentModality
    status: AppointmentStatus
    scheduled_at: string
    home_address: string | null
    notes: string | null
    patient?: {
      profiles?: { full_name: string } | null
      address_line1?: string | null
      city?: string | null
      province?: string | null
    } | null
  }
  patientName: string
  sessionStatus?: string
  connected: boolean
  micOn: boolean
  camOn: boolean
  roomUrl: string | null
  onToggleMic: () => void
  onToggleCam: () => void
  onHangUp: () => void
  onConfirm: () => void
  onComplete: () => void
  onNoShow: () => void
  onRescheduleOpen: () => void
  onCancelOpen: () => void
  showPhysioActions: boolean
  showPhysioCancel: boolean
  showScheduledConfirm: boolean
}

export function AppointmentSessionPhysioMobile({
  appointment,
  patientName,
  sessionStatus,
  connected,
  micOn,
  camOn,
  roomUrl,
  onToggleMic,
  onToggleCam,
  onHangUp,
  onConfirm,
  onComplete,
  onNoShow,
  onRescheduleOpen,
  onCancelOpen,
  showPhysioActions,
  showPhysioCancel,
  showScheduledConfirm,
}: AppointmentSessionPhysioMobileProps) {
  const statusBadges = (
    <div className="flex flex-wrap gap-1.5">
      <Badge className="text-xs">{MODALITY_LABELS[appointment.modality]}</Badge>
      <Badge variant="secondary" className="text-xs">
        {APPOINTMENT_STATUS_LABELS[appointment.status]}
      </Badge>
      {sessionStatus ? (
        <Badge variant="outline" className="text-xs">
          Sessão: {sessionStatus}
        </Badge>
      ) : null}
    </div>
  )

  return (
    <div className="mp-appointment-session -mx-3 flex flex-col gap-3 px-3 pb-1">
      <header className="flex flex-wrap items-start justify-between gap-2 pb-0.5">
        <div className="min-w-0 flex-1 space-y-0.5">
          <p className="truncate font-display text-lg font-semibold tracking-tight text-[var(--color-ink)]">
            {patientName}
          </p>
          <p className="text-xs text-[var(--color-muted-foreground)]">
            {formatDateTime(appointment.scheduled_at)}
          </p>
        </div>
        {statusBadges}
      </header>

      {appointment.modality === 'telehealth' ? (
        <Card className={cardSurface}>
          <CardHeader className="px-4 py-3">
            <CardTitle className="text-base">{pt.appointment.telehealth}</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4 px-4 pb-4 pt-0">
            <div className="relative flex aspect-video items-center justify-center overflow-hidden rounded-lg bg-slate-900 text-white">
              {roomUrl ? (
                <iframe
                  key={roomUrl}
                  title="Teleconsulta Daily"
                  src={roomUrl}
                  allow="camera; microphone; fullscreen; speaker; display-capture"
                  className="h-full w-full border-0"
                />
              ) : connected ? (
                <div className="text-center">
                  <Video className="mx-auto h-12 w-12 opacity-50" aria-hidden="true" />
                  <p className="mt-2 text-sm opacity-75">{pt.appointment.roomUnavailable}</p>
                  <p className="mt-1 text-xs opacity-50">
                    Mic: {micOn ? 'ligado' : 'desligado'} · Câmera: {camOn ? 'ligada' : 'desligada'}
                  </p>
                </div>
              ) : (
                <p>Conectando...</p>
              )}
            </div>
            <div className="flex justify-center gap-2">
              <Button
                variant={micOn ? 'secondary' : 'destructive'}
                size="icon"
                className="min-h-[var(--mp-hit)] min-w-[var(--mp-hit)]"
                onClick={onToggleMic}
                aria-label={micOn ? 'Desligar microfone' : 'Ligar microfone'}
                aria-pressed={micOn}
              >
                {micOn ? <Mic className="h-4 w-4" aria-hidden="true" /> : <MicOff className="h-4 w-4" aria-hidden="true" />}
              </Button>
              <Button
                variant={camOn ? 'secondary' : 'destructive'}
                size="icon"
                className="min-h-[var(--mp-hit)] min-w-[var(--mp-hit)]"
                onClick={onToggleCam}
                aria-label={camOn ? 'Desligar câmera' : 'Ligar câmera'}
                aria-pressed={camOn}
              >
                {camOn ? <Video className="h-4 w-4" aria-hidden="true" /> : <VideoOff className="h-4 w-4" aria-hidden="true" />}
              </Button>
              <Button
                variant="destructive"
                size="icon"
                className="min-h-[var(--mp-hit)] min-w-[var(--mp-hit)]"
                onClick={onHangUp}
                aria-label="Encerrar chamada"
              >
                <PhoneOff className="h-4 w-4" aria-hidden="true" />
              </Button>
            </div>
            <p className="text-center text-sm text-[var(--color-muted-foreground)]">
              {patientName}
            </p>
          </CardContent>
        </Card>
      ) : (
        <Card className={cardSurface}>
          <CardHeader className="px-4 py-3">
            <CardTitle className="text-base">{pt.appointment.homeVisit}</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3 px-4 pb-4 pt-0">
            <div>
              <p className="text-sm font-medium">{pt.appointment.address}</p>
              <p>
                {appointment.home_address ??
                  [appointment.patient?.address_line1, appointment.patient?.city, appointment.patient?.province]
                    .filter(Boolean)
                    .join(', ') ??
                  'Endereço não informado'}
              </p>
            </div>
            {appointment.notes && (
              <div>
                <p className="text-sm font-medium">Observações</p>
                <p className="text-[var(--color-muted-foreground)]">{appointment.notes}</p>
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {showPhysioActions ? (
        <div className="grid grid-cols-2 gap-2 pb-2">
          {showScheduledConfirm ? (
            <RichButton color="teal" className="min-h-[var(--mp-hit)] col-span-2 w-full rounded-xl" onClick={onConfirm}>
              Confirmar
            </RichButton>
          ) : null}
          <RichButton color="teal" className="min-h-[var(--mp-hit)] w-full rounded-xl" onClick={onComplete}>
            {pt.appointment.complete}
          </RichButton>
          <Button
            variant="outline"
            className="min-h-[var(--mp-hit)]"
            onClick={onRescheduleOpen}
          >
            {pt.appointment.reschedule}
          </Button>
          <Button
            variant="outline"
            className="min-h-[var(--mp-hit)] col-span-2"
            onClick={onNoShow}
          >
            {pt.appointment.noShow}
          </Button>
          {showPhysioCancel ? (
            <Button
              variant="destructive"
              className="min-h-[var(--mp-hit)] col-span-2"
              onClick={onCancelOpen}
            >
              {pt.appointment.cancel}
            </Button>
          ) : null}
        </div>
      ) : null}
    </div>
  )
}