import { useEffect, useRef, useState } from 'react';
import { router, useSegments } from 'expo-router';
import { useLinkingURL } from 'expo-linking';
import { authCallbackKey, createSessionFromLink } from '@/src/services/auth';
import { useAuthStore } from '@/src/store/authStore';
import { errorMessageKey } from '@/src/utils/errors';
import { createAuthCallbackCache } from '@/src/utils/authLinks';

export type AuthLinkState =
  | { status: 'idle' }
  | { status: 'working' }
  | { status: 'signedIn' }
  | { status: 'error'; errorKey: string };

type LinkEntry =
  | { status: 'working'; listeners: Set<(next: AuthLinkState) => void> }
  | { status: 'done'; result: AuthLinkState };

/**
 * Tracks deep links already processed in this app run so single-use PKCE codes
 * are exchanged only once (and are not replayed after sign-out), while sharing
 * in-flight or error state across screens in the auth stack.
 */
const processedLinks = createAuthCallbackCache<LinkEntry>();

export function resetProcessedAuthLinks(): void {
  processedLinks.clear();
}

/**
 * Handles the link from a confirmation or password-reset email. When the app
 * is opened through such a link, its PKCE code is exchanged for a session.
 */
export function useAuthLink(): AuthLinkState {
  const url = useLinkingURL();
  const key = authCallbackKey(url);
  const segments = useSegments() as string[];
  const childSegment = segments[1];
  const childSegmentRef = useRef<string | undefined>(childSegment);
  const [settled, setSettled] = useState<{ key: string; state: AuthLinkState } | null>(null);

  useEffect(() => {
    childSegmentRef.current = childSegment;
  }, [childSegment]);

  useEffect(() => {
    if (!url || !key) return;

    const onDone = (next: AuthLinkState) => {
      setSettled({ key, state: next });
    };

    const existing = processedLinks.get(key);
    if (existing) {
      if (existing.status === 'working') {
        existing.listeners.add(onDone);
        return () => {
          existing.listeners.delete(onDone);
        };
      }
      return;
    }

    const listeners = new Set<(next: AuthLinkState) => void>([onDone]);
    processedLinks.set(key, { status: 'working', listeners });

    createSessionFromLink(url)
      .then((outcome) => {
        if (outcome === 'recovery') {
          useAuthStore.getState().setPasswordRecovery(true);
          if (childSegmentRef.current !== 'reset-password') {
            router.replace('/(auth)/reset-password');
          }
        }
        const liveNext: AuthLinkState = outcome ? { status: 'signedIn' } : { status: 'idle' };
        // After a successful exchange, future mounts (e.g. after sign-out) stay idle.
        processedLinks.set(key, { status: 'done', result: { status: 'idle' } });
        listeners.forEach((notify) => notify(liveNext));
      })
      .catch((error: unknown) => {
        // A code already exchanged on this device (e.g. by signInWithGoogle) cannot be reused; the session it made stands.
        const signedIn = Boolean(useAuthStore.getState().session);
        const errState: AuthLinkState = signedIn
          ? { status: 'signedIn' }
          : { status: 'error', errorKey: errorMessageKey(error, 'errors.linkInvalid') };
        processedLinks.set(key, { status: 'done', result: signedIn ? { status: 'idle' } : errState });
        listeners.forEach((notify) => notify(errState));
      });

    return () => {
      listeners.delete(onDone);
    };
  }, [key, url]);

  if (!key) return { status: 'idle' };
  if (settled?.key === key) return settled.state;
  const existing = processedLinks.get(key);
  if (!existing || existing.status === 'working') return { status: 'working' };
  return existing.result;
}
