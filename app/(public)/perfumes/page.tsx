import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { SearchX, X } from "lucide-react";
import { FiltersPanel } from "@/components/catalog/filters-panel";
import { FiltersDrawer, SortSelect } from "@/components/catalog/catalog-controls";
import { Pagination } from "@/components/catalog/pagination";
import { ProductGrid } from "@/components/products/product-card";
import { EmptyState, Skeleton } from "@/components/ui/empty-state";
import { LinkButton } from "@/components/ui/button";
import { catalogHref, parseCatalogParams, type RawSearchParams } from "@/lib/catalog-params";
import { PAGE_SIZE, getActiveCategories, getCatalogFacets, getStoreSettings, searchCatalog } from "@/lib/services/catalog";
import { GENDER_LABELS, ORIGIN_LABELS, formatCurrency } from "@/lib/utils/format";
import { isSupabaseConfigured } from "@/lib/env";
import type { Gender, Origin } from "@/types";

export const metadata: Metadata = {
  title: "Perfumes",
  description: "Catálogo de perfumes femininos, masculinos, árabes, importados e nacionais da Leia Pereira Perfumaria.",
  alternates: { canonical: "/perfumes" },
};

export default function CatalogPage({ searchParams }: PageProps<"/perfumes">) {
  return (
    <>
      <div className="border-b border-linha bg-white">
        <div className="container-luxe py-10 md:py-14">
          <nav aria-label="Trilha" className="mb-4 text-[0.68rem] tracking-[0.2em] text-grafite-soft uppercase">
            <Link href="/" className="hover:text-bordo">
              Início
            </Link>
            <span className="mx-2 text-dourado">/</span>
            <span className="text-bordo">Perfumes</span>
          </nav>
          <Suspense fallback={<h1 className="font-serif text-5xl text-bordo">Perfumes</h1>}>
            <CatalogTitle searchParams={searchParams} />
          </Suspense>
        </div>
      </div>
      <Suspense fallback={<CatalogSkeleton />}>
        <CatalogContent searchParams={searchParams} />
      </Suspense>
    </>
  );
}

async function CatalogTitle({ searchParams }: { searchParams: Promise<RawSearchParams> }) {
  const { filters } = parseCatalogParams(await searchParams);
  const categories = await getActiveCategories();
  let title = "Todos os perfumes";
  let subtitle = "Explore nossa seleção de fragrâncias nacionais, importadas e árabes.";
  if (filters.q) {
    title = `Resultados para “${filters.q}”`;
    subtitle = "Busca por nome do perfume ou marca.";
  } else if (filters.categoria) {
    const c = categories.find((x) => x.slug === filters.categoria);
    title = c ? `Perfumes ${c.name.toLowerCase()}` : "Categoria";
    subtitle = c?.description ?? subtitle;
  } else if (filters.ofertas) {
    title = "Ofertas especiais";
    subtitle = "Fragrâncias com preço promocional por tempo limitado.";
  } else if (filters.lancamentos) {
    title = "Lançamentos";
  } else if (filters.ordem === "mais_vendidos") {
    title = "Mais vendidos";
  }
  return (
    <>
      <h1 className="font-serif text-4xl text-bordo md:text-6xl">{title}</h1>
      <p className="mt-3 max-w-2xl text-sm text-grafite-soft">{subtitle}</p>
    </>
  );
}

async function CatalogContent({ searchParams }: { searchParams: Promise<RawSearchParams> }) {
  const { filters, params } = parseCatalogParams(await searchParams);
  const [settings, categories, facets, result] = await Promise.all([
    getStoreSettings(),
    getActiveCategories(),
    getCatalogFacets(),
    searchCatalog(filters),
  ]);

  const page = filters.pagina ?? 1;
  const totalPages = Math.max(1, Math.ceil(result.total / PAGE_SIZE));

  const chips: { label: string; key: string }[] = [];
  if (params.q) chips.push({ label: `Busca: ${params.q}`, key: "q" });
  if (params.categoria) chips.push({ label: categories.find((c) => c.slug === params.categoria)?.name ?? params.categoria, key: "categoria" });
  if (params.marca) chips.push({ label: facets.brands.find((b) => b.slug === params.marca)?.name ?? params.marca, key: "marca" });
  if (filters.genero) chips.push({ label: GENDER_LABELS[filters.genero as Gender], key: "genero" });
  if (filters.origem) chips.push({ label: ORIGIN_LABELS[filters.origem as Origin], key: "origem" });
  if (params.familia) chips.push({ label: params.familia, key: "familia" });
  if (filters.min !== undefined) chips.push({ label: `A partir de ${formatCurrency(filters.min)}`, key: "min" });
  if (filters.max !== undefined) chips.push({ label: `Até ${formatCurrency(filters.max)}`, key: "max" });
  if (filters.disponibilidade) chips.push({ label: filters.disponibilidade === "disponivel" ? "Disponível" : "Sob consulta", key: "disponibilidade" });
  if (filters.ofertas) chips.push({ label: "Ofertas", key: "ofertas" });
  if (filters.lancamentos) chips.push({ label: "Lançamentos", key: "lancamentos" });

  const filterKey = JSON.stringify(params);

  return (
    <div className="container-luxe grid gap-8 py-10 lg:grid-cols-[15rem_1fr] lg:gap-12 lg:py-14">
      <div className="lg:sticky lg:top-44 lg:self-start">
        <FiltersDrawer activeCount={chips.length} filterKey={filterKey}>
          <FiltersPanel params={params} categories={categories} facets={facets} />
        </FiltersDrawer>
      </div>

      <div>
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
          <p className="text-sm text-grafite-soft" aria-live="polite">
            {result.total === 1 ? "1 perfume encontrado" : `${result.total} perfumes encontrados`}
          </p>
          <SortSelect params={params} />
        </div>

        {chips.length > 0 && (
          <div className="mb-6 flex flex-wrap items-center gap-2">
            {chips.map((c) => (
              <Link
                key={c.key}
                href={catalogHref(params, { [c.key]: null })}
                scroll={false}
                className="inline-flex items-center gap-1.5 rounded-full border border-dourado/40 bg-white px-3 py-1.5 text-xs text-bordo transition hover:border-vinho"
              >
                {c.label} <X className="size-3" aria-label="remover filtro" />
              </Link>
            ))}
            <Link href="/perfumes" className="ml-1 text-xs text-grafite-soft underline-offset-4 hover:text-bordo hover:underline">
              Limpar tudo
            </Link>
          </div>
        )}

        {result.products.length > 0 ? (
          <>
            <ProductGrid products={result.products} whatsappNumber={settings.whatsapp_number} priorityCount={2} />
            <Pagination page={page} totalPages={totalPages} hrefFor={(p) => catalogHref(params, { pagina: String(p) })} />
          </>
        ) : (
          <EmptyState
            icon={<SearchX className="size-10" strokeWidth={1.2} />}
            title={!isSupabaseConfigured ? "Catálogo ainda não conectado" : result.error ? "Não foi possível carregar o catálogo" : "Nenhum perfume encontrado"}
            description={
              !isSupabaseConfigured
                ? "Configure as variáveis do Supabase para exibir os produtos cadastrados."
                : result.error
                  ? "Tente novamente em instantes."
                  : "Ajuste os filtros ou faça uma nova busca. Se preferir, fale com a nossa equipe pelo WhatsApp."
            }
            action={chips.length ? <LinkButton href="/perfumes" variant="outline">Ver todos os perfumes</LinkButton> : undefined}
          />
        )}
      </div>
    </div>
  );
}

function CatalogSkeleton() {
  return (
    <div className="container-luxe grid gap-8 py-10 lg:grid-cols-[15rem_1fr] lg:gap-12 lg:py-14">
      <div className="hidden space-y-3 lg:block">
        {Array.from({ length: 8 }).map((_, i) => (
          <Skeleton key={i} className="h-8" />
        ))}
      </div>
      <div className="grid grid-cols-2 gap-3 sm:gap-5 lg:grid-cols-3 xl:grid-cols-4">
        {Array.from({ length: 8 }).map((_, i) => (
          <Skeleton key={i} className="aspect-[3/5]" />
        ))}
      </div>
    </div>
  );
}
