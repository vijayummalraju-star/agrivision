/**
 * Reads the row returned by `check_and_increment_usage`.
 * `null` means the result cannot be trusted, and the caller must fail closed.
 */
export function usageAllowsRequest(data: unknown): boolean | null {
  const row = Array.isArray(data) ? data[0] : data;
  if (!row || typeof row !== "object") return null;
  const allowed = (row as { allowed?: unknown }).allowed;
  return typeof allowed === "boolean" ? allowed : null;
}
