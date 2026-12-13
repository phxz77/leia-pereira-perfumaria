"use server";

import { authorizeAdmin } from "@/lib/auth";
import { revalidateAdmin, revalidateCatalog } from "@/lib/admin/revalidate";
import { failure } from "@/lib/services/errors";
import { saleDetailsSchema, saleSchema, saleStatusSchema } from "@/lib/validations/schemas";
import { fieldErrors, formToObject } from "@/lib/validations/helpers";
import { SALE_STATUS_LABELS } from "@/lib/utils/format";
import type { ActionResult, SaleStatus } from "@/types";

const LOCAL_DATETIME = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(:\d{2})?$/;

/** "2026-12-13T14:30" (horário de Brasília) → ISO com fuso. */
function toTimestamp(value: string) {
  if (LOCAL_DATETIME.test(value)) return `${value.length === 16 ? `${value}:00` : value}-03:00`;
  if (/^\d{4}-\d{2}-\d{2}$/.test(value)) return `${value}T12:00:00-03:00`;
  return null;
}

export async function saveSale(saleId: string | null, input: unknown): Promise<ActionResult<{ id: string }>> {
  try {
    const { supabase } = await authorizeAdmin();
    const parsed = saleSchema.safeParse(input);
    if (!parsed.success) {
      const errors = fieldErrors(parsed.error);
      const first = Object.values(errors).flat()[0];
      return { ok: false, error: first ?? "Revise os dados da venda.", fieldErrors: errors };
    }
    const { items, ...sale } = parsed.data;
    const saleDate = toTimestamp(sale.sale_date);
    if (!saleDate) return { ok: false, error: "Data da venda inválida.", fieldErrors: { sale_date: ["Data inválida."] } };

    const { data, error } = await supabase.rpc("admin_save_sale", {
      p_sale: { ...sale, id: saleId, sale_date: saleDate },
      p_items: items,
    });
    if (error) return failure(error);

    const stockChanged = sale.status === "confirmada" || sale.status === "concluida";
    if (stockChanged) revalidateCatalog();
    else revalidateAdmin();
    return {
      ok: true,
      message: saleId ? "Venda atualizada." : stockChanged ? "Venda registrada e estoque atualizado." : "Venda registrada.",
      data: { id: data as string },
    };
  } catch (e) {
    return failure(e);
  }
}

export async function setSaleStatus(input: { sale_id: string; status: SaleStatus; restock?: boolean; reason?: string | null }): Promise<ActionResult> {
  try {
    const { supabase } = await authorizeAdmin();
    const parsed = saleStatusSchema.safeParse(input);
    if (!parsed.success) return { ok: false, error: "Status inválido." };
    const { sale_id, status, restock, reason } = parsed.data;

    const { data: before } = await supabase.from("sales").select("stock_applied").eq("id", sale_id).maybeSingle();
    const { error } = await supabase.rpc("admin_set_sale_status", {
      p_sale_id: sale_id,
      p_status: status,
      p_restock: restock,
      p_reason: reason,
    });
    if (error) return failure(error);

    revalidateCatalog();
    const wasApplied = Boolean(before?.stock_applied);
    let message = `Status alterado para “${SALE_STATUS_LABELS[status]}”.`;
    if ((status === "confirmada" || status === "concluida") && !wasApplied) message += " Baixa de estoque aplicada.";
    if (status === "cancelada" && wasApplied) message += restock ? " Produtos devolvidos ao estoque." : " Estoque mantido (sem devolução).";
    return { ok: true, message };
  } catch (e) {
    return failure(e);
  }
}

export async function updateSaleDetails(_prev: ActionResult | null, formData: FormData): Promise<ActionResult> {
  try {
    const { supabase } = await authorizeAdmin();
    const parsed = saleDetailsSchema.safeParse(formToObject(formData));
    if (!parsed.success) return { ok: false, error: "Revise os campos.", fieldErrors: fieldErrors(parsed.error) };
    const saleDate = toTimestamp(parsed.data.sale_date);
    if (!saleDate) return { ok: false, error: "Data inválida.", fieldErrors: { sale_date: ["Data inválida."] } };

    const { error } = await supabase.rpc("admin_update_sale_details", {
      p_sale_id: parsed.data.sale_id,
      p_payment_method: parsed.data.payment_method,
      p_notes: parsed.data.notes,
      p_sale_date: saleDate,
    });
    if (error) return failure(error);
    revalidateAdmin();
    return { ok: true, message: "Dados da venda atualizados." };
  } catch (e) {
    return failure(e);
  }
}
