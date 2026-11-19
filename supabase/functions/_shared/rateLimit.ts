import { getServiceClient } from "./supabase.ts";
import { describeError, RateLimitError } from "./errors.ts";
import { usageAllowsRequest } from "./usageDecision.ts";

export { RateLimitError };

export type UsageAction =
  | "analyze_plant"
  | "agricultural_assistant"
  | "delete_scan"
  | "delete_account";

const DEFAULT_LIMITS: Record<UsageAction, number> = {
  analyze_plant: 30,
  agricultural_assistant: 60,
  delete_scan: 100,
  delete_account: 5,
};

export async function enforceRateLimit(
  userId: string,
  action: UsageAction,
  options?: { limit?: number; windowMinutes?: number },
): Promise<void> {
  const envLimit = Number(Deno.env.get(`RATE_LIMIT_${action.toUpperCase()}`));
  const limit = options?.limit ??
    (Number.isFinite(envLimit) && envLimit > 0
      ? envLimit
      : DEFAULT_LIMITS[action]);
  const windowMinutes = options?.windowMinutes ?? 60;

  const admin = getServiceClient();
  const { data, error } = await admin.rpc("check_and_increment_usage", {
    p_user_id: userId,
    p_action: action,
    p_limit: limit,
    p_window_minutes: windowMinutes,
  });

  if (error) {
    console.error("rate limit rpc error", describeError(error));
    throw new Error("Rate limit check failed");
  }

  const allowed = usageAllowsRequest(data);
  if (allowed === null) {
    console.error("rate limit rpc returned an unusable result");
    throw new Error("Rate limit check failed");
  }
  if (!allowed) {
    throw new RateLimitError(
      `Rate limit exceeded for ${action}. Try again later.`,
      windowMinutes * 60,
    );
  }
}
