-- Private attachments for complementary exams on a patient evaluation.
-- Existing clinical_records rows and structured_data are left unchanged.

INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'clinical-record-attachments',
  'clinical-record-attachments',
  false,
  15728640,
  ARRAY[
    'image/jpeg',
    'image/png',
    'image/webp',
    'image/gif',
    'image/heic',
    'image/heif',
    'application/pdf',
    'application/msword',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    'text/plain'
  ]
)
ON CONFLICT (id) DO NOTHING;

CREATE OR REPLACE FUNCTION private.can_read_assessment_attachment(object_name text)
RETURNS boolean
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  folders text[];
  patient uuid;
BEGIN
  folders := storage.foldername(object_name);
  IF folders IS NULL OR array_length(folders, 1) < 2 THEN
    RETURN false;
  END IF;
  BEGIN
    patient := folders[2]::uuid;
  EXCEPTION WHEN invalid_text_representation THEN
    RETURN false;
  END;
  RETURN private.is_admin()
    OR private.is_own_patient(patient)
    OR private.physio_has_patient(patient);
END;
$$;

CREATE OR REPLACE FUNCTION private.can_write_assessment_attachment(object_name text)
RETURNS boolean
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  folders text[];
  patient uuid;
  physio uuid;
BEGIN
  folders := storage.foldername(object_name);
  IF folders IS NULL OR array_length(folders, 1) < 3 THEN
    RETURN false;
  END IF;
  BEGIN
    physio := folders[1]::uuid;
    patient := folders[2]::uuid;
  EXCEPTION WHEN invalid_text_representation THEN
    RETURN false;
  END;
  RETURN private.is_admin()
    OR (
      private.get_user_role() = 'physiotherapist'
      AND private.physio_has_active_subscription()
      AND physio = private.get_physiotherapist_id_for_user()
      AND private.physio_has_patient(patient)
    );
END;
$$;

REVOKE ALL ON FUNCTION private.can_read_assessment_attachment(text) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION private.can_write_assessment_attachment(text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION private.can_read_assessment_attachment(text) TO authenticated;
GRANT EXECUTE ON FUNCTION private.can_write_assessment_attachment(text) TO authenticated;

DROP POLICY IF EXISTS "clinical_record_attachments_select" ON storage.objects;
CREATE POLICY "clinical_record_attachments_select"
  ON storage.objects FOR SELECT
  TO authenticated
  USING (
    bucket_id = 'clinical-record-attachments'
    AND private.can_read_assessment_attachment(name)
  );

DROP POLICY IF EXISTS "clinical_record_attachments_insert" ON storage.objects;
CREATE POLICY "clinical_record_attachments_insert"
  ON storage.objects FOR INSERT
  TO authenticated
  WITH CHECK (
    bucket_id = 'clinical-record-attachments'
    AND private.can_write_assessment_attachment(name)
  );

DROP POLICY IF EXISTS "clinical_record_attachments_update" ON storage.objects;
CREATE POLICY "clinical_record_attachments_update"
  ON storage.objects FOR UPDATE
  TO authenticated
  USING (
    bucket_id = 'clinical-record-attachments'
    AND private.can_write_assessment_attachment(name)
  )
  WITH CHECK (
    bucket_id = 'clinical-record-attachments'
    AND private.can_write_assessment_attachment(name)
  );

DROP POLICY IF EXISTS "clinical_record_attachments_delete" ON storage.objects;
CREATE POLICY "clinical_record_attachments_delete"
  ON storage.objects FOR DELETE
  TO authenticated
  USING (
    bucket_id = 'clinical-record-attachments'
    AND private.can_write_assessment_attachment(name)
  );
