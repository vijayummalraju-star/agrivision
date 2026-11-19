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

/** True when a redirect link targets password recovery (`/reset-password` or `type=recovery`). */
export function isRecoveryAuthLink(url: string | null | undefined): boolean {
  if (!url) return false;
  const params = parseAuthLink(url);
  if (params.type === 'recovery') return true;
  const [beforeHash] = url.split('#');
  const [basePath] = beforeHash.split('?');
  return /(^|\/)reset-password\/?$/.test(basePath);
}
