-- 1. A scan may have up to two extra photos of the same plant. They live in the
--    same private bucket and folder as scans.storage_path and are written only by
--    the analyze-plant Edge Function (users have SELECT only on this table).
-- 2. Disease entries may carry Telugu and Hindi text next to the English original.
--
-- Additive only. Apply before deploying the functions, which select extra_paths.

ALTER TABLE public.scans
  ADD COLUMN IF NOT EXISTS extra_paths text[] NOT NULL DEFAULT '{}';

ALTER TABLE public.scans
  ADD CONSTRAINT scans_extra_paths_max CHECK (cardinality(extra_paths) <= 2);

-- Shape: { "te": { "common_name": "...", "symptoms": "...", ... }, "hi": { ... } }.
-- Chemical guidance is deliberately not translated; the app shows the original.
ALTER TABLE public.diseases
  ADD COLUMN IF NOT EXISTS translations jsonb NOT NULL DEFAULT '{}'::jsonb;

ALTER TABLE public.diseases
  ADD CONSTRAINT diseases_translations_object CHECK (jsonb_typeof(translations) = 'object');

-- Same as before, and also forgets the paths of the extra photos.
-- CREATE OR REPLACE keeps the privileges set in earlier migrations.
CREATE OR REPLACE FUNCTION public.delete_scan_cascade(p_scan_id uuid, p_user_id uuid)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_owner uuid;
BEGIN
  SELECT user_id INTO v_owner
  FROM public.scans
  WHERE id = p_scan_id;

  IF v_owner IS NULL OR v_owner <> p_user_id THEN
    RETURN false;
  END IF;

  DELETE FROM public.scan_results WHERE scan_id = p_scan_id;
  DELETE FROM public.feedback WHERE scan_id = p_scan_id;
  UPDATE public.scans
  SET status = 'deleted',
      storage_path = 'redacted/' || p_scan_id::text,
      extra_paths = '{}',
      plant_id = NULL,
      mime_type = NULL,
      error_message = NULL,
      crop_type = NULL,
      user_notes = NULL,
      plant_name = NULL,
      assessment_status = NULL,
      summary = NULL,
      updated_at = now()
  WHERE id = p_scan_id;

  RETURN true;
END;
$$;
