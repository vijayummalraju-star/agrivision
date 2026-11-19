import { APP_CONFIG } from '@/src/constants/config';
import {
  guessMime,
  ImageValidationError,
  resizeTarget,
  validateImageDimensions,
  validateImageMime,
  validateImageSize,
} from '@/src/services/imageRules';

function keyOf(run: () => void): string | null {
  try {
    run();
    return null;
  } catch (error) {
    expect(error).toBeInstanceOf(ImageValidationError);
    return (error as ImageValidationError).key;
  }
}

describe('validateImageMime', () => {
  it('allows the photo types a phone camera or gallery returns', () => {
    for (const type of ['image/jpeg', 'image/jpg', 'image/png', 'image/webp', 'image/heic', 'IMAGE/JPEG']) {
      expect(keyOf(() => validateImageMime(type))).toBeNull();
    }
  });

  it('rejects other files with a translatable message', () => {
    expect(keyOf(() => validateImageMime('application/pdf'))).toBe('errors.imageType');
    expect(keyOf(() => validateImageMime('image/gif'))).toBe('errors.imageType');
    expect(keyOf(() => validateImageMime('image/svg+xml'))).toBe('errors.imageType');
  });
});

describe('validateImageSize', () => {
  it('accepts sizes up to the limit', () => {
    expect(keyOf(() => validateImageSize(1))).toBeNull();
    expect(keyOf(() => validateImageSize(APP_CONFIG.maxImageBytes))).toBeNull();
  });

  it('rejects empty and oversized files', () => {
    expect(keyOf(() => validateImageSize(0))).toBe('errors.imageMissing');
    expect(keyOf(() => validateImageSize(APP_CONFIG.maxImageBytes + 1))).toBe('errors.imageTooLarge');
  });
});

describe('validateImageDimensions', () => {
  it('rejects photos whose shortest side is too small', () => {
    const min = APP_CONFIG.minImageDimension;
    expect(keyOf(() => validateImageDimensions(min - 1, 2000))).toBe('errors.imageTooSmall');
    expect(keyOf(() => validateImageDimensions(2000, min - 1))).toBe('errors.imageTooSmall');
  });

  it('accepts photos at the minimum and photos of unknown size', () => {
    const min = APP_CONFIG.minImageDimension;
    expect(keyOf(() => validateImageDimensions(min, min))).toBeNull();
    expect(keyOf(() => validateImageDimensions(undefined, undefined))).toBeNull();
  });
});

describe('resizeTarget', () => {
  it('shrinks the longest side and never enlarges', () => {
    expect(resizeTarget(4000, 3000, 1600)).toEqual({ width: 1600 });
    expect(resizeTarget(3000, 4000, 1600)).toEqual({ height: 1600 });
    expect(resizeTarget(1600, 1200, 1600)).toBeNull();
    expect(resizeTarget(800, 600, 1600)).toBeNull();
  });

  it('falls back to a width limit when the size is unknown', () => {
    expect(resizeTarget(undefined, undefined, 1600)).toEqual({ width: 1600 });
  });
});

describe('guessMime', () => {
  it('reads the type from the file extension', () => {
    expect(guessMime('file:///a/leaf.PNG')).toBe('image/png');
    expect(guessMime('file:///a/leaf.webp?x=1')).toBe('image/webp');
    expect(guessMime('file:///a/leaf.heic')).toBe('image/heic');
    expect(guessMime('file:///a/leaf.jpeg')).toBe('image/jpeg');
  });

  it('uses the fallback for unknown extensions', () => {
    expect(guessMime('content://media/123')).toBe('image/jpeg');
    expect(guessMime('content://media/123', 'image/png')).toBe('image/png');
  });
});
