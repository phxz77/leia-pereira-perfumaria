import { z } from "zod";

/** Converte "1.234,56", "1234.56" ou "350" para número. */
export function parseMoney(value: unknown): number | null {
  if (value === null || value === undefined) return null;
  if (typeof value === "number") return Number.isFinite(value) ? value : null;
  const raw = String(value).trim().replace(/[R$\s]/g, "");
  if (!raw) return null;
  const normalized = raw.includes(",") ? raw.replace(/\./g, "").replace(",", ".") : raw;
  const n = Number(normalized);
  return Number.isFinite(n) ? Math.round(n * 100) / 100 : NaN;
}

const emptyToNull = (v: unknown) => (typeof v === "string" && v.trim() === "" ? null : v);

export const optionalText = (max: number) =>
  z.preprocess(
    (v) => (typeof v === "string" ? (v.trim() === "" ? null : v.trim()) : (v ?? null)),
    z.string().max(max, { error: `Máximo de ${max} caracteres.` }).nullable()
  );

export const requiredText = (min: number, max: number, label: string) =>
  z
    .string({ error: `Informe ${label}.` })
    .trim()
    .min(min, { error: `Informe ${label}.` })
    .max(max, { error: `Máximo de ${max} caracteres.` });

export const money = (label: string) =>
  z.preprocess(parseMoney, z.number({ error: `Informe ${label} válido.` }).positive({ error: `${label} deve ser maior que zero.` }).max(1_000_000));

export const optionalMoney = z.preprocess(
  (v) => (emptyToNull(v) === null ? null : parseMoney(v)),
  z.number({ error: "Valor inválido." }).min(0, { error: "Valor inválido." }).max(1_000_000).nullable()
);

export const optionalInt = (min: number, max: number) =>
  z.preprocess(
    (v) => (emptyToNull(v) === null ? null : Number(v)),
    z.number({ error: "Número inválido." }).int({ error: "Use um número inteiro." }).min(min).max(max).nullable()
  );

export const checkbox = z.preprocess((v) => v === "on" || v === "true" || v === true, z.boolean());

export const optionalUuid = z.preprocess(emptyToNull, z.uuid({ error: "Seleção inválida." }).nullable());

export const optionalEnum = <T extends readonly [string, ...string[]]>(values: T) =>
  z.preprocess(emptyToNull, z.enum(values, { error: "Opção inválida." }).nullable());

export const phoneDigits = z.preprocess(
  (v) => {
    const d = String(v ?? "").replace(/\D/g, "");
    return d === "" ? null : d;
  },
  z
    .string()
    .regex(/^[0-9]{10,13}$/, { error: "Telefone inválido. Informe DDD + número." })
    .nullable()
);

export const optionalEmail = z.preprocess(emptyToNull, z.email({ error: "E-mail inválido." }).max(160).nullable());

export const optionalUrl = z.preprocess(
  emptyToNull,
  z
    .url({ error: "URL inválida (use https://...)." , protocol: /^https?$/ })
    .max(300)
    .nullable()
);

export function fieldErrors(error: z.ZodError) {
  return z.flattenError(error).fieldErrors as Record<string, string[] | undefined>;
}

export function formToObject(formData: FormData) {
  const obj: Record<string, unknown> = {};
  for (const [key, value] of formData.entries()) {
    if (key.startsWith("$ACTION")) continue;
    if (key.endsWith("[]")) {
      const k = key.slice(0, -2);
      const list = (obj[k] as unknown[] | undefined) ?? [];
      list.push(value);
      obj[k] = list;
    } else {
      obj[key] = value;
    }
  }
  return obj;
}
