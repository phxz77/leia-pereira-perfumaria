import { z } from "zod";
import {
  checkbox,
  money,
  optionalEmail,
  optionalEnum,
  optionalInt,
  optionalMoney,
  optionalText,
  optionalUrl,
  optionalUuid,
  parseMoney,
  phoneDigits,
  requiredText,
} from "./helpers";

const slug = z.preprocess(
  (v) => (typeof v === "string" && v.trim() === "" ? null : v),
  z
    .string()
    .trim()
    .regex(/^[a-z0-9]+(-[a-z0-9]+)*$/, { error: "Use apenas letras minúsculas, números e hífens." })
    .max(80)
    .nullable()
);

export const loginSchema = z.object({
  email: z.email({ error: "Informe um e-mail válido." }),
  password: z.string().min(6, { error: "Informe a senha." }).max(200),
});

export const GENDERS = ["feminino", "masculino", "unissex"] as const;
export const ORIGINS = ["nacional", "importado", "arabe"] as const;
export const CONCENTRATIONS = [
  "parfum",
  "extrait_de_parfum",
  "eau_de_parfum",
  "eau_de_toilette",
  "eau_de_cologne",
  "elixir",
  "body_splash",
  "outro",
] as const;
export const SALE_STATUSES = ["em_atendimento", "aguardando_pagamento", "confirmada", "concluida", "cancelada"] as const;
export const PAYMENT_METHODS = ["pix", "dinheiro", "cartao_credito", "cartao_debito", "transferencia", "outro"] as const;
export const MANUAL_MOVEMENTS = ["entrada", "saida", "ajuste", "perda"] as const;

export const productSchema = z
  .object({
    name: requiredText(2, 160, "o nome do produto"),
    slug,
    sku: optionalText(60),
    brand_id: optionalUuid,
    description: optionalText(5000),
    volume_ml: optionalInt(1, 5000),
    concentration: optionalEnum(CONCENTRATIONS),
    gender: optionalEnum(GENDERS),
    origin: optionalEnum(ORIGINS),
    olfactory_family: optionalText(60),
    price: money("o preço"),
    promotional_price: optionalMoney,
    is_active: checkbox,
    is_featured: checkbox,
    is_new_arrival: checkbox,
    is_best_seller: checkbox,
    category_ids: z.array(z.uuid()).default([]),
  })
  .refine((d) => d.promotional_price === null || d.promotional_price < d.price, {
    path: ["promotional_price"],
    error: "O preço promocional deve ser menor que o preço normal.",
  })
  .refine((d) => d.promotional_price === null || d.promotional_price > 0, {
    path: ["promotional_price"],
    error: "O preço promocional deve ser maior que zero.",
  });
export type ProductInput = z.infer<typeof productSchema>;

export const categorySchema = z.object({
  name: requiredText(2, 60, "o nome da categoria"),
  slug,
  description: optionalText(500),
  sort_order: optionalInt(-1000, 1000),
  show_in_menu: checkbox,
  is_active: checkbox,
});

export const brandSchema = z.object({
  name: requiredText(1, 80, "o nome da marca"),
  slug,
  is_active: checkbox,
});

export const customerSchema = z.object({
  name: requiredText(2, 120, "o nome do cliente"),
  phone: phoneDigits,
  email: optionalEmail,
  notes: optionalText(2000),
});

export const stockMovementSchema = z
  .object({
    product_id: z.uuid({ error: "Selecione um produto." }),
    type: z.enum(MANUAL_MOVEMENTS, { error: "Selecione o tipo de movimentação." }),
    quantity: z.preprocess((v) => (v === "" ? undefined : Number(v)), z.number({ error: "Informe a quantidade." }).int({ error: "Use um número inteiro." }).min(0).max(100000)),
    note: optionalText(500),
  })
  .refine((d) => d.type === "ajuste" || d.quantity > 0, { path: ["quantity"], error: "A quantidade deve ser maior que zero." })
  .refine((d) => !(d.type === "ajuste" || d.type === "perda") || !!d.note, {
    path: ["note"],
    error: "Descreva o motivo do ajuste ou da perda.",
  });

export const minQuantitySchema = z.object({
  product_id: z.uuid(),
  min_quantity: z.preprocess((v) => Number(v), z.number().int().min(0).max(100000)),
});

export const saleItemSchema = z.object({
  product_id: z.uuid({ error: "Selecione o produto." }),
  quantity: z.number().int({ error: "Quantidade inválida." }).min(1, { error: "Quantidade mínima: 1." }).max(1000),
  unit_price: z.preprocess(parseMoney, z.number({ error: "Valor unitário inválido." }).min(0).max(1_000_000)),
});

export const saleSchema = z.object({
  id: z.uuid().nullable().optional(),
  customer_id: z.uuid().nullable().optional(),
  customer_name: requiredText(2, 120, "o nome do cliente"),
  customer_phone: phoneDigits,
  customer_email: optionalEmail,
  payment_method: optionalEnum(PAYMENT_METHODS),
  discount: z.preprocess((v) => (v === "" || v == null ? 0 : parseMoney(v)), z.number({ error: "Desconto inválido." }).min(0, { error: "Desconto inválido." })),
  sale_date: z.string().min(1, { error: "Informe a data da venda." }),
  notes: optionalText(2000),
  status: z.enum(["em_atendimento", "aguardando_pagamento", "confirmada", "concluida"]),
  items: z.array(saleItemSchema).min(1, { error: "Adicione pelo menos um produto." }),
});
export type SaleInput = z.infer<typeof saleSchema>;

export const saleStatusSchema = z.object({
  sale_id: z.uuid(),
  status: z.enum(SALE_STATUSES),
  restock: z.boolean().default(true),
  reason: optionalText(500),
});

export const saleDetailsSchema = z.object({
  sale_id: z.uuid(),
  payment_method: optionalEnum(PAYMENT_METHODS),
  notes: optionalText(2000),
  sale_date: z.string().min(1),
});

export const settingsSchema = z.object({
  store_name: requiredText(2, 120, "o nome da loja"),
  whatsapp_number: z.preprocess(
    (v) => {
      const d = String(v ?? "").replace(/\D/g, "");
      if (!d) return null;
      return d.length === 10 || d.length === 11 ? `55${d}` : d;
    },
    z.string().regex(/^[0-9]{12,13}$/, { error: "Número inválido. Use DDD + número (ex.: 11 98888-7777)." }).nullable()
  ),
  instagram_url: optionalUrl,
  contact_email: optionalEmail,
  address: optionalText(300),
  business_hours: optionalText(300),
  whatsapp_default_message: optionalText(500),
  about_text: optionalText(3000),
  delivery_info: optionalText(3000),
  payment_info: optionalText(3000),
  privacy_policy: optionalText(10000),
  exchange_policy: optionalText(10000),
});
