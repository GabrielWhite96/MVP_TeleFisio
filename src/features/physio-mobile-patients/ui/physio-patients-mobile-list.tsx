import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { ChevronRight, UserPlus } from 'lucide-react'
import type { PhysioPatient } from '@/entities/patient/api/patient-api'
import {
  ACCOUNT_STATUS_LABELS,
  CLINICAL_STATUS_LABELS,
  ROUTES,
} from '@/shared/config/routes'
import { pt } from '@/shared/config/i18n/pt'
import { cn } from '@/shared/lib/utils'
import { Badge } from '@/shared/ui/badge'
import { Input } from '@/shared/ui/input'
import { RichButton } from '@/shared/ui/spell/rich-button'
import {
  MobileEmptyState,
  MobileErrorState,
  MobileFirstPaintLoader,
} from '@/widgets/layout/mobile-physio/mobile-states'
import { MP_MOTION, prefersReducedMotion } from '@/widgets/layout/mobile-physio/motion'

function pressStyle(reduce: boolean) {
  return {
    transitionDuration: reduce ? '0ms' : `${MP_MOTION.uiMs}ms`,
  } as const
}

function filterPatients(patients: PhysioPatient[], query: string) {
  const q = query.trim().toLowerCase()
  if (!q) return patients
  return patients.filter(
    (p) =>
      p.full_name.toLowerCase().includes(q) ||
      (p.email ?? '').toLowerCase().includes(q) ||
      (p.phone ?? '').toLowerCase().includes(q),
  )
}

export function PhysioPatientsMobileList({
  patients,
  loading,
  error,
  onRetry,
  practiceOpen = true,
}: {
  patients: PhysioPatient[]
  loading?: boolean
  error?: string | null
  onRetry?: () => void
  practiceOpen?: boolean
}) {
  const reduce = prefersReducedMotion()
  const [search, setSearch] = useState('')

  const filtered = useMemo(() => filterPatients(patients, search), [patients, search])

  if (loading) {
    return <MobileFirstPaintLoader label="Carregando pacientes" />
  }

  if (error) {
    return <MobileErrorState message={error} onRetry={onRetry} />
  }

  const emptyList = patients.length === 0
  const emptySearch = !emptyList && filtered.length === 0

  return (
    <div className="relative mx-auto flex w-full max-w-lg flex-col gap-4 px-4 pb-24 pt-1">
      <header className="flex items-start justify-between gap-3">
        <div className="min-w-0 space-y-1">
          <p className="text-sm text-[var(--color-muted-foreground)]">{pt.physio.patients}</p>
          <h1 className="font-display text-[1.625rem] font-semibold leading-tight tracking-tight text-[var(--color-ink)]">
            Pacientes
          </h1>
        </div>
        {practiceOpen ? (
          <RichButton
            asChild
            color="teal"
            size="sm"
            className="min-h-[var(--mp-hit,2.75rem)] shrink-0 rounded-xl px-3"
          >
            <Link to={ROUTES.physio.patientNew}>
              <UserPlus className="size-4" aria-hidden />
              <span className="sr-only sm:not-sr-only">{pt.physio.newPatient}</span>
            </Link>
          </RichButton>
        ) : null}
      </header>

      <Input
        type="search"
        placeholder="Buscar por nome, e-mail ou telefone"
        value={search}
        onChange={(e) => setSearch(e.target.value)}
        className="h-11"
        autoComplete="off"
      />

      {emptyList ? (
        <div className="rounded-[1.35rem] bg-[var(--color-card)]">
          <MobileEmptyState
            title="Nenhum paciente ainda"
            description="Cadastre seu primeiro paciente para iniciar avaliações e tratamentos."
            action={
              practiceOpen ? (
                <RichButton asChild color="teal" size="lg" className="min-h-[var(--mp-hit,2.75rem)] rounded-xl">
                  <Link to={ROUTES.physio.patientNew}>
                    <UserPlus className="size-4" aria-hidden />
                    {pt.physio.newPatient}
                  </Link>
                </RichButton>
              ) : undefined
            }
          />
        </div>
      ) : emptySearch ? (
        <div className="rounded-[1.35rem] bg-[var(--color-card)]">
          <MobileEmptyState
            title="Nenhum resultado"
            description="Tente outro nome, e-mail ou telefone."
          />
        </div>
      ) : (
        <ul className="divide-y divide-[var(--color-border)]/60 overflow-hidden rounded-[1.35rem] bg-[var(--color-card)]">
          {filtered.map((patient) => (
            <li key={patient.id}>
              <Link
                to={ROUTES.physio.patient(patient.id)}
                className={cn(
                  'flex min-h-[var(--mp-hit,2.75rem)] items-center gap-3 px-4 py-3.5',
                  'transition-transform active:scale-[0.97]',
                )}
                style={pressStyle(reduce)}
              >
                <div className="min-w-0 flex-1 space-y-1">
                  <p className="truncate text-[0.9375rem] font-semibold text-[var(--color-ink)]">
                    {patient.full_name}
                  </p>
                  <p className="truncate text-sm text-[var(--color-muted-foreground)]">
                    {[patient.email, patient.phone, patient.city].filter(Boolean).join(' · ')}
                  </p>
                  <div className="flex flex-wrap gap-1.5 pt-0.5">
                    <Badge variant="secondary" className="text-xs font-medium">
                      {CLINICAL_STATUS_LABELS[patient.clinical_status]}
                    </Badge>
                    <Badge
                      variant={patient.account_status === 'active' ? 'success' : 'outline'}
                      className="text-xs font-medium"
                    >
                      {ACCOUNT_STATUS_LABELS[patient.account_status]}
                    </Badge>
                  </div>
                </div>
                <ChevronRight className="size-4 shrink-0 text-[var(--color-muted-foreground)]" aria-hidden />
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}