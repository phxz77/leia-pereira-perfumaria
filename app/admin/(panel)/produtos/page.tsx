import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { Suspense } from "react";
import { PackageSearch, Plus } from "lucide-react";
import { requireAdmin } from "@/lib/auth";
import { hrefWith, ilikeTerm, pageParam, param, type SearchParams } from "@/lib/admin/params";
import { formatCurrency, formatNumber } from "@/lib/utils/format";
import { AdminSkeleton, PageHeader, StockStatusBadge, TableWrap, Td, Th } from "@/components/admin/ui";
import { FilterBar, FilterField } from "@/components/admin/filter-bar";
import { ProductRowActions } from "@/components/admin/products/product-row-actions";
import { LinkButton } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { Pagination } from "@/components/catalog/pagination";
import type { InventoryOverview } from "@/types";

export const metadata: Metadata = { title: "Produtos" };
const PER_PAGE = 20;

export default function ProductsPage({ searchParams }: PageProps<"/admin/produtos">) {
  return (
    <>
      <PageHeader
        title="Produtos"
        description="Cadastre, edite e publique os perfumes do catálogo."
        actions={
          <LinkButton href="/admin/produtos/novo" icon={<Plus className="size-4" />}>
            Novo produto
          </LinkButton>
        }
      />
      <Suspense fallback={<AdminSkeleton />}>
        <ProductsList searchParams={searchParams} />
      </Suspense>
    </>
  );
}

async function ProductsList({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const sp = await searchParams;
  const { supabase } = await requireAdmin();
  const q = param(sp, "q");
  const status = param(sp, "status");
  const estoque = param(sp, "estoque");
  const marca = param(sp, "marca");
  const page = pageParam(sp);

  const { data: brands } = await supabase.from("brands").select("name").order("name");

  let query = supabase.from("inventory_overview").select("*", { count: "exact" });
  if (q) query = query.ilike("name", ilikeTerm(q));
  if (status === "ativo") query = query.eq("is_active", true);
  if (status === "inativo") query = query.eq("is_active", false);
  if (["pendente", "zerado", "baixo", "ok"].includes(estoque)) query = query.eq("stock_status", estoque);
  if (marca === "__sem") query = query.is("brand_name", null);
  else if (marca) query = query.eq("brand_name", marca);

  const { data, count, error } = await query
    .order("name")
    .range((page - 1) * PER_PAGE, page * PER_PAGE - 1);
  const rows = (data ?? []) as InventoryOverview[];
  const total = count ?? 0;
  const active = Boolean(q || status || estoque || marca);

  return (
    <>
      <FilterBar action="/admin/produtos" clearHref="/admin/produtos" active={active}>
        <FilterField label="Buscar" className="flex min-w-56 flex-1 flex-col gap-1">
          <input name="q" defaultValue={q} placeholder="Nome do produto" className="field-input h-9" />
        </FilterField>
        <FilterField label="Status">
          <select name="status" defaultValue={status} className="field-input h-9">
            <option value="">Todos</option>
            <option value="ativo">Ativos</option>
            <option value="inativo">Inativos</option>
          </select>
        </FilterField>
        <FilterField label="Estoque">
          <select name="estoque" defaultValue={estoque} className="field-input h-9">
            <option value="">Todos</option>
            <option value="ok">Em estoque</option>
            <option value="baixo">Estoque baixo</option>
            <option value="zerado">Sem estoque</option>
            <option value="pendente">Não informado</option>
          </select>
        </FilterField>
        <FilterField label="Marca">
          <select name="marca" defaultValue={marca} className="field-input h-9">
            <option value="">Todas</option>
            <option value="__sem">Sem marca</option>
            {(brands ?? []).map((b) => (
              <option key={b.name} value={b.name}>
                {b.name}
              </option>
            ))}
          </select>
        </FilterField>
      </FilterBar>

      {error ? (
        <p className="rounded-md bg-[#fbeaea] p-4 text-sm text-[#9b1c1c]">Não foi possível carregar os produtos.</p>
      ) : rows.length === 0 ? (
        <EmptyState
          icon={<PackageSearch className="size-10" strokeWidth={1.2} />}
          title={active ? "Nenhum produto encontrado" : "Nenhum produto cadastrado"}
          description={active ? "Ajuste os filtros para ver outros resultados." : "Comece cadastrando o primeiro perfume do catálogo."}
          action={!active && <LinkButton href="/admin/produtos/novo">Cadastrar produto</LinkButton>}
        />
      ) : (
        <>
          <p className="mb-3 text-xs text-grafite-soft">{formatNumber(total)} produto(s)</p>
          <TableWrap>
            <thead>
              <tr>
                <Th className="w-16">Imagem</Th>
                <Th>Nome</Th>
                <Th>Marca</Th>
                <Th>Preço</Th>
                <Th>Estoque</Th>
                <Th>Status</Th>
                <Th className="text-right">Ações</Th>
              </tr>
            </thead>
            <tbody>
              {rows.map((p) => (
                <tr key={p.product_id} className="hover:bg-marfim/50">
                  <Td>
                    <div className="relative size-12 overflow-hidden rounded border border-linha bg-white">
                      {p.cover_image ? (
                        <Image src={p.cover_image} alt="" fill sizes="48px" className="object-contain p-0.5" />
                      ) : (
                        <span className="flex size-full items-center justify-center font-serif text-xs text-dourado">LP</span>
                      )}
                    </div>
                  </Td>
                  <Td>
                    <Link href={`/admin/produtos/${p.product_id}`} className="font-medium text-grafite hover:text-bordo">
                      {p.name}
                    </Link>
                  </Td>
                  <Td className="text-grafite-soft">{p.brand_name ?? "—"}</Td>
                  <Td className="whitespace-nowrap">
                    {p.promotional_price ? (
                      <>
                        <span className="font-medium text-bordo">{formatCurrency(p.promotional_price)}</span>
                        <span className="ml-1.5 text-xs text-grafite-soft line-through">{formatCurrency(p.price)}</span>
                      </>
                    ) : (
                      formatCurrency(p.price)
                    )}
                  </Td>
                  <Td>
                    <div className="flex items-center gap-2">
                      {p.is_tracked && <span className="font-medium tabular-nums">{formatNumber(p.quantity)}</span>}
                      <StockStatusBadge status={p.stock_status} />
                    </div>
                  </Td>
                  <Td>
                    <span className={p.is_active ? "text-xs font-medium text-[#1f6b3a]" : "text-xs text-grafite-soft"}>{p.is_active ? "Ativo" : "Inativo"}</span>
                  </Td>
                  <Td className="text-right">
                    <ProductRowActions id={p.product_id} slug={p.slug} name={p.name} isActive={p.is_active} />
                  </Td>
                </tr>
              ))}
            </tbody>
          </TableWrap>
          <Pagination page={page} totalPages={Math.ceil(total / PER_PAGE)} hrefFor={(n) => hrefWith("/admin/produtos", sp, { pagina: n === 1 ? null : n })} />
        </>
      )}
    </>
  );
}
