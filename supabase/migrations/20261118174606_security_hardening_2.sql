-- Least-privilege pass over the Data API surface.
--
-- 1. Every feature needs a signed-in user, so `anon` gets no table access at
--    all (also for tables created later by this role).
-- 2. TRUNCATE ignores Row Level Security and the app never needs TRUNCATE,
--    REFERENCES or TRIGGER, so `authenticated` loses them.
-- 3. Policies apply to `authenticated` only and evaluate auth.uid() once per
--    statement via (SELECT auth.uid()).
-- 4. Profiles are created by the signup trigger and removed by account
--    deletion; users may change only their name, language and AI consent.
-- 5. Reminders can only point at the user's own plant.
-- 6. Only reviewed disease entries are readable.
-- 7. Deleting a scan also clears the notes and AI summary kept on its row,
--    and deleted scans are no longer returned to the user.
-- 8. Fixed search_path for every function in public.
-- 9. Length limits on text users write. NOT VALID: existing rows are not
--    rechecked, every new write is.

-- ---------------------------------------------------------------------------
-- Table privileges
-- ---------------------------------------------------------------------------
REVOKE ALL ON ALL TABLES IN SCHEMA public FROM anon;
REVOKE ALL ON ALL SEQUENCES IN SCHEMA public FROM anon;
ALTER DEFAULT PRIVILEGES IN SCHEMA public REVOKE ALL ON TABLES FROM anon;
ALTER DEFAULT PRIVILEGES IN SCHEMA public REVOKE ALL ON SEQUENCES FROM anon;

REVOKE TRUNCATE, REFERENCES, TRIGGER ON ALL TABLES IN SCHEMA public FROM authenticated;
ALTER DEFAULT PRIVILEGES IN SCHEMA public
  REVOKE TRUNCATE, REFERENCES, TRIGGER ON TABLES FROM authenticated;

-- ---------------------------------------------------------------------------
-- profiles
-- ---------------------------------------------------------------------------
REVOKE INSERT, UPDATE, DELETE ON public.profiles FROM authenticated;
GRANT UPDATE (display_name, locale, ai_consent_at) ON public.profiles TO authenticated;

DROP POLICY IF EXISTS "Users can insert own profile" ON public.profiles;

DROP POLICY IF EXISTS "Users can view own profile" ON public.profiles;
CREATE POLICY "Users can view own profile"
  ON public.profiles FOR SELECT
  TO authenticated
  USING ((SELECT auth.uid()) = id);

DROP POLICY IF EXISTS "Users can update own profile" ON public.profiles;
CREATE POLICY "Users can update own profile"
  ON public.profiles FOR UPDATE
  TO authenticated
  USING ((SELECT auth.uid()) = id)
  WITH CHECK ((SELECT auth.uid()) = id);

-- ---------------------------------------------------------------------------
-- User-owned tables
-- ---------------------------------------------------------------------------
DROP POLICY IF EXISTS "Users manage own plants" ON public.plants;
CREATE POLICY "Users manage own plants"
  ON public.plants FOR ALL
  TO authenticated
  USING ((SELECT auth.uid()) = user_id)
  WITH CHECK ((SELECT auth.uid()) = user_id);

DROP POLICY IF EXISTS "Users manage own conversations" ON public.conversations;
CREATE POLICY "Users manage own conversations"
  ON public.conversations FOR ALL
  TO authenticated
  USING ((SELECT auth.uid()) = user_id)
  WITH CHECK ((SELECT auth.uid()) = user_id);

DROP POLICY IF EXISTS "Users manage own reminders" ON public.reminders;
CREATE POLICY "Users manage own reminders"
  ON public.reminders FOR ALL
  TO authenticated
  USING ((SELECT auth.uid()) = user_id)
  WITH CHECK (
    (SELECT auth.uid()) = user_id
    AND (
      reminders.plant_id IS NULL
      OR EXISTS (
        SELECT 1 FROM public.plants p
        WHERE p.id = reminders.plant_id AND p.user_id = (SELECT auth.uid())
      )
    )
  );

DROP POLICY IF EXISTS "Users manage own feedback" ON public.feedback;
CREATE POLICY "Users manage own feedback"
  ON public.feedback FOR ALL
  TO authenticated
  USING ((SELECT auth.uid()) = user_id)
  WITH CHECK (
    (SELECT auth.uid()) = user_id
    AND (
      feedback.scan_id IS NULL
      OR EXISTS (
        SELECT 1 FROM public.scans s
        WHERE s.id = feedback.scan_id AND s.user_id = (SELECT auth.uid())
      )
    )
  );

DROP POLICY IF EXISTS "Users view messages in own conversations" ON public.chat_messages;
CREATE POLICY "Users view messages in own conversations"
  ON public.chat_messages FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.conversations c
      WHERE c.id = chat_messages.conversation_id AND c.user_id = (SELECT auth.uid())
    )
  );

-- ---------------------------------------------------------------------------
-- Server-owned tables (read-only for users)
-- ---------------------------------------------------------------------------
DROP POLICY IF EXISTS "Users view own scans" ON public.scans;
CREATE POLICY "Users view own scans"
  ON public.scans FOR SELECT
  TO authenticated
  USING ((SELECT auth.uid()) = user_id AND status <> 'deleted');

DROP POLICY IF EXISTS "Users view own scan results" ON public.scan_results;
CREATE POLICY "Users view own scan results"
  ON public.scan_results FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.scans s
      WHERE s.id = scan_results.scan_id AND s.user_id = (SELECT auth.uid())
    )
  );

DROP POLICY IF EXISTS "Users read own usage" ON public.usage_limits;
CREATE POLICY "Users read own usage"
  ON public.usage_limits FOR SELECT
  TO authenticated
  USING ((SELECT auth.uid()) = user_id);

DROP POLICY IF EXISTS "Anyone authenticated can read diseases" ON public.diseases;
CREATE POLICY "Signed-in users read reviewed diseases"
  ON public.diseases FOR SELECT
  TO authenticated
  USING (verified);

-- ---------------------------------------------------------------------------
-- Functions (CREATE OR REPLACE keeps the privileges set in earlier migrations)
-- ---------------------------------------------------------------------------
ALTER FUNCTION public.set_updated_at() SET search_path = '';

-- raw_user_meta_data is chosen by whoever signs up, so the name is trimmed and
-- capped to the profiles_display_name_len limit below.
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
  INSERT INTO public.profiles (id, display_name)
  VALUES (
    NEW.id,
    left(
      COALESCE(
        NULLIF(btrim(NEW.raw_user_meta_data ->> 'display_name'), ''),
        NULLIF(btrim(NEW.raw_user_meta_data ->> 'full_name'), ''),
        split_part(NEW.email, '@', 1)
      ),
      80
    )
  );
  RETURN NEW;
END;
$$;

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

UPDATE public.scans
SET plant_id = NULL,
    mime_type = NULL,
    error_message = NULL,
    crop_type = NULL,
    user_notes = NULL,
    plant_name = NULL,
    assessment_status = NULL,
    summary = NULL
WHERE status = 'deleted';

-- ---------------------------------------------------------------------------
-- Length limits on text users write
-- ---------------------------------------------------------------------------
ALTER TABLE public.profiles
  ADD CONSTRAINT profiles_display_name_len
    CHECK (display_name IS NULL OR char_length(display_name) <= 80) NOT VALID,
  ADD CONSTRAINT profiles_locale_valid
    CHECK (locale IS NULL OR locale IN ('en', 'te', 'hi')) NOT VALID;

ALTER TABLE public.plants
  ADD CONSTRAINT plants_name_len CHECK (char_length(name) BETWEEN 1 AND 120) NOT VALID,
  ADD CONSTRAINT plants_species_len
    CHECK (species IS NULL OR char_length(species) <= 120) NOT VALID,
  ADD CONSTRAINT plants_notes_len CHECK (notes IS NULL OR char_length(notes) <= 2000) NOT VALID;

ALTER TABLE public.conversations
  ADD CONSTRAINT conversations_title_len
    CHECK (title IS NULL OR char_length(title) <= 200) NOT VALID;

ALTER TABLE public.reminders
  ADD CONSTRAINT reminders_title_len CHECK (char_length(title) BETWEEN 1 AND 200) NOT VALID,
  ADD CONSTRAINT reminders_body_len CHECK (body IS NULL OR char_length(body) <= 1000) NOT VALID,
  ADD CONSTRAINT reminders_notification_id_len
    CHECK (notification_id IS NULL OR char_length(notification_id) <= 200) NOT VALID;

-- ---------------------------------------------------------------------------
-- Indexes for foreign keys (ON DELETE looks up the referencing rows)
-- ---------------------------------------------------------------------------
CREATE INDEX IF NOT EXISTS scans_plant_id_idx ON public.scans (plant_id);
CREATE INDEX IF NOT EXISTS reminders_plant_id_idx ON public.reminders (plant_id);
CREATE INDEX IF NOT EXISTS feedback_scan_id_idx ON public.feedback (scan_id);

-- ---------------------------------------------------------------------------
-- Backfill diseases.category for existing live databases without re-seeding
-- ---------------------------------------------------------------------------
UPDATE public.diseases SET category = 'viral'
WHERE category IS NULL
  AND scientific_name ILIKE '%virus%';

UPDATE public.diseases SET category = 'bacterial'
WHERE category IS NULL
  AND (scientific_name ILIKE 'Xanthomonas%' OR scientific_name ILIKE 'Streptomyces%');

UPDATE public.diseases SET category = 'oomycete'
WHERE category IS NULL
  AND scientific_name ILIKE 'Phytophthora%';

UPDATE public.diseases SET category = 'fungal'
WHERE category IS NULL
  AND (
    scientific_name ILIKE 'Alternaria%'
    OR scientific_name ILIKE 'Magnaporthe%'
    OR scientific_name ILIKE 'Puccinia%'
    OR scientific_name ILIKE 'Exserohilum%'
    OR scientific_name ILIKE 'Colletotrichum%'
    OR scientific_name ILIKE 'Oidium%'
    OR scientific_name ILIKE 'Mycosphaerella%'
    OR scientific_name ILIKE 'Cercosporidium%'
    OR scientific_name ILIKE 'Rhizoctonia%'
  );
