import { validateImageMime } from '@/src/services/image';

describe('validateImageMime', () => {
  it('allows jpeg/png/webp', () => {
    expect(() => validateImageMime('image/jpeg')).not.toThrow();
    expect(() => validateImageMime('image/png')).not.toThrow();
    expect(() => validateImageMime('image/webp')).not.toThrow();
  });

  it('rejects unsupported types', () => {
    expect(() => validateImageMime('application/pdf')).toThrow(/JPEG|PNG|WebP/i);
    expect(() => validateImageMime('image/gif')).toThrow();
  });
});
