"use client";

import { useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { AlertTriangle, Plus, Save, Trash2 } from "lucide-react";
import { saveSale } from "@/app/admin/actions/sales";
import { Panel } from "@/components/admin/ui";
import { Button } from "@/components/ui/button";
import { Field, Input, Select, Textarea } from "@/components/ui/field";
import { parseMoney } from "@/lib/validations/helpers";
import { PAYMENT_LABELS, SALE_STATUS_LABELS, formatCurrency, formatPhone, formatPlainMoney } from "@/lib/utils/format";
import type { PaymentMethod, SaleStatus } from "@/types";

export type SaleFormProduct = {
  id: string;
  name: string;
  brand_name: string | null;
  price: number;
  promotional_price: number | null;
  quantity: number;
  is_tracked: boolean;
  is_active: boolean;
};
export type SaleFormCustomer = { id: string; name: string; phone: string | null };
export type SaleFormInitial = {
  id: string;
  customer_id: string | null;
  customer_name: string;
  customer_phone: string | null;
  payment_method: PaymentMethod | null;
  discount: number;
  sale_date: string;
  notes: string | null;
  status: SaleStatus;
  items: { product_id: string; quantity: number; unit_price: number }[];
};

type Row = { key: string; product_id: string; quantity: string; unit_price: string };

const EDITABLE_STATUSES = ["em_atendimento", "aguardando_pagamento", "confirmada", "concluida"] as const;
const money = (v: string) => {
  const n = parseMoney(v);
  return n === null || Number.isNaN(n) ? 0 : n;
};

export function SaleForm({
  products,
  customers,
  initial,
  defaultDate,
  defaultCustomerId,
}: {
  products: SaleFormProduct[];
  customers: SaleFormCustomer[];
  initial?: SaleFormInitial;
  defaultDate: string;
  defaultCustomerId?: string | null;
}) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const productMap = useMemo(() => new Map(products.map((p) => [p.id, p])), [products]);

  const [customerId, setCustomerId] = useState(initial?.customer_id ?? defaultCustomerId ?? "");
  const [customerName, setCustomerName] = useState(initial?.customer_id ? "" : (initial?.customer_name ?? ""));
  const [customerPhone, setCustomerPhone] = useState(initial?.customer_id ? "" : (initial?.customer_phone ?? ""));
  const [customerEmail, setCustomerEmail] = useState("");
  const [rows, setRows] = useState<Row[]>(
    initial?.items.length
      ? initial.items.map((i) => ({ key: crypto.randomUUID(), product_id: i.product_id, quantity: String(i.quantity), unit_price: formatPlainMoney(i.unit_price) }))
      : [{ key: "first", product_id: "", quantity: "1", unit_price: "" }]
  );
  const [discount, setDiscount] = useState(initial?.discount ? formatPlainMoney(initial.discount) : "");
  const [payment, setPayment] = useState<string>(initial?.payment_method ?? "");
  const [saleDate, setSaleDate] = useState(initial?.sale_date ?? defaultDate);
  const [status, setStatus] = useState<string>(initial?.status ?? "em_atendimento");
  const [notes, setNotes] = useState(initial?.notes ?? "");
  const [errors, setErrors] = useState<Record<string, string[] | undefined>>({});

  const subtotal = rows.reduce((s, r) => s + Math.max(0, Number(r.quantity) || 0) * money(r.unit_price), 0);
  const discountValue = money(discount);
  const total = Math.max(0, subtotal - discountValue);
  const willDeduct = status === "confirmada" || status === "concluida";

  const stockIssues = rows
    .map((r) => {
      const p = productMap.get(r.product_id);
      if (!p) return null;
      const qty = Number(r.quantity) || 0;
      if (!p.is_tracked) return `“${p.name}” está com estoque não informado.`;
      if (qty > p.quantity) return `“${p.name}”: ${p.quantity} disponível(is), ${qty} na venda.`;
      return null;
    })
    .filter(Boolean) as string[];

  const updateRow = (key: string, patch: Partial<Row>) => setRows((rs) => rs.map((r) => (r.key === key ? { ...r, ...patch } : r)));

  const selectProduct = (key: string, productId: string) => {
    const p = productMap.get(productId);
    updateRow(key, { product_id: productId, unit_price: p ? formatPlainMoney(p.promotional_price ?? p.price) : "" });
  };

  const submit = () => {
    setErrors({});
    const items = rows.filter((r) => r.product_id);
    if (!items.length) {
      toast.error("Adicione pelo menos um produto.");
      return;
    }
    const payload = {
      customer_id: customerId || null,
      customer_name: customerId ? (customers.find((c) => c.id === customerId)?.name ?? "") : customerName,
      customer_phone: customerId ? "" : customerPhone,
      customer_email: customerId ? "" : customerEmail,
      payment_method: payment,
      discount,
      sale_date: saleDate,
      notes,
      status,
      items: items.map((r) => ({ product_id: r.product_id, quantity: Number(r.quantity), unit_price: r.unit_price })),
    };
    start(async () => {
      const res = await saveSale(initial?.id ?? null, payload);
      if (res.ok) {
        toast.success(res.message);
        router.push(`/admin/vendas/${res.data!.id}`);
      } else {
        toast.error(res.error);
        setErrors(res.fieldErrors ?? {});
      }
    });
  };

  const usedIds = new Set(rows.map((r) => r.product_id).filter(Boolean));

  return (
    <form
      className="grid gap-6 lg:grid-cols-[1fr_22rem]"
      onSubmit={(e) => {
        e.preventDefault();
        submit();
      }}
    >
      <div className="space-y-6">
        <Panel title="Cliente">
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Cliente cadastrado" name="customer_id" className="sm:col-span-2" hint="Ou deixe em branco e preencha os dados abaixo. Com telefone, o cliente é cadastrado automaticamente.">
              <Select name="customer_id" value={customerId} onChange={(e) => setCustomerId(e.target.value)}>
                <option value="">Novo cliente / não cadastrado</option>
                {customers.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                    {c.phone ? ` — ${formatPhone(c.phone)}` : ""}
                  </option>
                ))}
              </Select>
            </Field>
            {!customerId && (
              <>
                <Field label="Nome do cliente" name="customer_name" error={errors.customer_name} required>
                  <Input name="customer_name" value={customerName} onChange={(e) => setCustomerName(e.target.value)} required maxLength={120} />
                </Field>
                <Field label="Telefone (WhatsApp)" name="customer_phone" error={errors.customer_phone}>
                  <Input name="customer_phone" type="tel" inputMode="tel" value={customerPhone} onChange={(e) => setCustomerPhone(e.target.value)} placeholder="(00) 00000-0000" />
                </Field>
                <Field label="E-mail (opcional)" name="customer_email" error={errors.customer_email} className="sm:col-span-2">
                  <Input name="customer_email" type="email" value={customerEmail} onChange={(e) => setCustomerEmail(e.target.value)} />
                </Field>
              </>
            )}
          </div>
        </Panel>

        <Panel
          title="Produtos"
          actions={
            <Button
              type="button"
              size="sm"
              variant="outline"
              icon={<Plus className="size-3.5" />}
              onClick={() => setRows((rs) => [...rs, { key: crypto.randomUUID(), product_id: "", quantity: "1", unit_price: "" }])}
            >
              Adicionar item
            </Button>
          }
        >
          <div className="space-y-3">
            {rows.map((r, index) => {
              const p = productMap.get(r.product_id);
              const line = (Number(r.quantity) || 0) * money(r.unit_price);
              return (
                <div key={r.key} className="grid gap-3 rounded-md border border-linha bg-marfim/40 p-3 sm:grid-cols-[1fr_5.5rem_8rem_auto]">
                  <div className="flex flex-col gap-1">
                    <label htmlFor={`product-${r.key}`} className="text-xs font-medium">
                      Produto {index + 1}
                    </label>
                    <select id={`product-${r.key}`} value={r.product_id} onChange={(e) => selectProduct(r.key, e.target.value)} className="field-input" required>
                      <option value="">Selecione…</option>
                      {products.map((opt) => (
                        <option key={opt.id} value={opt.id} disabled={usedIds.has(opt.id) && opt.id !== r.product_id}>
                          {opt.name}
                          {opt.is_tracked ? ` (${opt.quantity} em estoque)` : " (estoque não informado)"}
                          {!opt.is_active ? " — inativo" : ""}
                        </option>
                      ))}
                    </select>
                    {p && (
                      <span className="text-[0.7rem] text-grafite-soft">
                        Preço de tabela: {formatCurrency(p.promotional_price ?? p.price)}
                        {p.promotional_price ? " (promocional)" : ""}
                      </span>
                    )}
                  </div>
                  <div className="flex flex-col gap-1">
                    <label htmlFor={`qty-${r.key}`} className="text-xs font-medium">
                      Qtd.
                    </label>
                    <input id={`qty-${r.key}`} type="number" min={1} max={1000} value={r.quantity} onChange={(e) => updateRow(r.key, { quantity: e.target.value })} className="field-input" required />
                  </div>
                  <div className="flex flex-col gap-1">
                    <label htmlFor={`price-${r.key}`} className="text-xs font-medium">
                      Valor unit. (R$)
                    </label>
                    <input id={`price-${r.key}`} inputMode="decimal" value={r.unit_price} onChange={(e) => updateRow(r.key, { unit_price: e.target.value })} className="field-input" placeholder="0,00" required />
                  </div>
                  <div className="flex items-end justify-between gap-3 sm:flex-col sm:items-end sm:justify-end">
                    <span className="text-sm font-semibold whitespace-nowrap text-bordo tabular-nums">{formatCurrency(line)}</span>
                    <button
                      type="button"
                      onClick={() => setRows((rs) => (rs.length > 1 ? rs.filter((x) => x.key !== r.key) : rs))}
                      disabled={rows.length === 1}
                      className="inline-flex size-8 items-center justify-center rounded text-grafite-soft hover:bg-[#fbeaea] hover:text-[#9b1c1c] disabled:opacity-30"
                      aria-label={`Remover item ${index + 1}`}
                    >
                      <Trash2 className="size-4" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
          {errors.items && <p className="mt-2 text-xs text-[#b42318]">{errors.items[0]}</p>}
        </Panel>

        <Panel title="Observações">
          <Textarea name="notes" rows={3} value={notes} onChange={(e) => setNotes(e.target.value)} maxLength={2000} placeholder="Endereço de entrega, combinado com o cliente, etc." aria-label="Observações" />
        </Panel>
      </div>

      <div className="space-y-6 lg:sticky lg:top-6 lg:self-start">
        <Panel title="Pagamento e status">
          <div className="space-y-4">
            <Field label="Status" name="status" error={errors.status} required>
              <Select name="status" value={status} onChange={(e) => setStatus(e.target.value)}>
                {EDITABLE_STATUSES.map((s) => (
                  <option key={s} value={s}>
                    {SALE_STATUS_LABELS[s]}
                  </option>
                ))}
              </Select>
            </Field>
            {willDeduct && (
              <p className="flex gap-2 rounded-md bg-[#fdf3e1] p-3 text-xs text-[#8a5a00]">
                <AlertTriangle className="size-4 shrink-0" />
                Ao salvar como {SALE_STATUS_LABELS[status as SaleStatus].toLowerCase()}, o estoque será baixado e os itens não poderão mais ser alterados.
              </p>
            )}
            {willDeduct && stockIssues.length > 0 && (
              <ul className="space-y-1 rounded-md bg-[#fbeaea] p-3 text-xs text-[#9b1c1c]">
                {stockIssues.map((s) => (
                  <li key={s}>{s}</li>
                ))}
              </ul>
            )}
            <Field label="Forma de pagamento" name="payment_method" error={errors.payment_method}>
              <Select name="payment_method" value={payment} onChange={(e) => setPayment(e.target.value)}>
                <option value="">A definir</option>
                {Object.entries(PAYMENT_LABELS).map(([v, l]) => (
                  <option key={v} value={v}>
                    {l}
                  </option>
                ))}
              </Select>
            </Field>
            <Field label="Data da venda" name="sale_date" error={errors.sale_date} required>
              <Input name="sale_date" type="datetime-local" value={saleDate} onChange={(e) => setSaleDate(e.target.value)} required />
            </Field>
            <Field label="Desconto (R$)" name="discount" error={errors.discount}>
              <Input name="discount" inputMode="decimal" value={discount} onChange={(e) => setDiscount(e.target.value)} placeholder="0,00" />
            </Field>
          </div>
        </Panel>

        <Panel>
          <dl className="space-y-2 text-sm">
            <div className="flex justify-between">
              <dt className="text-grafite-soft">Subtotal</dt>
              <dd className="tabular-nums">{formatCurrency(subtotal)}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-grafite-soft">Desconto</dt>
              <dd className={discountValue > subtotal ? "text-[#9b1c1c] tabular-nums" : "tabular-nums"}>− {formatCurrency(discountValue)}</dd>
            </div>
            <div className="flex justify-between border-t border-linha pt-2 text-base">
              <dt className="font-medium">Total</dt>
              <dd className="font-serif text-2xl font-semibold text-bordo tabular-nums">{formatCurrency(total)}</dd>
            </div>
          </dl>
          <Button type="submit" size="lg" className="mt-5 w-full" loading={pending} icon={<Save className="size-4" />}>
            {initial ? "Salvar venda" : "Registrar venda"}
          </Button>
        </Panel>
      </div>
    </form>
  );
}
