-- User-facing reminder body without em dash. Same function as 20261001184124.
CREATE OR REPLACE FUNCTION public.send_evaluation_reminders()
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE r RECORD;
BEGIN
  FOR r IN
    SELECT
      cr.id,
      cr.patient_id,
      cr.next_evaluation_at,
      ph.profile_id AS physio_profile,
      COALESCE(p.full_name, p_profile.full_name, 'paciente') AS patient_name
    FROM clinical_records cr
    JOIN physiotherapists ph ON ph.id = cr.physiotherapist_id
    JOIN patients p ON p.id = cr.patient_id
    LEFT JOIN profiles p_profile ON p_profile.id = p.profile_id
    WHERE cr.next_evaluation_at IS NOT NULL
      AND cr.next_evaluation_at BETWEEN now() AND now() + interval '25 hours'
      AND cr.record_type IN ('initial_assessment', 'reassessment')
      AND NOT EXISTS (
        SELECT 1 FROM notifications n
        WHERE n.metadata->>'clinical_record_id' = cr.id::text
          AND n.type = 'evaluation_due'
      )
  LOOP
    IF r.physio_profile IS NOT NULL THEN
      INSERT INTO notifications (user_id, type, title, body, metadata)
      VALUES (
        r.physio_profile,
        'evaluation_due',
        'Lembrete de reavaliação',
        'Reavaliação prevista para '
          || to_char(r.next_evaluation_at AT TIME ZONE 'America/Sao_Paulo', 'DD/MM/YYYY')
          || ', ' || r.patient_name || '.',
        jsonb_build_object(
          'clinical_record_id', r.id,
          'patient_id', r.patient_id
        )
      );
    END IF;
  END LOOP;
END;
$$;

REVOKE EXECUTE ON FUNCTION public.send_evaluation_reminders() FROM PUBLIC, anon, authenticated;
