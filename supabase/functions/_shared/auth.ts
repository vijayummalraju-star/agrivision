import type { SupabaseClient, User } from "npm:@supabase/supabase-js@2.119.0";
import { getAnonClient } from "./supabase.ts";
import { AuthError } from "./errors.ts";
import { isPathOwnedByUser } from "./paths.ts";

export { AuthError };

export async function requireUser(req: Request): Promise<{
  user: User;
  authHeader: string;
  client: SupabaseClient;
}> {
  const authHeader = req.headers.get("Authorization");
  if (!authHeader?.startsWith("Bearer ")) {
    throw new AuthError("Missing or invalid Authorization header", 401);
  }

  const client = getAnonClient(authHeader);
  const { data, error } = await client.auth.getUser();
  if (error || !data.user) {
    throw new AuthError("Invalid or expired JWT", 401);
  }

  return { user: data.user, authHeader, client };
}

export function assertPathOwnedByUser(
  storagePath: string,
  userId: string,
): void {
  if (!isPathOwnedByUser(storagePath, userId)) {
    throw new AuthError("Storage path does not belong to user", 403);
  }
}
