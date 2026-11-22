const AVATAR_PATH =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\/[A-Za-z0-9._-]+$/i;

/**
 * True when `storagePath` is `{userId}/{file}` and the file name cannot
 * escape that folder. External URLs and another user's path are rejected.
 */
export function isOwnedAvatarPath(storagePath: string, userId: string): boolean {
  if (storagePath.length > 200 || !AVATAR_PATH.test(storagePath)) return false;
  const slash = storagePath.indexOf('/');
  const owner = storagePath.slice(0, slash);
  const file = storagePath.slice(slash + 1);
  if (!file || file === '.' || file === '..') return false;
  return owner.toLowerCase() === userId.toLowerCase();
}

/** A new object name under the signed-in user's folder. */
export function buildAvatarStoragePath(userId: string): string {
  const file = `${Date.now()}_${Math.random().toString(36).slice(2, 8)}_avatar.jpg`;
  const storagePath = `${userId}/${file}`;
  if (!isOwnedAvatarPath(storagePath, userId)) {
    throw new Error('errors.notAllowed');
  }
  return storagePath;
}
