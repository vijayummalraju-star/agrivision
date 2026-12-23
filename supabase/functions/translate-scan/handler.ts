import { handleCors, jsonResponse } from "../_shared/cors.ts";
import {
  AiProviderError,
  describeError,
  errorResponse,
  internalErrorResponse,
  knownErrorResponse,
  methodNotAllowed,
  readJsonBody,
} from "../_shared/errors.ts";
import {
  analyzePlantResponseSchema,
  type AnalyzePlantResponse,
  type Locale,
  translateScanRequestSchema,
} from "../_shared/schemas.ts";
import { applyTranslation, translatableText, type TranslatableText } from "../_shared/translation.ts";

export interface StoredTranslationSource {
  payload: unknown;
  translations: Record<string, unknown>;
}

export interface TranslateDeps {
  authenticate(req: Request): Promise<{ id: string }>;
  enforceRateLimit(userId: string): Promise<void>;
  hasAiConsent(userId: string): Promise<boolean>;
  /** Returns null unless this user owns a completed scan with a saved result. */
  loadResult(scanId: string, userId: string): Promise<StoredTranslationSource | null>;
  saveTranslation(
    scanId: string,
    translations: Record<string, unknown>,
    locale: Locale,
    analysis: AnalyzePlantResponse,
  ): Promise<void>;
  translate(text: TranslatableText, locale: Locale): Promise<unknown>;
}

export function createTranslateScanHandler(deps: TranslateDeps) {
  return async function handle(req: Request): Promise<Response> {
    const cors = handleCors(req);
    if (cors) return cors;
    if (req.method !== "POST") return methodNotAllowed();

    try {
      const user = await deps.authenticate(req);

      const body = await readJsonBody(req);
      if (!body.ok) return body.response;
      const parsed = translateScanRequestSchema.safeParse(body.value);
      if (!parsed.success) {
        return errorResponse("INVALID_REQUEST", 400, "Invalid request", {
          details: parsed.error.flatten(),
        });
      }
      const { scanId, locale } = parsed.data;

      const stored = await deps.loadResult(scanId, user.id);
      if (!stored) return errorResponse("SCAN_NOT_FOUND", 404, "Scan not found");

      const saved = analyzePlantResponseSchema.safeParse(stored.translations[locale]);
      if (saved.success) {
        return jsonResponse({ scanId, locale, analysis: saved.data, cached: true });
      }

      const original = analyzePlantResponseSchema.safeParse(stored.payload);
      if (!original.success) {
        throw new AiProviderError("AI_INVALID_RESPONSE", "Stored result does not match the schema");
      }

      if (!(await deps.hasAiConsent(user.id))) {
        return errorResponse("CONSENT_REQUIRED", 403, "AI processing requires consent from this account.");
      }

      // Charged only when the model is about to be called.
      await deps.enforceRateLimit(user.id);
      const raw = await deps.translate(translatableText(original.data), locale);
      const analysis = applyTranslation(original.data, raw, locale);

      try {
        await deps.saveTranslation(scanId, stored.translations, locale, analysis);
      } catch (err) {
        // The user still gets the translation; it is made again next time.
        console.error("translate-scan save", describeError(err));
      }
      return jsonResponse({ scanId, locale, analysis, cached: false });
    } catch (err) {
      if (err instanceof AiProviderError) console.error("translate-scan AI error", describeError(err));
      const known = knownErrorResponse(err);
      if (known) return known;
      console.error("translate-scan error", describeError(err));
      return internalErrorResponse();
    }
  };
}
