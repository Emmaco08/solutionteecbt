"use server";
import { revalidatePath, updateTag } from "next/cache";
import { requireStaff } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { friendlyError, type ActionResult } from "@/lib/result";
import { mergePartnerCms, type PartnerCms } from "@/lib/partner-cms";

/**
 * Saves admin → Partner Hub CMS (partnerhub.solutiontee.com).
 * Sanitizes and clamps every field with mergePartnerCms before storing in app_settings.partner_cms,
 * then immediately invalidates the partner-hub cache tag so partnerhub.solutiontee.com updates live.
 */
export async function savePartnerCms(input: PartnerCms): Promise<ActionResult> {
  await requireStaff(["super_admin", "admin"]);
  const value = mergePartnerCms(input);
  const supabase = await createClient();
  const { error } = await supabase
    .from("app_settings")
    .upsert({ key: "partner_cms", value: value as never, is_public: true }, { onConflict: "key" });
  if (error) return { ok: false, error: friendlyError(error) };

  updateTag("partner-hub");
  revalidatePath("/partner");
  revalidatePath("/admin/partners/cms");
  revalidatePath("/admin/partners");
  return { ok: true, message: "Saved! partnerhub.solutiontee.com shows your changes now." };
}
