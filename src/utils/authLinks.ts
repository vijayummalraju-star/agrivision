export type AuthLinkParams = {
  code?: string;
  flowId?: string;
  type?: string;
  errorCode?: string;
  errorDescription?: string;
};

function parsePairs(segment: string | undefined): Map<string, string> {
  const values = new Map<string, string>();
  if (!segment) return values;
  for (const pair of segment.split('&')) {
    const eqIndex = pair.indexOf('=');
    const rawKey = eqIndex === -1 ? pair : pair.slice(0, eqIndex);
    const rawValue = eqIndex === -1 ? '' : pair.slice(eqIndex + 1);
    if (!rawKey) continue;
    try {
      values.set(decodeURIComponent(rawKey), decodeURIComponent(rawValue.replace(/\+/g, ' ')));
    } catch {
      // Ignore a malformed pair rather than failing the whole link.
    }
  }
  return values;
}

/**
 * Reads PKCE callback values Supabase appends to a redirect link.
 * Raw implicit tokens (`access_token`, `refresh_token`) and `token_hash`
 * parameters are intentionally ignored so a crafted link cannot fixate an
 * attacker's session on this device.
 */
export function parseAuthLink(url: string | null | undefined): AuthLinkParams {
  if (!url) return {};

  const [beforeHash, hash] = url.split('#');
  const query = beforeHash.split('?')[1];
  const queryValues = parsePairs(query);
  const combined = new Map<string, string>(parsePairs(hash));
  for (const [key, value] of queryValues) {
    combined.set(key, value);
  }

  const pickQuery = (key: string) => queryValues.get(key) || undefined;
  const pickAny = (key: string) => combined.get(key) || undefined;

  return {
    code: pickQuery('code'),
    flowId: pickQuery('sb_flow_id'),
    type: pickAny('type'),
    errorCode: pickAny('error_code'),
    errorDescription: pickAny('error_description'),
  };
}

export function hasAuthLinkParams(params: AuthLinkParams): boolean {
  return Boolean(params.code);
}

const APP_SCHEME = 'agrivision';

function isLoopbackHost(hostname: string): boolean {
  const host = hostname.replace(/^\[|\]$/g, '').toLowerCase();
  return host === 'localhost' || host === '127.0.0.1' || host === '::1' || host === '0.0.0.0';
}

function appSchemeRedirect(path: string): string {
  return `${APP_SCHEME}://${path.replace(/^\/+/, '')}`;
}

/**
 * Redirect written into confirmation, resend, and password-reset emails.
 *
 * `createdUrl` is `Linking.createURL(path)`. A development or store build
 * already returns `agrivision://...`. Expo Go returns `exp://<host>:8081/--/...`.
 * That form is kept only when the host is reachable from the device. Loopback
 * hosts (`127.0.0.1`, `localhost`) are not on the Supabase allow list for this
 * app and cannot be opened on a phone, so those emails use `agrivision://`.
 */
export function emailRedirectUrl(path: string, createdUrl: string): string {
  let parsed: URL;
  try {
    parsed = new URL(createdUrl);
  } catch {
    return appSchemeRedirect(path);
  }

  const protocol = parsed.protocol.replace(/:$/, '').toLowerCase();
  if (protocol === 'exp' || protocol === 'exps') {
    if (parsed.hostname && !isLoopbackHost(parsed.hostname)) return createdUrl;
    return appSchemeRedirect(path);
  }

  if (protocol === APP_SCHEME) return createdUrl;
  return appSchemeRedirect(path);
}

/** True when a redirect link targets password recovery (`/reset-password` or `type=recovery`). */
export function isRecoveryAuthLink(url: string | null | undefined): boolean {
  if (!url) return false;
  const params = parseAuthLink(url);
  if (params.type === 'recovery') return true;
  const [beforeHash] = url.split('#');
  const [basePath] = beforeHash.split('?');
  return /(^|\/)reset-password\/?$/.test(basePath);
}
