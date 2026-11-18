-- Auth trigger, rate limiting, account deletion helpers

-- Profile on signup
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.profiles (id, display_name)
  VALUES (
    NEW.id,
    COALESCE(
      NEW.raw_user_meta_data ->> 'display_name',
      NEW.raw_user_meta_data ->> 'full_name',
      split_part(NEW.email, '@', 1)
    )
  );
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- Increment usage within a time window (hourly buckets)
CREATE OR REPLACE FUNCTION public.check_and_increment_usage(
  p_user_id uuid,
  p_action public.usage_action,
  p_limit integer,
  p_window_minutes integer DEFAULT 60
)
RETURNS TABLE (allowed boolean, current_count integer, window_start timestamptz)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_window timestamptz;
  v_count integer;
BEGIN
  v_window := date_trunc('hour', now())
    + (floor(extract(minute from now()) / p_window_minutes) * p_window_minutes) * interval '1 minute';

  INSERT INTO public.usage_limits (user_id, action, window_start, request_count)
  VALUES (p_user_id, p_action, v_window, 1)
  ON CONFLICT (user_id, action, window_start)
  DO UPDATE SET request_count = public.usage_limits.request_count + 1
  RETURNING request_count INTO v_count;

  allowed := v_count <= p_limit;
  current_count := v_count;
  window_start := v_window;
  RETURN NEXT;
END;
$$;

REVOKE ALL ON FUNCTION public.check_and_increment_usage(uuid, public.usage_action, integer, integer) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.check_and_increment_usage(uuid, public.usage_action, integer, integer) TO service_role;

-- Anonymize and remove user-owned data (called from delete-account Edge Function with service role)
CREATE OR REPLACE FUNCTION public.delete_user_account(p_user_id uuid)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, storage
AS $$
DECLARE
  v_paths text[];
BEGIN
  IF p_user_id IS NULL THEN
    RAISE EXCEPTION 'user_id required';
  END IF;

  SELECT array_agg(storage_path) INTO v_paths
  FROM public.scans
  WHERE user_id = p_user_id AND storage_path IS NOT NULL;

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

  IF v_paths IS NOT NULL THEN
    DELETE FROM storage.objects
    WHERE bucket_id = 'plant-images'
      AND name = ANY (v_paths);
  END IF;

  DELETE FROM storage.objects
  WHERE bucket_id = 'plant-images'
    AND (storage.foldername(name))[1] = p_user_id::text;

  UPDATE public.profiles
  SET display_name = 'deleted_user',
      avatar_url = NULL,
      updated_at = now()
  WHERE id = p_user_id;

  DELETE FROM auth.users WHERE id = p_user_id;
END;
$$;

REVOKE ALL ON FUNCTION public.delete_user_account(uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.delete_user_account(uuid) TO service_role;

-- Delete single scan + storage object (ownership enforced in Edge Function; DB helper for service role)
CREATE OR REPLACE FUNCTION public.delete_scan_cascade(p_scan_id uuid, p_user_id uuid)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, storage
AS $$
DECLARE
  v_path text;
  v_owner uuid;
BEGIN
  SELECT user_id, storage_path INTO v_owner, v_path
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

  IF v_path IS NOT NULL AND v_path NOT LIKE 'redacted/%' THEN
    DELETE FROM storage.objects
    WHERE bucket_id = 'plant-images' AND name = v_path;
  END IF;

  RETURN true;
END;
$$;

REVOKE ALL ON FUNCTION public.delete_scan_cascade(uuid, uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.delete_scan_cascade(uuid, uuid) TO service_role;