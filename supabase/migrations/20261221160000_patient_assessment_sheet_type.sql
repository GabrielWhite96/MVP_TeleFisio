-- Associate the evaluation sheet type with the patient after the first assessment.
-- Existing clinical_records rows and structured_data stay unchanged.

alter table public.patients
  add column if not exists assessment_sheet_type text;

do $$
begin
  if not exists (
    select 1
    from pg_constraint
    where conname = 'patients_assessment_sheet_type_check'
      and conrelid = 'public.patients'::regclass
  ) then
    alter table public.patients
      add constraint patients_assessment_sheet_type_check
      check (
        assessment_sheet_type is null
        or assessment_sheet_type in ('neurofunctional')
      );
  end if;
end $$;

update public.patients as p
set assessment_sheet_type = first_sheet.sheet_type
from (
  select distinct on (cr.patient_id)
    cr.patient_id,
    cr.structured_data->>'sheetType' as sheet_type
  from public.clinical_records as cr
  where cr.record_type in ('initial_assessment', 'reassessment')
    and cr.structured_data->>'sheetType' = 'neurofunctional'
  order by cr.patient_id, cr.created_at asc
) as first_sheet
where p.id = first_sheet.patient_id
  and p.assessment_sheet_type is null;
