import { handleCors, jsonResponse } from "../_shared/cors.ts";
import { requireUser } from "../_shared/auth.ts";
import { getServiceClient } from "../_shared/supabase.ts";
import { enforceRateLimit } from "../_shared/rateLimit.ts";
import { deleteAccountRequestSchema } from "../_shared/schemas.ts";
import {
  describeError,
  errorResponse,
  internalErrorResponse,
  knownErrorResponse,
  methodNotAllowed,
  readJsonBody,
} from "../_shared/errors.ts";
import { removeUserAvatars, removeUserImages } from "../_shared/storageCleanup.ts";

Deno.serve(async (req) => {
  const cors = handleCors(req);
  if (cors) return cors;
  if (req.method !== "POST") return methodNotAllowed();

  try {
    const { user, authHeader } = await requireUser(req);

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
      await removeUserAvatars(admin, user.id);
    } catch (err) {
      console.error("delete-account storage", describeError(err));
      return errorResponse("STORAGE_DELETE_FAILED", 500, "Could not delete stored images");
    }

    const { error: rpcErr } = await admin.rpc("delete_user_account", {
      p_user_id: user.id,
    });
    if (rpcErr) throw rpcErr;

    // Revoke refresh tokens on every device. Already-issued access tokens stay
    // valid until they expire; the profile row is removed with the auth user,
    // so those tokens can no longer read or create data.
    try {
      const jwt = authHeader.slice("Bearer ".length).trim();
      if (jwt) {
        const { error: signOutErr } = await admin.auth.admin.signOut(jwt, "global");
        if (signOutErr) console.error("delete-account signOut", describeError(signOutErr));
      }
    } catch (err) {
      console.error("delete-account signOut", describeError(err));
    }

    // Cascades to public.profiles.
    const { error: authErr } = await admin.auth.admin.deleteUser(user.id);
    if (authErr) throw authErr;

    return jsonResponse({ success: true });
  } catch (err) {
    const known = knownErrorResponse(err);
    if (known) return known;
    console.error("delete-account error", describeError(err));
    return internalErrorResponse();
  }
});
