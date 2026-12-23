import { Platform } from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { APP_CONFIG } from '@/src/constants/config';
import { readImageBytes, validateAndCompressImage, type PreparedImage } from '@/src/services/image';
import { toUploadError } from '@/src/services/storage';
import { supabase } from '@/src/services/supabase';
import { buildAvatarStoragePath, isOwnedAvatarPath } from '@/src/utils/avatarPath';

/**
 * Opens the system photo picker. On Android this is the photo picker and does
 * not request READ_MEDIA_IMAGES. Returns null when the user cancels.
 */
export async function pickAvatarPhoto(): Promise<PreparedImage | null> {
  if (Platform.OS === 'ios') {
    const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permission.granted) throw new Error('errors.photoLibraryDenied');
  }

  let result: ImagePicker.ImagePickerResult;
  try {
    result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      quality: 1,
      allowsEditing: false,
      exif: false,
    });
  } catch {
    throw new Error('errors.pickerFailed');
  }

  if (result.canceled) return null;
  const asset = result.assets[0];
  if (!asset?.uri) return null;

  return validateAndCompressImage({
    uri: asset.uri,
    mimeType: asset.mimeType ?? undefined,
    width: asset.width,
    height: asset.height,
  });
}

/** Uploads a compressed JPEG to the private avatars bucket and returns its path. */
export async function uploadAvatar(userId: string, image: PreparedImage): Promise<string> {
  const storagePath = buildAvatarStoragePath(userId);
  const bytes = await readImageBytes(image.uri);
  const { error } = await supabase.storage.from(APP_CONFIG.avatarBucket).upload(storagePath, bytes, {
    contentType: image.mimeType,
    upsert: false,
  });
  if (error) throw toUploadError(error);
  return storagePath;
}

/** Removes one avatar object. Refuses a path outside the caller's folder. */
export async function removeAvatarObject(userId: string, storagePath: string): Promise<void> {
  if (!isOwnedAvatarPath(storagePath, userId)) throw new Error('errors.notAllowed');
  const { error } = await supabase.storage.from(APP_CONFIG.avatarBucket).remove([storagePath]);
  if (error) throw error;
}
