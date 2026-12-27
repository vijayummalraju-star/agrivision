import type { SupabaseClient } from "npm:@supabase/supabase-js@2.119.0";
import { isPathOwnedByUser, isSafeStorageSegment, isStorageUserId } from "./paths.ts";

export const PLANT_IMAGES_BUCKET = "plant-images";
export const AVATARS_BUCKET = "avatars";
const PAGE = 100;

/** Lists every object path under `prefix` (recursing into sub-folders). */
async function listAll(admin: SupabaseClient, bucket: string, prefix: string): Promise<string[]> {
  const paths: string[] = [];
  for (let offset = 0;; offset += PAGE) {
    const { data, error } = await admin.storage
      .from(bucket)
      .list(prefix, { limit: PAGE, offset });
    if (error) throw new Error(`storage list failed: ${error.message}`);
    for (const item of data ?? []) {
      // Never follow `.`, `..`, or a name that could escape the user's folder.
      if (!isSafeStorageSegment(item.name)) continue;
      const full = `${prefix}/${item.name}`;
      // Folders are returned without an id.
      if (item.id === null) paths.push(...await listAll(admin, bucket, full));
      else paths.push(full);
    }
    if (!data || data.length < PAGE) break;
  }
  return paths;
}

export async function removeObjects(
  admin: SupabaseClient,
  paths: string[],
  bucket: string = PLANT_IMAGES_BUCKET,
): Promise<void> {
  for (let i = 0; i < paths.length; i += PAGE) {
    const { error } = await admin.storage
      .from(bucket)
      .remove(paths.slice(i, i + PAGE));
    if (error) throw new Error(`storage remove failed: ${error.message}`);
  }
}

async function removeUserObjects(
  admin: SupabaseClient,
  bucket: string,
  userId: string,
): Promise<number> {
  if (!isStorageUserId(userId)) {
    throw new Error("refusing to list storage without a user id");
  }
  const paths = (await listAll(admin, bucket, userId)).filter((path) => isPathOwnedByUser(path, userId));
  await removeObjects(admin, paths, bucket);
  return paths.length;
}

/** Removes every plant image stored under `{userId}/`. */
export async function removeUserImages(admin: SupabaseClient, userId: string): Promise<number> {
  return removeUserObjects(admin, PLANT_IMAGES_BUCKET, userId);
}

/** Removes every profile photo stored under `{userId}/`. */
export async function removeUserAvatars(admin: SupabaseClient, userId: string): Promise<number> {
  return removeUserObjects(admin, AVATARS_BUCKET, userId);
}
