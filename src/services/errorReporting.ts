import { Platform } from 'react-native';
import { APP_CONFIG } from '@/src/constants/config';
import { supabase } from '@/src/services/supabase';
import { useAuthStore } from '@/src/store/authStore';

/** Enough to notice a problem; a screen that fails in a loop must not flood the table. */
const MAX_REPORTS_PER_LAUNCH = 10;

const sent = new Set<string>();
let screen: string | null = null;

/** Route name only, such as "scan/result/[id]"; never the id itself. */
export function setErrorScreen(name: string): void {
  screen = name.slice(0, 120);
}

/** Removes anything that could identify a person or give access to an account. */
export function redactErrorText(text: string): string {
  return text
    .replace(/\b[a-z][a-z0-9+.-]*:\/\/\S+/gi, '[url]')
    .replace(/[\w.%+-]{1,64}@[A-Za-z0-9.-]{1,190}/g, '[email]')
    .replace(/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/gi, '[id]')
    .replace(/[A-Za-z0-9_\-+/=.]{32,}/g, '[token]')
    .replace(/\d{6,}/g, '[number]')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 300);
}

/** Saves a short error report for the signed-in user. Never throws. */
export async function reportError(error: unknown, fatal = false): Promise<void> {
  try {
    const userId = useAuthStore.getState().user?.id;
    if (!userId || APP_CONFIG.demoMode) return;
    const name = (error instanceof Error ? error.name : 'NonError').slice(0, 80);
    const message = redactErrorText(error instanceof Error ? error.message : String(error));
    const key = `${name}|${message}|${screen}`;
    if (sent.has(key) || sent.size >= MAX_REPORTS_PER_LAUNCH) return;
    sent.add(key);
    await supabase.from('app_errors').insert({
      user_id: userId,
      name,
      message,
      screen,
      fatal,
      app_version: APP_CONFIG.version,
      platform: `${Platform.OS} ${String(Platform.Version)}`.slice(0, 40),
    });
  } catch {
    // Reporting must never cause a second failure.
  }
}

type Handler = (error: unknown, isFatal?: boolean) => void;
type ErrorUtilsLike = { getGlobalHandler: () => Handler; setGlobalHandler: (handler: Handler) => void };

let installed = false;

/** Also reports JavaScript errors outside React. Native crashes are not covered. */
export function installErrorReporting(): void {
  const utils = (globalThis as { ErrorUtils?: ErrorUtilsLike }).ErrorUtils;
  if (installed || !utils) return;
  installed = true;
  const previous = utils.getGlobalHandler();
  utils.setGlobalHandler((error, isFatal) => {
    void reportError(error, Boolean(isFatal));
    previous(error, isFatal);
  });
}
