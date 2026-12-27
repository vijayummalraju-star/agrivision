/**
 * Edge Functions reply with `{ error, code }` (see docs/edge-functions.md).
 * supabase-js wraps non-2xx replies in an error whose `context` is the Response.
 */
export class EdgeFunctionError extends Error {
  constructor(
    message: string,
    readonly code: string | null,
    readonly status: number | null,
  ) {
    super(message);
    this.name = 'EdgeFunctionError';
  }
}

type ResponseLike = { status: number; json: () => Promise<unknown> };

function isResponseLike(value: unknown): value is ResponseLike {
  return (
    typeof value === 'object' &&
    value !== null &&
    typeof (value as ResponseLike).status === 'number' &&
    typeof (value as ResponseLike).json === 'function'
  );
}

export async function toEdgeFunctionError(error: unknown): Promise<EdgeFunctionError> {
  const fallback = error instanceof Error ? error.message : 'Request failed';
  const context = (error as { context?: unknown } | null)?.context;
  if (!isResponseLike(context)) {
    return new EdgeFunctionError(fallback, null, null);
  }
  try {
    const body = (await context.json()) as { error?: unknown; code?: unknown };
    return new EdgeFunctionError(
      typeof body.error === 'string' ? body.error : fallback,
      typeof body.code === 'string' ? body.code : null,
      context.status,
    );
  } catch {
    return new EdgeFunctionError(fallback, null, context.status);
  }
}
