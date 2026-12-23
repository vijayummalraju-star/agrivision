-- Each user may store at most 200 MB (209715200 bytes) of photos, across the
-- plant-images and avatars buckets. Deleting scans frees the space.
-- A normal scan photo is about 0.2 MB, so this only stops one account from
-- filling the project's storage.

-- Bytes stored by the caller. A function is needed because a policy on
-- storage.objects cannot query storage.objects itself (infinite recursion).
-- SECURITY INVOKER: Row Level Security still limits it to the caller's files.
CREATE FUNCTION public.my_photo_storage_bytes()
RETURNS bigint
LANGUAGE plpgsql
STABLE
SECURITY INVOKER
SET search_path = ''
AS $$
BEGIN
  RETURN (
    SELECT COALESCE(sum((o.metadata ->> 'size')::bigint), 0)::bigint
    FROM storage.objects o
    WHERE o.bucket_id IN ('plant-images', 'avatars')
      AND (storage.foldername(o.name))[1] = (SELECT auth.uid())::text
  );
END;
$$;

REVOKE EXECUTE ON FUNCTION public.my_photo_storage_bytes() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.my_photo_storage_bytes() TO authenticated;

-- Restrictive, so these are required on top of the ownership and consent policies.
-- The size of the new file is not known yet when the policy runs, so the last
-- upload (at most 10 MB, or several sent at once) may go over the limit.
CREATE POLICY "Photo uploads stay within the user storage limit"
  ON storage.objects AS RESTRICTIVE FOR INSERT TO authenticated
  WITH CHECK ((SELECT public.my_photo_storage_bytes()) < 209715200);

-- Overwriting a small file with a large one must not get around the limit.
CREATE POLICY "Photo overwrites stay within the user storage limit"
  ON storage.objects AS RESTRICTIVE FOR UPDATE TO authenticated
  WITH CHECK ((SELECT public.my_photo_storage_bytes()) < 209715200);
