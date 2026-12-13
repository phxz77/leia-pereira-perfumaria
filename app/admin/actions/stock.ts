"use server";

import { authorizeAdmin } from "@/lib/auth";
import { revalidateCatalog } from "@/lib/admin/revalidate";
import { failure } from "@/lib/services/errors";
import { minQuantitySchema, stockMovementSchema } from "@/lib/validations/schemas";
import { fieldErrors, formToObject } from "@/lib/validations/helpers";
import { MOVEMENT_LABELS } from "@/lib/utils/format";
import type { ActionResult } from "@/types";

export async function registerStockMovement(_prev: ActionResult<{ quantity: number }> | null, formData: FormData): Promise<ActionResult<{ quantity: number }>> {
  try {
    const { supabase } = await authorizeAdmin();
    const parsed = stockMovementSchema.safeParse(formToObject(formData));
    if (!parsed.success) return { ok: false, error: "Revise os campos destacados.", fieldErrors: fieldErrors(parsed.error) };
    const { product_id, type, quantity, note } = parsed.data;

    const { data, error } = await supabase.rpc("admin_register_stock_movement", {
      p_product_id: product_id,
      p_type: type,
      p_quantity: quantity,
      p_note: note,
    });
    if (error) return failure(error);

    // A disponibilidade exibida no site depende do saldo.
    revalidateCatalog();
    const after = (data as { quantity: number }).quantity;
    return { ok: true, message: `Movimentação registrada (${MOVEMENT_LABELS[type]}). Saldo atual: ${after}.`, data: { quantity: after } };
  } catch (e) {
    return failure(e);
  }
}

export async function setMinQuantity(_prev: ActionResult | null, formData: FormData): Promise<ActionResult> {
  try {
    const { supabase } = await authorizeAdmin();
    const parsed = minQuantitySchema.safeParse(formToObject(formData));
    if (!parsed.success) return { ok: false, error: "Informe uma quantidade mínima válida (0 ou mais).", fieldErrors: fieldErrors(parsed.error) };
    const { error } = await supabase.rpc("admin_set_min_quantity", {
      p_product_id: parsed.data.product_id,
      p_min_quantity: parsed.data.min_quantity,
    });
    if (error) return failure(error);
    revalidateCatalog();
    return { ok: true, message: "Estoque mínimo atualizado." };
  } catch (e) {
    return failure(e);
  }
}
