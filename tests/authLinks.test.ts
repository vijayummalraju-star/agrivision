import { renderHook, waitFor } from '@testing-library/react-native';
import { AuthPKCECodeVerifierMissingError } from '@supabase/supabase-js';
import * as Linking from 'expo-linking';
import * as WebBrowser from 'expo-web-browser';
import { router, useSegments } from 'expo-router';
import { resetProcessedAuthLinks, useAuthLink } from '@/src/hooks/useAuthLink';
import {
  createSessionFromLink,
  requestEmailChange,
  resendConfirmationEmail,
  sendPasswordReset,
  signInWithGoogle,
  signUpWithEmail,
} from '@/src/services/auth';
import { supabase } from '@/src/services/supabase';
import { useAuthStore } from '@/src/store/authStore';
import { emailRedirectUrl, hasAuthLinkParams, isRecoveryAuthLink, parseAuthLink } from '@/src/utils/authLinks';

jest.mock('expo-linking', () => ({
  ...jest.requireActual('expo-linking'),
  useLinkingURL: jest.fn(() => null),
}));

jest.mock('expo-web-browser', () => ({
  openAuthSessionAsync: jest.fn(),
  maybeCompleteAuthSession: jest.fn(),
}));

jest.mock('expo-router', () => ({
  router: { replace: jest.fn() },
  useSegments: jest.fn(() => ['(auth)', 'login']),
}));

describe('parseAuthLink', () => {
  it('returns nothing for a missing link', () => {
    expect(parseAuthLink(null)).toEqual({});
    expect(parseAuthLink(undefined)).toEqual({});
    expect(parseAuthLink('')).toEqual({});
  });

  it('reads a PKCE code and optional sb_flow_id from the query string', () => {
    const params = parseAuthLink('agrivision://login?code=abc-123&sb_flow_id=flow_12345678');
    expect(params).toMatchObject({ code: 'abc-123', flowId: 'flow_12345678' });
    expect(hasAuthLinkParams(params)).toBe(true);
  });

  it('ignores raw access_token and refresh_token in # or ? (prevents session fixation)', () => {
    const fromHash = parseAuthLink(
      'agrivision://reset-password#access_token=aaa&refresh_token=bbb&type=recovery',
    );
    expect(hasAuthLinkParams(fromHash)).toBe(false);
    expect('accessToken' in fromHash).toBe(false);
    expect('refreshToken' in fromHash).toBe(false);

    const fromQuery = parseAuthLink(
      'agrivision://login?access_token=aaa&refresh_token=bbb',
    );
    expect(hasAuthLinkParams(fromQuery)).toBe(false);
    expect(hasAuthLinkParams(parseAuthLink('agrivision://verify#access_token=only'))).toBe(false);
  });

  it('ignores URL token_hash parameters', () => {
    const params = parseAuthLink('exp://192.168.1.5:8081/--/verify?token_hash=h4sh&type=signup');
    expect(hasAuthLinkParams(params)).toBe(false);
    expect('tokenHash' in params).toBe(false);
  });

  it('does not accept a code placed in the URL fragment', () => {
    const params = parseAuthLink('agrivision://login#code=fragment-code');
    expect(params.code).toBeUndefined();
    expect(hasAuthLinkParams(params)).toBe(false);
  });

  it('decodes error_description and error_code', () => {
    const params = parseAuthLink(
      'agrivision://reset-password#error=access_denied&error_code=otp_expired&error_description=Email+link+is+invalid%20or+has+expired',
    );
    expect(params).toMatchObject({
      errorCode: 'otp_expired',
      errorDescription: 'Email link is invalid or has expired',
    });
    expect(hasAuthLinkParams(params)).toBe(false);
  });

  it('ignores a plain link and malformed pairs', () => {
    expect(hasAuthLinkParams(parseAuthLink('agrivision://reset-password'))).toBe(false);
    expect(parseAuthLink('agrivision://verify?code=%E0%A4%A&type=signup')).toMatchObject({
      code: undefined,
      type: 'signup',
    });
  });
});

describe('emailRedirectUrl', () => {
  it('replaces a loopback Expo Go or web URL with the app scheme', () => {
    expect(emailRedirectUrl('/login', 'exp://127.0.0.1:8081/--/login')).toBe('agrivision://login');
    expect(emailRedirectUrl('/login', 'exp://localhost:8081/--/login')).toBe('agrivision://login');
    expect(emailRedirectUrl('/reset-password', 'exps://127.0.0.1:8081/--/reset-password')).toBe(
      'agrivision://reset-password',
    );
    expect(emailRedirectUrl('/login', 'http://127.0.0.1:8081/login')).toBe('agrivision://login');
    expect(emailRedirectUrl('/login', 'https://localhost:8081/login')).toBe('agrivision://login');
    expect(emailRedirectUrl('/login', 'not a url')).toBe('agrivision://login');
  });

  it('keeps an Expo Go URL when the host is not loopback', () => {
    const lan = 'exp://192.168.1.20:8081/--/login';
    expect(emailRedirectUrl('/login', lan)).toBe(lan);
    const emulatorHost = 'exp://10.0.2.2:8081/--/reset-password';
    expect(emailRedirectUrl('/reset-password', emulatorHost)).toBe(emulatorHost);
  });

  it('keeps a public http(s) URL and still replaces loopback web origins', () => {
    const deployed = 'https://agrivision.example/login';
    expect(emailRedirectUrl('/login', deployed)).toBe(deployed);
    const lanWeb = 'http://192.168.1.20:8081/reset-password';
    expect(emailRedirectUrl('/reset-password', lanWeb)).toBe(lanWeb);
    expect(emailRedirectUrl('/login', 'http://[::1]:8081/login')).toBe('agrivision://login');
  });

  it('keeps an agrivision URL from a development or store build', () => {
    expect(emailRedirectUrl('/login', 'agrivision://login')).toBe('agrivision://login');
    expect(emailRedirectUrl('/reset-password', 'agrivision://reset-password')).toBe(
      'agrivision://reset-password',
    );
  });

  it('sends agrivision:// in signup, resend, and password-reset when createURL is loopback', async () => {
    const createSpy = jest.spyOn(Linking, 'createURL').mockImplementation((path) => {
      const suffix = String(path).replace(/^\//, '');
      return `exp://127.0.0.1:8081/--/${suffix}`;
    });
    const signUpSpy = jest.spyOn(supabase.auth, 'signUp').mockResolvedValue({
      data: { user: null, session: null },
      error: null,
    });
    const resendSpy = jest.spyOn(supabase.auth, 'resend').mockResolvedValue({
      data: { user: null, session: null },
      error: null,
    });
    const resetSpy = jest.spyOn(supabase.auth, 'resetPasswordForEmail').mockResolvedValue({
      data: {},
      error: null,
    });

    await signUpWithEmail('farmer@example.com', 'password12', 'Ada');
    await resendConfirmationEmail('farmer@example.com');
    await sendPasswordReset('farmer@example.com');

    expect(signUpSpy).toHaveBeenCalledWith({
      email: 'farmer@example.com',
      password: 'password12',
      options: {
        data: { display_name: 'Ada' },
        emailRedirectTo: 'agrivision://login',
      },
    });
    expect(resendSpy).toHaveBeenCalledWith({
      type: 'signup',
      email: 'farmer@example.com',
      options: { emailRedirectTo: 'agrivision://login' },
    });
    expect(resetSpy).toHaveBeenCalledWith('farmer@example.com', {
      redirectTo: 'agrivision://reset-password',
    });
    expect(createSpy).toHaveBeenCalled();

    createSpy.mockRestore();
    signUpSpy.mockRestore();
    resendSpy.mockRestore();
    resetSpy.mockRestore();
  });
});

describe('account additions', () => {
  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('sends email-change confirmation to agrivision:// when createURL is loopback', async () => {
    const createSpy = jest.spyOn(Linking, 'createURL').mockImplementation((path) => {
      const suffix = String(path).replace(/^\//, '');
      return `exp://127.0.0.1:8081/--/${suffix}`;
    });
    const updateSpy = jest.spyOn(supabase.auth, 'updateUser').mockResolvedValue({
      data: { user: { id: 'u1', app_metadata: {}, user_metadata: {}, aud: 'authenticated', created_at: '' } },
      error: null,
    });

    await requestEmailChange('new@example.com');

    expect(updateSpy).toHaveBeenCalledWith(
      { email: 'new@example.com' },
      { emailRedirectTo: 'agrivision://login' },
    );
    expect(createSpy).toHaveBeenCalled();
  });

  it('does not create a Google session from a raw access_token callback', async () => {
    jest.spyOn(Linking, 'createURL').mockImplementation((path) => {
      const suffix = String(path).replace(/^\//, '');
      return `exp://127.0.0.1:8081/--/${suffix}`;
    });
    const oauthSpy = jest.spyOn(supabase.auth, 'signInWithOAuth').mockResolvedValue({
      data: { provider: 'google', url: 'https://example.test/authorize' },
      error: null,
    });
    const exchangeSpy = jest.spyOn(supabase.auth, 'exchangeCodeForSession');
    jest.mocked(WebBrowser.openAuthSessionAsync).mockResolvedValue({
      type: 'success',
      url: 'agrivision://login#access_token=evil&refresh_token=evil',
    });

    await expect(signInWithGoogle()).rejects.toThrow('errors.googleSignInFailed');
    expect(oauthSpy).toHaveBeenCalledWith({
      provider: 'google',
      options: {
        redirectTo: 'agrivision://login',
        skipBrowserRedirect: true,
      },
    });
    expect(WebBrowser.openAuthSessionAsync).toHaveBeenCalledWith(
      'https://example.test/authorize',
      'agrivision://login',
    );
    expect(exchangeSpy).not.toHaveBeenCalled();
  });

  it('exchanges the PKCE code returned by the Google browser session', async () => {
    jest.spyOn(Linking, 'createURL').mockReturnValue('agrivision://login');
    jest.spyOn(supabase.auth, 'signInWithOAuth').mockResolvedValue({
      data: { provider: 'google', url: 'https://example.test/authorize' },
      error: null,
    });
    const exchangeSpy = jest.spyOn(supabase.auth, 'exchangeCodeForSession').mockResolvedValue({
      data: { user: { id: 'u1' }, session: { access_token: 't' }, redirectType: null },
      error: null,
    } as never);
    jest.mocked(WebBrowser.openAuthSessionAsync).mockResolvedValue({
      type: 'success',
      url: 'agrivision://login?code=google-pkce',
    });

    await expect(signInWithGoogle()).resolves.toBeUndefined();
    expect(exchangeSpy).toHaveBeenCalledWith('google-pkce', undefined);
  });

  it('leaves the user signed out when they close the Google browser', async () => {
    jest.spyOn(Linking, 'createURL').mockReturnValue('agrivision://login');
    jest.spyOn(supabase.auth, 'signInWithOAuth').mockResolvedValue({
      data: { provider: 'google', url: 'https://example.test/authorize' },
      error: null,
    });
    const exchangeSpy = jest.spyOn(supabase.auth, 'exchangeCodeForSession');
    jest.mocked(WebBrowser.openAuthSessionAsync).mockResolvedValue({
      type: 'cancel',
    } as Awaited<ReturnType<typeof WebBrowser.openAuthSessionAsync>>);

    await expect(signInWithGoogle()).resolves.toBeUndefined();
    expect(exchangeSpy).not.toHaveBeenCalled();
  });
});

describe('isRecoveryAuthLink', () => {
  it('recognises reset-password paths and type=recovery', () => {
    expect(isRecoveryAuthLink('agrivision://reset-password?code=abc-123')).toBe(true);
    expect(isRecoveryAuthLink('exp://192.168.1.5:8081/--/reset-password?code=abc-123')).toBe(true);
    expect(isRecoveryAuthLink('agrivision://login?code=abc-123&type=recovery')).toBe(true);
    expect(isRecoveryAuthLink('agrivision://login?code=abc-123')).toBe(false);
    expect(isRecoveryAuthLink(null)).toBe(false);
  });
});

describe('createSessionFromLink & useAuthLink (PKCE-only)', () => {
  const mockUseLinkingURL = Linking.useLinkingURL as jest.Mock;
  const mockUseSegments = useSegments as jest.Mock;
  const mockReplace = router.replace as jest.Mock;

  let exchangeSpy: jest.SpyInstance;
  let setSessionSpy: jest.SpyInstance;
  let verifyOtpSpy: jest.SpyInstance;

  beforeEach(() => {
    resetProcessedAuthLinks();
    useAuthStore.getState().reset();
    mockUseLinkingURL.mockReturnValue(null);
    mockUseSegments.mockReturnValue(['(auth)', 'login']);
    mockReplace.mockClear();

    exchangeSpy = jest.spyOn(supabase.auth, 'exchangeCodeForSession');
    setSessionSpy = jest.spyOn(supabase.auth, 'setSession');
    verifyOtpSpy = jest.spyOn(supabase.auth, 'verifyOtp');
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('exchanges a PKCE code (and forwards sb_flow_id when present)', async () => {
    exchangeSpy.mockResolvedValue({
      data: { user: { id: 'u1' }, session: { access_token: 't' }, redirectType: null },
      error: null,
    });

    await expect(createSessionFromLink('agrivision://login?code=pkce-1')).resolves.toBe('signedIn');
    expect(exchangeSpy).toHaveBeenCalledWith('pkce-1', undefined);

    await expect(
      createSessionFromLink('agrivision://login?code=pkce-2&sb_flow_id=flow_abcdefgh'),
    ).resolves.toBe('signedIn');
    expect(exchangeSpy).toHaveBeenCalledWith('pkce-2', { flowId: 'flow_abcdefgh' });

    expect(setSessionSpy).not.toHaveBeenCalled();
    expect(verifyOtpSpy).not.toHaveBeenCalled();
  });

  it('ignores callbacks aimed at a different route or scheme', async () => {
    await expect(createSessionFromLink('agrivision://history?code=wrong-route')).resolves.toBe(false);
    await expect(createSessionFromLink('another-app://login?code=wrong-scheme')).resolves.toBe(false);
    expect(exchangeSpy).not.toHaveBeenCalled();
  });

  it('refuses implicit access_token/refresh_token and token_hash links without calling Supabase Auth', async () => {
    await expect(
      createSessionFromLink('agrivision://login#access_token=evil&refresh_token=evil'),
    ).resolves.toBe(false);
    await expect(
      createSessionFromLink('agrivision://verify?token_hash=evil_hash&type=signup'),
    ).resolves.toBe(false);

    expect(exchangeSpy).not.toHaveBeenCalled();
    expect(setSessionSpy).not.toHaveBeenCalled();
    expect(verifyOtpSpy).not.toHaveBeenCalled();
  });

  it('navigates to /(auth)/reset-password when a PKCE recovery link is exchanged from another screen', async () => {
    exchangeSpy.mockResolvedValue({
      data: { user: { id: 'u1' }, session: { access_token: 't' }, redirectType: 'recovery' },
      error: null,
    });
    mockUseLinkingURL.mockReturnValue('agrivision://login?code=recovery-code-1');
    mockUseSegments.mockReturnValue(['(auth)', 'login']);

    const { result } = await renderHook(() => useAuthLink());

    await waitFor(() => {
      expect(result.current).toEqual({ status: 'signedIn' });
    });
    expect(useAuthStore.getState().passwordRecovery).toBe(true);
    expect(mockReplace).toHaveBeenCalledWith('/(auth)/reset-password');
  });

  it('does not re-navigate when already on reset-password', async () => {
    exchangeSpy.mockResolvedValue({
      data: { user: { id: 'u1' }, session: { access_token: 't' }, redirectType: null },
      error: null,
    });
    mockUseLinkingURL.mockReturnValue('agrivision://reset-password?code=recovery-code-2');
    mockUseSegments.mockReturnValue(['(auth)', 'reset-password']);

    const { result } = await renderHook(() => useAuthLink());

    await waitFor(() => {
      expect(result.current).toEqual({ status: 'signedIn' });
    });
    expect(useAuthStore.getState().passwordRecovery).toBe(true);
    expect(mockReplace).not.toHaveBeenCalled();
  });

  it('surfaces errors.linkWrongDevice when AuthPKCECodeVerifierMissingError occurs', async () => {
    exchangeSpy.mockResolvedValue({
      data: { user: null, session: null },
      error: new AuthPKCECodeVerifierMissingError(),
    });
    mockUseLinkingURL.mockReturnValue('agrivision://reset-password?code=other-device-code');
    mockUseSegments.mockReturnValue(['(auth)', 'reset-password']);

    const { result } = await renderHook(() => useAuthLink());

    await waitFor(() => {
      expect(result.current).toEqual({ status: 'error', errorKey: 'errors.linkWrongDevice' });
    });
  });

  it('shows a sign-in error, not the email-link one, when Google sign-in redirects back with an error', async () => {
    mockUseLinkingURL.mockReturnValue(
      'agrivision://login?error=server_error&error_code=unexpected_failure&error_description=Unable+to+exchange+external+code',
    );
    const warn = jest.spyOn(console, 'warn').mockImplementation(() => {});

    const { result } = await renderHook(() => useAuthLink());

    await waitFor(() => {
      expect(result.current).toEqual({ status: 'error', errorKey: 'errors.server' });
    });
    expect(warn).toHaveBeenCalledWith(
      'Auth redirect error',
      'unexpected_failure',
    );
    expect(exchangeSpy).not.toHaveBeenCalled();
  });

  it('shows no error when a code that was already used fails but this device is signed in', async () => {
    useAuthStore.getState().setSession({ user: { id: 'u1' } } as never);
    exchangeSpy.mockResolvedValue({
      data: { user: null, session: null },
      error: Object.assign(new Error('invalid flow state, no valid flow state found'), {
        code: 'flow_state_not_found',
      }),
    });
    mockUseLinkingURL.mockReturnValue('agrivision://login?code=already-used');

    const { result } = await renderHook(() => useAuthLink());

    await waitFor(() => expect(exchangeSpy).toHaveBeenCalled());
    await waitFor(() => expect(result.current).toEqual({ status: 'signedIn' }));
  });
});
