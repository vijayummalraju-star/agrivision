import type { AuthChangeEvent, Session, User } from '@supabase/supabase-js';
import { create } from 'zustand';
import type { Profile } from '@/src/types/database';

type AuthState = {
  session: Session | null;
  user: User | null;
  profile: Profile | null;
  /** True while the signed-in session came from a password-recovery link and awaits a new password. */
  passwordRecovery: boolean;
  /** True once the saved session has been read (or found to be missing). */
  initialized: boolean;
  setSession: (session: Session | null, event?: AuthChangeEvent) => void;
  setProfile: (profile: Profile | null) => void;
  clearPasswordRecovery: (session: Session) => void;
  setInitialized: (value: boolean) => void;
  reset: () => void;
};

export const useAuthStore = create<AuthState>((set) => ({
  session: null,
  user: null,
  profile: null,
  passwordRecovery: false,
  initialized: false,
  setSession: (session, event) =>
    set((state) => {
      const user = session?.user ?? null;
      // The SDK emits PASSWORD_RECOVERY only after a successful PKCE exchange
      // with recovery metadata or verified recovery OTP. Never trust a URL hint.
      const sameSession = session?.access_token === state.session?.access_token && user?.id === state.user?.id;
      const passwordRecovery = Boolean(session?.access_token && (
        event === 'PASSWORD_RECOVERY' ||
        (event !== 'SIGNED_IN' && event !== 'SIGNED_OUT' && state.passwordRecovery && sameSession)
      ));
      return {
        session,
        user,
        profile: state.profile?.id === user?.id ? state.profile : null,
        passwordRecovery,
      };
    }),
  setProfile: (profile) =>
    set((state) => (!profile || (state.user && profile.id === state.user.id) ? { profile } : state)),
  clearPasswordRecovery: (session) =>
    set((state) => (state.session?.access_token === session.access_token ? { passwordRecovery: false } : state)),
  setInitialized: (initialized) => set({ initialized }),
  reset: () => set({ session: null, user: null, profile: null, passwordRecovery: false }),
}));
