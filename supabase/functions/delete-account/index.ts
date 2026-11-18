import { handleCors, jsonResponse } from "../_shared/cors.ts";
import { requireUser } from "../_shared/auth.ts";
import { getServiceClient } from "../_shared/supabase.ts";
import { enforceRateLimit } from "../_shared/rateLimit.ts";
import { deleteAccountRequestSchema } from "../_shared/schemas.ts";
import {
  errorResponse,
  internalErrorResponse,
  knownErrorResponse,
  methodNotAllowed,
  readJsonBody,
} from "../_shared/errors.ts";
import { removeUserImages } from "../_shared/storageCleanup.ts";

Deno.serve(async (req) => {
  const cors = handleCors(req);
  if (cors) return cors;
  if (req.method !== "POST") return methodNotAllowed();

  try {
    const { user } = await requireUser(req);

    const body = await readJsonBody(req);
    if (!body.ok) return body.response;
    const parsed = deleteAccountRequestSchema.safeParse(body.value);
    if (!parsed.success) {
      return errorResponse("INVALID_REQUEST", 400, "Invalid request", {
        details: parsed.error.flatten(),
      });
    }

    await enforceRateLimit(user.id, "delete_account", { limit: 3, windowMinutes: 60 });

    const admin = getServiceClient();

    // Images first: if this fails nothing else is touched and the user can retry.
    try {
      await removeUserImages(admin, user.id);
    } catch (err) {
      console.error("delete-account storage", (err as Error).message);
      return errorResponse("STORAGE_DELETE_FAILED", 500, "Could not delete stored images");
    }

    const { error: rpcErr } = await admin.rpc("delete_user_account", {
      p_user_id: user.id,
    });
    if (rpcErr) throw rpcErr;

    // Cascades to public.profiles.
    const { error: authErr } = await admin.auth.admin.deleteUser(user.id);
    if (authErr) throw authErr;

    return jsonResponse({ success: true });
  } catch (err) {
    const known = knownErrorResponse(err);
    if (known) return known;
    console.error("delete-account error", err);
    return internalErrorResponse();
  }
});
