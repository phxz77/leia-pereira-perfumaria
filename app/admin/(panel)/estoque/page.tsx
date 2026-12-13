import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { Suspense } from "react";
import { AlertTriangle, Boxes, CircleSlash, History, HelpCircle } from "lucide-react";
import { requireAdmin } from "@/lib/auth";
import { hrefWith, ilikeTerm, pageParam, param, type SearchParams } from "@/lib/admin/params";
import { formatDate, formatNumber } from "@/lib/utils/format";
import { AdminSkeleton, PageHeader, StatCard, StockStatusBadge, TableWrap, Td, Th } from "@/components/admin/ui";
import { FilterBar, FilterField } from "@/components/admin/filter-bar";
import { MinQuantityForm, StockMovementButton } from "@/components/admin/stock/stock-actions";
import { LinkButton } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { Pagination } from "@/components/catalog/pagination";
import type { InventoryOverview } from "@/types";

export const metadata: Metadata = { title: "Estoque" };
const PER_PAGE = 25;

export default function StockPage({ searchParams }: PageProps<"/admin/estoque">) {
  return (
    <>
      <PageHeader
        title="Estoque"
        description="Saldo por produto, alertas e movimentações. Vendas confirmadas dão baixa automaticamente."
        actions={
          <LinkButton href="/admin/estoque/movimentacoes" variant="outline" icon={<History className="size-4" />}>
            Histórico
          </LinkButton>
        }
      />
      <Suspense fallback={<AdminSkeleton />}>
        <StockContent searchParams={searchParams} />
      </Suspense>
    </>
  );
}

async function StockContent({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const sp = await searchParams;
  const { supabase } = await requireAdmin();
  const q = param(sp, "q");
  const estoque = param(sp, "estoque");
  const page = pageParam(sp);

  const countBy = (status: string) =>
    supabase.from("inventory_overview").select("product_id", { count: "exact", head: true }).eq("stock_status", status);

  let query = supabase.from("inventory_overview").select("*", { count: "exact" });
  if (q) query = query.ilike("name", ilikeTerm(q));
  if (["pendente", "zerado", "baixo", "ok"].includes(estoque)) query = query.eq("stock_status", estoque);

  const [list, zerado, baixo, pendente, units] = await Promise.all([
    query.order("name").range((page - 1) * PER_PAGE, page * PER_PAGE - 1),
    countBy("zerado"),
    countBy("baixo"),
    countBy("pendente"),
    supabase.from("inventory").select("quantity"),
  ]);
  const rows = (list.data ?? []) as InventoryOverview[];
  const total = list.count ?? 0;
  const totalUnits = (units.data ?? []).reduce((s, r) => s + Number(r.quantity), 0);
  const filterHref = (status: string) => hrefWith("/admin/estoque", sp, { estoque: status, pagina: null });

  return (
    <>
      <div className="mb-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="Unidades em estoque" value={formatNumber(totalUnits)} icon={<Boxes className="size-5" />} />
        <Link href={filterHref("zerado")}>
          <StatCard label="Sem estoque" value={formatNumber(zerado.count)} tone={zerado.count ? "danger" : "default"} icon={<CircleSlash className="size-5" />} hint="Ver produtos" />
        </Link>
        <Link href={filterHref("baixo")}>
          <StatCard label="Estoque baixo" value={formatNumber(baixo.count)} tone={baixo.count ? "warning" : "default"} icon={<AlertTriangle className="size-5" />} hint="No mínimo definido ou abaixo" />
        </Link>
        <Link href={filterHref("pendente")}>
          <StatCard label="Quantidade não informada" value={formatNumber(pendente.count)} icon={<HelpCircle className="size-5" />} hint="Informe a contagem inicial" />
        </Link>
      </div>

      <FilterBar action="/admin/estoque" clearHref="/admin/estoque" active={Boolean(q || estoque)}>
        <FilterField label="Buscar produto" className="flex min-w-56 flex-1 flex-col gap-1">
          <input name="q" defaultValue={q} placeholder="Nome do produto" className="field-input h-9" />
        </FilterField>
        <FilterField label="Situação">
          <select name="estoque" defaultValue={estoque} className="field-input h-9">
            <option value="">Todas</option>
            <option value="ok">Em estoque</option>
            <option value="baixo">Estoque baixo</option>
            <option value="zerado">Sem estoque</option>
            <option value="pendente">Não informado</option>
          </select>
        </FilterField>
      </FilterBar>

      {list.error ? (
        <p className="rounded-md bg-[#fbeaea] p-4 text-sm text-[#9b1c1c]">Não foi possível carregar o estoque.</p>
      ) : rows.length === 0 ? (
        <EmptyState icon={<Boxes className="size-10" strokeWidth={1.2} />} title="Nenhum produto encontrado" description="Ajuste os filtros ou cadastre produtos." />
      ) : (
        <>
          <TableWrap>
            <thead>
              <tr>
                <Th className="w-14" />
                <Th>Produto</Th>
                <Th>Saldo</Th>
                <Th>Mínimo</Th>
                <Th>Situação</Th>
                <Th>Atualizado</Th>
                <Th className="text-right">Ações</Th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.product_id} className="hover:bg-marfim/50">
                  <Td>
                    <div className="relative size-10 overflow-hidden rounded border border-linha bg-white">
                      {r.cover_image && <Image src={r.cover_image} alt="" fill sizes="40px" className="object-contain p-0.5" />}
                    </div>
                  </Td>
                  <Td>
                    <Link href={`/admin/produtos/${r.product_id}`} className="font-medium hover:text-bordo">
                      {r.name}
                    </Link>
                    <p className="text-xs text-grafite-soft">
                      {r.brand_name ?? "Sem marca"}
                      {!r.is_active && " · inativo"}
                    </p>
                  </Td>
                  <Td className="text-lg font-semibold tabular-nums text-bordo">{r.is_tracked ? formatNumber(r.quantity) : "—"}</Td>
                  <Td>
                    <MinQuantityForm productId={r.product_id} value={r.min_quantity} />
                  </Td>
                  <Td>
                    <StockStatusBadge status={r.stock_status} />
                  </Td>
                  <Td className="text-xs whitespace-nowrap text-grafite-soft">{r.is_tracked ? formatDate(r.updated_at, true) : "—"}</Td>
                  <Td className="text-right whitespace-nowrap">
                    <div className="inline-flex items-center gap-1">
                      <StockMovementButton product={r} />
                      <Link
                        href={`/admin/estoque/movimentacoes?produto=${r.product_id}`}
                        className="inline-flex size-9 items-center justify-center rounded text-grafite-soft hover:bg-marfim hover:text-bordo"
                        title="Histórico do produto"
                        aria-label={`Histórico de ${r.name}`}
                      >
                        <History className="size-4" />
                      </Link>
                    </div>
                  </Td>
                </tr>
              ))}
            </tbody>
          </TableWrap>
          <Pagination page={page} totalPages={Math.ceil(total / PER_PAGE)} hrefFor={(n) => hrefWith("/admin/estoque", sp, { pagina: n === 1 ? null : n })} />
        </>
      )}
    </>
  );
}
