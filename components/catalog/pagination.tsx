import Link from "next/link";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils/cn";

export function Pagination({
  page,
  totalPages,
  hrefFor,
}: {
  page: number;
  totalPages: number;
  hrefFor: (page: number) => string;
}) {
  if (totalPages <= 1) return null;
  const pages = Array.from({ length: totalPages }, (_, i) => i + 1).filter(
    (p) => p === 1 || p === totalPages || Math.abs(p - page) <= 1
  );
  const items: (number | "gap")[] = [];
  pages.forEach((p, i) => {
    if (i > 0 && p - pages[i - 1] > 1) items.push("gap");
    items.push(p);
  });

  const base = "inline-flex size-10 items-center justify-center rounded-sm text-sm transition";
  return (
    <nav aria-label="Paginação" className="mt-12 flex items-center justify-center gap-1.5">
      {page > 1 ? (
        <Link href={hrefFor(page - 1)} className={cn(base, "border border-linha bg-white hover:border-dourado")} aria-label="Página anterior">
          <ChevronLeft className="size-4" />
        </Link>
      ) : (
        <span className={cn(base, "border border-linha opacity-40")} aria-hidden>
          <ChevronLeft className="size-4" />
        </span>
      )}
      {items.map((it, i) =>
        it === "gap" ? (
          <span key={`gap-${i}`} className="px-1 text-grafite-soft">
            …
          </span>
        ) : (
          <Link
            key={it}
            href={hrefFor(it)}
            aria-current={it === page ? "page" : undefined}
            className={cn(base, it === page ? "bg-bordo text-champagne" : "border border-linha bg-white hover:border-dourado")}
          >
            {it}
          </Link>
        )
      )}
      {page < totalPages ? (
        <Link href={hrefFor(page + 1)} className={cn(base, "border border-linha bg-white hover:border-dourado")} aria-label="Próxima página">
          <ChevronRight className="size-4" />
        </Link>
      ) : (
        <span className={cn(base, "border border-linha opacity-40")} aria-hidden>
          <ChevronRight className="size-4" />
        </span>
      )}
    </nav>
  );
}
