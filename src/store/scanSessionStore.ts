import { create } from 'zustand';
import type { AnalyzePlantInvokeResult } from '@/src/types/ai';

export type PendingPhoto = {
  uri: string;
  mimeType?: string | null;
  width?: number | null;
  height?: number | null;
};

type ScanSessionState = {
  pendingUri: string | null;
  mimeType: string | null;
  width: number | null;
  height: number | null;
  /** Saved plant this scan belongs to (optional). */
  plantId: string | null;
  /** Crop key from src/constants/crops.ts (optional). */
  cropType: string | null;
  userNotes: string;
  lastResult: AnalyzePlantInvokeResult | null;
  /** Storage path of this photo's upload, sent again on retry so no second scan is made. */
  uploadedPath: string | null;
  /** True after a draft is saved, so the empty preview does not open the Scan tab. */
  holdRoute: boolean;
  setPending: (photo: PendingPhoto) => void;
  setPlantId: (plantId: string | null) => void;
  setCropType: (cropType: string | null) => void;
  setNotes: (notes: string) => void;
  setLastResult: (result: AnalyzePlantInvokeResult) => void;
  setUploadedPath: (path: string | null) => void;
  clear: () => void;
  /** Clears the photo and keeps the preview from redirecting while it unmounts. */
  finishAndLeave: () => void;
};

const empty = {
  pendingUri: null,
  mimeType: null,
  width: null,
  height: null,
  plantId: null,
  cropType: null,
  userNotes: '',
  lastResult: null,
  uploadedPath: null,
  holdRoute: false,
};

export const useScanSessionStore = create<ScanSessionState>((set) => ({
  ...empty,
  setPending: (photo) =>
    set({
      pendingUri: photo.uri,
      mimeType: photo.mimeType ?? null,
      width: photo.width ?? null,
      height: photo.height ?? null,
      userNotes: '',
      lastResult: null,
      uploadedPath: null,
    }),
  // A changed request must not reuse the scan made for the old one.
  setPlantId: (plantId) => set({ plantId, uploadedPath: null }),
  setCropType: (cropType) => set({ cropType, uploadedPath: null }),
  setNotes: (userNotes) => set({ userNotes, uploadedPath: null }),
  setLastResult: (lastResult) => set({ lastResult }),
  setUploadedPath: (uploadedPath) => set({ uploadedPath }),
  clear: () => set({ ...empty }),
  finishAndLeave: () => set({ ...empty, holdRoute: true }),
}));
