import type { SupabaseClient } from "npm:@supabase/supabase-js@2";

export const PLANT_IMAGES_BUCKET = "plant-images";
const PAGE = 100;

/** Lists every object path under `prefix` (recursing into sub-folders). */
async function listAll(admin: SupabaseClient, prefix: string): Promise<string[]> {
  const paths: string[] = [];
  for (let offset = 0;; offset += PAGE) {
    const { data, error } = await admin.storage
      .from(PLANT_IMAGES_BUCKET)
      .list(prefix, { limit: PAGE, offset });
    if (error) throw new Error(`storage list failed: ${error.message}`);
    for (const item of data ?? []) {
      const full = `${prefix}/${item.name}`;
      // Folders are returned without an id.
      if (item.id === null) paths.push(...await listAll(admin, full));
      else paths.push(full);
    }
    if (!data || data.length < PAGE) break;
  }
  return paths;
}

export async function removeObjects(admin: SupabaseClient, paths: string[]): Promise<void> {
  for (let i = 0; i < paths.length; i += PAGE) {
    const { error } = await admin.storage
      .from(PLANT_IMAGES_BUCKET)
      .remove(paths.slice(i, i + PAGE));
    if (error) throw new Error(`storage remove failed: ${error.message}`);
  }
}

/** Removes every plant image stored under `{userId}/`. */
export async function removeUserImages(admin: SupabaseClient, userId: string): Promise<number> {
  const paths = await listAll(admin, userId);
  await removeObjects(admin, paths);
  return paths.length;
}
