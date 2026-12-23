import { create } from 'zustand';
import { useAuthStore } from '@/src/store/authStore';
import { MAX_EXTRA_PHOTOS } from '@/src/schemas/scan';
import type { AnalyzePlantInvokeResult } from '@/src/types/ai';

export type ScanOwner = { userId: string; generation: number };

let authGeneration = 0;

export function getCurrentScanOwner(): ScanOwner | null {
  const userId = useAuthStore.getState().user?.id;
  return userId ? { userId, generation: authGeneration } : null;
}

export function isCurrentScanOwner(owner: ScanOwner | null): owner is ScanOwner {
  return owner !== null && owner.generation === authGeneration &&
    useAuthStore.getState().user?.id === owner.userId;
}

export type PendingPhoto = {
  uri: string;
  mimeType?: string | null;
  width?: number | null;
  height?: number | null;
  plantId?: string | null;
  cropType?: string | null;
};

export type ExtraPhoto = Pick<PendingPhoto, 'uri' | 'mimeType' | 'width' | 'height'>;

type ScanSessionState = {
  owner: ScanOwner | null;
  pendingUri: string | null;
  mimeType: string | null;
  width: number | null;
  height: number | null;
  /** More photos of the same plant, sent together with the main one. */
  extraPhotos: ExtraPhoto[];
  /** Saved plant this scan belongs to (optional). */
  plantId: string | null;
  /** Crop key from src/constants/crops.ts (optional). */
  cropType: string | null;
  userNotes: string;
  lastResult: AnalyzePlantInvokeResult | null;
  /** Storage path of this photo's upload, sent again on retry so no second scan is made. */
  uploadedPath: string | null;
  /** Storage paths of the extra photos from that same upload. */
  uploadedExtraPaths: string[];
  /** True after a draft is saved, so the empty preview does not open the Scan tab. */
  holdRoute: boolean;
  setPending: (photo: PendingPhoto, owner?: ScanOwner | null) => boolean;
  addExtraPhoto: (photo: ExtraPhoto, owner: ScanOwner | null) => boolean;
  removeExtraPhoto: (uri: string) => void;
  setPlantId: (plantId: string | null) => void;
  setCropType: (cropType: string | null) => void;
  setNotes: (notes: string) => void;
  setLastResult: (result: AnalyzePlantInvokeResult) => void;
  setUploadedPath: (path: string | null, extraPaths?: string[]) => void;
  clear: () => void;
  /** Clears the photo and keeps the preview from redirecting while it unmounts. */
  finishAndLeave: () => void;
};

const empty = {
  owner: null,
  pendingUri: null,
  mimeType: null,
  width: null,
  height: null,
  extraPhotos: [] as ExtraPhoto[],
  plantId: null,
  cropType: null,
  userNotes: '',
  lastResult: null,
  uploadedPath: null,
  uploadedExtraPaths: [] as string[],
  holdRoute: false,
};

const notUploaded = { uploadedPath: null, uploadedExtraPaths: [] as string[] };

export const useScanSessionStore = create<ScanSessionState>((set, get) => ({
  ...empty,
  setPending: (photo, owner = getCurrentScanOwner()) => {
    if (!isCurrentScanOwner(owner)) return false;
    set({
      ...empty,
      owner: { ...owner },
      pendingUri: photo.uri,
      mimeType: photo.mimeType ?? null,
      width: photo.width ?? null,
      height: photo.height ?? null,
      plantId: photo.plantId ?? null,
      cropType: photo.cropType ?? null,
    });
    return true;
  },
  addExtraPhoto: (photo, owner) => {
    const { owner: current, pendingUri, extraPhotos } = get();
    // The photo belongs to the scan that was on screen when the camera opened.
    if (!pendingUri || !isCurrentScanOwner(owner) || current !== owner) return false;
    if (extraPhotos.length >= MAX_EXTRA_PHOTOS) return false;
    if (photo.uri === pendingUri || extraPhotos.some((item) => item.uri === photo.uri)) return false;
    set({ extraPhotos: [...extraPhotos, photo], ...notUploaded });
    return true;
  },
  removeExtraPhoto: (uri) =>
    set((state) => ({
      extraPhotos: state.extraPhotos.filter((photo) => photo.uri !== uri),
      ...notUploaded,
    })),
  // A changed request must not reuse the scan made for the old one.
  setPlantId: (plantId) => set({ plantId, ...notUploaded }),
  setCropType: (cropType) => set({ cropType, ...notUploaded }),
  setNotes: (userNotes) => set({ userNotes, ...notUploaded }),
  setLastResult: (lastResult) => set({ lastResult }),
  setUploadedPath: (uploadedPath, uploadedExtraPaths = []) => set({ uploadedPath, uploadedExtraPaths }),
  clear: () => set({ ...empty }),
  finishAndLeave: () => set({ ...empty, holdRoute: true }),
}));

/** Checks both the authenticated owner and whether this is still the same selection. */
export function isCurrentScanPhoto(owner: ScanOwner | null): owner is ScanOwner {
  return isCurrentScanOwner(owner) && useScanSessionStore.getState().owner === owner;
}

export function invalidateScanOwner(): void {
  authGeneration += 1;
  useScanSessionStore.getState().clear();
}

useAuthStore.subscribe((next, previous) => {
  if (next.user?.id !== previous.user?.id) invalidateScanOwner();
});
