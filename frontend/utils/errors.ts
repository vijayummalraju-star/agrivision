import { isAuthError } from '@supabase/supabase-js';
import { EdgeFunctionError } from '@/src/services/functionErrors';
import { ImageValidationError } from '@/src/services/imageRules';

/** Thrown when the user cancels a scan that is still in flight. */
export class ScanCancelledError extends Error {
  constructor() {
    super('errors.scanCancelled');
    this.name = 'ScanCancelledError';
  }
}

/** Server error codes (docs/edge-functions.md) mapped to translated messages. */
const CODE_KEYS: Record<string, string> = {
  UNAUTHORIZED: 'errors.sessionExpired',
  CONSENT_REQUIRED: 'errors.aiConsentRequired',
  FORBIDDEN_PATH: 'errors.notAllowed',
  RATE_LIMITED: 'errors.rateLimited',
  DAILY_LIMIT_REACHED: 'errors.dailyLimit',
  INVALID_REQUEST: 'errors.invalidRequest',
  INVALID_JSON: 'errors.invalidRequest',
  PROMPT_REJECTED: 'errors.promptRejected',
  IMAGE_NOT_FOUND: 'errors.imageMissing',
  INVALID_IMAGE: 'errors.imageType',
  PLANT_NOT_FOUND: 'errors.plantNotFound',
  SCAN_NOT_FOUND: 'errors.scanNotFound',
  SCAN_PATH_MISMATCH: 'errors.invalidRequest',
  SCAN_IN_PROGRESS: 'errors.scanInProgress',
  CONVERSATION_NOT_FOUND: 'errors.conversationNotFound',
  AI_PROVIDER_NOT_CONFIGURED: 'errors.aiNotConfigured',
  AI_PROVIDER_RATE_LIMITED: 'errors.aiBusy',
  AI_PROVIDER_ERROR: 'errors.aiFailed',
  AI_TIMEOUT: 'errors.aiTimeout',
  AI_INVALID_RESPONSE: 'errors.aiInvalid',
  STORAGE_DELETE_FAILED: 'errors.deleteFailed',
  INTERNAL_ERROR: 'errors.server',
};

/** Supabase Auth error codes mapped to translated messages. */
const AUTH_CODE_KEYS: Record<string, string> = {
  invalid_credentials: 'errors.invalidCredentials',
  email_not_confirmed: 'errors.emailNotConfirmed',
  user_already_exists: 'errors.emailInUse',
  email_exists: 'errors.emailInUse',
  weak_password: 'errors.weakPassword',
  same_password: 'errors.samePassword',
  over_email_send_rate_limit: 'errors.emailRateLimited',
  over_request_rate_limit: 'errors.rateLimited',
  otp_expired: 'errors.codeExpired',
  flow_state_expired: 'errors.codeExpired',
  flow_state_not_found: 'errors.linkInvalid',
  pkce_code_verifier_not_found: 'errors.linkWrongDevice',
  bad_code_verifier: 'errors.linkWrongDevice',
  session_not_found: 'errors.sessionExpired',
  session_expired: 'errors.sessionExpired',
  refresh_token_not_found: 'errors.sessionExpired',
  signup_disabled: 'errors.signupDisabled',
  email_provider_disabled: 'errors.signInMethodDisabled',
  provider_disabled: 'errors.signInMethodDisabled',
  oauth_provider_not_supported: 'errors.signInMethodDisabled',
  user_banned: 'errors.accountBlocked',
  provider_email_needs_verification: 'errors.emailNotConfirmed',
  email_address_not_authorized: 'errors.resendFailed',
  unexpected_failure: 'errors.server',
  request_timeout: 'errors.server',
  hook_timeout: 'errors.server',
  hook_timeout_after_retry: 'errors.server',
};

const loggedAuthCodes = new Set<string>();

/** Development builds only: shows the cause of an unmapped Auth error in Metro, using only its error code. */
function logUnmappedAuthError(error: unknown): void {
  if (!__DEV__ || !isAuthError(error)) return;
  const code = (error.code ?? error.name).slice(0, 64);
  if (loggedAuthCodes.has(code)) return;
  loggedAuthCodes.add(code);
  console.warn('Unmapped auth error', code);
}

function isPkceVerifierMissing(error: unknown): boolean {
  return (error as { name?: unknown } | null)?.name === 'AuthPKCECodeVerifierMissingError';
}

function isNetworkFailure(error: unknown): boolean {
  const name = (error as { name?: string } | null)?.name ?? '';
  const message = (error as { message?: string } | null)?.message ?? '';
  return (
    name === 'AuthRetryableFetchError' ||
    name === 'FunctionsFetchError' ||
    /network request failed|failed to fetch|failed to send a request/i.test(message)
  );
}

/**
 * Returns an i18n key that is safe to show to the user. Raw server or database
 * messages are never shown.
 */
export function errorMessageKey(error: unknown, fallback = 'errors.generic'): string {
  if (error instanceof ScanCancelledError) return 'errors.scanCancelled';
  if (error instanceof ImageValidationError) return error.key;

  if (error instanceof EdgeFunctionError) {
    if (error.code && CODE_KEYS[error.code]) return CODE_KEYS[error.code];
    if (error.status === null) return 'errors.network';
    return fallback;
  }

  const authCode = (error as { code?: unknown } | null)?.code;
  if (typeof authCode === 'string' && AUTH_CODE_KEYS[authCode]) return AUTH_CODE_KEYS[authCode];
  if (isPkceVerifierMissing(error)) return 'errors.linkWrongDevice';

  if (isNetworkFailure(error)) return 'errors.network';
  logUnmappedAuthError(error);

  const message = (error as { message?: unknown } | null)?.message;
  if (typeof message === 'string' && /^(errors|validation)\.[a-zA-Z]+$/.test(message)) {
    return message;
  }
  if (message === 'OFFLINE_QUEUE_FULL') return 'errors.offlineQueueFull';
  return fallback;
}
