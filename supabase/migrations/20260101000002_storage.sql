-- Private plant images bucket — signed URLs only (no public bucket access)

INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'plant-images',
  'plant-images',
  false,
  10485760,
  ARRAY['image/jpeg', 'image/png', 'image/webp', 'image/heic']
)
ON CONFLICT (id) DO UPDATE SET
  public = EXCLUDED.public,
  file_size_limit = EXCLUDED.file_size_limit,
  allowed_mime_types = EXCLUDED.allowed_mime_types;

-- Path layout: {user_id}/{scan_id}/{filename}
CREATE POLICY "Users upload own plant images"
  ON storage.objects FOR INSERT
  TO authenticated
  WITH CHECK (
    bucket_id = 'plant-images'
    AND (storage.foldername(name))[1] = auth.uid()::text
  );

CREATE POLICY "Users read own plant images"
  ON storage.objects FOR SELECT
  TO authenticated
  USING (
    bucket_id = 'plant-images'
    AND (storage.foldername(name))[1] = auth.uid()::text
  );

CREATE POLICY "Users update own plant images"
  ON storage.objects FOR UPDATE
  TO authenticated
  USING (
    bucket_id = 'plant-images'
    AND (storage.foldername(name))[1] = auth.uid()::text
  )
  WITH CHECK (
    bucket_id = 'plant-images'
    AND (storage.foldername(name))[1] = auth.uid()::text
  );

CREATE POLICY "Users delete own plant images"
  ON storage.objects FOR DELETE
  TO authenticated
  USING (
    bucket_id = 'plant-images'
    AND (storage.foldername(name))[1] = auth.uid()::text
  );

CREATE POLICY "Service role full access plant images"
  ON storage.objects FOR ALL
  TO service_role
  USING (bucket_id = 'plant-images')
  WITH CHECK (bucket_id = 'plant-images');