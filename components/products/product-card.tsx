import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import type { CatalogProduct } from "@/types";
import { AvailabilityBadge, PriceTag, ProductTags } from "./product-badges";
import { ProductImage } from "./product-image";
import { WhatsAppProductButton } from "./whatsapp-button";

export function ProductCard({
  product,
  whatsappNumber,
  priority,
}: {
  product: CatalogProduct;
  whatsappNumber: string | null;
  priority?: boolean;
}) {
  const href = `/perfumes/${product.slug}`;
  return (
    <article className="group flex h-full flex-col overflow-hidden rounded-sm border border-linha bg-white transition-shadow duration-500 hover:shadow-[0_18px_40px_-24px_rgba(53,9,15,0.45)]">
      <Link href={href} className="relative block aspect-[4/5] overflow-hidden bg-white" aria-label={`Ver detalhes de ${product.name}`}>
        <ProductImage
          src={product.cover_image}
          alt={product.name}
          priority={priority}
          sizes="(min-width: 1280px) 290px, (min-width: 1024px) 25vw, (min-width: 640px) 33vw, 50vw"
          className="group-hover:scale-[1.04]"
        />
        <ProductTags product={product} className="absolute top-3 left-3" />
      </Link>
      <div className="flex flex-1 flex-col gap-3 border-t border-linha/70 p-4 sm:p-5">
        <div className="space-y-1">
          <p className="text-[0.62rem] font-medium tracking-[0.26em] text-dourado-escuro uppercase">{product.brand_name ?? "\u00a0"}</p>
          <h3 className="font-serif text-xl leading-tight text-grafite sm:text-[1.35rem]">
            <Link href={href} className="hover:text-vinho">
              {product.name}
            </Link>
          </h3>
          {product.volume_ml && <p className="text-xs text-grafite-soft">{product.volume_ml} ml</p>}
        </div>
        <div className="mt-auto space-y-3">
          <PriceTag price={product.price} promotionalPrice={product.promotional_price} />
          <AvailabilityBadge value={product.availability} />
          <div className="grid gap-2">
            <WhatsAppProductButton whatsappNumber={whatsappNumber} productName={product.name} price={product.effective_price} size="sm" />
            <Link
              href={href}
              className="inline-flex h-9 items-center justify-center gap-1 text-[0.65rem] font-medium tracking-[0.18em] text-bordo uppercase transition hover:text-dourado-escuro"
            >
              Ver detalhes <ArrowUpRight className="size-3.5" />
            </Link>
          </div>
        </div>
      </div>
    </article>
  );
}

export function ProductGrid({
  products,
  whatsappNumber,
  priorityCount = 0,
}: {
  products: CatalogProduct[];
  whatsappNumber: string | null;
  priorityCount?: number;
}) {
  return (
    <div className="grid grid-cols-2 gap-3 sm:gap-5 lg:grid-cols-3 xl:grid-cols-4">
      {products.map((p, i) => (
        <ProductCard key={p.id} product={p} whatsappNumber={whatsappNumber} priority={i < priorityCount} />
      ))}
    </div>
  );
}
