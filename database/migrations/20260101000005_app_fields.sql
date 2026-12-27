-- Fields the app needs for crop selection, history search, reminders and consent.
-- Additive only: no existing column is changed or dropped.

-- ---------------------------------------------------------------------------
-- profiles: record when the user agreed to send photos to the AI provider
-- ---------------------------------------------------------------------------
ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS ai_consent_at timestamptz;

-- ---------------------------------------------------------------------------
-- plants: crop type and planting date
-- ---------------------------------------------------------------------------
ALTER TABLE public.plants
  ADD COLUMN IF NOT EXISTS crop_type text,
  ADD COLUMN IF NOT EXISTS planting_date date;

ALTER TABLE public.plants
  ADD CONSTRAINT plants_crop_type_len CHECK (crop_type IS NULL OR char_length(crop_type) <= 60);

-- ---------------------------------------------------------------------------
-- scans: request context + a small summary so history can be listed, searched
-- and filtered without reading every result payload.
-- Written only by Edge Functions (users have SELECT only on this table).
-- ---------------------------------------------------------------------------
ALTER TABLE public.scans
  ADD COLUMN IF NOT EXISTS crop_type text,
  ADD COLUMN IF NOT EXISTS user_notes text,
  ADD COLUMN IF NOT EXISTS plant_name text,
  ADD COLUMN IF NOT EXISTS assessment_status text,
  ADD COLUMN IF NOT EXISTS summary text;

ALTER TABLE public.scans
  ADD CONSTRAINT scans_assessment_status_valid CHECK (
    assessment_status IS NULL
    OR assessment_status IN ('healthy', 'possible_issue', 'uncertain', 'not_a_plant')
  );

UPDATE public.scans s
SET plant_name = r.payload ->> 'plantName',
    assessment_status = r.payload ->> 'assessmentStatus',
    summary = left(coalesce(r.payload -> 'issues' -> 0 ->> 'name', r.payload ->> 'educationalNotes'), 200)
FROM public.scan_results r
WHERE r.scan_id = s.id
  AND s.assessment_status IS NULL
  AND r.payload ->> 'assessmentStatus' IN ('healthy', 'possible_issue', 'uncertain', 'not_a_plant');

CREATE INDEX IF NOT EXISTS scans_user_plant_idx ON public.scans (user_id, plant_id, created_at DESC);

-- ---------------------------------------------------------------------------
-- reminders: repeat rule + id of the notification scheduled on the device
-- ---------------------------------------------------------------------------
ALTER TABLE public.reminders
  ADD COLUMN IF NOT EXISTS recurrence text NOT NULL DEFAULT 'none',
  ADD COLUMN IF NOT EXISTS notification_id text;

ALTER TABLE public.reminders
  ADD CONSTRAINT reminders_recurrence_valid CHECK (recurrence IN ('none', 'daily', 'weekly'));

-- ---------------------------------------------------------------------------
-- feedback: a user may only attach feedback to their own scan
-- ---------------------------------------------------------------------------
ALTER TABLE public.feedback
  ADD CONSTRAINT feedback_comment_len CHECK (comment IS NULL OR char_length(comment) <= 2000);

DROP POLICY IF EXISTS "Users manage own feedback" ON public.feedback;
CREATE POLICY "Users manage own feedback"
  ON public.feedback FOR ALL
  TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (
    auth.uid() = user_id
    AND (
      scan_id IS NULL
      OR EXISTS (
        SELECT 1 FROM public.scans s
        WHERE s.id = scan_id AND s.user_id = auth.uid()
      )
    )
  );

-- ---------------------------------------------------------------------------
-- diseases: category used by the library filter (values set in seed.sql)
-- ---------------------------------------------------------------------------
ALTER TABLE public.diseases
  ADD COLUMN IF NOT EXISTS category text;

ALTER TABLE public.diseases
  ADD CONSTRAINT diseases_category_valid CHECK (
    category IS NULL
    OR category IN ('fungal', 'oomycete', 'bacterial', 'viral', 'pest', 'nutrient', 'environmental')
  );

-- ---------------------------------------------------------------------------
-- chat: users read their own messages; only the assistant Edge Function writes
-- them, so a client cannot plant forged "assistant" or "system" messages.
-- ---------------------------------------------------------------------------
DROP POLICY IF EXISTS "Users manage messages in own conversations" ON public.chat_messages;
CREATE POLICY "Users view messages in own conversations"
  ON public.chat_messages FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.conversations c
      WHERE c.id = conversation_id AND c.user_id = auth.uid()
    )
  );

REVOKE INSERT, UPDATE, DELETE, TRUNCATE ON public.chat_messages FROM anon, authenticated;
