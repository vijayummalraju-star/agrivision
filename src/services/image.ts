import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';
import { File, Paths } from 'expo-file-system';
import { APP_CONFIG } from '@/src/constants/config';
import {
  guessMime,
  ImageValidationError,
  resizeTarget,
  validateImageDimensions,
  validateImageMime,
  validateImageSize,
} from '@/src/services/imageRules';

export { ImageValidationError, validateImageMime } from '@/src/services/imageRules';

export type PreparedImage = {
  uri: string;
  mimeType: 'image/jpeg';
  width: number;
  height: number;
  byteSize: number;
};

export function getFileSize(uri: string): number {
  const file = new File(uri);
  if (!file.exists) throw new ImageValidationError('errors.imageMissing');
  return file.size ?? 0;
}

/**
 * Checks the photo, shrinks it for slow networks, and re-encodes it as JPEG.
 * Re-encoding also drops embedded metadata such as GPS location.
 */
export async function validateAndCompressImage(input: {
  uri: string;
  mimeType?: string;
  width?: number;
  height?: number;
}): Promise<PreparedImage> {
  validateImageMime(input.mimeType ?? guessMime(input.uri));
  validateImageSize(getFileSize(input.uri));
  validateImageDimensions(input.width, input.height);

  const context = ImageManipulator.manipulate(input.uri);
  const target = resizeTarget(input.width, input.height);
  if (target) context.resize(target);
  const rendered = await context.renderAsync();
  const saved = await rendered.saveAsync({
    compress: APP_CONFIG.compressedQuality,
    format: SaveFormat.JPEG,
  });

  const byteSize = getFileSize(saved.uri);
  if (byteSize > APP_CONFIG.maxUploadBytes) {
    throw new ImageValidationError('errors.imageTooLarge');
  }

  return {
    uri: saved.uri,
    mimeType: 'image/jpeg',
    width: saved.width,
    height: saved.height,
    byteSize,
  };
}

export async function readImageBytes(uri: string): Promise<ArrayBuffer> {
  return new File(uri).arrayBuffer();
}

/**
 * Copies a picked photo into app storage so an offline draft survives the
 * system clearing its temporary files. Returns the new location.
 */
export async function persistDraftImage(uri: string): Promise<string> {
  const source = new File(uri);
  if (!source.exists) throw new ImageValidationError('errors.imageMissing');
  const extension = source.extension || '.jpg';
  const destination = new File(Paths.document, `draft_${Date.now()}${extension}`);
  await source.copy(destination);
  return destination.uri;
}

export function deleteLocalImage(uri: string): void {
  try {
    const file = new File(uri);
    if (file.exists) file.delete();
  } catch {
    // The file is already gone or not ours to delete.
  }
}

export function localImageExists(uri: string): boolean {
  try {
    return new File(uri).exists;
  } catch {
    return false;
  }
}
