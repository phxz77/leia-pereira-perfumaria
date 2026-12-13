import Link from "next/link";
import { Hero } from "@/components/home/hero";
import { CategoryShowcase } from "@/components/home/category-showcase";
import { SectionHeading } from "@/components/home/section-heading";
import { Differentials, InstitutionalBanner, PersonalServiceCta } from "@/components/home/institutional";
import { ProductGrid } from "@/components/products/product-card";
import { EmptyState } from "@/components/ui/empty-state";
import { getActiveCategories, getCatalogFacets, getStoreSettings, searchCatalog } from "@/lib/services/catalog";
import { isSupabaseConfigured } from "@/lib/env";
import type { CatalogProduct } from "@/types";

function ProductSection({
  id,
  eyebrow,
  title,
  description,
  href,
  products,
  whatsappNumber,
  tone = "light",
}: {
  id: string;
  eyebrow: string;
  title: string;
  description?: string;
  href: string;
  products: CatalogProduct[];
  whatsappNumber: string | null;
  tone?: "light" | "ivory";
}) {
  if (!products.length) return null;
  return (
    <section id={id} className={tone === "light" ? "bg-white py-20 md:py-24" : "py-20 md:py-24"}>
      <div className="container-luxe">
        <SectionHeading eyebrow={eyebrow} title={title} description={description} href={href} />
        <ProductGrid products={products} whatsappNumber={whatsappNumber} />
      </div>
    </section>
  );
}

export default async function HomePage() {
  const [settings, categories, collection, bestSellers, newArrivals, offers, facets] = await Promise.all([
    getStoreSettings(),
    getActiveCategories(),
    searchCatalog({ ordem: "relevancia" }, 8),
    searchCatalog({ maisVendidos: true, ordem: "mais_vendidos" }, 4),
    searchCatalog({ lancamentos: true, ordem: "lancamentos" }, 4),
    searchCatalog({ ofertas: true, ordem: "menor_preco" }, 4),
    getCatalogFacets(),
  ]);
  const wa = settings.whatsapp_number;

  return (
    <>
      <Hero />
      <CategoryShowcase categories={categories} />

      <ProductSection
        id="mais-vendidos"
        eyebrow="Os favoritos"
        title="Mais vendidos"
        href="/perfumes?ordem=mais_vendidos"
        products={bestSellers.products}
        whatsappNumber={wa}
      />

      <section className={bestSellers.products.length ? "py-20 md:py-24" : "bg-white py-20 md:py-24"}>
        <div className="container-luxe">
          <SectionHeading
            eyebrow="Nossa seleção"
            title="Fragrâncias em destaque"
            description="Perfumes escolhidos para marcar presença — consulte detalhes e disponibilidade pelo WhatsApp."
            href="/perfumes"
            linkLabel="Ver catálogo completo"
          />
          {collection.products.length ? (
            <ProductGrid products={collection.products} whatsappNumber={wa} priorityCount={2} />
          ) : (
            <EmptyState
              title={isSupabaseConfigured ? "Catálogo em atualização" : "Catálogo ainda não conectado"}
              description={
                isSupabaseConfigured
                  ? "Novas fragrâncias serão publicadas em breve."
                  : "Configure as variáveis do Supabase para exibir os produtos cadastrados."
              }
            />
          )}
        </div>
      </section>

      <ProductSection
        id="lancamentos"
        eyebrow="Novidades"
        title="Lançamentos"
        href="/perfumes?lancamentos=1"
        products={newArrivals.products}
        whatsappNumber={wa}
      />

      <InstitutionalBanner />

      <ProductSection
        id="ofertas"
        eyebrow="Condições especiais"
        title="Ofertas especiais"
        href="/perfumes?ofertas=1"
        products={offers.products}
        whatsappNumber={wa}
        tone="ivory"
      />

      {facets.brands.length > 0 && (
        <section className="bg-white py-16 md:py-20" aria-labelledby="marcas">
          <div className="container-luxe">
            <div className="mb-10 text-center">
              <p className="eyebrow mb-3">Casas de perfumaria</p>
              <h2 id="marcas" className="font-serif text-4xl text-bordo md:text-5xl">
                Marcas disponíveis
              </h2>
            </div>
            <ul className="flex flex-wrap items-center justify-center gap-x-10 gap-y-5">
              {facets.brands.map((b) => (
                <li key={b.slug}>
                  <Link
                    href={`/perfumes?marca=${b.slug}`}
                    className="font-serif text-2xl tracking-wide text-grafite/70 transition hover:text-vinho md:text-3xl"
                  >
                    {b.name}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </section>
      )}

      <Differentials />
      <PersonalServiceCta whatsappNumber={wa} message={settings.whatsapp_default_message} />
    </>
  );
}
