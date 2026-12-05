import type { Session } from '@supabase/supabase-js';
import * as Linking from 'expo-linking';
import * as WebBrowser from 'expo-web-browser';
import { supabase } from '@/src/services/supabase';
import { toEdgeFunctionError } from '@/src/services/functionErrors';
import { useAuthStore } from '@/src/store/authStore';
import type { Profile } from '@/src/types/database';
import { emailRedirectUrl, hasAuthLinkParams, isRecoveryAuthLink, parseAuthLink } from '@/src/utils/authLinks';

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
const linkExchanges = new Map<string, Promise<AuthLinkSessionKind | false>>();

export async function createSessionFromLink(url: string | null): Promise<AuthLinkSessionKind | false> {
  if (!url) return false;
  const existing = linkExchanges.get(url);
  if (existing) return existing;

  const pending = exchangeAuthLink(url);
  linkExchanges.set(url, pending);
  void pending.catch(() => {
    if (linkExchanges.get(url) === pending) linkExchanges.delete(url);
  });
  return pending;
}

async function exchangeAuthLink(url: string): Promise<AuthLinkSessionKind | false> {
  const params = parseAuthLink(url);
  if (params.errorDescription) {
    // The UI shows only a translated message, so the server's reason goes to the dev console.
    if (__DEV__) console.warn('Auth redirect error', params.errorCode, params.errorDescription);
    const redirectError = new Error('errors.signInFailed') as Error & { code?: string };
    if (params.errorCode) redirectError.code = params.errorCode;
    throw redirectError;
  }
  if (!hasAuthLinkParams(params) || !params.code) return false;

  const { data, error } = await supabase.auth.exchangeCodeForSession(
    params.code,
    params.flowId ? { flowId: params.flowId } : undefined,
  );
  if (error) throw error;

  const redirectType = (data as { redirectType?: string | null } | null)?.redirectType;
  return redirectType === 'recovery' || isRecoveryAuthLink(url) ? 'recovery' : 'signedIn';
}

/** Uses the 6-digit code from the email (when the email template includes one). */
export async function verifyEmailCode(email: string, token: string, type: 'signup' | 'recovery') {
  const { data, error } = await supabase.auth.verifyOtp({ email, token, type });
  if (error) throw error;
  return data;
}

export async function updatePassword(password: string) {
  const { error } = await supabase.auth.updateUser({ password });
  if (error) throw error;
  useAuthStore.getState().setPasswordRecovery(false);
}

/** Confirms the current password before allowing a change from Settings. */
export async function changePassword(email: string, currentPassword: string, newPassword: string) {
  const { error: signInError } = await supabase.auth.signInWithPassword({
    email,
    password: currentPassword,
  });
  if (signInError) throw signInError;
  await updatePassword(newPassword);
}

export async function getSession(): Promise<Session | null> {
  const { data, error } = await supabase.auth.getSession();
  if (error) throw error;
  return data.session;
}

export function onAuthStateChange(callback: (event: string, session: Session | null) => void) {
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
