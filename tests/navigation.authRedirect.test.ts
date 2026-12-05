import { entryHref, resolveAuthRedirect } from '@/src/components/navigation/authRedirect';

const ready = {
  ready: true,
  navigationReady: true,
  signedIn: false,
  passwordRecovery: false,
  root: '(tabs)' as string | undefined,
  child: undefined as string | undefined,
};

describe('auth redirects', () => {
  it('sends a signed-out user on a private screen to login and clears that stack', () => {
    expect(resolveAuthRedirect({ ...ready, root: 'plants', child: 'new' })).toEqual({
      type: 'login',
      dismiss: true,
    });
    expect(resolveAuthRedirect({ ...ready, root: 'settings' })).toEqual({ type: 'login', dismiss: true });
  });

  it('leaves public screens and the entry route alone while signed out', () => {
    expect(resolveAuthRedirect({ ...ready, root: '(auth)', child: 'login' })).toEqual({ type: 'none' });
    expect(resolveAuthRedirect({ ...ready, root: 'legal', child: 'privacy' })).toEqual({ type: 'none' });
    expect(resolveAuthRedirect({ ...ready, root: 'onboarding' })).toEqual({ type: 'none' });
    expect(resolveAuthRedirect({ ...ready, root: '+not-found' })).toEqual({ type: 'none' });
    expect(resolveAuthRedirect({ ...ready, root: undefined })).toEqual({ type: 'none' });
  });

  it('waits until navigation and the session are ready', () => {
    expect(resolveAuthRedirect({ ...ready, ready: false, root: 'plants' })).toEqual({ type: 'none' });
    expect(resolveAuthRedirect({ ...ready, navigationReady: false, root: 'plants' })).toEqual({ type: 'none' });
  });

  it('keeps reset-password reachable and sends a recovery session there', () => {
    expect(
      resolveAuthRedirect({
        ...ready,
        signedIn: true,
        passwordRecovery: true,
        root: '(auth)',
        child: 'reset-password',
      }),
    ).toEqual({ type: 'none' });
    expect(
      resolveAuthRedirect({
        ...ready,
        signedIn: false,
        root: '(auth)',
        child: 'reset-password',
      }),
    ).toEqual({ type: 'none' });
    expect(
      resolveAuthRedirect({ ...ready, signedIn: true, passwordRecovery: true, root: '(tabs)' }),
    ).toEqual({ type: 'reset-password' });
  });

  it('sends ordinary signed-in sessions away from auth screens including reset', () => {
    expect(resolveAuthRedirect({ ...ready, signedIn: true, root: '(auth)', child: 'login' })).toEqual({
      type: 'tabs',
    });
    expect(
      resolveAuthRedirect({ ...ready, signedIn: true, root: '(auth)', child: 'reset-password' }),
    ).toEqual({ type: 'tabs' });
    expect(resolveAuthRedirect({ ...ready, signedIn: true, root: 'legal' })).toEqual({ type: 'none' });
  });

  it('opens onboarding, login, or the app from the entry screen', () => {
    expect(entryHref({ signedIn: false, passwordRecovery: false, onboardingDone: false })).toBe('/onboarding');
    expect(entryHref({ signedIn: false, passwordRecovery: false, onboardingDone: true })).toBe('/(auth)/login');
    expect(entryHref({ signedIn: true, passwordRecovery: false, onboardingDone: true })).toBe('/(tabs)');
    expect(entryHref({ signedIn: true, passwordRecovery: true, onboardingDone: true })).toBe(
      '/(auth)/reset-password',
    );
  });
});
