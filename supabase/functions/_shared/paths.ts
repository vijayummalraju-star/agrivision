const SAFE_SEGMENT = /^[A-Za-z0-9._-]+$/;
const USER_ID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** One storage-folder or file name. Rejects traversal and empty segments. */
export function isSafeStorageSegment(segment: string): boolean {
  return segment !== "." && segment !== ".." && SAFE_SEGMENT.test(segment);
}

/** Auth user ids are UUIDs. Anything else must not be used as a storage prefix. */
export function isStorageUserId(userId: string): boolean {
  return USER_ID.test(userId);
}

/**
 * Storage layout is `{user_id}/...`. Rejects traversal (`..`), empty
 * segments, absolute paths and characters outside a conservative set so the
 * first segment check cannot be bypassed.
 */
export function isPathOwnedByUser(storagePath: string, userId: string): boolean {
  const segments = storagePath.split("/");
  if (!isStorageUserId(userId) || segments.length < 2 || segments[0] !== userId) return false;
  return segments.every((segment) => isSafeStorageSegment(segment));
}

export type ScanImageDeletion =
  | { action: "skip" }
  | { action: "delete"; path: string }
  | { action: "refuse" };

/**
 * Which stored object `delete-scan` may remove.
 * `redacted/` rows have already had their image removed.
 * A path outside the caller's folder is refused so a forged scan row cannot
 * delete someone else's photo. The scan row can still be redacted.
 */
export function scanImageDeletion(
  storagePath: string | null | undefined,
  userId: string,
): ScanImageDeletion {
  if (!storagePath || storagePath.startsWith("redacted/")) return { action: "skip" };
  if (!isPathOwnedByUser(storagePath, userId)) return { action: "refuse" };
  return { action: "delete", path: storagePath };
}
