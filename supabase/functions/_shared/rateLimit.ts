import { getServiceClient } from "./supabase.ts";
import { describeError, RateLimitError } from "./errors.ts";
import { usageAllowsRequest } from "./usageDecision.ts";

export { RateLimitError };

export type UsageAction =
  | "analyze_plant"
  | "agricultural_assistant"
  | "translate_scan"
  | "delete_scan"
  | "delete_account";

const DEFAULT_LIMITS: Record<UsageAction, number> = {
  analyze_plant: 30,
  agricultural_assistant: 60,
  translate_scan: 30,
  delete_scan: 100,
  delete_account: 3,
};

/** Actions that cost money at the AI provider: requests per UTC day. */
const DAILY_LIMITS: Partial<Record<UsageAction, { user: number; global: number }>> = {
  analyze_plant: { user: 60, global: 1000 },
  agricultural_assistant: { user: 120, global: 2000 },
  translate_scan: { user: 60, global: 1000 },
};

function limitFromEnv(name: string, fallback: number): number {
  const value = Number(Deno.env.get(name));
  return Number.isInteger(value) && value > 0 ? value : fallback;
}

function secondsUntilUtcMidnight(now = Date.now()): number {
  const day = 86_400_000;
  return Math.ceil((day - (now % day)) / 1000);
}

async function enforceDailyBudget(userId: string, action: UsageAction): Promise<void> {
  const defaults = DAILY_LIMITS[action];
  if (!defaults) return;
  const name = action.toUpperCase();
  const { data, error } = await getServiceClient().rpc("check_ai_daily_budget", {
    p_user_id: userId,
    p_action: action,
    p_user_limit: limitFromEnv(`DAILY_LIMIT_${name}`, defaults.user),
    p_global_limit: limitFromEnv(`GLOBAL_DAILY_LIMIT_${name}`, defaults.global),
  });
  if (error) {
    console.error("daily budget rpc error", describeError(error));
    throw new Error("Daily limit check failed");
  }
  if (data === "allowed") return;
  if (data === "user_limit" || data === "global_limit") {
    if (data === "global_limit") console.error(`project daily AI limit reached for ${action}`);
    throw new RateLimitError(
      `Daily limit reached for ${action}. Try again tomorrow.`,
      secondsUntilUtcMidnight(),
      "DAILY_LIMIT_REACHED",
    );
  }
  // Anything else cannot be trusted: refuse rather than spend.
  throw new Error("Daily limit check failed");
}

export async function enforceRateLimit(
  userId: string,
  action: UsageAction,
): Promise<void> {
  const envLimit = Number(Deno.env.get(`RATE_LIMIT_${action.toUpperCase()}`));
  const limit = Number.isFinite(envLimit) && envLimit > 0
    ? envLimit
    : DEFAULT_LIMITS[action];
  const windowMinutes = 60;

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

  await enforceDailyBudget(userId, action);
}
