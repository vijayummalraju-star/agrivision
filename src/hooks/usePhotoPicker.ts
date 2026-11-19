import { useCallback, useEffect, useState } from 'react';
import * as ImagePicker from 'expo-image-picker';
import { pushOnce } from '@/src/components/navigation/pushOnce';
import { useScanSessionStore } from '@/src/store/scanSessionStore';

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

type PickerTarget = { plantId?: string | null; cropType?: string | null };

/** One photo operation at a time, shared by every mounted picker (Home and Scan). */
let photoOperation: Promise<void> | null = null;
let pendingRecovery: Promise<'none' | 'opened' | 'failed'> | null = null;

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

function acceptPhoto(asset: ImagePicker.ImagePickerAsset, target: PickerTarget): void {
  const session = useScanSessionStore.getState();
  session.clear();
  session.setPending({
    uri: asset.uri,
    mimeType: asset.mimeType,
    width: asset.width,
    height: asset.height,
  });
  session.setPlantId(target.plantId ?? null);
  session.setCropType(target.cropType ?? null);
  pushOnce('/scan/preview');
}

/**
 * If Android destroyed the app while the system camera was open, the photo is
 * still available once. There is no in-app camera preview; capture stays on
 * the system camera and gallery.
 */
function recoverPendingPhoto(): Promise<'none' | 'opened' | 'failed'> {
  if (pendingRecovery) return pendingRecovery;
  pendingRecovery = (async () => {
    if (photoOperation) return 'none';
    let status: 'none' | 'opened' | 'failed' = 'none';
    const operation = beginPhotoOperation(async () => {
      try {
        const pending = await ImagePicker.getPendingResultAsync();
        if (!pending) return;
        if (!('canceled' in pending)) {
          status = 'failed';
          return;
        }
        if (pending.canceled) return;
        const asset = pending.assets[0];
        if (!asset?.uri) return;
        acceptPhoto(asset, {});
        status = 'opened';
      } catch {
        status = 'failed';
      }
    });
    if (!operation) return 'none';
    await operation;
    return status;
  })();
  return pendingRecovery;
}

/**
 * Takes or chooses a photo, stores it as the scan in progress and opens the
 * preview screen. Permission is requested only when the user taps a button.
 */
export function usePhotoPicker(target: PickerTarget = {}): PhotoPickerState {
  const { plantId, cropType } = target;
  const [busy, setBusy] = useState<PhotoSource | null>(null);
  const [denied, setDenied] = useState<PhotoPickerState['denied']>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let active = true;
    void recoverPendingPhoto().then((status) => {
      if (active && status === 'failed') setFailed(true);
    });
    return () => {
      active = false;
    };
  }, []);

  const pick = useCallback(
    async (source: PhotoSource) => {
      if (photoOperation) return;
      setBusy(source);
      setDenied(null);
      setFailed(false);
      const operation = beginPhotoOperation(async () => {
        try {
          const permission =
            source === 'camera'
              ? await ImagePicker.requestCameraPermissionsAsync()
              : await ImagePicker.requestMediaLibraryPermissionsAsync();
          if (!permission.granted) {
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
          if (!asset) return;

          acceptPhoto(asset, { plantId, cropType });
        } catch {
          setFailed(true);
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
    [plantId, cropType],
  );

  return { busy, denied, failed, pick };
}
