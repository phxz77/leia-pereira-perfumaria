import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { Eye, Pencil, Plus, ShoppingBag } from "lucide-react";
import { requireAdmin } from "@/lib/auth";
import { hrefWith, ilikeTerm, pageParam, param, type SearchParams } from "@/lib/admin/params";
import { resolvePeriod } from "@/lib/admin/period";
import { SALE_STATUS_LABELS, formatCurrency, formatDate, formatNumber, formatPhone, orderNumber } from "@/lib/utils/format";
import { AdminSkeleton, PageHeader, SaleStatusBadge, TableWrap, Td, Th } from "@/components/admin/ui";
import { FilterBar, FilterField } from "@/components/admin/filter-bar";
import { PeriodFilter } from "@/components/admin/period-filter";
import { LinkButton } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { Pagination } from "@/components/catalog/pagination";
import type { Sale } from "@/types";

export const metadata: Metadata = { title: "Vendas" };
const PER_PAGE = 25;
const iconBtn = "inline-flex size-8 items-center justify-center rounded text-grafite-soft transition hover:bg-marfim hover:text-bordo";

export default function SalesPage({ searchParams }: PageProps<"/admin/vendas">) {
  return (
    <>
      <PageHeader
        title="Vendas"
        description="Registre pedidos fechados. Conversas no WhatsApp só viram venda quando cadastradas aqui."
        actions={
          <LinkButton href="/admin/vendas/nova" icon={<Plus className="size-4" />}>
            Nova venda
          </LinkButton>
        }
      />
      <Suspense fallback={<AdminSkeleton />}>
        <SalesList searchParams={searchParams} />
      </Suspense>
    </>
  );
}

async function SalesList({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const sp = await searchParams;
  const { supabase } = await requireAdmin();
  const q = param(sp, "q");
  const status = param(sp, "status");
  const page = pageParam(sp);
  const period = resolvePeriod(param(sp, "periodo"), param(sp, "de"), param(sp, "ate"), "30d");

  let query = supabase
    .from("sales")
    .select("*, sale_items(product_name, quantity)", { count: "exact" })
    .gte("sale_date", period.from)
    .lt("sale_date", period.to);
  if (status in SALE_STATUS_LABELS) query = query.eq("status", status);
  if (q) {
    const digits = q.replace(/\D/g, "");
    const filters = [`customer_name.ilike.${ilikeTerm(q)}`];
    if (digits.length >= 4) filters.push(`customer_phone.like.%${digits}%`);
    if (digits && digits.length <= 9 && /^#?\d+$/.test(q)) filters.push(`order_number.eq.${Number(digits)}`);
    query = query.or(filters.join(","));
  }

  const { data, count, error } = await query
    .order("sale_date", { ascending: false })
    .order("order_number", { ascending: false })
    .range((page - 1) * PER_PAGE, page * PER_PAGE - 1);
  const rows = (data ?? []) as (Sale & { sale_items: { product_name: string; quantity: number }[] })[];
  const total = count ?? 0;
  const filtered = Boolean(q || status);

  return (
    <>
      <div className="mb-4">
        <PeriodFilter path="/admin/vendas" sp={sp} period={period} keep={["q", "status"]} />
      </div>
      <FilterBar action="/admin/vendas" clearHref={hrefWith("/admin/vendas", sp, { q: null, status: null, pagina: null })} active={filtered}>
        {["periodo", "de", "ate"].map((k) => (param(sp, k) ? <input key={k} type="hidden" name={k} value={param(sp, k)} /> : null))}
        <FilterField label="Cliente ou pedido" className="flex min-w-56 flex-1 flex-col gap-1">
          <input name="q" defaultValue={q} placeholder="Nome, telefone ou nº do pedido" className="field-input h-9" />
        </FilterField>
        <FilterField label="Status">
          <select name="status" defaultValue={status} className="field-input h-9">
            <option value="">Todos</option>
            {Object.entries(SALE_STATUS_LABELS).map(([v, l]) => (
              <option key={v} value={v}>
                {l}
              </option>
            ))}
          </select>
        </FilterField>
      </FilterBar>

      {error ? (
        <p className="rounded-md bg-[#fbeaea] p-4 text-sm text-[#9b1c1c]">Não foi possível carregar as vendas.</p>
      ) : rows.length === 0 ? (
        <EmptyState
          icon={<ShoppingBag className="size-10" strokeWidth={1.2} />}
          title="Nenhuma venda encontrada"
          description={`Sem vendas para os filtros no período: ${period.label.toLowerCase()}.`}
          action={<LinkButton href="/admin/vendas/nova">Registrar venda</LinkButton>}
        />
      ) : (
        <>
          <p className="mb-3 text-xs text-grafite-soft">
            {formatNumber(total)} venda(s) · {period.label}
          </p>
          <TableWrap>
            <thead>
              <tr>
                <Th>Pedido</Th>
                <Th>Cliente</Th>
                <Th>Data</Th>
                <Th>Produtos</Th>
                <Th className="text-right">Total</Th>
                <Th>Status</Th>
                <Th className="text-right">Ações</Th>
              </tr>
            </thead>
            <tbody>
              {rows.map((s) => (
                <tr key={s.id} className="hover:bg-marfim/50">
                  <Td>
                    <Link href={`/admin/vendas/${s.id}`} className="font-semibold text-bordo tabular-nums">
                      {orderNumber(s.order_number)}
                    </Link>
                  </Td>
                  <Td>
                    <p className="font-medium">{s.customer_name}</p>
                    {s.customer_phone && <p className="text-xs text-grafite-soft">{formatPhone(s.customer_phone)}</p>}
                  </Td>
                  <Td className="text-xs whitespace-nowrap">{formatDate(s.sale_date, true)}</Td>
                  <Td className="max-w-72 text-xs text-grafite-soft">
                    {s.sale_items.map((i) => `${i.quantity}× ${i.product_name}`).join(", ")}
                  </Td>
                  <Td className={`text-right font-semibold whitespace-nowrap tabular-nums ${s.status === "cancelada" ? "text-grafite-soft line-through" : ""}`}>{formatCurrency(s.total)}</Td>
                  <Td>
                    <SaleStatusBadge status={s.status} />
                  </Td>
                  <Td className="text-right whitespace-nowrap">
                    <Link href={`/admin/vendas/${s.id}`} className={iconBtn} title="Ver detalhes" aria-label={`Ver pedido ${orderNumber(s.order_number)}`}>
                      <Eye className="size-4" />
                    </Link>
                    {(s.status === "em_atendimento" || s.status === "aguardando_pagamento") && (
                      <Link href={`/admin/vendas/${s.id}/editar`} className={iconBtn} title="Editar" aria-label={`Editar pedido ${orderNumber(s.order_number)}`}>
                        <Pencil className="size-4" />
                      </Link>
                    )}
                  </Td>
                </tr>
              ))}
            </tbody>
          </TableWrap>
          <Pagination page={page} totalPages={Math.ceil(total / PER_PAGE)} hrefFor={(n) => hrefWith("/admin/vendas", sp, { pagina: n === 1 ? null : n })} />
        </>
      )}
    </>
  );
}
