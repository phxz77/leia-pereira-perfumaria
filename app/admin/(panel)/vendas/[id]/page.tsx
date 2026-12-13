import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { Pencil, User } from "lucide-react";
import { requireAdmin } from "@/lib/auth";
import { localDateTime } from "@/lib/admin/period";
import { buildWhatsAppLink } from "@/lib/whatsapp";
import { MOVEMENT_LABELS, PAYMENT_LABELS, SALE_STATUS_LABELS, formatCurrency, formatDate, formatPhone, orderNumber } from "@/lib/utils/format";
import { AdminSkeleton, PageHeader, Panel, SaleStatusBadge, TableWrap, Td, Th } from "@/components/admin/ui";
import { SaleStatusActions } from "@/components/admin/sales/sale-status-actions";
import { SaleDetailsForm } from "@/components/admin/sales/sale-details-form";
import { LinkButton } from "@/components/ui/button";
import { WhatsAppIcon } from "@/components/ui/icons";
import type { InventoryMovement, Sale, SaleItem, SaleStatus } from "@/types";

export const metadata: Metadata = { title: "Detalhes da venda" };
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export default function SaleDetailPage({ params }: PageProps<"/admin/vendas/[id]">) {
  return (
    <Suspense fallback={<AdminSkeleton />}>
      <SaleDetail params={params} />
    </Suspense>
  );
}

type AuditEntry = { id: number; action: string; actor_id: string | null; changes: Record<string, unknown>; created_at: string };

async function SaleDetail({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!UUID.test(id)) notFound();
  const { supabase } = await requireAdmin();

  const [{ data: sale }, { data: movements }, { data: audit }] = await Promise.all([
    supabase.from("sales").select("*, sale_items(*)").eq("id", id).maybeSingle(),
    supabase.from("inventory_movements").select("*").eq("sale_id", id).order("created_at"),
    supabase.from("audit_logs").select("id, action, actor_id, changes, created_at").eq("table_name", "sales").eq("record_id", id).order("created_at"),
  ]);
  if (!sale) notFound();
  const s = sale as Sale & { sale_items: SaleItem[] };
  const entries = (audit ?? []) as AuditEntry[];

  const actorIds = [...new Set(entries.map((e) => e.actor_id).filter(Boolean))] as string[];
  const { data: actors } = actorIds.length ? await supabase.from("profiles").select("id, full_name, email").in("id", actorIds) : { data: [] };
  const actorName = (aid: string | null) => {
    const a = (actors ?? []).find((x) => x.id === aid);
    return a ? a.full_name || a.email : "Sistema";
  };

  const timeline = entries.flatMap((e) => {
    if (e.action === "insert") return [{ id: e.id, at: e.created_at, text: "Venda registrada", by: actorName(e.actor_id) }];
    const status = e.changes.status as { de: SaleStatus; para: SaleStatus } | undefined;
    const parts: string[] = [];
    if (status) parts.push(`Status: ${SALE_STATUS_LABELS[status.de]} → ${SALE_STATUS_LABELS[status.para]}`);
    const other = Object.keys(e.changes).filter((k) => !["status", "stock_applied", "confirmed_at", "completed_at", "cancelled_at", "subtotal", "total"].includes(k));
    if (other.length) parts.push("Dados da venda editados");
    return parts.length ? [{ id: e.id, at: e.created_at, text: parts.join(" · "), by: actorName(e.actor_id) }] : [];
  });

  const whatsapp = buildWhatsAppLink(s.customer_phone, `Olá, ${s.customer_name.split(" ")[0]}! Aqui é da Leia Pereira Perfumaria, sobre o seu pedido ${orderNumber(s.order_number)}.`);
  const editable = s.status === "em_atendimento" || s.status === "aguardando_pagamento";

  return (
    <>
      <PageHeader
        title={`Pedido ${orderNumber(s.order_number)}`}
        back={{ href: "/admin/vendas", label: "Vendas" }}
        description={
          <span className="inline-flex flex-wrap items-center gap-2">
            <SaleStatusBadge status={s.status} /> {formatDate(s.sale_date, true)}
            {s.stock_applied && <span className="text-xs">· estoque baixado</span>}
          </span>
        }
        actions={
          editable && (
            <LinkButton href={`/admin/vendas/${s.id}/editar`} variant="outline" size="sm" icon={<Pencil className="size-3.5" />}>
              Editar itens
            </LinkButton>
          )
        }
      />

      <div className="grid gap-6 lg:grid-cols-[1fr_20rem]">
        <div className="space-y-6">
          {s.status !== "cancelada" && (
            <Panel title="Atualizar status">
              <SaleStatusActions saleId={s.id} status={s.status} stockApplied={s.stock_applied} />
            </Panel>
          )}
          {s.status === "cancelada" && (
            <div className="rounded-lg border border-[#f1c4c4] bg-[#fbeaea] p-4 text-sm text-[#9b1c1c]">
              Venda cancelada em {formatDate(s.cancelled_at, true)}. Não entra no faturamento.
              {s.cancel_reason && <p className="mt-1">Motivo: {s.cancel_reason}</p>}
            </div>
          )}

          <TableWrap>
            <thead>
              <tr>
                <Th>Produto</Th>
                <Th className="text-right">Qtd.</Th>
                <Th className="text-right">Valor unit.</Th>
                <Th className="text-right">Total</Th>
              </tr>
            </thead>
            <tbody>
              {s.sale_items.map((i) => (
                <tr key={i.id}>
                  <Td className="font-medium">
                    {i.product_id ? (
                      <Link href={`/admin/produtos/${i.product_id}`} className="hover:text-bordo">
                        {i.product_name}
                      </Link>
                    ) : (
                      i.product_name
                    )}
                  </Td>
                  <Td className="text-right tabular-nums">{i.quantity}</Td>
                  <Td className="text-right tabular-nums">{formatCurrency(i.unit_price)}</Td>
                  <Td className="text-right font-medium tabular-nums">{formatCurrency(i.line_total)}</Td>
                </tr>
              ))}
            </tbody>
            <tfoot className="text-sm">
              <tr>
                <Td className="text-right text-grafite-soft" />
                <Td className="text-right text-grafite-soft" />
                <Td className="text-right text-grafite-soft">Subtotal</Td>
                <Td className="text-right tabular-nums">{formatCurrency(s.subtotal)}</Td>
              </tr>
              <tr>
                <Td />
                <Td />
                <Td className="text-right text-grafite-soft">Desconto</Td>
                <Td className="text-right tabular-nums">− {formatCurrency(s.discount)}</Td>
              </tr>
              <tr>
                <Td />
                <Td />
                <Td className="text-right font-medium">Total</Td>
                <Td className="text-right font-serif text-2xl font-semibold text-bordo tabular-nums">{formatCurrency(s.total)}</Td>
              </tr>
            </tfoot>
          </TableWrap>

          <Panel title="Movimentações de estoque">
            {(movements ?? []).length === 0 ? (
              <p className="text-sm text-grafite-soft">Nenhuma movimentação. O estoque é baixado quando a venda é confirmada.</p>
            ) : (
              <ul className="divide-y divide-linha text-sm">
                {(movements as InventoryMovement[]).map((m) => (
                  <li key={m.id} className="flex flex-wrap items-center justify-between gap-2 py-2">
                    <span>
                      <strong>{MOVEMENT_LABELS[m.movement_type]}</strong> · {m.product_name}
                    </span>
                    <span className="text-xs text-grafite-soft tabular-nums">
                      {m.quantity > 0 ? `+${m.quantity}` : m.quantity} ({m.quantity_before} → {m.quantity_after}) · {formatDate(m.created_at, true)}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </Panel>

          <Panel title="Histórico">
            {timeline.length === 0 ? (
              <p className="text-sm text-grafite-soft">Sem registros.</p>
            ) : (
              <ol className="relative space-y-4 border-l border-linha pl-5">
                {timeline.map((t) => (
                  <li key={t.id} className="relative">
                    <span className="absolute top-1.5 -left-[1.42rem] size-2 rounded-full bg-dourado" />
                    <p className="text-sm">{t.text}</p>
                    <p className="text-xs text-grafite-soft">
                      {formatDate(t.at, true)} · {t.by}
                    </p>
                  </li>
                ))}
              </ol>
            )}
          </Panel>
        </div>

        <div className="space-y-6">
          <Panel title="Cliente">
            <p className="flex items-center gap-2 font-medium">
              <User className="size-4 text-dourado" /> {s.customer_name}
            </p>
            {s.customer_phone && <p className="mt-1 text-sm text-grafite-soft">{formatPhone(s.customer_phone)}</p>}
            <div className="mt-4 flex flex-wrap gap-2">
              {s.customer_id && (
                <LinkButton href={`/admin/clientes/${s.customer_id}`} size="sm" variant="outline">
                  Ver cliente
                </LinkButton>
              )}
              {whatsapp && (
                <a href={whatsapp} target="_blank" rel="noopener noreferrer" className="inline-flex h-9 items-center gap-2 rounded-sm bg-[#1f7a4d] px-3.5 text-[0.65rem] font-medium tracking-[0.14em] text-white uppercase hover:bg-[#19663f]">
                  <WhatsAppIcon className="size-4" /> WhatsApp
                </a>
              )}
            </div>
          </Panel>
          <Panel title="Pagamento e observações">
            <p className="mb-4 text-xs text-grafite-soft">Forma atual: {s.payment_method ? PAYMENT_LABELS[s.payment_method] : "a definir"}</p>
            <SaleDetailsForm key={s.updated_at} saleId={s.id} paymentMethod={s.payment_method} saleDate={localDateTime(new Date(s.sale_date))} notes={s.notes} />
          </Panel>
        </div>
      </div>
    </>
  );
}
