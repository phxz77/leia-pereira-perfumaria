"use server";

import { redirect } from "next/navigation";
import { authorizeAdmin } from "@/lib/auth";
import { revalidateAdmin } from "@/lib/admin/revalidate";
import { failure } from "@/lib/services/errors";
import { customerSchema } from "@/lib/validations/schemas";
import { fieldErrors, formToObject } from "@/lib/validations/helpers";
import type { ActionResult } from "@/types";

export async function saveCustomer(id: string | null, _prev: ActionResult | null, formData: FormData): Promise<ActionResult> {
  let createdId: string | null = null;
  try {
    const { supabase, profile } = await authorizeAdmin();
    const parsed = customerSchema.safeParse(formToObject(formData));
    if (!parsed.success) return { ok: false, error: "Revise os campos destacados.", fieldErrors: fieldErrors(parsed.error) };

    if (id) {
      const { error } = await supabase.from("customers").update(parsed.data).eq("id", id);
      if (error) return failure(error);
      revalidateAdmin();
      return { ok: true, message: "Cliente atualizado." };
    }
    const { data, error } = await supabase.from("customers").insert({ ...parsed.data, created_by: profile.id }).select("id").single();
    if (error) return failure(error);
    createdId = data.id;
  } catch (e) {
    return failure(e);
  }
  redirect(`/admin/clientes/${createdId}`);
}

export async function deleteCustomer(id: string): Promise<ActionResult> {
  try {
    const { supabase } = await authorizeAdmin();
    const { error } = await supabase.from("customers").delete().eq("id", id);
    if (error) return failure(error);
    return { ok: true, message: "Cliente excluído. As vendas dele foram mantidas no histórico." };
  } catch (e) {
    return failure(e);
  }
}
