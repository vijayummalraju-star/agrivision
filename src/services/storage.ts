import { APP_CONFIG } from '@/src/constants/config';
import { supabase } from '@/src/services/supabase';
import { validateAndCompressImage, type PreparedImage } from '@/src/services/image';

export async function preparePlantImage(uri: string, mimeType?: string): Promise<PreparedImage> {
  return validateAndCompressImage(uri, mimeType);
}

export function buildStoragePath(userId: string, fileName: string): string {
  const safeName = fileName.replace(/[^a-zA-Z0-9._-]/g, '_');
  return `${userId}/${Date.now()}_${safeName}`;
}

export async function uploadPlantImage(
  userId: string,
  localUri: string,
  mimeType?: string,
): Promise<{ storagePath: string; mimeType: string }> {
  const prepared = await preparePlantImage(localUri, mimeType);
  const storagePath = buildStoragePath(userId, 'scan.jpg');

  const response = await fetch(prepared.uri);
  const arrayBuffer = await response.arrayBuffer();

  const { error } = await supabase.storage
    .from(APP_CONFIG.storageBucket)
    .upload(storagePath, arrayBuffer, {
      contentType: prepared.mimeType,
      upsert: false,
    });

  if (error) throw error;

  return { storagePath, mimeType: prepared.mimeType };
}

export async function getSignedImageUrl(storagePath: string, expiresIn = 3600): Promise<string> {
  const { data, error } = await supabase.storage
    .from(APP_CONFIG.storageBucket)
    .createSignedUrl(storagePath, expiresIn);
  if (error) throw error;
  return data.signedUrl;
}