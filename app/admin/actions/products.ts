"use server";

import { redirect } from "next/navigation";
import { authorizeAdmin } from "@/lib/auth";
import { revalidateCatalog } from "@/lib/admin/revalidate";
import { failure } from "@/lib/services/errors";
import { getImageFiles, removeImages, uploadImage, validateImage } from "@/lib/services/storage";
import { productSchema } from "@/lib/validations/schemas";
import { fieldErrors, formToObject } from "@/lib/validations/helpers";
import { slugify } from "@/lib/utils/format";
import type { ActionResult } from "@/types";

export async function saveProduct(productId: string | null, _prev: ActionResult<{ id: string }> | null, formData: FormData): Promise<ActionResult<{ id: string }>> {
  let savedId: string;
  try {
    const { supabase } = await authorizeAdmin();
    const parsed = productSchema.safeParse(formToObject(formData));
    if (!parsed.success) return { ok: false, error: "Revise os campos destacados.", fieldErrors: fieldErrors(parsed.error) };

    const files = getImageFiles(formData, "images");
    for (const f of files) {
      const err = validateImage(f);
      if (err) return { ok: false, error: err, fieldErrors: { images: [err] } };
    }

    const { category_ids, ...data } = parsed.data;
    const payload = { ...data, slug: data.slug ?? slugify(data.name) };
    if (!payload.slug) return { ok: false, error: "Não foi possível gerar o endereço do produto.", fieldErrors: { slug: ["Informe um slug."] } };

    if (productId) {
      const { error } = await supabase.from("products").update(payload).eq("id", productId);
      if (error) return failure(error);
      savedId = productId;
    } else {
      const { data: created, error } = await supabase.from("products").insert(payload).select("id").single();
      if (error) return failure(error);
      savedId = created.id;
    }

    // Sincroniza categorias
    const { data: current } = await supabase.from("product_categories").select("category_id").eq("product_id", savedId);
    const currentIds = new Set((current ?? []).map((c) => c.category_id as string));
    const wanted = new Set(category_ids);
    const toRemove = [...currentIds].filter((id) => !wanted.has(id));
    const toAdd = [...wanted].filter((id) => !currentIds.has(id));
    if (toRemove.length) {
      const { error } = await supabase.from("product_categories").delete().eq("product_id", savedId).in("category_id", toRemove);
      if (error) return failure(error);
    }
    if (toAdd.length) {
      const { error } = await supabase.from("product_categories").insert(toAdd.map((category_id) => ({ product_id: savedId, category_id })));
      if (error) return failure(error);
    }

    // Novas fotos
    if (files.length) {
      const { count } = await supabase.from("product_images").select("id", { count: "exact", head: true }).eq("product_id", savedId);
      let order = count ?? 0;
      for (const file of files) {
        const uploaded = await uploadImage(supabase, `products/${savedId}`, file);
        const { error } = await supabase.from("product_images").insert({
          product_id: savedId,
          url: uploaded.url,
          storage_path: uploaded.path,
          alt_text: payload.name,
          sort_order: order++,
        });
        if (error) {
          await removeImages(supabase, [uploaded.path]);
          return failure(error);
        }
      }
    }

    revalidateCatalog();
  } catch (e) {
    return failure(e);
  }

  if (!productId) redirect(`/admin/produtos/${savedId}?criado=1`);
  return { ok: true, message: "Produto atualizado com sucesso.", data: { id: savedId } };
}

export async function setProductActive(productId: string, isActive: boolean): Promise<ActionResult> {
  try {
    const { supabase } = await authorizeAdmin();
    const { error } = await supabase.from("products").update({ is_active: isActive }).eq("id", productId);
    if (error) return failure(error);
    revalidateCatalog();
    return { ok: true, message: isActive ? "Produto ativado e visível no site." : "Produto desativado e oculto do site." };
  } catch (e) {
    return failure(e);
  }
}

export async function deleteProduct(productId: string): Promise<ActionResult> {
  try {
    const { supabase } = await authorizeAdmin();
    const { data: images } = await supabase.from("product_images").select("storage_path").eq("product_id", productId);
    const { error } = await supabase.from("products").delete().eq("id", productId);
    if (error) return failure(error);
    await removeImages(supabase, (images ?? []).map((i) => i.storage_path as string | null));
    revalidateCatalog();
    return { ok: true, message: "Produto excluído. O histórico de vendas e estoque foi preservado." };
  } catch (e) {
    return failure(e);
  }
}

export async function deleteProductImage(imageId: string): Promise<ActionResult> {
  try {
    const { supabase } = await authorizeAdmin();
    const { data: image, error: findError } = await supabase.from("product_images").select("id, storage_path").eq("id", imageId).single();
    if (findError) return failure(findError);
    const { error } = await supabase.from("product_images").delete().eq("id", imageId);
    if (error) return failure(error);
    await removeImages(supabase, [image.storage_path as string | null]);
    revalidateCatalog();
    return { ok: true, message: "Foto removida." };
  } catch (e) {
    return failure(e);
  }
}

export async function setCoverImage(productId: string, imageId: string): Promise<ActionResult> {
  try {
    const { supabase } = await authorizeAdmin();
    const { data: images, error } = await supabase
      .from("product_images")
      .select("id")
      .eq("product_id", productId)
      .order("sort_order")
      .order("created_at");
    if (error) return failure(error);
    const ordered = [imageId, ...(images ?? []).map((i) => i.id as string).filter((id) => id !== imageId)];
    for (const [index, id] of ordered.entries()) {
      const { error: upd } = await supabase.from("product_images").update({ sort_order: index }).eq("id", id);
      if (upd) return failure(upd);
    }
    revalidateCatalog();
    return { ok: true, message: "Foto de capa atualizada." };
  } catch (e) {
    return failure(e);
  }
}
