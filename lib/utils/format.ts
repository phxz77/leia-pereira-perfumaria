import type {
  Availability,
  Concentration,
  Gender,
  MovementType,
  Origin,
  PaymentMethod,
  SaleStatus,
  StockStatus,
} from "@/types";

export const TIME_ZONE = "America/Sao_Paulo";

const currency = new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" });
const number = new Intl.NumberFormat("pt-BR");

export function formatCurrency(value: number | string | null | undefined) {
  return currency.format(Number(value ?? 0));
}

/** Valor sem símbolo, ex.: 1.234,50 — usado na mensagem do WhatsApp ("R$ ..."). */
export function formatPlainMoney(value: number | string) {
  return new Intl.NumberFormat("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(Number(value));
}

export function formatNumber(value: number | string | null | undefined) {
  return number.format(Number(value ?? 0));
}

export function formatDate(value: string | Date | null | undefined, withTime = false) {
  if (!value) return "—";
  const date = typeof value === "string" ? new Date(value) : value;
  return new Intl.DateTimeFormat("pt-BR", {
    timeZone: TIME_ZONE,
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    ...(withTime ? { hour: "2-digit", minute: "2-digit" } : {}),
  }).format(date);
}

export function formatPhone(value: string | null | undefined) {
  if (!value) return "—";
  const d = value.replace(/\D/g, "");
  const local = d.length > 11 && d.startsWith("55") ? d.slice(2) : d;
  if (local.length === 11) return `(${local.slice(0, 2)}) ${local.slice(2, 7)}-${local.slice(7)}`;
  if (local.length === 10) return `(${local.slice(0, 2)}) ${local.slice(2, 6)}-${local.slice(6)}`;
  return value;
}

export function onlyDigits(value: string | null | undefined) {
  return (value ?? "").replace(/\D/g, "");
}

export function slugify(value: string) {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80);
}

export function orderNumber(n: number) {
  return `#${String(n).padStart(5, "0")}`;
}

export const GENDER_LABELS: Record<Gender, string> = {
  feminino: "Feminino",
  masculino: "Masculino",
  unissex: "Unissex",
};

export const ORIGIN_LABELS: Record<Origin, string> = {
  nacional: "Nacional",
  importado: "Importado",
  arabe: "Árabe",
};

export const CONCENTRATION_LABELS: Record<Concentration, string> = {
  parfum: "Parfum",
  extrait_de_parfum: "Extrait de Parfum",
  eau_de_parfum: "Eau de Parfum (EDP)",
  eau_de_toilette: "Eau de Toilette (EDT)",
  eau_de_cologne: "Eau de Cologne (EDC)",
  elixir: "Elixir",
  body_splash: "Body Splash",
  outro: "Outro",
};

export const AVAILABILITY_LABELS: Record<Availability, string> = {
  disponivel: "Disponível",
  ultimas_unidades: "Últimas unidades",
  indisponivel: "Indisponível no momento",
  consultar: "Consulte a disponibilidade",
};

export const SALE_STATUS_LABELS: Record<SaleStatus, string> = {
  em_atendimento: "Em atendimento",
  aguardando_pagamento: "Aguardando pagamento",
  confirmada: "Confirmada",
  concluida: "Concluída",
  cancelada: "Cancelada",
};

export const PAYMENT_LABELS: Record<PaymentMethod, string> = {
  pix: "Pix",
  dinheiro: "Dinheiro",
  cartao_credito: "Cartão de crédito",
  cartao_debito: "Cartão de débito",
  transferencia: "Transferência",
  outro: "Outro",
};

export const MOVEMENT_LABELS: Record<MovementType, string> = {
  entrada: "Entrada",
  saida: "Saída",
  ajuste: "Ajuste manual",
  perda: "Perda / avaria",
  venda: "Venda",
  estorno: "Estorno",
};

export const STOCK_STATUS_LABELS: Record<StockStatus, string> = {
  pendente: "Pendente",
  zerado: "Sem estoque",
  baixo: "Estoque baixo",
  ok: "Em estoque",
};
