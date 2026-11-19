import type { Href } from 'expo-router';

/** Route groups that can be opened without signing in. */
export const PUBLIC_ROOTS = new Set(['(auth)', 'onboarding', 'legal', '+not-found']);

export type AuthRedirectInput = {
  ready: boolean;
  navigationReady: boolean;
  signedIn: boolean;
  passwordRecovery: boolean;
  root: string | undefined;
  child: string | undefined;
};

export type AuthRedirect =
  | { type: 'none' }
  | { type: 'login'; dismiss: true }
  | { type: 'reset-password' }
  | { type: 'tabs' };

/**
 * Where the root navigator should send the user.
 * `reset-password` stays reachable while signed in and while signed out.
 * A signed-out user on a private screen is sent to login, and the caller
 * dismisses the private stack so Back cannot return to it.
 */
export function resolveAuthRedirect(input: AuthRedirectInput): AuthRedirect {
  if (!input.ready || !input.navigationReady) return { type: 'none' };
  // The entry screen has no segment and redirects by itself.
  if (input.root === undefined) return { type: 'none' };

  if (!input.signedIn && !PUBLIC_ROOTS.has(input.root)) {
    return { type: 'login', dismiss: true };
  }
  if (
    input.signedIn &&
    input.passwordRecovery &&
    !(input.root === '(auth)' && input.child === 'reset-password')
  ) {
    return { type: 'reset-password' };
  }
  if (
    input.signedIn &&
    !input.passwordRecovery &&
    input.root === '(auth)' &&
    input.child !== 'reset-password'
  ) {
    return { type: 'tabs' };
  }
  return { type: 'none' };
}

/** First screen after the splash route has read onboarding and the session. */
export function entryHref(input: {
  signedIn: boolean;
  passwordRecovery: boolean;
  onboardingDone: boolean;
}): Href {
  if (input.signedIn) return input.passwordRecovery ? '/(auth)/reset-password' : '/(tabs)';
  if (!input.onboardingDone) return '/onboarding';
  return '/(auth)/login';
}
