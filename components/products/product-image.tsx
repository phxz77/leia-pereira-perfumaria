import Image from "next/image";
import { cn } from "@/lib/utils/cn";

export function ProductImage({
  src,
  alt,
  sizes,
  priority,
  className,
}: {
  src: string | null;
  alt: string;
  sizes: string;
  priority?: boolean;
  className?: string;
}) {
  if (!src) {
    return (
      <div className={cn("absolute inset-0 flex flex-col items-center justify-center gap-3 bg-gradient-to-b from-[#f6f0e6] to-[#efe6d8]", className)}>
        <div className="relative size-16 opacity-80">
          <Image src="/logo/leia-pereira-monograma.png" alt="" fill sizes="64px" className="object-contain brightness-[0.55] sepia" />
        </div>
        <span className="text-[0.6rem] tracking-[0.3em] text-grafite-soft uppercase">Foto em breve</span>
      </div>
    );
  }
  return (
    <Image
      src={src}
      alt={alt}
      fill
      sizes={sizes}
      preload={priority}
      className={cn("object-contain transition-transform duration-700 ease-[var(--ease-luxe)]", className)}
    />
  );
}
