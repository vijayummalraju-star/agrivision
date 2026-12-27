-- Enforce the photo quota against the incoming file size as well as existing files.
-- The current object is excluded on UPDATE so replacing a file is counted once.
-- A per-user transaction lock serializes concurrent uploads to avoid quota races.

DROP POLICY IF EXISTS "Photo uploads stay within the user storage limit" ON storage.objects;
DROP POLICY IF EXISTS "Photo overwrites stay within the user storage limit" ON storage.objects;
DROP FUNCTION IF EXISTS public.my_photo_storage_bytes();

CREATE FUNCTION public.my_photo_storage_bytes(p_exclude_object_id uuid DEFAULT NULL)
RETURNS bigint
LANGUAGE plpgsql
VOLATILE
SECURITY INVOKER
SET search_path = ''
AS $$
DECLARE
  caller_id uuid := (SELECT auth.uid());
BEGIN
  -- Serialize quota checks for this user for the duration of the transaction.
  PERFORM pg_advisory_xact_lock(hashtextextended(caller_id::text, 0));

  RETURN (
    SELECT COALESCE(sum(GREATEST(COALESCE((o.metadata ->> 'size')::bigint, 0), 0)), 0)::bigint
    FROM storage.objects o
    WHERE o.bucket_id IN ('plant-images', 'avatars')
      AND (storage.foldername(o.name))[1] = caller_id::text
      AND (p_exclude_object_id IS NULL OR o.id <> p_exclude_object_id)
  );
END;
$$;

REVOKE EXECUTE ON FUNCTION public.my_photo_storage_bytes(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.my_photo_storage_bytes(uuid) TO authenticated;

CREATE POLICY "Photo uploads stay within the user storage limit"
  ON storage.objects AS RESTRICTIVE FOR INSERT TO authenticated
  WITH CHECK (
    (SELECT public.my_photo_storage_bytes(id))
      + GREATEST(COALESCE((metadata ->> 'size')::bigint, 0), 0) <= 209715200
  );

CREATE POLICY "Photo overwrites stay within the user storage limit"
  ON storage.objects AS RESTRICTIVE FOR UPDATE TO authenticated
  WITH CHECK (
    (SELECT public.my_photo_storage_bytes(id))
      + GREATEST(COALESCE((metadata ->> 'size')::bigint, 0), 0) <= 209715200
  );
