import type { ActionResult } from "@/types";
import { UnauthorizedError } from "@/lib/auth";

interface DbError {
  code?: string;
  message?: string;
  details?: string | null;
}

/** Traduz erros do PostgREST/Postgres em mensagens amigáveis em português. */
export function mapDbError(error: DbError | null | undefined, fallback = "Não foi possível concluir a operação."): string {
  if (!error) return fallback;
  const msg = error.message ?? "";
  switch (error.code) {
    case "P0001":
    case "P0002":
    case "22023":
      return msg;
    case "42501":
      return msg.startsWith("Acesso negado") ? msg : "Você não tem permissão para esta operação.";
    case "23505":
      if (msg.includes("slug")) return "Já existe um registro com este endereço (slug). Altere o nome ou o slug.";
      if (msg.includes("name_lower")) return "Já existe um registro com este nome.";
      if (msg.includes("phone")) return "Já existe um cliente com este telefone.";
      if (msg.includes("sku")) return "Já existe um produto com este SKU.";
      return "Registro duplicado.";
    case "23503":
      return "Este registro está vinculado a outros dados e não pode ser removido.";
    case "23514":
      if (msg.includes("promo")) return "O preço promocional deve ser menor que o preço normal.";
      return "Alguns dados estão fora do formato permitido.";
    case "PGRST301":
    case "PGRST303":
      return "Sessão expirada. Faça login novamente.";
    default:
      console.error("[db]", error.code, msg, error.details);
      return fallback;
  }
}

/** Erro cuja mensagem pode ser exibida diretamente ao usuário. */
export class UserError extends Error {}

export function failure(error: unknown, fallback?: string): ActionResult<never> {
  if (error instanceof UnauthorizedError || error instanceof UserError) return { ok: false, error: error.message };
  if (error && typeof error === "object" && "code" in error) {
    return { ok: false, error: mapDbError(error as DbError, fallback) };
  }
  console.error(error);
  return { ok: false, error: fallback ?? "Erro inesperado. Tente novamente." };
}
