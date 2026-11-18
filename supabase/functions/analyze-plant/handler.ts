import { handleCors, jsonResponse } from "../_shared/cors.ts";
import {
  AiProviderError,
  aiErrorResponse,
  AuthError,
  errorResponse,
  internalErrorResponse,
  knownErrorResponse,
  methodNotAllowed,
  readJsonBody,
} from "../_shared/errors.ts";
import { isPathOwnedByUser } from "../_shared/paths.ts";
import {
  detectPromptInjection,
  PLANT_ANALYSIS_SYSTEM_INSTRUCTION,
  sanitizeUserText,
} from "../_shared/promptInjection.ts";
import {
  analyzePlantRequestSchema,
  type AnalyzePlantResponse,
} from "../_shared/schemas.ts";

export type ScanStatus = "pending" | "processing" | "completed" | "failed" | "deleted";

export interface ScanRecord {
  id: string;
  userId: string;
  storagePath: string;
  status: ScanStatus;
  updatedAt: string;
}

export interface StoredResult {
  analysis: AnalyzePlantResponse;
  provider: string | null;
  model: string | null;
}

/** Persistence used by the handler; backed by the service-role client in production. */
export interface ScanStore {
  downloadImage(path: string): Promise<{ bytes: Uint8Array; type: string } | null>;
  findScan(id: string): Promise<ScanRecord | null>;
  findActiveScanByPath(userId: string, path: string): Promise<ScanRecord | null>;
  /** Returns null when an active scan already exists for (user, path). */
  createScan(input: {
    userId: string;
    plantId: string | null;
    storagePath: string;
    mimeType: string;
  }): Promise<ScanRecord | null>;
  markProcessing(id: string): Promise<void>;
  markFailed(id: string, errorCode: string): Promise<void>;
  markCompleted(id: string): Promise<void>;
  getResult(scanId: string): Promise<StoredResult | null>;
  saveResult(scanId: string, result: StoredResult): Promise<void>;
}

export interface AnalyzeDeps {
  authenticate(req: Request): Promise<{ id: string }>;
  enforceRateLimit(userId: string): Promise<void>;
  store: ScanStore;
  analyze(input: {
    imageBytes: Uint8Array;
    mimeType: string;
    userNotes?: string;
    systemInstruction: string;
  }): Promise<{ result: AnalyzePlantResponse; provider: string; model: string }>;
  now?: () => number;
}

/** A scan stuck in `processing` longer than this may be retried. */
export const PROCESSING_STALE_MS = 2 * 60 * 1000;

export function createAnalyzePlantHandler(deps: AnalyzeDeps) {
  const now = deps.now ?? Date.now;

  return async function handle(req: Request): Promise<Response> {
    const cors = handleCors(req);
    if (cors) return cors;
    if (req.method !== "POST") return methodNotAllowed();

    try {
      const user = await deps.authenticate(req);

      const body = await readJsonBody(req);
      if (!body.ok) return body.response;

      const parsed = analyzePlantRequestSchema.safeParse(body.value);
      if (!parsed.success) {
        return errorResponse("INVALID_REQUEST", 400, "Invalid request", {
          details: parsed.error.flatten(),
        });
      }
      const { storagePath, scanId, plantId, mimeType, userNotes } = parsed.data;

      if (!isPathOwnedByUser(storagePath, user.id)) {
        throw new AuthError("Storage path does not belong to user", 403);
      }

      const notes = userNotes ? sanitizeUserText(userNotes, 500) : "";
      if (notes && detectPromptInjection(notes)) {
        return errorResponse(
          "PROMPT_REJECTED",
          400,
          "Notes were rejected by the safety filter. Remove instructions and try again.",
        );
      }

      await deps.enforceRateLimit(user.id);

      let scan: ScanRecord | null;
      if (scanId) {
        scan = await deps.store.findScan(scanId);
        if (!scan || scan.userId !== user.id || scan.status === "deleted") {
          return errorResponse("SCAN_NOT_FOUND", 404, "Scan not found");
        }
        if (scan.storagePath !== storagePath) {
          return errorResponse(
            "SCAN_PATH_MISMATCH",
            409,
            "storagePath does not match the existing scan",
          );
        }
      } else {
        scan = await deps.store.findActiveScanByPath(user.id, storagePath);
      }

      if (scan?.status === "completed") {
        const cached = await deps.store.getResult(scan.id);
        if (cached) {
          return jsonResponse({
            scanId: scan.id,
            analysis: cached.analysis,
            model: { provider: cached.provider, name: cached.model },
            cached: true,
          });
        }
      }

      if (
        scan?.status === "processing" &&
        now() - Date.parse(scan.updatedAt) < PROCESSING_STALE_MS
      ) {
        return errorResponse(
          "SCAN_IN_PROGRESS",
          409,
          "This image is already being analyzed",
          { headers: { "Retry-After": "10" } },
        );
      }

      const image = await deps.store.downloadImage(storagePath);
      if (!image) {
        return errorResponse("IMAGE_NOT_FOUND", 404, "Image not found");
      }
      const resolvedMime = mimeType ?? (image.type || "image/jpeg");

      if (scan) {
        await deps.store.markProcessing(scan.id);
      } else {
        scan = await deps.store.createScan({
          userId: user.id,
          plantId: plantId ?? null,
          storagePath,
          mimeType: resolvedMime,
        });
        if (!scan) {
          return errorResponse(
            "SCAN_IN_PROGRESS",
            409,
            "This image is already being analyzed",
            { headers: { "Retry-After": "10" } },
          );
        }
      }

      let analysis: { result: AnalyzePlantResponse; provider: string; model: string };
      try {
        analysis = await deps.analyze({
          imageBytes: image.bytes,
          mimeType: resolvedMime,
          userNotes: notes || undefined,
          systemInstruction: PLANT_ANALYSIS_SYSTEM_INSTRUCTION,
        });
      } catch (err) {
        const code = err instanceof AiProviderError ? err.code : "INTERNAL_ERROR";
        await deps.store.markFailed(scan.id, code);
        if (err instanceof AiProviderError) {
          console.error("analyze-plant AI error", err.code, err.message);
          return aiErrorResponse(err);
        }
        throw err;
      }

      try {
        await deps.store.saveResult(scan.id, {
          analysis: analysis.result,
          provider: analysis.provider,
          model: analysis.model,
        });
        await deps.store.markCompleted(scan.id);
      } catch (err) {
        console.error("analyze-plant save error", err);
        await deps.store.markFailed(scan.id, "RESULT_SAVE_FAILED");
        return internalErrorResponse();
      }

      return jsonResponse({
        scanId: scan.id,
        analysis: analysis.result,
        model: { provider: analysis.provider, name: analysis.model },
        cached: false,
      });
    } catch (err) {
      const known = knownErrorResponse(err);
      if (known) return known;
      console.error("analyze-plant error", err);
      return internalErrorResponse();
    }
  };
}
