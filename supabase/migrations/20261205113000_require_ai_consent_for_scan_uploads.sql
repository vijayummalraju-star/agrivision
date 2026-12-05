-- Fail closed at the photo upload boundary, with the verified account's current consent.
-- Restrictive rather than replacing the existing private-bucket ownership policies.
CREATE POLICY "Plant image inserts require AI consent"
  ON storage.objects AS RESTRICTIVE FOR INSERT TO authenticated
  WITH CHECK (
    bucket_id <> 'plant-images'
    OR EXISTS (
      SELECT 1 FROM public.profiles
      WHERE id = (SELECT auth.uid()) AND ai_consent_at IS NOT NULL
    )
  );

CREATE POLICY "Plant image writes require AI consent"
  ON storage.objects AS RESTRICTIVE FOR UPDATE TO authenticated
  WITH CHECK (
    bucket_id <> 'plant-images'
    OR EXISTS (
      SELECT 1 FROM public.profiles
      WHERE id = (SELECT auth.uid()) AND ai_consent_at IS NOT NULL
    )
  );
