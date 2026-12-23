import { toUploadError } from '@/src/services/storage';
import { errorMessageKey } from '@/src/utils/errors';

jest.mock('@/src/services/supabase', () => ({ supabase: {} }));
jest.mock('@/src/services/image', () => ({ readImageBytes: jest.fn() }));

describe('upload errors', () => {
  it('explains a refusal by a storage policy, sent as HTTP 400 or 403', () => {
    expect(errorMessageKey(toUploadError({ status: 400, statusCode: '403' }))).toBe('errors.photoStorageFull');
    expect(errorMessageKey(toUploadError({ status: 403, statusCode: 'AccessDenied' }))).toBe('errors.photoStorageFull');
  });

  it('leaves other errors unchanged', () => {
    const error = { status: 500, statusCode: '500' };
    expect(toUploadError(error)).toBe(error);
  });
});
