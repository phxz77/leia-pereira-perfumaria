import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import { UserError } from "@/lib/services/errors";

export const MEDIA_BUCKET = "media";
const ALLOWED = new Map([
  ["image/jpeg", "jpg"],
  ["image/png", "png"],
  ["image/webp", "webp"],
  ["image/avif", "avif"],
]);
export const MAX_IMAGE_BYTES = 5 * 1024 * 1024;

export function getImageFiles(formData: FormData, field: string) {
  return formData.getAll(field).filter((f): f is File => f instanceof File && f.size > 0);
}

export function validateImage(file: File): string | null {
  if (!ALLOWED.has(file.type)) return `"${file.name}": formato não suportado. Use JPG, PNG, WEBP ou AVIF.`;
  if (file.size > MAX_IMAGE_BYTES) return `"${file.name}": a imagem deve ter no máximo 5 MB.`;
  return null;
}

/** Envia a imagem ao bucket público (RLS garante que só admins gravam). */
export async function uploadImage(supabase: SupabaseClient, folder: string, file: File) {
  const ext = ALLOWED.get(file.type) ?? "jpg";
  const path = `${folder}/${crypto.randomUUID()}.${ext}`;
  const { error } = await supabase.storage.from(MEDIA_BUCKET).upload(path, file, {
    contentType: file.type,
    cacheControl: "31536000",
    upsert: false,
  });
  if (error) throw new UserError(`Falha ao enviar "${file.name}": ${error.message}`);
  const { data } = supabase.storage.from(MEDIA_BUCKET).getPublicUrl(path);
  return { path, url: data.publicUrl };
}

export async function removeImages(supabase: SupabaseClient, paths: (string | null | undefined)[]) {
  const valid = paths.filter((p): p is string => !!p);
  if (!valid.length) return;
  const { error } = await supabase.storage.from(MEDIA_BUCKET).remove(valid);
  if (error) console.error("[storage] remove", error.message);
}
