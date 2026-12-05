import { EdgeFunctionError } from '@/src/services/functionErrors';
import { ImageValidationError } from '@/src/services/imageRules';

/**
 * These replies will not succeed if the same draft is sent again.
 * The draft stays on the device with an explanation instead of blocking the queue.
 */
const STOP_RETRYING = new Set([
  'PROMPT_REJECTED',
  'INVALID_REQUEST',
  'INVALID_JSON',
  'INVALID_IMAGE',
  'FORBIDDEN_PATH',
  'IMAGE_NOT_FOUND',
]);

export type OfflineScanDecision = 'retry-later' | 'drop' | 'retry-without-plant' | 'stop-retrying';

/**
 * What to do with an offline draft after one upload attempt.
 * `drop` — a scan row now exists (or the photo is gone); remove the draft.
 * `stop-retrying` — this photo cannot be analyzed as it is; keep it and show why.
 * `retry-without-plant` — the linked plant is gone; try once more unlinked.
 * `retry-later` — rate limit, network, or a temporary server error.
 */
export function classifyOfflineScanError(error: unknown, hasPlantLink: boolean): OfflineScanDecision {
  if (error instanceof ImageValidationError) return 'stop-retrying';
  if (!(error instanceof EdgeFunctionError)) return 'retry-later';
  if (error.code === 'CONSENT_REQUIRED') return 'retry-later';
  if (error.code?.startsWith('AI_')) return 'drop';
  if (error.code === 'PLANT_NOT_FOUND') {
    return hasPlantLink ? 'retry-without-plant' : 'stop-retrying';
  }
  if (error.code && STOP_RETRYING.has(error.code)) return 'stop-retrying';
  return 'retry-later';
}
