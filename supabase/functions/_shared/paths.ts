const SAFE_SEGMENT = /^[A-Za-z0-9._-]+$/;

/**
 * Storage layout is `{user_id}/...`. Rejects traversal (`..`), empty
 * segments, absolute paths and characters outside a conservative set so the
 * first segment check cannot be bypassed.
 */
export function isPathOwnedByUser(storagePath: string, userId: string): boolean {
  const segments = storagePath.split("/");
  if (segments.length < 2 || segments[0] !== userId) return false;
  return segments.every((s) => s !== "." && s !== ".." && SAFE_SEGMENT.test(s));
}
