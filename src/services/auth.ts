import { AuthApiError, type AuthChangeEvent, type Session } from '@supabase/supabase-js';
import * as Linking from 'expo-linking';
import * as WebBrowser from 'expo-web-browser';
import { APP_CONFIG } from '@/src/constants/config';
import { supabase } from '@/src/services/supabase';
import { toEdgeFunctionError } from '@/src/services/functionErrors';
import { useAuthStore } from '@/src/store/authStore';
import type { Profile } from '@/src/types/database';
import { authCallbackDestination, createAuthCallbackCache, emailRedirectUrl, parseAuthLink } from '@/src/utils/authLinks';

/**
 * Deep link written into auth emails. `Linking.createURL` is `agrivision://`
 * in a development or store build. In Expo Go it is often
 * `exp://127.0.0.1:8081/--/...`, which Supabase rejects unless that exact
 * address is allow-listed and which a phone cannot open. Loopback addresses
 * are replaced with `agrivision://`. A non-loopback `exp://` URL and a
 * non-loopback `http(s)://` URL (web or a universal link) are kept.
 * List `agrivision://**` under Supabase → Authentication → URL Configuration.
 */
function appLink(path: string): string {
  return emailRedirectUrl(path, Linking.createURL(path));
}

function callbackPath(url: string): '/login' | '/reset-password' | null {
  if (url.length > 8192) return null;
  const destination = authCallbackDestination(url);
  const usesRuntimeOrigin = /^(?:https?|exps?):\/\//.test(destination);
  for (const path of ['/login', '/reset-password'] as const) {
    if (destination === `agrivision:/${path}` || destination === `agrivision://${path}`) return path;
    if (usesRuntimeOrigin && destination === authCallbackDestination(appLink(path))) {
      return path;
    }
  }
  return null;
}

export function authCallbackKey(url: string | null): string | null {
  if (!url) return null;
  const path = callbackPath(url);
  if (!path) return null;
  const { code, flowId, errorCode, errorDescription } = parseAuthLink(url);
  if (errorDescription) return JSON.stringify([path, 'error', errorCode?.slice(0, 64)]);
  if (code && code.length <= 1024 && (!flowId || flowId.length <= 256)) {
    return JSON.stringify([path, code, flowId]);
  }
  return null;
}

export async function signInWithEmail(email: string, password: string) {
  const { data, error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) throw error;
  return data;
}

/**
 * The profile row is created by the `handle_new_user` database trigger, so no
 * client write is needed (and none is possible before the email is confirmed).
 */
export async function signUpWithEmail(email: string, password: string, displayName: string) {
  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: {
      data: { display_name: displayName },
      emailRedirectTo: appLink('/login'),
    },
  });
  if (error) throw error;
  return { user: data.user, session: data.session };
}

export async function resendConfirmationEmail(email: string) {
  const { error } = await supabase.auth.resend({
    type: 'signup',
    email,
    options: { emailRedirectTo: appLink('/login') },
  });
  if (error) throw error;
}

/** Signs out everywhere; if the network is down, still clears this device. */
export async function signOut() {
  const { error } = await supabase.auth.signOut();
  if (error) {
    await supabase.auth.signOut({ scope: 'local' });
  }
}

export async function deleteAccount() {
  const { error } = await supabase.functions.invoke('delete-account', {
    body: { confirm: true },
  });
  if (error) throw await toEdgeFunctionError(error);
  // The server already deleted the auth user, so only clear the local session.
  await supabase.auth.signOut({ scope: 'local' });
}

export async function sendPasswordReset(email: string) {
  const { error } = await supabase.auth.resetPasswordForEmail(email, {
    redirectTo: appLink('/reset-password'),
  });
  if (error) throw error;
}

/**
 * Asks Supabase to email a confirmation link to the new address.
 * The session email stays unchanged until that link is opened.
 */
export async function requestEmailChange(email: string) {
  const { data, error } = await supabase.auth.updateUser(
    { email },
    { emailRedirectTo: appLink('/login') },
  );
  if (error) throw error;
  return data;
}

/**
 * Opens the system browser for Google, then exchanges only a PKCE `code`.
 * A redirect that carries a raw `access_token` does not create a session.
 * Canceling the browser returns without an error.
 */
export async function signInWithGoogle(): Promise<void> {
  const redirectTo = appLink('/login');
  const { data, error } = await supabase.auth.signInWithOAuth({
    provider: 'google',
    options: {
      redirectTo,
      skipBrowserRedirect: true,
    },
  });
  if (error) throw error;
  if (!data.url) throw new Error('errors.googleSignInFailed');

  const result = await WebBrowser.openAuthSessionAsync(data.url, redirectTo);
  if (result.type !== 'success') return;

  const kind = await createSessionFromLink(result.url);
  if (!kind) throw new Error('errors.googleSignInFailed');
}

export type AuthLinkSessionKind = 'signedIn' | 'recovery';

/**
 * Exchanges a PKCE `code` from a confirmation or password-reset deep link for a
 * session. Only PKCE codes paired with a verifier stored on this device are
 * accepted; raw URL tokens and token hashes are ignored.
 */
const linkExchanges = createAuthCallbackCache<Promise<AuthLinkSessionKind | false>>();

export async function createSessionFromLink(url: string | null): Promise<AuthLinkSessionKind | false> {
  const key = authCallbackKey(url);
  if (!url || !key) return false;
  const existing = linkExchanges.get(key);
  if (existing) return existing;

  const pending = exchangeAuthLink(url);
  linkExchanges.set(key, pending);
  void pending.catch(() => {
    if (linkExchanges.get(key) === pending) linkExchanges.delete(key);
  });
  return pending;
}

async function exchangeAuthLink(url: string): Promise<AuthLinkSessionKind | false> {
  const params = parseAuthLink(url);
  if (params.errorDescription) {
    // Log only the short error code in development.
    if (__DEV__) console.warn('Auth redirect error', params.errorCode?.slice(0, 64));
    const redirectError = new Error('errors.signInFailed') as Error & { code?: string };
    if (params.errorCode) redirectError.code = params.errorCode;
    throw redirectError;
  }
  if (!params.code) return false;

  const { data, error } = await supabase.auth.exchangeCodeForSession(
    params.code,
    params.flowId ? { flowId: params.flowId } : undefined,
  );
  if (error) throw error;

  if (!data.session) return false;
  const redirectType = (data as typeof data & { redirectType?: string | null }).redirectType;
  return redirectType === 'recovery' ? 'recovery' : 'signedIn';
}

/** Uses the 6-digit code from the email (when the email template includes one). */
export async function verifyEmailCode(email: string, token: string, type: 'signup' | 'recovery') {
  const { data, error } = await supabase.auth.verifyOtp({ email, token, type });
  if (error) throw error;
  return data;
}

async function updatePasswordForSession(session: Session, password: string, currentPassword?: string) {
  // Pin the request to the authorized token. The shared SDK updateUser()
  // resolves its active session asynchronously and could select a different
  // account if the session changes during submission.
  const response = await fetch(`${APP_CONFIG.supabaseUrl.replace(/\/$/, '')}/auth/v1/user`, {
    method: 'PUT',
    headers: {
      apikey: APP_CONFIG.supabaseAnonKey,
      Authorization: `Bearer ${session.access_token}`,
      'Content-Type': 'application/json',
      'X-Supabase-Api-Version': '2024-01-01',
    },
    body: JSON.stringify({ password, current_password: currentPassword }),
  });
  if (!response.ok) {
    const body = await response.json().catch(() => null) as { code?: unknown; error_code?: unknown } | null;
    const code = body?.code ?? body?.error_code;
    throw new AuthApiError('Password update failed', response.status, typeof code === 'string' ? code : undefined);
  }
}

export async function updateRecoveryPassword(password: string) {
  const { session, passwordRecovery } = useAuthStore.getState();
  if (!session?.access_token || !passwordRecovery) throw new Error('errors.linkInvalid');
  await updatePasswordForSession(session, password);
  useAuthStore.getState().clearPasswordRecovery(session);
}

/** Confirms the current password before allowing a change from Settings. */
export async function changePassword(email: string, currentPassword: string, newPassword: string) {
  const userId = useAuthStore.getState().user?.id;
  if (!userId) throw new Error('errors.sessionExpired');

  const { data, error } = await supabase.auth.signInWithPassword({ email, password: currentPassword });
  if (error) throw error;
  if (!data.session?.access_token || data.session.user.id !== userId) throw new Error('errors.sessionExpired');
  await updatePasswordForSession(data.session, newPassword, currentPassword);
}

export async function getSession(): Promise<Session | null> {
  const { data, error } = await supabase.auth.getSession();
  if (error) throw error;
  return data.session;
}

export function onAuthStateChange(callback: (event: AuthChangeEvent, session: Session | null) => void) {
  const { data } = supabase.auth.onAuthStateChange(callback);
  return data.subscription;
}

export async function fetchProfile(userId: string): Promise<Profile | null> {
  const { data, error } = await supabase
    .from('profiles')
    .select('*')
    .eq('id', userId)
    .maybeSingle();
  if (error) throw error;
  return data;
}

export type EditableProfileFields = Pick<
  Profile,
  'display_name' | 'locale' | 'ai_consent_at' | 'avatar_url'
>;

export async function updateProfile(
  userId: string,
  changes: Partial<EditableProfileFields>,
): Promise<Profile> {
  const allowed: Partial<EditableProfileFields> = {};
  if (changes.display_name !== undefined) allowed.display_name = changes.display_name;
  if (changes.locale !== undefined) allowed.locale = changes.locale;
  if (changes.ai_consent_at !== undefined) allowed.ai_consent_at = changes.ai_consent_at;
  if (changes.avatar_url !== undefined) allowed.avatar_url = changes.avatar_url;

  const { data, error } = await supabase
    .from('profiles')
    .update(allowed)
    .eq('id', userId)
    .select('*')
    .single();
  if (error) throw error;
  return data;
}
