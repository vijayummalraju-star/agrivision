import { EdgeFunctionError } from '@/src/services/functionErrors';
import { ImageValidationError } from '@/src/services/imageRules';
import { classifyOfflineScanError } from '@/src/services/offlineSyncPolicy';

describe('offline scan failures', () => {
  it('keeps going after a photo that can never be accepted', () => {
    expect(classifyOfflineScanError(new ImageValidationError('errors.imageTooSmall'), false)).toBe(
      'stop-retrying',
    );
    expect(
      classifyOfflineScanError(new EdgeFunctionError('no', 'PROMPT_REJECTED', 400), true),
    ).toBe('stop-retrying');
    expect(
      classifyOfflineScanError(new EdgeFunctionError('no', 'INVALID_IMAGE', 400), false),
    ).toBe('stop-retrying');
  });

  it('drops a draft once the server has a failed scan', () => {
    expect(
      classifyOfflineScanError(new EdgeFunctionError('no', 'AI_PROVIDER_ERROR', 502), false),
    ).toBe('drop');
  });

  it('tries a deleted plant once without the link, then stops', () => {
    const missing = new EdgeFunctionError('no', 'PLANT_NOT_FOUND', 404);
    expect(classifyOfflineScanError(missing, true)).toBe('retry-without-plant');
    expect(classifyOfflineScanError(missing, false)).toBe('stop-retrying');
  });

  it('retries rate limits and network failures later', () => {
    expect(
      classifyOfflineScanError(new EdgeFunctionError('no', 'RATE_LIMITED', 429), false),
    ).toBe('retry-later');
    expect(classifyOfflineScanError(new EdgeFunctionError('no', 'UNAUTHORIZED', 401), false)).toBe(
      'retry-later',
    );
    expect(classifyOfflineScanError(new Error('Network request failed'), true)).toBe('retry-later');
  });
});
