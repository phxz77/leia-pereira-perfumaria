"use server";

import { authorizeAdmin } from "@/lib/auth";
import { revalidateSettings } from "@/lib/admin/revalidate";
import { DEFAULT_LOGO } from "@/lib/services/catalog";
import { failure } from "@/lib/services/errors";
import { getImageFiles, removeImages, uploadImage, validateImage } from "@/lib/services/storage";
import { settingsSchema } from "@/lib/validations/schemas";
import { fieldErrors, formToObject } from "@/lib/validations/helpers";
import type { ActionResult } from "@/types";

function storagePath(url: string | null | undefined) {
  const marker = "/storage/v1/object/public/media/";
  const i = url?.indexOf(marker) ?? -1;
  return url && i !== -1 ? decodeURIComponent(url.slice(i + marker.length)) : null;
}

export async function saveSettings(_prev: ActionResult | null, formData: FormData): Promise<ActionResult> {
  try {
    const { supabase, profile } = await authorizeAdmin();
    const parsed = settingsSchema.safeParse(formToObject(formData));
    if (!parsed.success) return { ok: false, error: "Revise os campos destacados.", fieldErrors: fieldErrors(parsed.error) };

    const [logo] = getImageFiles(formData, "logo");
    if (logo) {
      const err = validateImage(logo);
      if (err) return { ok: false, error: err, fieldErrors: { logo: [err] } };
    }

    const { data: current } = await supabase.from("store_settings").select("logo_url").eq("id", 1).maybeSingle();
    let logoUrl: string | null | undefined;
    let uploadedPath: string | null = null;
    if (logo) {
      const uploaded = await uploadImage(supabase, "settings", logo);
      logoUrl = uploaded.url;
      uploadedPath = uploaded.path;
    } else if (formData.get("reset_logo") === "on") {
      logoUrl = DEFAULT_LOGO;
    }

    const { error } = await supabase
      .from("store_settings")
      .update({ ...parsed.data, ...(logoUrl !== undefined ? { logo_url: logoUrl } : {}), updated_by: profile.id })
      .eq("id", 1);
    if (error) {
      await removeImages(supabase, [uploadedPath]);
      return failure(error);
    }
    if (logoUrl !== undefined) await removeImages(supabase, [storagePath(current?.logo_url)]);

    revalidateSettings();
    return { ok: true, message: "Configurações salvas. O site já reflete as alterações." };
  } catch (e) {
    return failure(e);
  }
}
