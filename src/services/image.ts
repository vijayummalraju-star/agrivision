import * as ImageManipulator from 'expo-image-manipulator';
import { File } from 'expo-file-system';
import { APP_CONFIG } from '@/src/constants/config';

export type PreparedImage = {
  uri: string;
  mimeType: string;
  width: number;
  height: number;
  byteSize: number;
};

function guessMime(uri: string, fallback = 'image/jpeg'): string {
  const lower = uri.toLowerCase();
  if (lower.endsWith('.png')) return 'image/png';
  if (lower.endsWith('.webp')) return 'image/webp';
  return fallback;
}

export async function getFileSize(uri: string): Promise<number> {
  try {
    const file = new File(uri);
    if (!file.exists) throw new Error('Image file not found');
    return file.size ?? 0;
  } catch {
    const response = await fetch(uri);
    const blob = await response.blob();
    return blob.size;
  }
}

export function validateImageMime(mimeType: string): void {
  const allowed = APP_CONFIG.allowedMimeTypes as readonly string[];
  if (!allowed.includes(mimeType)) {
    throw new Error('Please use a JPEG, PNG, or WebP photo.');
  }
}

export async function validateAndCompressImage(
  uri: string,
  mimeType?: string,
): Promise<PreparedImage> {
  const resolvedMime = mimeType ?? guessMime(uri);
  validateImageMime(resolvedMime);

  const sizeBefore = await getFileSize(uri);
  if (sizeBefore > APP_CONFIG.maxImageBytes) {
    throw new Error('Photo is too large. Try a closer shot or use gallery with a smaller file.');
  }

  const manipulated = await ImageManipulator.manipulateAsync(
    uri,
    [{ resize: { width: APP_CONFIG.maxImageDimension } }],
    {
      compress: APP_CONFIG.compressedQuality,
      format: ImageManipulator.SaveFormat.JPEG,
    },
  );

  const byteSize = await getFileSize(manipulated.uri);

  return {
    uri: manipulated.uri,
    mimeType: 'image/jpeg',
    width: manipulated.width,
    height: manipulated.height,
    byteSize,
  };
}