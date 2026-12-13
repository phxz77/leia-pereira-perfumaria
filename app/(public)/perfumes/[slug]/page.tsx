import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { MessageCircle, Truck, CreditCard } from "lucide-react";
import { ProductGallery } from "@/components/products/product-gallery";
import { AvailabilityBadge, PriceTag, ProductTags, discountPercent } from "@/components/products/product-badges";
import { WhatsAppProductButton } from "@/components/products/whatsapp-button";
import { ProductGrid } from "@/components/products/product-card";
import { Skeleton } from "@/components/ui/empty-state";
import { getProductBySlug, getRelatedProducts, getStoreSettings } from "@/lib/services/catalog";
import { CONCENTRATION_LABELS, GENDER_LABELS, ORIGIN_LABELS } from "@/lib/utils/format";
import { siteUrl } from "@/lib/env";
import type { CatalogProduct } from "@/types";

export async function generateMetadata({ params }: PageProps<"/perfumes/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const data = await getProductBySlug(slug);
  if (!data) return { title: "Perfume não encontrado" };
  const { product, images } = data;
  const description =
    product.description?.slice(0, 160) ??
    `${product.name}${product.brand_name ? ` — ${product.brand_name}` : ""}. Consulte disponibilidade e condições pelo WhatsApp na Leia Pereira Perfumaria.`;
  return {
    title: product.name,
    description,
    alternates: { canonical: `/perfumes/${product.slug}` },
    openGraph: {
      title: product.name,
      description,
      images: images[0] ? [{ url: images[0].url, alt: product.name }] : undefined,
    },
  };
}

export default function ProductPage({ params }: PageProps<"/perfumes/[slug]">) {
  return (
    <Suspense fallback={<ProductSkeleton />}>
      <ProductContent params={params} />
    </Suspense>
  );
}

async function ProductContent({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const [data, settings] = await Promise.all([getProductBySlug(slug), getStoreSettings()]);
  if (!data) notFound();
  const { product, images, categories } = data;
  const off = discountPercent(product.price, product.promotional_price);

  const specs: [string, string | null][] = [
    ["Marca", product.brand_name],
    ["Volume", product.volume_ml ? `${product.volume_ml} ml` : null],
    ["Concentração", product.concentration ? CONCENTRATION_LABELS[product.concentration] : null],
    ["Gênero", product.gender ? GENDER_LABELS[product.gender] : null],
    ["Origem", product.origin ? ORIGIN_LABELS[product.origin] : null],
    ["Família olfativa", product.olfactory_family],
  ];
  const filledSpecs = specs.filter(([, v]) => v);

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: product.name,
    image: images.map((i) => (i.url.startsWith("http") ? i.url : `${siteUrl}${i.url}`)),
    description: product.description ?? undefined,
    brand: product.brand_name ? { "@type": "Brand", name: product.brand_name } : undefined,
    offers: {
      "@type": "Offer",
      priceCurrency: "BRL",
      price: product.effective_price.toFixed(2),
      url: `${siteUrl}/perfumes/${product.slug}`,
      ...(product.availability === "disponivel" || product.availability === "ultimas_unidades"
        ? { availability: "https://schema.org/InStock" }
        : product.availability === "indisponivel"
          ? { availability: "https://schema.org/OutOfStock" }
          : {}),
    },
  };

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />
      <div className="container-luxe py-8 md:py-12">
        <nav aria-label="Trilha" className="mb-8 text-[0.68rem] tracking-[0.2em] text-grafite-soft uppercase">
          <Link href="/" className="hover:text-bordo">
            Início
          </Link>
          <span className="mx-2 text-dourado">/</span>
          <Link href="/perfumes" className="hover:text-bordo">
            Perfumes
          </Link>
          <span className="mx-2 text-dourado">/</span>
          <span className="text-bordo">{product.name}</span>
        </nav>

        <div className="grid gap-10 lg:grid-cols-[1.05fr_1fr] lg:gap-16">
          <div className="relative">
            <ProductGallery images={images} name={product.name} />
            <ProductTags product={product} className="absolute top-3 left-3 md:left-[6.5rem]" />
          </div>

          <div className="lg:pt-4">
            {product.brand_name && (
              <Link
                href={`/perfumes?marca=${product.brand_slug}`}
                className="text-[0.7rem] font-medium tracking-[0.3em] text-dourado-escuro uppercase hover:text-vinho"
              >
                {product.brand_name}
              </Link>
            )}
            <h1 className="mt-2 font-serif text-4xl leading-tight text-bordo md:text-5xl">{product.name}</h1>
            {product.volume_ml && <p className="mt-2 text-sm text-grafite-soft">{product.volume_ml} ml</p>}

            <div className="my-6 h-px w-20 bg-dourado/70" />

            <PriceTag price={product.price} promotionalPrice={product.promotional_price} size="lg" />
            {off > 0 && <p className="mt-1 text-xs font-medium text-vinho">Economize {off}% nesta oferta</p>}
            <div className="mt-4">
              <AvailabilityBadge value={product.availability} />
            </div>

            <div className="mt-8 space-y-3">
              {settings.whatsapp_number ? (
                <>
                  <WhatsAppProductButton whatsappNumber={settings.whatsapp_number} productName={product.name} price={product.effective_price} size="lg" />
                  <p className="text-center text-xs text-grafite-soft">
                    Você será direcionado ao WhatsApp com uma mensagem sobre este perfume. A venda é confirmada no atendimento.
                  </p>
                </>
              ) : (
                <p className="rounded-sm border border-linha bg-white p-4 text-sm text-grafite-soft">
                  O atendimento pelo WhatsApp estará disponível em breve.
                </p>
              )}
            </div>

            {product.description && (
              <div className="mt-10">
                <h2 className="mb-3 font-serif text-2xl text-bordo">Sobre a fragrância</h2>
                <div className="space-y-3 text-sm leading-relaxed whitespace-pre-line text-grafite">{product.description}</div>
              </div>
            )}

            {filledSpecs.length > 0 && (
              <div className="mt-10">
                <h2 className="mb-3 font-serif text-2xl text-bordo">Ficha técnica</h2>
                <dl className="divide-y divide-linha border-y border-linha">
                  {filledSpecs.map(([k, v]) => (
                    <div key={k} className="grid grid-cols-[9rem_1fr] gap-4 py-3 text-sm">
                      <dt className="text-grafite-soft">{k}</dt>
                      <dd className="text-grafite">{v}</dd>
                    </div>
                  ))}
                </dl>
              </div>
            )}

            {categories.length > 0 && (
              <div className="mt-6 flex flex-wrap gap-2">
                {categories.map((c) => (
                  <Link
                    key={c.slug}
                    href={`/perfumes?categoria=${c.slug}`}
                    className="rounded-full border border-linha bg-white px-3 py-1 text-xs text-grafite-soft hover:border-dourado hover:text-bordo"
                  >
                    {c.name}
                  </Link>
                ))}
              </div>
            )}

            {(settings.delivery_info || settings.payment_info) && (
              <div className="mt-10 grid gap-4 sm:grid-cols-2">
                {settings.delivery_info && (
                  <div className="rounded-sm border border-linha bg-white p-4">
                    <Truck className="mb-2 size-5 text-dourado" strokeWidth={1.5} />
                    <h3 className="font-serif text-lg text-bordo">Entrega</h3>
                    <p className="mt-1 text-xs leading-relaxed whitespace-pre-line text-grafite-soft">{settings.delivery_info}</p>
                  </div>
                )}
                {settings.payment_info && (
                  <div className="rounded-sm border border-linha bg-white p-4">
                    <CreditCard className="mb-2 size-5 text-dourado" strokeWidth={1.5} />
                    <h3 className="font-serif text-lg text-bordo">Pagamento</h3>
                    <p className="mt-1 text-xs leading-relaxed whitespace-pre-line text-grafite-soft">{settings.payment_info}</p>
                  </div>
                )}
              </div>
            )}

            {!product.description && filledSpecs.length === 0 && (
              <p className="mt-10 flex items-start gap-2 text-sm text-grafite-soft">
                <MessageCircle className="mt-0.5 size-4 shrink-0 text-dourado" />
                Detalhes da fragrância, notas olfativas e volume podem ser consultados no atendimento.
              </p>
            )}
          </div>
        </div>
      </div>

      <Suspense fallback={null}>
        <RelatedProducts product={product} whatsappNumber={settings.whatsapp_number} />
      </Suspense>
    </>
  );
}

async function RelatedProducts({
  product,
  whatsappNumber,
}: {
  product: CatalogProduct;
  whatsappNumber: string | null;
}) {
  const related = await getRelatedProducts(product);
  if (!related.length) return null;
  return (
    <section className="border-t border-linha bg-white py-16 md:py-20" aria-labelledby="relacionados">
      <div className="container-luxe">
        <p className="eyebrow mb-3">Você também pode gostar</p>
        <h2 id="relacionados" className="mb-10 font-serif text-4xl text-bordo">
          Produtos relacionados
        </h2>
        <ProductGrid products={related} whatsappNumber={whatsappNumber} />
      </div>
    </section>
  );
}

function ProductSkeleton() {
  return (
    <div className="container-luxe grid gap-10 py-12 lg:grid-cols-2">
      <Skeleton className="aspect-[4/5]" />
      <div className="space-y-4">
        <Skeleton className="h-4 w-24" />
        <Skeleton className="h-12 w-3/4" />
        <Skeleton className="h-10 w-40" />
        <Skeleton className="h-12 w-full" />
      </div>
    </div>
  );
}
