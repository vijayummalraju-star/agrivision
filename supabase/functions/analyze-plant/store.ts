import type { SupabaseClient } from "npm:@supabase/supabase-js@2.119.0";
import { describeError } from "../_shared/errors.ts";
import type { ScanRecord, ScanStore, StoredResult } from "./handler.ts";

const BUCKET = "plant-images";
const SCAN_COLUMNS = "id, user_id, storage_path, extra_paths, status, updated_at";

type ScanRow = {
  id: string;
  user_id: string;
  storage_path: string;
  extra_paths: string[] | null;
  status: ScanRecord["status"];
  updated_at: string;
};

function toRecord(row: ScanRow): ScanRecord {
  return {
    id: row.id,
    userId: row.user_id,
    storagePath: row.storage_path,
    extraPaths: row.extra_paths ?? [],
    status: row.status,
    updatedAt: row.updated_at,
  };
}

function check(error: { message: string } | null, op: string): void {
  if (error) throw new Error(`${op}: ${error.message}`);
}

/** `getAdmin` is called lazily so missing env surfaces as a handled 500, not a boot crash. */
export function createSupabaseScanStore(getAdmin: () => SupabaseClient): ScanStore {
  let client: SupabaseClient | null = null;
  const lazy = () => (client ??= getAdmin());
  const admin = {
    get storage() {
      return lazy().storage;
    },
    from: (table: string) => lazy().from(table),
  };

  return {
    async hasAiConsent(userId) {
      const { data, error } = await admin
        .from("profiles")
        .select("ai_consent_at")
        .eq("id", userId)
        .maybeSingle();
      check(error, "hasAiConsent");
      return typeof data?.ai_consent_at === "string" && data.ai_consent_at.length > 0;
    },

    async downloadImage(path) {
      const { data, error } = await admin.storage.from(BUCKET).download(path);
      if (error || !data) return null;
      return { bytes: new Uint8Array(await data.arrayBuffer()), type: data.type };
    },

    async findScan(id) {
      const { data, error } = await admin
        .from("scans")
        .select(SCAN_COLUMNS)
        .eq("id", id)
        .maybeSingle();
      check(error, "findScan");
      return data ? toRecord(data as ScanRow) : null;
    },

    async findActiveScanByPath(userId, path) {
      const { data, error } = await admin
        .from("scans")
        .select(SCAN_COLUMNS)
        .eq("user_id", userId)
        .eq("storage_path", path)
        .neq("status", "deleted")
        .maybeSingle();
      check(error, "findActiveScanByPath");
      return data ? toRecord(data as ScanRow) : null;
    },

    async plantBelongsToUser(plantId, userId) {
      const { data, error } = await admin
        .from("plants")
        .select("id")
        .eq("id", plantId)
        .eq("user_id", userId)
        .maybeSingle();
      check(error, "plantBelongsToUser");
      return Boolean(data);
    },

    async createScan(input) {
      const { data, error } = await admin
        .from("scans")
        .insert({
          user_id: input.userId,
          plant_id: input.plantId,
          storage_path: input.storagePath,
          extra_paths: input.extraPaths,
          mime_type: input.mimeType,
          crop_type: input.cropType ?? null,
          user_notes: input.userNotes ?? null,
          status: "processing",
        })
        .select(SCAN_COLUMNS)
        .single();
      if (error?.code === "23505") return null;
      check(error, "createScan");
      return toRecord(data as ScanRow);
    },

    async removeScan(id) {
      const { error } = await admin.from("scans").delete().eq("id", id);
      if (error) console.error("removeScan", describeError(error));
    },

    async markProcessing(id) {
      const { error } = await admin
        .from("scans")
        .update({ status: "processing", error_message: null })
        .eq("id", id)
        .neq("status", "deleted");
      check(error, "markProcessing");
    },

    async markFailed(id, errorCode) {
      const { error } = await admin
        .from("scans")
        .update({ status: "failed", error_message: errorCode })
        .eq("id", id)
        .neq("status", "deleted");
      if (error) console.error("markFailed", describeError(error));
    },

    async markCompleted(id, summary) {
      const { data, error } = await admin
        .from("scans")
        .update({
          status: "completed",
          error_message: null,
          ...(summary
            ? {
              plant_name: summary.plantName,
              assessment_status: summary.assessmentStatus,
              summary: summary.summary,
            }
            : {}),
        })
        .eq("id", id)
        .eq("status", "processing")
        .select("id");
      check(error, "markCompleted");
      return (data?.length ?? 0) > 0;
    },

    async getResult(scanId) {
      const { data, error } = await admin
        .from("scan_results")
        .select("payload, model_provider, model_name")
        .eq("scan_id", scanId)
        .maybeSingle();
      check(error, "getResult");
      if (!data) return null;
      return {
        analysis: data.payload,
        provider: data.model_provider,
        model: data.model_name,
      } as StoredResult;
    },

    async saveResult(scanId, result) {
      const { error } = await admin.from("scan_results").upsert({
        scan_id: scanId,
        schema_version: result.analysis.schemaVersion,
        payload: result.analysis,
        // Translations of an earlier result must not outlive it.
        translations: {},
        model_provider: result.provider,
        model_name: result.model,
      }, { onConflict: "scan_id" });
      check(error, "saveResult");
    },
  };
}
