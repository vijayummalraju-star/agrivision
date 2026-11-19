import { APP_CONFIG } from '@/src/constants/config';

/**
 * Pure image checks (no native modules) so they can be unit tested.
 * Errors carry an i18n key in `message`; screens show t(error.message).
 */
export class ImageValidationError extends Error {
  constructor(readonly key: string) {
    super(key);
    this.name = 'ImageValidationError';
  }
}

export function guessMime(uri: string, fallback = 'image/jpeg'): string {
  const lower = uri.toLowerCase().split('?')[0];
  if (lower.endsWith('.png')) return 'image/png';
  if (lower.endsWith('.webp')) return 'image/webp';
  if (lower.endsWith('.heic')) return 'image/heic';
  if (lower.endsWith('.heif')) return 'image/heif';
  if (lower.endsWith('.jpg') || lower.endsWith('.jpeg')) return 'image/jpeg';
  return fallback;
}

export function validateImageMime(mimeType: string): void {
  const allowed = APP_CONFIG.allowedMimeTypes as readonly string[];
  if (!allowed.includes(mimeType.toLowerCase())) {
    throw new ImageValidationError('errors.imageType');
  }
}

export function validateImageSize(byteSize: number): void {
  if (byteSize <= 0) throw new ImageValidationError('errors.imageMissing');
  if (byteSize > APP_CONFIG.maxImageBytes) throw new ImageValidationError('errors.imageTooLarge');
}

export function validateImageDimensions(width?: number, height?: number): void {
  if (!width || !height) return;
  if (Math.min(width, height) < APP_CONFIG.minImageDimension) {
    throw new ImageValidationError('errors.imageTooSmall');
  }
}

/**
 * Target size for upload: the longest side is reduced to `max`; smaller photos
 * are left as they are (never enlarged). Returns null when no resize is needed.
 */
export function resizeTarget(
  width: number | undefined,
  height: number | undefined,
  max: number = APP_CONFIG.maxImageDimension,
): { width: number } | { height: number } | null {
  if (!width || !height) return { width: max };
  if (Math.max(width, height) <= max) return null;
  return width >= height ? { width: max } : { height: max };
}
