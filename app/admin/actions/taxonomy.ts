"use server";

import { authorizeAdmin } from "@/lib/auth";
import { revalidateCatalog } from "@/lib/admin/revalidate";
import { failure } from "@/lib/services/errors";
import { getImageFiles, removeImages, uploadImage, validateImage } from "@/lib/services/storage";
import { brandSchema, categorySchema } from "@/lib/validations/schemas";
import { fieldErrors, formToObject } from "@/lib/validations/helpers";
import { slugify } from "@/lib/utils/format";
import type { ActionResult } from "@/types";

function storagePathFromUrl(url: string | null | undefined) {
  const marker = "/storage/v1/object/public/media/";
  if (!url) return null;
  const i = url.indexOf(marker);
  return i === -1 ? null : decodeURIComponent(url.slice(i + marker.length));
}

export async function saveCategory(id: string | null, _prev: ActionResult | null, formData: FormData): Promise<ActionResult> {
  try {
    const { supabase } = await authorizeAdmin();
    const parsed = categorySchema.safeParse(formToObject(formData));
    if (!parsed.success) return { ok: false, error: "Revise os campos destacados.", fieldErrors: fieldErrors(parsed.error) };
    const data = parsed.data;
    const payload = { ...data, slug: data.slug ?? slugify(data.name), sort_order: data.sort_order ?? 0 };

    const [file] = getImageFiles(formData, "image");
    if (file) {
      const err = validateImage(file);
      if (err) return { ok: false, error: err, fieldErrors: { image: [err] } };
    }

    let previousImage: string | null = null;
    let categoryId = id;
    if (id) {
      const { data: current } = await supabase.from("categories").select("image_url").eq("id", id).maybeSingle();
      previousImage = current?.image_url ?? null;
      const { error } = await supabase.from("categories").update(payload).eq("id", id);
      if (error) return failure(error);
    } else {
      const { data: created, error } = await supabase.from("categories").insert(payload).select("id").single();
      if (error) return failure(error);
      categoryId = created.id;
    }

    const removeImage = formData.get("remove_image") === "on";
    if (file) {
      const uploaded = await uploadImage(supabase, `categories/${categoryId}`, file);
      const { error } = await supabase.from("categories").update({ image_url: uploaded.url }).eq("id", categoryId!);
      if (error) {
        await removeImages(supabase, [uploaded.path]);
        return failure(error);
      }
      await removeImages(supabase, [storagePathFromUrl(previousImage)]);
    } else if (removeImage && previousImage) {
      const { error } = await supabase.from("categories").update({ image_url: null }).eq("id", categoryId!);
      if (error) return failure(error);
      await removeImages(supabase, [storagePathFromUrl(previousImage)]);
    }

    revalidateCatalog();
    return { ok: true, message: id ? "Categoria atualizada." : "Categoria criada." };
  } catch (e) {
    return failure(e);
  }
}

export async function deleteCategory(id: string): Promise<ActionResult> {
  try {
    const { supabase } = await authorizeAdmin();
    const { data: current } = await supabase.from("categories").select("image_url").eq("id", id).maybeSingle();
    const { error } = await supabase.from("categories").delete().eq("id", id);
    if (error) return failure(error);
    await removeImages(supabase, [storagePathFromUrl(current?.image_url)]);
    revalidateCatalog();
    return { ok: true, message: "Categoria excluída. Os produtos foram mantidos." };
  } catch (e) {
    return failure(e);
  }
}

export async function saveBrand(id: string | null, _prev: ActionResult | null, formData: FormData): Promise<ActionResult> {
  try {
    const { supabase } = await authorizeAdmin();
    const parsed = brandSchema.safeParse(formToObject(formData));
    if (!parsed.success) return { ok: false, error: "Revise os campos destacados.", fieldErrors: fieldErrors(parsed.error) };
    const payload = { ...parsed.data, slug: parsed.data.slug ?? slugify(parsed.data.name) };
    const { error } = id
      ? await supabase.from("brands").update(payload).eq("id", id)
      : await supabase.from("brands").insert(payload);
    if (error) return failure(error);
    revalidateCatalog();
    return { ok: true, message: id ? "Marca atualizada." : "Marca criada." };
  } catch (e) {
    return failure(e);
  }
}

export async function deleteBrand(id: string): Promise<ActionResult> {
  try {
    const { supabase } = await authorizeAdmin();
    const { error } = await supabase.from("brands").delete().eq("id", id);
    if (error) return failure(error);
    revalidateCatalog();
    return { ok: true, message: "Marca excluída. Os produtos ficaram sem marca definida." };
  } catch (e) {
    return failure(e);
  }
}
