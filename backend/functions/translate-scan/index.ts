import { requireUser } from "../_shared/auth.ts";
import { translateResultText } from "../_shared/aiProvider.ts";
import { enforceRateLimit } from "../_shared/rateLimit.ts";
import { getServiceClient } from "../_shared/supabase.ts";
import { createTranslateScanHandler } from "./handler.ts";

Deno.serve(
  createTranslateScanHandler({
    authenticate: async (req) => (await requireUser(req)).user,
    enforceRateLimit: (userId) => enforceRateLimit(userId, "translate_scan"),

    async hasAiConsent(userId) {
      const { data, error } = await getServiceClient()
        .from("profiles")
        .select("ai_consent_at")
        .eq("id", userId)
        .maybeSingle();
      if (error) throw error;
      return typeof data?.ai_consent_at === "string";
    },

    async loadResult(scanId, userId) {
      const admin = getServiceClient();
      const { data: scan, error: scanError } = await admin
        .from("scans")
        .select("id")
        .eq("id", scanId)
        .eq("user_id", userId)
        .eq("status", "completed")
        .maybeSingle();
      if (scanError) throw scanError;
      if (!scan) return null;

      const { data, error } = await admin
        .from("scan_results")
        .select("payload, translations")
        .eq("scan_id", scanId)
        .maybeSingle();
      if (error) throw error;
      return data ? { payload: data.payload, translations: data.translations ?? {} } : null;
    },

    async saveTranslation(scanId, translations, locale, analysis) {
      const { error } = await getServiceClient()
        .from("scan_results")
        .update({ translations: { ...translations, [locale]: analysis } })
        .eq("scan_id", scanId);
      if (error) throw error;
    },

    translate: translateResultText,
  }),
);
