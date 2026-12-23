import { handleCors, jsonResponse } from "../_shared/cors.ts";
import { requireUser } from "../_shared/auth.ts";
import { getServiceClient } from "../_shared/supabase.ts";
import { enforceRateLimit } from "../_shared/rateLimit.ts";
import { deleteScanRequestSchema } from "../_shared/schemas.ts";
import {
  describeError,
  errorResponse,
  internalErrorResponse,
  knownErrorResponse,
  methodNotAllowed,
  readJsonBody,
} from "../_shared/errors.ts";
import { scanImageDeletion } from "../_shared/paths.ts";
import { removeObjects } from "../_shared/storageCleanup.ts";

Deno.serve(async (req) => {
  const cors = handleCors(req);
  if (cors) return cors;
  if (req.method !== "POST") return methodNotAllowed();

  try {
    const { user } = await requireUser(req);

    const body = await readJsonBody(req);
    if (!body.ok) return body.response;
    const parsed = deleteScanRequestSchema.safeParse(body.value);
    if (!parsed.success) {
      return errorResponse("INVALID_REQUEST", 400, "Invalid request", {
        details: parsed.error.flatten(),
      });
    }
    const { scanId } = parsed.data;

    await enforceRateLimit(user.id, "delete_scan");

    const admin = getServiceClient();
    const { data: scan, error: findErr } = await admin
      .from("scans")
      .select("id, user_id, storage_path, extra_paths")
      .eq("id", scanId)
      .maybeSingle();
    if (findErr) throw findErr;
    if (!scan || scan.user_id !== user.id) {
      return errorResponse("SCAN_NOT_FOUND", 404, "Scan not found or not owned by user");
    }

    const paths: string[] = [];
    for (const path of [scan.storage_path, ...(scan.extra_paths ?? [])]) {
      const image = scanImageDeletion(path, user.id);
      if (image.action === "refuse") {
        console.error("delete-scan refused an image path outside the caller's folder");
      } else if (image.action === "delete") {
        paths.push(image.path);
      }
    }
    if (paths.length > 0) {
      try {
        await removeObjects(admin, paths);
      } catch (err) {
        console.error("delete-scan storage", describeError(err));
        return errorResponse("STORAGE_DELETE_FAILED", 500, "Could not delete the scan image");
      }
    }

    const { data: ok, error } = await admin.rpc("delete_scan_cascade", {
      p_scan_id: scanId,
      p_user_id: user.id,
    });
    if (error) throw error;
    if (!ok) {
      return errorResponse("SCAN_NOT_FOUND", 404, "Scan not found or not owned by user");
    }

    return jsonResponse({ success: true, scanId });
  } catch (err) {
    const known = knownErrorResponse(err);
    if (known) return known;
    console.error("delete-scan error", describeError(err));
    return internalErrorResponse();
  }
});
