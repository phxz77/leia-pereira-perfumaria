import Image from "next/image";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import type { Category } from "@/types";
import { cn } from "@/lib/utils/cn";
import { SectionHeading } from "./section-heading";

export function CategoryShowcase({ categories }: { categories: Category[] }) {
  if (!categories.length) return null;
  return (
    <section className="container-luxe py-20 md:py-24" aria-labelledby="categorias">
      <SectionHeading eyebrow="Coleções" title="Encontre sua fragrância" align="center" />
      <div className="grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3 lg:grid-cols-5">
        {categories.map((c, i) => (
          <Link
            key={c.id}
            href={`/perfumes?categoria=${c.slug}`}
            className={cn(
              "group relative flex aspect-[3/4] flex-col justify-end overflow-hidden rounded-sm bg-bordo p-5 text-marfim",
              i === 0 && categories.length % 2 === 1 && "col-span-2 aspect-[3/2] md:col-span-1 md:aspect-[3/4]"
            )}
          >
            {c.image_url ? (
              <>
                <Image
                  src={c.image_url}
                  alt=""
                  fill
                  sizes="(min-width: 1024px) 20vw, 50vw"
                  className="object-cover transition-transform duration-700 group-hover:scale-105"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-bordo-900/90 via-bordo/30 to-transparent" />
              </>
            ) : (
              <>
                <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_25%,rgba(196,154,85,0.22),transparent_60%)]" />
                <div className="absolute top-[14%] left-1/2 size-24 -translate-x-1/2 opacity-60 transition-opacity duration-500 group-hover:opacity-90 sm:size-28">
                  <Image src="/logo/leia-pereira-monograma.png" alt="" fill sizes="112px" className="object-contain" />
                </div>
              </>
            )}
            <div className="pointer-events-none absolute inset-3 rounded-sm border border-dourado/30 transition-colors duration-500 group-hover:border-dourado/70" />
            <div id={i === 0 ? "categorias" : undefined} className="relative">
              <p className="mb-1 text-[0.6rem] tracking-[0.3em] text-dourado uppercase">Perfumes</p>
              <h3 className="font-serif text-2xl leading-tight sm:text-3xl">{c.name}</h3>
              <span className="mt-3 inline-flex items-center gap-1.5 text-[0.62rem] tracking-[0.2em] text-champagne/80 uppercase transition group-hover:text-dourado">
                Explorar <ArrowRight className="size-3" />
              </span>
            </div>
          </Link>
        ))}
      </div>
    </section>
  );
}
