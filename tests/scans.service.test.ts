import { fetchProfile } from '@/src/services/auth';
import { useAuthStore } from '@/src/store/authStore';
import { analyzePlantFromImage } from '@/src/services/scans';
import { removePlantImage, uploadPlantImage } from '@/src/services/storage';
import { supabase } from '@/src/services/supabase';

jest.mock('@/src/services/auth', () => ({ fetchProfile: jest.fn() }));

jest.mock('@/src/services/supabase', () => ({
  supabase: { functions: { invoke: jest.fn() } },
}));

jest.mock('@/src/services/storage', () => ({
  uploadPlantImage: jest.fn(),
  removePlantImage: jest.fn(),
}));

jest.mock('@/src/services/image', () => ({
  validateAndCompressImage: jest.fn(async () => ({ uri: 'file:///small.jpg', mimeType: 'image/jpeg' })),
}));

const PATH = 'user-1/1700000000_abc123_scan.jpg';
const invoke = jest.mocked(supabase.functions.invoke);

/** What supabase-js returns for a non-2xx Edge Function reply. */
function httpError(status: number, body: unknown) {
  return { data: null, error: { message: 'failed', context: { status, json: async () => body } } };
}

function scan(storagePath?: string, onUploaded?: (path: string | null) => void) {
  return analyzePlantFromImage(
    { userId: 'user-1', localUri: 'file:///leaf.jpg', storagePath },
    { onUploaded },
  );
}

describe('analyzePlantFromImage upload cleanup', () => {
  beforeEach(() => {
    useAuthStore.getState().reset();
    useAuthStore.getState().setSession({ user: { id: 'user-1' } } as never);
    const profile = { id: 'user-1', ai_consent_at: '2026-12-05T00:00:00Z' } as never;
    useAuthStore.getState().setProfile(profile);
    jest.mocked(fetchProfile).mockReset().mockResolvedValue(profile);
    jest.mocked(uploadPlantImage).mockReset().mockResolvedValue(PATH);
    jest.mocked(removePlantImage).mockReset();
    invoke.mockReset();
  });

  it('does not upload photos without current account consent', async () => {
    useAuthStore.getState().setProfile(null);
    await expect(scan()).rejects.toMatchObject({ code: 'CONSENT_REQUIRED' });
    expect(uploadPlantImage).not.toHaveBeenCalled();
    expect(invoke).not.toHaveBeenCalled();
  });

  it('honors a cleared server consent even if the client has a prior grant', async () => {
    jest.mocked(fetchProfile).mockResolvedValue({ id: 'user-1', ai_consent_at: null } as never);
    await expect(scan()).rejects.toMatchObject({ code: 'CONSENT_REQUIRED' });
    expect(useAuthStore.getState().profile?.ai_consent_at).toBeNull();
    expect(uploadPlantImage).not.toHaveBeenCalled();
    expect(invoke).not.toHaveBeenCalled();
  });

  it('deletes the upload when the server rate-limits before creating a scan', async () => {
    invoke.mockResolvedValue(httpError(429, { code: 'RATE_LIMITED' }) as never);
    const onUploaded = jest.fn();
    await expect(scan(undefined, onUploaded)).rejects.toMatchObject({ code: 'RATE_LIMITED' });
    expect(removePlantImage).toHaveBeenCalledWith(PATH);
    expect(onUploaded.mock.calls).toEqual([[PATH], [null]]);
  });

  it.each([
    ['a network error', { data: null, error: new Error('Network request failed') }],
    ['a 500 without a code', httpError(500, {})],
    ['a 500 INTERNAL_ERROR', httpError(500, { code: 'INTERNAL_ERROR' })],
  ])('keeps the upload and its path after %s', async (_label, reply) => {
    invoke.mockResolvedValue(reply as never);
    const onUploaded = jest.fn();
    await expect(scan(undefined, onUploaded)).rejects.toBeTruthy();
    expect(removePlantImage).not.toHaveBeenCalled();
    expect(onUploaded.mock.calls).toEqual([[PATH]]);
  });

  it('sends the earlier path again on retry without a new upload', async () => {
    invoke.mockResolvedValue(httpError(429, { code: 'RATE_LIMITED' }) as never);
    await expect(scan(PATH)).rejects.toMatchObject({ code: 'RATE_LIMITED' });
    expect(uploadPlantImage).not.toHaveBeenCalled();
    expect(invoke.mock.calls[0][1]?.body).toMatchObject({ storagePath: PATH });
    // A reused path may already belong to a scan, so a 429 keeps the photo.
    expect(removePlantImage).not.toHaveBeenCalled();
  });

  describe('with extra photos', () => {
    const EXTRA = 'user-1/1700000001_abc123_scan.jpg';
    const scanTwo = (onUploaded?: jest.Mock) =>
      analyzePlantFromImage(
        { userId: 'user-1', localUri: 'file:///leaf.jpg', extraPhotos: [{ uri: 'file:///under.jpg' }] },
        { onUploaded },
      );

    it('uploads every photo, sends the extra paths and removes all of them when no scan was made', async () => {
      jest.mocked(uploadPlantImage).mockResolvedValueOnce(PATH).mockResolvedValueOnce(EXTRA);
      invoke.mockResolvedValue(httpError(429, { code: 'RATE_LIMITED' }) as never);
      const onUploaded = jest.fn();
      await expect(scanTwo(onUploaded)).rejects.toMatchObject({ code: 'RATE_LIMITED' });
      expect(invoke.mock.calls[0][1]?.body).toMatchObject({ storagePath: PATH, additionalPaths: [EXTRA] });
      expect(onUploaded.mock.calls).toEqual([[PATH, [EXTRA]], [null]]);
      expect(jest.mocked(removePlantImage).mock.calls).toEqual([[PATH], [EXTRA]]);
    });

    it('removes the photos already uploaded when a later upload fails', async () => {
      jest.mocked(uploadPlantImage).mockResolvedValueOnce(PATH).mockRejectedValueOnce(new Error('network'));
      await expect(scanTwo()).rejects.toThrow('network');
      expect(jest.mocked(removePlantImage).mock.calls).toEqual([[PATH]]);
      expect(invoke).not.toHaveBeenCalled();
    });
  });
});
