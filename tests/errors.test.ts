import { AuthApiError, AuthPKCECodeVerifierMissingError } from '@supabase/supabase-js';
import en from '@/src/i18n/locales/en.json';
import { EdgeFunctionError } from '@/src/services/functionErrors';
import { ImageValidationError } from '@/src/services/imageRules';
import { errorMessageKey, ScanCancelledError } from '@/src/utils/errors';

const SERVER_CODES = [
  'UNAUTHORIZED',
  'FORBIDDEN_PATH',
  'RATE_LIMITED',
  'INVALID_REQUEST',
  'INVALID_JSON',
  'PROMPT_REJECTED',
  'IMAGE_NOT_FOUND',
  'INVALID_IMAGE',
  'PLANT_NOT_FOUND',
  'SCAN_NOT_FOUND',
  'SCAN_PATH_MISMATCH',
  'SCAN_IN_PROGRESS',
  'CONVERSATION_NOT_FOUND',
  'AI_PROVIDER_NOT_CONFIGURED',
  'AI_PROVIDER_RATE_LIMITED',
  'AI_PROVIDER_ERROR',
  'AI_TIMEOUT',
  'AI_INVALID_RESPONSE',
  'STORAGE_DELETE_FAILED',
  'INTERNAL_ERROR',
];

const AUTH_CODES = [
  'invalid_credentials',
  'email_not_confirmed',
  'user_already_exists',
  'email_exists',
  'weak_password',
  'same_password',
  'over_email_send_rate_limit',
  'over_request_rate_limit',
  'otp_expired',
  'flow_state_expired',
  'flow_state_not_found',
  'pkce_code_verifier_not_found',
  'bad_code_verifier',
  'session_not_found',
  'session_expired',
  'refresh_token_not_found',
  'signup_disabled',
  'email_provider_disabled',
  'provider_disabled',
  'oauth_provider_not_supported',
  'user_banned',
  'provider_email_needs_verification',
  'email_address_not_authorized',
  'unexpected_failure',
  'request_timeout',
  'hook_timeout',
  'hook_timeout_after_retry',
];

function isTranslated(key: string): boolean {
  const [group, name] = key.split('.');
  const section = (en as Record<string, Record<string, unknown>>)[group];
  return typeof section?.[name] === 'string';
}

describe('errorMessageKey', () => {
  it.each(SERVER_CODES)('maps server code %s to a translated message', (code) => {
    const key = errorMessageKey(new EdgeFunctionError('raw server text', code, 400));
    expect(key).not.toBe('errors.generic');
    expect(isTranslated(key)).toBe(true);
  });

  it.each(AUTH_CODES)('maps auth code %s to a translated message', (code) => {
    const key = errorMessageKey({ name: 'AuthApiError', code, message: 'raw auth text' });
    expect(key).not.toBe('errors.generic');
    expect(isTranslated(key)).toBe(true);
  });

  it('maps well-known cases to the expected message', () => {
    expect(errorMessageKey(new EdgeFunctionError('x', 'RATE_LIMITED', 429))).toBe('errors.rateLimited');
    expect(errorMessageKey(new EdgeFunctionError('x', 'INVALID_IMAGE', 400))).toBe('errors.imageType');
    expect(errorMessageKey(new EdgeFunctionError('x', 'PLANT_NOT_FOUND', 404))).toBe('errors.plantNotFound');
    expect(errorMessageKey({ code: 'invalid_credentials' })).toBe('errors.invalidCredentials');
  });

  it('maps disabled providers, banned users and server failures from Supabase Auth', () => {
    const auth = (code: string) => new AuthApiError('raw auth text', 400, code);
    expect(errorMessageKey(auth('email_provider_disabled'), 'errors.signInFailed')).toBe(
      'errors.signInMethodDisabled',
    );
    expect(errorMessageKey(auth('provider_disabled'))).toBe('errors.signInMethodDisabled');
    expect(errorMessageKey(auth('user_banned'))).toBe('errors.accountBlocked');
    expect(errorMessageKey(auth('unexpected_failure'))).toBe('errors.server');
    // validation_failed also covers bad input, so it cannot safely mean "provider disabled".
    expect(errorMessageKey(auth('validation_failed'), 'errors.signInFailed')).toBe('errors.signInFailed');
  });

  it('logs an unmapped auth error once in development, with emails masked', () => {
    const warn = jest.spyOn(console, 'warn').mockImplementation(() => {});
    const err = new AuthApiError('Email address "farmer@example.com" is invalid', 400, 'email_address_invalid');
    expect(errorMessageKey(err, 'errors.signInFailed')).toBe('errors.signInFailed');
    errorMessageKey(err);
    expect(warn).toHaveBeenCalledTimes(1);
    expect(warn).toHaveBeenCalledWith(
      'Unmapped auth error',
      'email_address_invalid',
      'Email address "<email>" is invalid',
    );
    errorMessageKey(new Error('duplicate key value'));
    expect(warn).toHaveBeenCalledTimes(1);
    warn.mockRestore();
  });

  it('treats a function call without a reply as a network problem', () => {
    expect(errorMessageKey(new EdgeFunctionError('no reply', null, null))).toBe('errors.network');
  });

  it('uses the fallback for unknown server codes', () => {
    expect(errorMessageKey(new EdgeFunctionError('x', 'SOMETHING_NEW', 500))).toBe('errors.generic');
    expect(errorMessageKey(new EdgeFunctionError('x', 'SOMETHING_NEW', 500), 'errors.scanFailed')).toBe(
      'errors.scanFailed',
    );
  });

  it('maps AuthPKCECodeVerifierMissingError to a translated cross-device message', () => {
    const err = new AuthPKCECodeVerifierMissingError();
    expect(errorMessageKey(err)).toBe('errors.linkWrongDevice');
    expect(isTranslated(errorMessageKey(err))).toBe(true);
    expect(
      errorMessageKey({ name: 'AuthPKCECodeVerifierMissingError', message: 'missing verifier' }),
    ).toBe('errors.linkWrongDevice');
  });

  it('recognises network failures', () => {
    expect(errorMessageKey(new TypeError('Network request failed'))).toBe('errors.network');
    expect(errorMessageKey({ name: 'AuthRetryableFetchError', message: '' })).toBe('errors.network');
    expect(errorMessageKey({ name: 'FunctionsFetchError', message: '' })).toBe('errors.network');
  });

  it('passes through image and cancellation errors', () => {
    expect(errorMessageKey(new ImageValidationError('errors.imageTooSmall'))).toBe('errors.imageTooSmall');
    expect(errorMessageKey(new ScanCancelledError())).toBe('errors.scanCancelled');
  });

  it('accepts messages that already are translation keys', () => {
    expect(errorMessageKey(new Error('errors.sessionExpired'))).toBe('errors.sessionExpired');
    expect(errorMessageKey(new Error('OFFLINE_QUEUE_FULL'))).toBe('errors.offlineQueueFull');
  });

  it('never shows raw server or database text', () => {
    const raw = new Error('duplicate key value violates unique constraint "profiles_pkey"');
    expect(errorMessageKey(raw)).toBe('errors.generic');
    expect(errorMessageKey(raw, 'errors.saveFailed')).toBe('errors.saveFailed');
    expect(errorMessageKey('a string')).toBe('errors.generic');
    expect(errorMessageKey(null)).toBe('errors.generic');
    expect(errorMessageKey(undefined)).toBe('errors.generic');
  });
});
