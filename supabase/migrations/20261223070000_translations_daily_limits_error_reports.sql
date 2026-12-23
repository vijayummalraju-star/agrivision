-- 1. Cached translations of a scan result.
-- 2. Daily AI limits: per user, and for the whole project (cost ceiling).
-- 3. Short, redacted error reports from the app.
-- Apply this migration BEFORE deploying the Edge Functions that use it.

-- ---------------------------------------------------------------------------
-- Scan result translations: {"te": {...}, "hi": {...}}, written by translate-scan
-- ---------------------------------------------------------------------------
ALTER TABLE public.scan_results
  ADD COLUMN IF NOT EXISTS translations jsonb NOT NULL DEFAULT '{}'::jsonb;

ALTER TYPE public.usage_action ADD VALUE IF NOT EXISTS 'translate_scan';

-- ---------------------------------------------------------------------------
-- Daily counters. The global row is separate from the user rows, so deleting
-- an account does not give the project its allowance back.
-- ---------------------------------------------------------------------------
CREATE TABLE public.ai_user_daily_usage (
  user_id uuid NOT NULL REFERENCES public.profiles (id) ON DELETE CASCADE,
  day date NOT NULL,
  action text NOT NULL,
  request_count integer NOT NULL,
  PRIMARY KEY (user_id, day, action)
);

CREATE TABLE public.ai_global_daily_usage (
  day date NOT NULL,
  action text NOT NULL,
  request_count integer NOT NULL,
  PRIMARY KEY (day, action)
);

ALTER TABLE public.ai_user_daily_usage ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ai_global_daily_usage ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.ai_user_daily_usage, public.ai_global_daily_usage FROM PUBLIC, anon, authenticated;
GRANT ALL ON public.ai_user_daily_usage, public.ai_global_daily_usage TO service_role;

-- Returns 'allowed', 'user_limit' or 'global_limit'. Days are UTC. A refused
-- request does not use up either counter.
CREATE FUNCTION public.check_ai_daily_budget(
  p_user_id uuid,
  p_action text,
  p_user_limit integer,
  p_global_limit integer
)
RETURNS text
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_day date := (now() AT TIME ZONE 'UTC')::date;
  v_count integer;
BEGIN
  IF p_user_id IS NULL OR p_action IS NULL THEN
    RAISE EXCEPTION 'user_id and action required';
  END IF;
  IF p_user_limit IS NULL OR p_user_limit < 1 OR p_global_limit IS NULL OR p_global_limit < 1 THEN
    RAISE EXCEPTION 'limits must be >= 1';
  END IF;

  INSERT INTO public.ai_user_daily_usage AS u (user_id, day, action, request_count)
  VALUES (p_user_id, v_day, p_action, 1)
  ON CONFLICT (user_id, day, action)
  DO UPDATE SET request_count = u.request_count + 1 WHERE u.request_count < p_user_limit
  RETURNING u.request_count INTO v_count;
  IF v_count IS NULL THEN
    RETURN 'user_limit';
  END IF;

  v_count := NULL;
  INSERT INTO public.ai_global_daily_usage AS g (day, action, request_count)
  VALUES (v_day, p_action, 1)
  ON CONFLICT (day, action)
  DO UPDATE SET request_count = g.request_count + 1 WHERE g.request_count < p_global_limit
  RETURNING g.request_count INTO v_count;
  IF v_count IS NULL THEN
    UPDATE public.ai_user_daily_usage
    SET request_count = request_count - 1
    WHERE user_id = p_user_id AND day = v_day AND action = p_action;
    RETURN 'global_limit';
  END IF;

  RETURN 'allowed';
END;
$$;

REVOKE EXECUTE ON FUNCTION public.check_ai_daily_budget(uuid, text, integer, integer)
  FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.check_ai_daily_budget(uuid, text, integer, integer) TO service_role;

-- ---------------------------------------------------------------------------
-- App error reports: insert-only for users; read them in the dashboard.
-- ---------------------------------------------------------------------------
CREATE TABLE public.app_errors (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.profiles (id) ON DELETE CASCADE,
  name text NOT NULL CHECK (char_length(name) <= 80),
  message text NOT NULL CHECK (char_length(message) <= 300),
  screen text CHECK (screen IS NULL OR char_length(screen) <= 120),
  fatal boolean NOT NULL DEFAULT false,
  app_version text NOT NULL CHECK (char_length(app_version) <= 20),
  platform text NOT NULL CHECK (char_length(platform) <= 40),
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX app_errors_created_at_idx ON public.app_errors (created_at DESC);
CREATE INDEX app_errors_user_id_idx ON public.app_errors (user_id);

ALTER TABLE public.app_errors ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.app_errors FROM PUBLIC, anon, authenticated;
GRANT INSERT ON public.app_errors TO authenticated;
GRANT ALL ON public.app_errors TO service_role;

CREATE POLICY "Users report own app errors"
  ON public.app_errors FOR INSERT
  TO authenticated
  WITH CHECK ((SELECT auth.uid()) = user_id);
