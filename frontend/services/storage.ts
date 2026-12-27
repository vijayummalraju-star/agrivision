import { APP_CONFIG } from '@/src/constants/config';
import { supabase } from '@/src/services/supabase';
import { readImageBytes, type PreparedImage } from '@/src/services/image';

/**
 * Storage answers 403 when a policy refuses an upload. The app checks consent
 * and uses the owner's folder, so the likely cause is the per-user storage limit.
 */
export function toUploadError(error: unknown): unknown {
  const { status, statusCode } = (error ?? {}) as { status?: unknown; statusCode?: unknown };
  return status === 403 || statusCode === '403' ? new Error('errors.photoStorageFull') : error;
}

/** Images live in a private bucket under a folder named after the owner's id. */
export function buildStoragePath(userId: string, fileName: string): string {
  const safeName = fileName.replace(/[^a-zA-Z0-9._-]/g, '_');
  const unique = `${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
  return `${userId}/${unique}_${safeName}`;
}

export async function uploadPlantImage(
  userId: string,
  image: PreparedImage,
  beforeUpload?: () => void,
): Promise<string> {
  const storagePath = buildStoragePath(userId, 'scan.jpg');
  const bytes = await readImageBytes(image.uri);
  beforeUpload?.();

  const { error } = await supabase.storage
    .from(APP_CONFIG.storageBucket)
    .upload(storagePath, bytes, { contentType: image.mimeType, upsert: false });
  if (error) throw toUploadError(error);

  return storagePath;
}

/** Best-effort removal of an upload that never became a scan. */
export async function removePlantImage(storagePath: string): Promise<void> {
  try {
    await supabase.storage.from(APP_CONFIG.storageBucket).remove([storagePath]);
  } catch {
    // Leftovers are removed when the account is deleted.
  }
}

/** Short-lived link for showing a private image. Returns null if it is gone. */
export async function getSignedImageUrl(
  storagePath: string,
  expiresIn: number = APP_CONFIG.signedUrlSeconds,
  bucket: string = APP_CONFIG.storageBucket,
): Promise<string | null> {
  if (!storagePath || storagePath.startsWith('redacted/')) return null;
  const { data, error } = await supabase.storage.from(bucket).createSignedUrl(storagePath, expiresIn);
  if (error) return null;
  return data.signedUrl;
}
