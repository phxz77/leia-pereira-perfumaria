import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { History } from "lucide-react";
import { requireAdmin } from "@/lib/auth";
import { hrefWith, ilikeTerm, pageParam, param, type SearchParams } from "@/lib/admin/params";
import { resolvePeriod } from "@/lib/admin/period";
import { MOVEMENT_LABELS, formatDate, formatNumber, orderNumber } from "@/lib/utils/format";
import { AdminSkeleton, PageHeader, TableWrap, Td, Th } from "@/components/admin/ui";
import { FilterBar, FilterField } from "@/components/admin/filter-bar";
import { PeriodFilter } from "@/components/admin/period-filter";
import { Badge } from "@/components/ui/badge";
import { EmptyState } from "@/components/ui/empty-state";
import { Pagination } from "@/components/catalog/pagination";
import type { InventoryMovement, MovementType } from "@/types";

export const metadata: Metadata = { title: "Movimentações de estoque" };
const PER_PAGE = 30;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const TONE: Record<MovementType, "success" | "danger" | "info" | "warning" | "gold" | "neutral"> = {
  entrada: "success",
  saida: "warning",
  ajuste: "info",
  perda: "danger",
  venda: "gold",
  estorno: "neutral",
};

export default function MovementsPage({ searchParams }: PageProps<"/admin/estoque/movimentacoes">) {
  return (
    <>
      <PageHeader title="Movimentações" description="Histórico imutável de entradas, saídas, ajustes, perdas, vendas e estornos." back={{ href: "/admin/estoque", label: "Estoque" }} />
      <Suspense fallback={<AdminSkeleton />}>
        <MovementsList searchParams={searchParams} />
      </Suspense>
    </>
  );
}

type MovementRow = InventoryMovement & { sales: { order_number: number } | null };

async function MovementsList({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const sp = await searchParams;
  const { supabase } = await requireAdmin();
  const q = param(sp, "q");
  const tipo = param(sp, "tipo");
  const produto = param(sp, "produto");
  const page = pageParam(sp);
  const period = resolvePeriod(param(sp, "periodo"), param(sp, "de"), param(sp, "ate"), "30d");

  let query = supabase
    .from("inventory_movements")
    .select("*, sales(order_number)", { count: "exact" })
    .gte("created_at", period.from)
    .lt("created_at", period.to);
  if (UUID.test(produto)) query = query.eq("product_id", produto);
  if (q) query = query.ilike("product_name", ilikeTerm(q));
  if (tipo in MOVEMENT_LABELS) query = query.eq("movement_type", tipo);

  const { data, count, error } = await query.order("created_at", { ascending: false }).order("id", { ascending: false }).range((page - 1) * PER_PAGE, page * PER_PAGE - 1);
  const rows = (data ?? []) as MovementRow[];
  const total = count ?? 0;
  const productName = UUID.test(produto) ? rows[0]?.product_name : null;

  return (
    <>
      <div className="mb-4">
        <PeriodFilter path="/admin/estoque/movimentacoes" sp={sp} period={period} keep={["q", "tipo", "produto"]} />
      </div>
      <FilterBar action="/admin/estoque/movimentacoes" clearHref="/admin/estoque/movimentacoes" active={Boolean(q || tipo || produto)}>
        {["periodo", "de", "ate", "produto"].map((k) => (param(sp, k) ? <input key={k} type="hidden" name={k} value={param(sp, k)} /> : null))}
        <FilterField label="Produto" className="flex min-w-56 flex-1 flex-col gap-1">
          <input name="q" defaultValue={q} placeholder="Nome do produto" className="field-input h-9" />
        </FilterField>
        <FilterField label="Tipo">
          <select name="tipo" defaultValue={tipo} className="field-input h-9">
            <option value="">Todos</option>
            {Object.entries(MOVEMENT_LABELS).map(([v, l]) => (
              <option key={v} value={v}>
                {l}
              </option>
            ))}
          </select>
        </FilterField>
      </FilterBar>

      {productName && (
        <p className="mb-3 text-sm">
          Produto: <strong>{productName}</strong> ·{" "}
          <Link href={hrefWith("/admin/estoque/movimentacoes", sp, { produto: null })} className="text-bordo underline">
            ver todos
          </Link>
        </p>
      )}

      {error ? (
        <p className="rounded-md bg-[#fbeaea] p-4 text-sm text-[#9b1c1c]">Não foi possível carregar o histórico.</p>
      ) : rows.length === 0 ? (
        <EmptyState icon={<History className="size-10" strokeWidth={1.2} />} title="Nenhuma movimentação" description={`Nenhum registro no período: ${period.label.toLowerCase()}.`} />
      ) : (
        <>
          <p className="mb-3 text-xs text-grafite-soft">
            {formatNumber(total)} movimentação(ões) · {period.label}
          </p>
          <TableWrap>
            <thead>
              <tr>
                <Th>Data</Th>
                <Th>Produto</Th>
                <Th>Tipo</Th>
                <Th className="text-right">Qtd.</Th>
                <Th className="text-right">Saldo</Th>
                <Th>Usuário</Th>
                <Th>Observação</Th>
              </tr>
            </thead>
            <tbody>
              {rows.map((m) => (
                <tr key={m.id}>
                  <Td className="text-xs whitespace-nowrap">{formatDate(m.created_at, true)}</Td>
                  <Td className="font-medium">
                    {m.product_id ? (
                      <Link href={`/admin/produtos/${m.product_id}`} className="hover:text-bordo">
                        {m.product_name}
                      </Link>
                    ) : (
                      <span title="Produto excluído">{m.product_name}</span>
                    )}
                  </Td>
                  <Td>
                    <Badge tone={TONE[m.movement_type]}>{MOVEMENT_LABELS[m.movement_type]}</Badge>
                  </Td>
                  <Td className={`text-right font-semibold tabular-nums ${m.quantity > 0 ? "text-[#1f6b3a]" : m.quantity < 0 ? "text-[#9b1c1c]" : ""}`}>
                    {m.quantity > 0 ? `+${m.quantity}` : m.quantity}
                  </Td>
                  <Td className="text-right text-xs whitespace-nowrap text-grafite-soft tabular-nums">
                    {m.quantity_before} → <strong className="text-grafite">{m.quantity_after}</strong>
                  </Td>
                  <Td className="text-xs">{m.created_by_name ?? "—"}</Td>
                  <Td className="max-w-64 text-xs text-grafite-soft">
                    {m.sale_id && m.sales ? (
                      <Link href={`/admin/vendas/${m.sale_id}`} className="text-bordo underline-offset-2 hover:underline">
                        Pedido {orderNumber(m.sales.order_number)}
                      </Link>
                    ) : (
                      m.note ?? "—"
                    )}
                  </Td>
                </tr>
              ))}
            </tbody>
          </TableWrap>
          <Pagination page={page} totalPages={Math.ceil(total / PER_PAGE)} hrefFor={(n) => hrefWith("/admin/estoque/movimentacoes", sp, { pagina: n === 1 ? null : n })} />
        </>
      )}
    </>
  );
}
