import { analyzePlantFromImage } from '@/src/services/scans';
import { removePlantImage, uploadPlantImage } from '@/src/services/storage';
import { supabase } from '@/src/services/supabase';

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
    jest.mocked(uploadPlantImage).mockReset().mockResolvedValue(PATH);
    jest.mocked(removePlantImage).mockReset();
    invoke.mockReset();
  });

  it('sends the earlier path again on retry without a new upload', async () => {
    invoke.mockResolvedValue(httpError(429, { code: 'RATE_LIMITED' }) as never);
    await expect(scan(PATH)).rejects.toMatchObject({ code: 'RATE_LIMITED' });
    expect(uploadPlantImage).not.toHaveBeenCalled();
    expect(invoke.mock.calls[0][1]?.body).toMatchObject({ storagePath: PATH });
    // A reused path may already belong to a scan, so a 429 keeps the photo.
    expect(removePlantImage).not.toHaveBeenCalled();
  });
});
