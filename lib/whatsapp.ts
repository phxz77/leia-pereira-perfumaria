import { formatPlainMoney } from "@/lib/utils/format";

/** Número no formato internacional, só dígitos (ex.: 5511999998888). */
export function normalizeWhatsAppNumber(value: string | null | undefined) {
  const digits = (value ?? "").replace(/\D/g, "");
  if (!digits) return null;
  const full = digits.length === 10 || digits.length === 11 ? `55${digits}` : digits;
  return /^[0-9]{12,13}$/.test(full) ? full : null;
}

export function buildWhatsAppLink(number: string | null | undefined, message?: string | null) {
  const n = normalizeWhatsAppNumber(number);
  if (!n) return null;
  const text = message?.trim();
  return text ? `https://wa.me/${n}?text=${encodeURIComponent(text)}` : `https://wa.me/${n}`;
}

export function productWhatsAppMessage(name: string, price: number) {
  return `Olá! Estou interessado no perfume ${name}, anunciado por R$ ${formatPlainMoney(price)}. Gostaria de saber mais informações sobre disponibilidade e entrega.`;
}
