import { Badge } from "@/components/ui/badge";
import { AVAILABILITY_LABELS, formatCurrency } from "@/lib/utils/format";
import { cn } from "@/lib/utils/cn";
import type { Availability, CatalogProduct } from "@/types";

export function AvailabilityBadge({ value, className }: { value: Availability; className?: string }) {
  const tone = value === "disponivel" ? "success" : value === "ultimas_unidades" ? "warning" : value === "indisponivel" ? "danger" : "neutral";
  return (
    <Badge tone={tone} className={className}>
      <span
        className={cn(
          "size-1.5 rounded-full",
          tone === "success" && "bg-[#1f6b3a]",
          tone === "warning" && "bg-[#c78500]",
          tone === "danger" && "bg-[#9b1c1c]",
          tone === "neutral" && "bg-grafite-soft"
        )}
      />
      {AVAILABILITY_LABELS[value]}
    </Badge>
  );
}

export function discountPercent(price: number, promo: number | null) {
  if (!promo || promo >= price) return 0;
  return Math.round((1 - promo / price) * 100);
}

export function ProductTags({ product, className }: { product: CatalogProduct; className?: string }) {
  const off = discountPercent(product.price, product.promotional_price);
  const tags: { label: string; tone: "bordo" | "gold" }[] = [];
  if (off > 0) tags.push({ label: `Oferta −${off}%`, tone: "bordo" });
  if (product.is_new_arrival) tags.push({ label: "Lançamento", tone: "gold" });
  if (product.is_best_seller) tags.push({ label: "Mais vendido", tone: "gold" });
  else if (product.is_featured) tags.push({ label: "Destaque", tone: "gold" });
  if (!tags.length) return null;
  return (
    <div className={cn("flex flex-wrap gap-1.5", className)}>
      {tags.map((t) => (
        <span
          key={t.label}
          className={cn(
            "rounded-sm px-2 py-1 text-[0.6rem] font-medium tracking-[0.16em] uppercase",
            t.tone === "bordo" ? "bg-bordo text-champagne" : "bg-champagne text-bordo"
          )}
        >
          {t.label}
        </span>
      ))}
    </div>
  );
}

export function PriceTag({
  price,
  promotionalPrice,
  size = "md",
}: {
  price: number;
  promotionalPrice: number | null;
  size?: "md" | "lg";
}) {
  const hasPromo = promotionalPrice !== null && promotionalPrice < price;
  return (
    <div className="flex flex-wrap items-baseline gap-x-2.5 gap-y-0.5">
      {hasPromo && (
        <span className={cn("text-grafite-soft line-through", size === "lg" ? "text-base" : "text-xs")}>
          {formatCurrency(price)}
        </span>
      )}
      <span className={cn("font-serif font-semibold text-bordo", size === "lg" ? "text-4xl" : "text-2xl")}>
        {formatCurrency(hasPromo ? promotionalPrice : price)}
      </span>
    </div>
  );
}
