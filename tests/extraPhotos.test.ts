import { replySpeechLines, speechLocaleFromScript } from '@/src/components/scan/resultSpeech';
import { clearLegacyDraftPhotos, clearOfflineQueue, draftPhotoUris, enqueueOfflineScan } from '@/src/services/offline';
import { clearOrphanDraftPhotos, deleteLocalImage } from '@/src/services/image';
import { useAuthStore } from '@/src/store/authStore';
import { useOfflineStore } from '@/src/store/offlineStore';
import { getCurrentScanOwner, useScanSessionStore } from '@/src/store/scanSessionStore';

jest.mock('@/src/services/supabase', () => ({ supabase: {} }));
jest.mock('@/src/services/image', () => ({
  clearOrphanDraftPhotos: jest.fn(),
  deleteLocalImage: jest.fn(),
}));

const store = () => useScanSessionStore.getState();
const photo = (uri: string) => ({ uri, mimeType: 'image/jpeg', width: 10, height: 10 });

describe('extra photos of a scan', () => {
  beforeEach(() => {
    useAuthStore.getState().reset();
    useAuthStore.getState().setSession({ user: { id: 'u1' } } as never);
    store().clear();
    store().setPending({ ...photo('file:///a.jpg'), plantId: null, cropType: null } as never, getCurrentScanOwner());
  });

  it('accepts two different photos and no more', () => {
    const owner = store().owner;
    expect(store().addExtraPhoto(photo('file:///a.jpg'), owner)).toBe(false);
    expect(store().addExtraPhoto(photo('file:///b.jpg'), owner)).toBe(true);
    expect(store().addExtraPhoto(photo('file:///b.jpg'), owner)).toBe(false);
    expect(store().addExtraPhoto(photo('file:///c.jpg'), owner)).toBe(true);
    expect(store().addExtraPhoto(photo('file:///d.jpg'), owner)).toBe(false);
    expect(store().extraPhotos.map((item) => item.uri)).toEqual(['file:///b.jpg', 'file:///c.jpg']);
  });

  it('forgets the earlier upload when the photos change', () => {
    store().addExtraPhoto(photo('file:///b.jpg'), store().owner);
    store().setUploadedPath('u1/a.jpg', ['u1/b.jpg']);
    expect(store().uploadedExtraPaths).toEqual(['u1/b.jpg']);
    store().removeExtraPhoto('file:///b.jpg');
    expect(store()).toMatchObject({ extraPhotos: [], uploadedPath: null, uploadedExtraPaths: [] });
  });

  it('drops a photo that arrives after the account changed', () => {
    const owner = store().owner;
    useAuthStore.getState().setSession({ user: { id: 'u2' } } as never);
    expect(store().addExtraPhoto(photo('file:///b.jpg'), owner)).toBe(false);
  });

  it('starts a new scan without the earlier extra photos', () => {
    store().addExtraPhoto(photo('file:///b.jpg'), store().owner);
    store().setPending({ ...photo('file:///z.jpg') } as never, getCurrentScanOwner());
    expect(store().extraPhotos).toEqual([]);
  });
});

describe('extra photos of a saved draft', () => {
  beforeEach(async () => {
    await clearOfflineQueue();
    jest.clearAllMocks();
  });

  it('are kept while the draft exists and deleted with it', async () => {
    const draft = await enqueueOfflineScan({
      userId: 'u1',
      localUri: 'file:///1.jpg',
      extraPhotos: [{ uri: 'file:///2.jpg' }],
    });
    expect(draftPhotoUris(draft)).toEqual(['file:///1.jpg', 'file:///2.jpg']);

    await clearLegacyDraftPhotos();
    expect(clearOrphanDraftPhotos).toHaveBeenCalled();
    const retained = JSON.stringify(jest.mocked(clearOrphanDraftPhotos).mock.calls[0].map((arg) => (arg instanceof Set ? [...arg] : arg)));
    expect(retained).toContain('file:///2.jpg');

    useAuthStore.getState().setSession({ user: { id: 'u1' } } as never);
    await useOfflineStore.getState().refreshQueue('u1');
    await useOfflineStore.getState().removeItem(draft);
    expect(jest.mocked(deleteLocalImage).mock.calls).toEqual([['file:///1.jpg'], ['file:///2.jpg']]);
  });
});

describe('speech for assistant replies', () => {
  it('drops Markdown symbols, link targets and rules', () => {
    expect(
      replySpeechLines('## Care\n\n- **Water** early\n* `Mulch`\n---\nSee [the guide](https://example.test/a).\n'),
    ).toEqual(['Care', 'Water early', 'Mulch', 'See the guide.']);
  });

  it('picks the voice from the script of the reply', () => {
    expect(speechLocaleFromScript('నీరు పెట్టండి (Solanum)', 'en')).toBe('te');
    expect(speechLocaleFromScript('पानी दें', 'en')).toBe('hi');
    expect(speechLocaleFromScript('Water early', 'te')).toBe('en');
    expect(speechLocaleFromScript('123', 'hi')).toBe('hi');
  });
});
