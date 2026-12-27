import { jsonResponse } from "./cors.ts";

/**
 * Stable error codes returned as `{ error, code }` by every Edge Function.
 * Documented in docs/edge-functions.md — the app may branch on `code`.
 */
export type ErrorCode =
  | "METHOD_NOT_ALLOWED"
  | "UNAUTHORIZED"
  | "FORBIDDEN_PATH"
  | "CONSENT_REQUIRED"
  | "RATE_LIMITED"
  | "DAILY_LIMIT_REACHED"
  | "INVALID_JSON"
  | "INVALID_REQUEST"
  | "PROMPT_REJECTED"
  | "IMAGE_NOT_FOUND"
  | "INVALID_IMAGE"
  | "PLANT_NOT_FOUND"
  | "SCAN_NOT_FOUND"
  | "SCAN_PATH_MISMATCH"
  | "SCAN_IN_PROGRESS"
  | "CONVERSATION_NOT_FOUND"
  | "AI_PROVIDER_NOT_CONFIGURED"
  | "AI_PROVIDER_RATE_LIMITED"
  | "AI_PROVIDER_ERROR"
  | "AI_TIMEOUT"
  | "AI_INVALID_RESPONSE"
  | "STORAGE_DELETE_FAILED"
  | "INTERNAL_ERROR";

export function errorResponse(
  code: ErrorCode,
  status: number,
  message: string,
  extra: { details?: unknown; headers?: Record<string, string> } = {},
): Response {
  const body: Record<string, unknown> = { error: message, code };
  if (extra.details !== undefined) body.details = extra.details;
  return jsonResponse(body, status, extra.headers);
}

export class AuthError extends Error {
  constructor(
    message: string,
    readonly status = 401,
    readonly code: ErrorCode = status === 403 ? "FORBIDDEN_PATH" : "UNAUTHORIZED",
  ) {
    super(message);
    this.name = "AuthError";
  }
}

export class RateLimitError extends Error {
  constructor(
    message: string,
    readonly retryAfterSeconds = 60,
    readonly code: "RATE_LIMITED" | "DAILY_LIMIT_REACHED" = "RATE_LIMITED",
  ) {
    super(message);
    this.name = "RateLimitError";
  }
}

export type AiErrorCode =
  | "AI_PROVIDER_NOT_CONFIGURED"
  | "AI_PROVIDER_RATE_LIMITED"
  | "AI_PROVIDER_ERROR"
  | "AI_TIMEOUT"
  | "AI_INVALID_RESPONSE";

/** Safe provider-failure fields. Never put keys, tokens, or image bytes here. */
export type AiProviderLog = {
  httpStatus?: number;
  category?: string;
  stage?: string;
};

export class AiProviderError extends Error {
  readonly log: AiProviderLog;

  constructor(
    readonly code: AiErrorCode,
    message: string,
    readonly retryAfterSeconds?: number,
    log: AiProviderLog = {},
  ) {
    super(message);
    this.name = "AiProviderError";
    this.log = log;
  }
}

const AI_ERROR_STATUS: Record<AiErrorCode, number> = {
  AI_PROVIDER_NOT_CONFIGURED: 503,
  AI_PROVIDER_RATE_LIMITED: 503,
  AI_PROVIDER_ERROR: 502,
  AI_TIMEOUT: 504,
  AI_INVALID_RESPONSE: 502,
};

const AI_ERROR_MESSAGE: Record<AiErrorCode, string> = {
  AI_PROVIDER_NOT_CONFIGURED:
    "AI analysis is not configured on the server. No result was generated.",
  AI_PROVIDER_RATE_LIMITED:
    "The AI provider is busy. Please try again shortly.",
  AI_PROVIDER_ERROR: "The AI provider returned an error. Please try again.",
  AI_TIMEOUT: "The AI provider did not respond in time. Please try again.",
  AI_INVALID_RESPONSE:
    "The AI provider returned an unusable response. No result was saved.",
};

export function aiErrorResponse(err: AiProviderError): Response {
  const headers: Record<string, string> = {};
  if (err.retryAfterSeconds) headers["Retry-After"] = String(err.retryAfterSeconds);
  return errorResponse(err.code, AI_ERROR_STATUS[err.code], AI_ERROR_MESSAGE[err.code], {
    headers,
  });
}

/** Maps errors shared by all functions; returns null for unknown errors. */
export function knownErrorResponse(err: unknown): Response | null {
  if (err instanceof AuthError) {
    return errorResponse(err.code, err.status, err.message);
  }
  if (err instanceof RateLimitError) {
    return errorResponse(err.code, 429, err.message, {
      headers: { "Retry-After": String(err.retryAfterSeconds) },
    });
  }
  if (err instanceof AiProviderError) {
    return aiErrorResponse(err);
  }
  return null;
}

/**
 * What may be written to function logs about an error: its name and message.
 * Stacks, causes and attached request or provider data stay out of the logs.
 */
export function describeError(err: unknown): string {
  const text = err instanceof Error
    ? `${err.name}: ${err.message}`
    : typeof err === "object" && err !== null && "message" in err
    ? String((err as { message: unknown }).message)
    : "unknown error";
  return text.slice(0, 300);
}

export function internalErrorResponse(): Response {
  return errorResponse("INTERNAL_ERROR", 500, "Internal server error");
}

export function methodNotAllowed(): Response {
  return errorResponse("METHOD_NOT_ALLOWED", 405, "Method not allowed");
}

export async function readJsonBody(req: Request): Promise<
  { ok: true; value: unknown } | { ok: false; response: Response }
> {
  try {
    return { ok: true, value: await req.json() };
  } catch {
    return {
      ok: false,
      response: errorResponse("INVALID_JSON", 400, "Request body must be valid JSON"),
    };
  }
}
