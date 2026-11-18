-- Security hardening + fixes found by tests/db/migrations.rls.test.ts
--
-- 1. Supabase grants EXECUTE on new public functions directly to anon and
--    authenticated (not only via PUBLIC), so the SECURITY DEFINER helpers were
--    callable by any client through /rest/v1/rpc — including
--    delete_user_account(<any user id>).
-- 2. check_and_increment_usage failed on every call: its OUT column
--    `window_start` made the ON CONFLICT column reference ambiguous.
-- 3. Supabase Storage blocks direct SQL DELETE on storage.objects
--    (storage.protect_delete). Image removal now happens in Edge Functions via
--    the Storage API; auth user removal uses auth.admin.deleteUser().
-- 4. scans / scan_results are written only by Edge Functions (service role);
--    users could previously forge AI results or flip scan status.

-- ---------------------------------------------------------------------------
-- Function privileges
-- ---------------------------------------------------------------------------
REVOKE EXECUTE ON FUNCTION public.check_and_increment_usage(uuid, public.usage_action, integer, integer)
  FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.delete_user_account(uuid) FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.delete_scan_cascade(uuid, uuid) FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.handle_new_user() FROM PUBLIC, anon, authenticated;

GRANT EXECUTE ON FUNCTION public.check_and_increment_usage(uuid, public.usage_action, integer, integer)
  TO service_role;
GRANT EXECUTE ON FUNCTION public.delete_user_account(uuid) TO service_role;
GRANT EXECUTE ON FUNCTION public.delete_scan_cascade(uuid, uuid) TO service_role;

-- ---------------------------------------------------------------------------
-- Rate limiting
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.check_and_increment_usage(
  p_user_id uuid,
  p_action public.usage_action,
  p_limit integer,
  p_window_minutes integer DEFAULT 60
)
RETURNS TABLE (allowed boolean, current_count integer, window_start timestamptz)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
#variable_conflict use_column
DECLARE
  v_window timestamptz;
  v_count integer;
BEGIN
  IF p_user_id IS NULL THEN
    RAISE EXCEPTION 'user_id required';
  END IF;
  IF p_limit IS NULL OR p_limit < 1 THEN
    RAISE EXCEPTION 'limit must be >= 1';
  END IF;
  IF p_window_minutes IS NULL OR p_window_minutes < 1 OR p_window_minutes > 60 THEN
    RAISE EXCEPTION 'window must be between 1 and 60 minutes';
  END IF;

  v_window := date_trunc('hour', now())
    + (floor(extract(minute FROM now()) / p_window_minutes) * p_window_minutes) * interval '1 minute';

  INSERT INTO public.usage_limits AS u (user_id, action, window_start, request_count)
  VALUES (p_user_id, p_action, v_window, 1)
  ON CONFLICT (user_id, action, window_start)
  DO UPDATE SET request_count = u.request_count + 1
  RETURNING u.request_count INTO v_count;

  allowed := v_count <= p_limit;
  current_count := v_count;
  window_start := v_window;
  RETURN NEXT;
END;
$$;

-- ---------------------------------------------------------------------------
-- Deletion helpers (DB rows only; storage + auth handled by Edge Functions)
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.delete_user_account(p_user_id uuid)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
  IF p_user_id IS NULL THEN
    RAISE EXCEPTION 'user_id required';
  END IF;

  DELETE FROM public.feedback WHERE user_id = p_user_id;
  DELETE FROM public.reminders WHERE user_id = p_user_id;
  DELETE FROM public.chat_messages
  WHERE conversation_id IN (SELECT id FROM public.conversations WHERE user_id = p_user_id);
  DELETE FROM public.conversations WHERE user_id = p_user_id;
  DELETE FROM public.scan_results
  WHERE scan_id IN (SELECT id FROM public.scans WHERE user_id = p_user_id);
  DELETE FROM public.scans WHERE user_id = p_user_id;
  DELETE FROM public.plants WHERE user_id = p_user_id;
  DELETE FROM public.usage_limits WHERE user_id = p_user_id;

  UPDATE public.profiles
  SET display_name = 'deleted_user',
      avatar_url = NULL,
      updated_at = now()
  WHERE id = p_user_id;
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
  SET status = 'deleted', storage_path = 'redacted/' || p_scan_id::text, updated_at = now()
  WHERE id = p_scan_id;

  RETURN true;
END;
$$;

-- ---------------------------------------------------------------------------
-- Server-owned tables: read-only for users
-- ---------------------------------------------------------------------------
DROP POLICY IF EXISTS "Users manage own scans" ON public.scans;
CREATE POLICY "Users view own scans"
  ON public.scans FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users insert own scan results" ON public.scan_results;
DROP POLICY IF EXISTS "Users update own scan results" ON public.scan_results;
DROP POLICY IF EXISTS "Users delete own scan results" ON public.scan_results;

REVOKE INSERT, UPDATE, DELETE, TRUNCATE ON public.scans FROM anon, authenticated;
REVOKE INSERT, UPDATE, DELETE, TRUNCATE ON public.scan_results FROM anon, authenticated;
REVOKE INSERT, UPDATE, DELETE, TRUNCATE ON public.usage_limits FROM anon, authenticated;
REVOKE INSERT, UPDATE, DELETE, TRUNCATE ON public.diseases FROM anon, authenticated;
