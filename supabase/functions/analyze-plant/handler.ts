import { handleCors, jsonResponse } from "../_shared/cors.ts";
import {
  AiProviderError,
  aiErrorResponse,
  AuthError,
  RateLimitError,
  describeError,
  errorResponse,
  internalErrorResponse,
  knownErrorResponse,
  methodNotAllowed,
  readJsonBody,
} from "../_shared/errors.ts";
import { MAX_IMAGE_BYTES, sniffImageMime } from "../_shared/image.ts";
import { isPathOwnedByUser } from "../_shared/paths.ts";
import {
  detectPromptInjection,
  languageDirective,
  PLANT_ANALYSIS_SYSTEM_INSTRUCTION,
  sanitizeUserText,
} from "../_shared/promptInjection.ts";
import {
  analyzePlantRequestSchema,
  analyzePlantResponseSchema,
  type AnalyzePlantResponse,
} from "../_shared/schemas.ts";

export type ScanStatus = "pending" | "processing" | "completed" | "failed" | "deleted";

export interface ScanRecord {
  id: string;
  userId: string;
  storagePath: string;
  /** Other photos of the same plant, in the order they were taken. */
  extraPaths: string[];
  status: ScanStatus;
  updatedAt: string;
}

export interface ScanSummary {
  plantName: string | null;
  assessmentStatus: AnalyzePlantResponse["assessmentStatus"];
  summary: string;
}

export function summarize(result: AnalyzePlantResponse): ScanSummary {
  const text = result.issues[0]?.name ?? result.educationalNotes;
  return {
    plantName: result.plantName,
    assessmentStatus: result.assessmentStatus,
    summary: text.slice(0, 200),
  };
}

export interface StoredResult {
  analysis: AnalyzePlantResponse;
  provider: string | null;
  model: string | null;
}

/** Persistence used by the handler; backed by the service-role client in production. */
export interface ScanStore {
  hasAiConsent(userId: string): Promise<boolean>;
  downloadImage(path: string): Promise<{ bytes: Uint8Array; type: string } | null>;
  findScan(id: string): Promise<ScanRecord | null>;
  findActiveScanByPath(userId: string, path: string): Promise<ScanRecord | null>;
  plantBelongsToUser(plantId: string, userId: string): Promise<boolean>;
  /** Returns null when an active scan already exists for (user, path). */
  createScan(input: {
    userId: string;
    plantId: string | null;
    storagePath: string;
    extraPaths: string[];
    mimeType: string;
    cropType?: string | null;
    userNotes?: string | null;
  }): Promise<ScanRecord | null>;
  /** These writes skip a scan the user deleted meanwhile. */
  markProcessing(id: string): Promise<void>;
  /**
   * Deletes a scan row this request just inserted and then could not use.
   * A rate-limited insert must not stay behind, because the client deletes
   * the photo when it receives 429 and would otherwise leave a broken scan.
   */
  removeScan(id: string): Promise<void>;
  markFailed(id: string, errorCode: string): Promise<void>;
  /**
   * Completes the scan only while it is still `processing`. Returns false when
   * nothing changed (e.g. the user deleted the scan during the AI call).
   * `summary` is a short copy of the result used to list and search history.
   */
  markCompleted(id: string, summary?: ScanSummary): Promise<boolean>;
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
    extraImages?: { bytes: Uint8Array; mimeType: string }[];
    userNotes?: string;
    cropType?: string;
    systemInstruction: string;
  }): Promise<{ result: AnalyzePlantResponse; provider: string; model: string }>;
  now?: () => number;
}

/** A scan stuck in `processing` longer than this may be retried. */
export const PROCESSING_STALE_MS = 2 * 60 * 1000;

/** All photos of one scan together. Keeps memory and AI cost of a request bounded. */
export const MAX_TOTAL_IMAGE_BYTES = 15 * 1024 * 1024;

export function createAnalyzePlantHandler(deps: AnalyzeDeps) {
  const now = deps.now ?? Date.now;

  return async function handle(req: Request): Promise<Response> {
    const cors = handleCors(req);
    if (cors) return cors;
    if (req.method !== "POST") return methodNotAllowed();

    const requestId = crypto.randomUUID();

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
      const { storagePath, scanId, plantId, userNotes, locale } = parsed.data;

      const requestedExtras = parsed.data.additionalPaths ?? [];

      const requestedPaths = [storagePath, ...requestedExtras];
      if (new Set(requestedPaths).size !== requestedPaths.length) {
        return errorResponse("INVALID_REQUEST", 400, "The same photo was sent twice");
      }
      if (!requestedPaths.every((path) => isPathOwnedByUser(path, user.id))) {
        throw new AuthError("Storage path does not belong to user", 403);
      }

      // Consent comes from the authenticated account's server-side profile, not
      // from the request or device cache. Do not download or forward a photo
      // when there is no current grant.
      if (!(await deps.store.hasAiConsent(user.id))) {
        return errorResponse(
          "CONSENT_REQUIRED",
          403,
          "AI photo analysis requires consent from this account.",
        );
      }

      const notes = userNotes ? sanitizeUserText(userNotes, 500) : "";
      const cropType = parsed.data.cropType ? sanitizeUserText(parsed.data.cropType, 60) : "";
      if (detectPromptInjection(`${notes}\n${cropType}`)) {
        return errorResponse(
          "PROMPT_REJECTED",
          400,
          "Notes were rejected by the safety filter. Remove instructions and try again.",
        );
      }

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
          const validated = analyzePlantResponseSchema.safeParse(cached.analysis);
          if (validated.success) {
            return jsonResponse({
              scanId: scan.id,
              analysis: validated.data,
              model: { provider: cached.provider, name: cached.model },
              cached: true,
            });
          }
          // Paths only: issue messages can echo the rejected value.
          console.error(
            "analyze-plant cached result rejected",
            validated.error.issues.map((issue) => issue.path.join(".")).slice(0, 8),
          );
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

      if (plantId && !scan && !(await deps.store.plantBelongsToUser(plantId, user.id))) {
        return errorResponse("PLANT_NOT_FOUND", 404, "Plant not found");
      }

      // An existing scan keeps the photos it was created with.
      const extraPaths = scan ? scan.extraPaths : requestedExtras;
      const images: { bytes: Uint8Array; mimeType: string }[] = [];
      let totalBytes = 0;
      for (const path of [storagePath, ...extraPaths]) {
        const file = await deps.store.downloadImage(path);
        if (!file) {
          return errorResponse("IMAGE_NOT_FOUND", 404, "Image not found");
        }
        // The storage metadata type is not trusted.
        const mimeType = sniffImageMime(file.bytes);
        totalBytes += file.bytes.length;
        if (
          !mimeType || file.bytes.length > MAX_IMAGE_BYTES || totalBytes > MAX_TOTAL_IMAGE_BYTES
        ) {
          return errorResponse(
            "INVALID_IMAGE",
            400,
            "The file is not a supported photo. Use a JPEG, PNG or WebP image under 10 MB.",
          );
        }
        images.push({ bytes: file.bytes, mimeType });
      }
      const [image, ...extraImages] = images;

      // Charge only when this request is about to call the model. A cached
      // result, a scan already in progress, a missing plant, a rejected file,
      // or a lost insert race must not use up the hourly allowance.
      if (scan) {
        await deps.enforceRateLimit(user.id);
        await deps.store.markProcessing(scan.id);
      } else {
        scan = await deps.store.createScan({
          userId: user.id,
          plantId: plantId ?? null,
          storagePath,
          extraPaths,
          mimeType: image.mimeType,
          cropType: cropType || null,
          userNotes: notes || null,
        });
        if (!scan) {
          return errorResponse(
            "SCAN_IN_PROGRESS",
            409,
            "This image is already being analyzed",
            { headers: { "Retry-After": "10" } },
          );
        }
        try {
          await deps.enforceRateLimit(user.id);
        } catch (err) {
          if (err instanceof RateLimitError) {
            // The app treats 429 as "no scan was created" and deletes the upload.
            await deps.store.removeScan(scan.id);
          } else {
            await deps.store.markFailed(scan.id, "INTERNAL_ERROR");
          }
          throw err;
        }
      }

      let analysis: { result: AnalyzePlantResponse; provider: string; model: string };
      try {
        analysis = await deps.analyze({
          imageBytes: image.bytes,
          mimeType: image.mimeType,
          extraImages: extraImages.length > 0 ? extraImages : undefined,
          userNotes: notes || undefined,
          cropType: cropType || undefined,
          systemInstruction: PLANT_ANALYSIS_SYSTEM_INSTRUCTION + languageDirective(locale, true),
        });
      } catch (err) {
        const code = err instanceof AiProviderError ? err.code : "INTERNAL_ERROR";
        await deps.store.markFailed(scan.id, code);
        if (err instanceof AiProviderError) {
          console.error(
            "analyze-plant AI error",
            JSON.stringify({
              requestId,
              httpStatus: err.log.httpStatus ?? null,
              category: err.log.category ?? err.code,
              stage: err.log.stage ?? "analyze",
              reason: describeError(err),
            }),
          );
          return aiErrorResponse(err);
        }
        throw err;
      }

      try {
        if (!(await deps.store.markCompleted(scan.id, summarize(analysis.result)))) {
          return errorResponse("SCAN_NOT_FOUND", 404, "Scan not found");
        }
        await deps.store.saveResult(scan.id, {
          analysis: analysis.result,
          provider: analysis.provider,
          model: analysis.model,
        });
      } catch (err) {
        console.error("analyze-plant save error", describeError(err));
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
      console.error("analyze-plant error", describeError(err));
      return internalErrorResponse();
    }
  };
}
