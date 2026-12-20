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
import type { PatientAccountStatus, PatientClinicalStatus } from '@/shared/types/database'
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

function filterPatients(
  patients: PhysioPatient[],
  query: string,
  clinical: string,
  account: string,
) {
  const q = query.trim().toLowerCase()
  return patients.filter((p) => {
    const matchesSearch =
      !q ||
      p.full_name.toLowerCase().includes(q) ||
      (p.email ?? '').toLowerCase().includes(q) ||
      (p.phone ?? '').toLowerCase().includes(q)
    const matchesClinical = clinical === 'all' || p.clinical_status === clinical
    const matchesAccount = account === 'all' || p.account_status === account
    return matchesSearch && matchesClinical && matchesAccount
  })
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
  const [clinicalFilter, setClinicalFilter] = useState('all')
  const [accountFilter, setAccountFilter] = useState('all')

  const filtered = useMemo(
    () => filterPatients(patients, search, clinicalFilter, accountFilter),
    [patients, search, clinicalFilter, accountFilter],
  )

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
        <h1 className="min-w-0 font-display text-[1.625rem] font-semibold leading-tight tracking-tight text-[var(--color-ink)]">
          {patients.length === 1 ? '1 paciente' : `${patients.length} pacientes`}
        </h1>
        {practiceOpen ? (
          <RichButton
            asChild
            color="teal"
            size="sm"
            className="min-h-[var(--mp-hit,2.75rem)] shrink-0 gap-1.5 rounded-xl px-3"
          >
            <Link to={ROUTES.physio.patientNew}>
              <UserPlus className="size-4" aria-hidden />
              {pt.physio.newPatient}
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

      {!emptyList ? (
        <>
          <FilterChipRow
            label="Status clínico"
            value={clinicalFilter}
            onChange={setClinicalFilter}
            options={[
              { value: 'all', label: 'Todos' },
              ...(Object.keys(CLINICAL_STATUS_LABELS) as PatientClinicalStatus[]).map((status) => ({
                value: status,
                label: CLINICAL_STATUS_LABELS[status],
              })),
            ]}
            reduce={reduce}
          />
          <FilterChipRow
            label="Status da conta"
            value={accountFilter}
            onChange={setAccountFilter}
            options={[
              { value: 'all', label: 'Todas as contas' },
              ...(Object.keys(ACCOUNT_STATUS_LABELS) as PatientAccountStatus[]).map((status) => ({
                value: status,
                label: ACCOUNT_STATUS_LABELS[status],
              })),
            ]}
            reduce={reduce}
          />
        </>
      ) : null}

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
            description="Tente outro nome, e-mail, telefone ou filtro."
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

function FilterChipRow({
  label,
  value,
  onChange,
  options,
  reduce,
}: {
  label: string
  value: string
  onChange: (next: string) => void
  options: Array<{ value: string; label: string }>
  reduce: boolean
}) {
  return (
    <div className="-mx-1 flex gap-1.5 overflow-x-auto px-1 pb-1" aria-label={label}>
      {options.map((option) => {
        const selected = value === option.value
        return (
          <button
            key={option.value}
            type="button"
            aria-pressed={selected}
            onClick={() => onChange(option.value)}
            className={cn(
              'shrink-0 rounded-full border px-3 text-sm font-medium touch-manipulation transition-transform active:scale-[0.97]',
              'min-h-[var(--mp-hit,2.75rem)]',
              selected
                ? 'border-[var(--color-primary)] bg-[var(--color-primary)] text-white'
                : 'border-[var(--color-border)] bg-[var(--color-card)] text-[var(--color-ink)]',
            )}
            style={pressStyle(reduce)}
          >
            {option.label}
          </button>
        )
      })}
    </div>
  )
}