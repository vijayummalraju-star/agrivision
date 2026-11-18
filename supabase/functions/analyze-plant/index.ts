import { requireUser } from "../_shared/auth.ts";
import { getServiceClient } from "../_shared/supabase.ts";
import { enforceRateLimit } from "../_shared/rateLimit.ts";
import { analyzePlantImage } from "../_shared/aiProvider.ts";
import { createAnalyzePlantHandler } from "./handler.ts";
import { createSupabaseScanStore } from "./store.ts";

Deno.serve(
  createAnalyzePlantHandler({
    authenticate: async (req) => (await requireUser(req)).user,
    enforceRateLimit: (userId) => enforceRateLimit(userId, "analyze_plant"),
    store: createSupabaseScanStore(getServiceClient),
    analyze: analyzePlantImage,
  }),
);
