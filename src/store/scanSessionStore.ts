import { create } from 'zustand';
import type { AnalyzePlantInvokeResult } from '@/src/types/ai';

type ScanSessionState = {
  pendingUri: string | null;
  mimeType: string | null;
  plantId: string | null;
  userNotes: string | null;
  lastResult: AnalyzePlantInvokeResult | null;
  setPending: (uri: string, mimeType?: string, plantId?: string) => void;
  setNotes: (notes: string) => void;
  setLastResult: (result: AnalyzePlantInvokeResult) => void;
  clear: () => void;
};

export const useScanSessionStore = create<ScanSessionState>((set) => ({
  pendingUri: null,
  mimeType: null,
  plantId: null,
  userNotes: null,
  lastResult: null,
  setPending: (uri, mimeType, plantId) =>
    set({ pendingUri: uri, mimeType: mimeType ?? null, plantId: plantId ?? null }),
  setNotes: (notes) => set({ userNotes: notes }),
  setLastResult: (lastResult) => set({ lastResult }),
  clear: () =>
    set({ pendingUri: null, mimeType: null, plantId: null, userNotes: null, lastResult: null }),
}));