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
  /** True after a draft is saved, so the empty preview does not open the Scan tab. */
  holdRoute: boolean;
  setPending: (photo: PendingPhoto) => void;
  setPlantId: (plantId: string | null) => void;
  setCropType: (cropType: string | null) => void;
  setNotes: (notes: string) => void;
  setLastResult: (result: AnalyzePlantInvokeResult) => void;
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
    }),
  setPlantId: (plantId) => set({ plantId }),
  setCropType: (cropType) => set({ cropType }),
  setNotes: (userNotes) => set({ userNotes }),
  setLastResult: (lastResult) => set({ lastResult }),
  clear: () => set({ ...empty }),
  finishAndLeave: () => set({ ...empty, holdRoute: true }),
}));
