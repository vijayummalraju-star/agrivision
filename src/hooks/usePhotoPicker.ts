import { useCallback, useEffect, useState } from 'react';
import { Platform } from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { pushOnce } from '@/src/components/navigation/pushOnce';
import { getCurrentScanOwner, isCurrentScanOwner, useScanSessionStore } from '@/src/store/scanSessionStore';

export type PhotoSource = 'camera' | 'gallery';

export type PhotoPickerState = {
  /** Which picker is currently opening, if any. */
  busy: PhotoSource | null;
  /** Set when the user refused the permission. */
  denied: { source: PhotoSource; canAskAgain: boolean } | null;
  /** True when the camera or gallery could not be opened. */
  failed: boolean;
  pick: (source: PhotoSource) => Promise<void>;
};

type PickerTarget = {
  plantId?: string | null;
  cropType?: string | null;
  /** Adds the photo to the scan being prepared instead of starting a new one. */
  addToScan?: boolean;
};

/** One photo operation at a time, shared by every mounted picker (Home and Scan). */
let photoOperation: Promise<void> | null = null;
let pendingRecovery: Promise<boolean> | null = null;

/** Lets tests run the one-time camera recovery again. */
export function resetPendingPhotoRecovery(): void {
  photoOperation = null;
  pendingRecovery = null;
}

function beginPhotoOperation(task: () => Promise<void>): Promise<void> | null {
  if (photoOperation) return null;
  let current: Promise<void> | null = null;
  current = (async () => {
    try {
      await task();
    } finally {
      if (photoOperation === current) photoOperation = null;
    }
  })();
  photoOperation = current;
  return current;
}

/**
 * Android can return a leftover photo after process death, without its original
 * account or session identity. Consume it without opening or storing it.
 */
function discardUnownedPendingPhoto(): Promise<boolean> {
  if (pendingRecovery) return pendingRecovery;
  pendingRecovery = (async () => {
    try {
      const pending = await ImagePicker.getPendingResultAsync();
      return pending !== null && !('canceled' in pending);
    } catch {
      return true;
    }
  })();
  return pendingRecovery;
}

/**
 * Takes or chooses a photo, stores it as the scan in progress and opens the
 * preview screen. Permission is requested only when the user taps a button.
 */
export function usePhotoPicker(target: PickerTarget = {}): PhotoPickerState {
  const { plantId, cropType, addToScan = false } = target;
  const [busy, setBusy] = useState<PhotoSource | null>(null);
  const [denied, setDenied] = useState<PhotoPickerState['denied']>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let active = true;
    void discardUnownedPendingPhoto().then((failed) => {
      if (active && failed) setFailed(true);
    });
    return () => {
      active = false;
    };
  }, []);

  const pick = useCallback(
    async (source: PhotoSource) => {
      const owner = addToScan ? useScanSessionStore.getState().owner : getCurrentScanOwner();
      if (photoOperation || !owner) return;
      setBusy(source);
      setDenied(null);
      setFailed(false);
      const operation = beginPhotoOperation(async () => {
        try {
          await discardUnownedPendingPhoto();
          if (!isCurrentScanOwner(owner)) return;
          const permission =
            source === 'camera'
              ? await ImagePicker.requestCameraPermissionsAsync()
              : Platform.OS === 'ios'
                ? await ImagePicker.requestMediaLibraryPermissionsAsync()
                : null; // The Android photo picker needs no storage permission.
          if (!isCurrentScanOwner(owner)) return;
          if (permission && !permission.granted) {
            setDenied({ source, canAskAgain: permission.canAskAgain });
            return;
          }

          const options: ImagePicker.ImagePickerOptions = {
            mediaTypes: ['images'],
            quality: 1,
            allowsEditing: false,
            exif: false,
          };
          const result =
            source === 'camera'
              ? await ImagePicker.launchCameraAsync(options)
              : await ImagePicker.launchImageLibraryAsync(options);
          const asset = result.canceled ? null : result.assets[0];
          if (!asset?.uri) return;
          if (addToScan) {
            useScanSessionStore.getState().addExtraPhoto(
              { uri: asset.uri, mimeType: asset.mimeType, width: asset.width, height: asset.height },
              owner,
            );
            return;
          }
          const accepted = useScanSessionStore.getState().setPending(
            { uri: asset.uri, mimeType: asset.mimeType, width: asset.width, height: asset.height, plantId, cropType },
            owner,
          );
          if (accepted) pushOnce('/scan/preview');
        } catch {
          if (isCurrentScanOwner(owner)) setFailed(true);
        } finally {
          setBusy(null);
        }
      });
      if (!operation) {
        setBusy(null);
        return;
      }
      await operation;
    },
    [plantId, cropType, addToScan],
  );

  return { busy, denied, failed, pick };
}
