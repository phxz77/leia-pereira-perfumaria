"use client";

import Image from "next/image";
import { useState } from "react";
import { cn } from "@/lib/utils/cn";
import { ProductImage } from "./product-image";

export function ProductGallery({ images, name }: { images: { id: string; url: string; alt_text: string | null }[]; name: string }) {
  const [active, setActive] = useState(0);
  const current = images[active];

  return (
    <div className="flex flex-col gap-3 md:flex-row-reverse">
      <div className="relative aspect-[4/5] flex-1 overflow-hidden rounded-sm border border-linha bg-white">
        <ProductImage
          src={current?.url ?? null}
          alt={current?.alt_text || name}
          priority
          sizes="(min-width: 1024px) 560px, 100vw"
          className="p-2"
        />
      </div>
      {images.length > 1 && (
        <div className="flex gap-2 overflow-x-auto md:w-20 md:flex-col md:overflow-visible" role="tablist" aria-label="Fotos do produto">
          {images.map((img, i) => (
            <button
              key={img.id}
              type="button"
              role="tab"
              aria-selected={i === active}
              aria-label={`Foto ${i + 1}`}
              onClick={() => setActive(i)}
              className={cn(
                "relative aspect-square w-20 shrink-0 overflow-hidden rounded-sm border bg-white transition",
                i === active ? "border-dourado ring-1 ring-dourado" : "border-linha opacity-70 hover:opacity-100"
              )}
            >
              <Image src={img.url} alt="" fill sizes="80px" className="object-contain p-1" />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
