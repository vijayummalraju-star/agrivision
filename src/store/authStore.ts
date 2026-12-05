import type { Session, User } from '@supabase/supabase-js';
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
  setSession: (session: Session | null) => void;
  setProfile: (profile: Profile | null) => void;
  setPasswordRecovery: (value: boolean) => void;
  setInitialized: (value: boolean) => void;
  reset: () => void;
};

export const useAuthStore = create<AuthState>((set) => ({
  session: null,
  user: null,
  profile: null,
  passwordRecovery: false,
  initialized: false,
  setSession: (session) =>
    set((state) => {
      const user = session?.user ?? null;
      return { session, user, profile: state.profile?.id === user?.id ? state.profile : null };
    }),
  setProfile: (profile) =>
    set((state) => (!profile || (state.user && profile.id === state.user.id) ? { profile } : state)),
  setPasswordRecovery: (passwordRecovery) => set({ passwordRecovery }),
  setInitialized: (initialized) => set({ initialized }),
  reset: () => set({ session: null, user: null, profile: null, passwordRecovery: false }),
}));
