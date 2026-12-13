import Image from "next/image";
import { LinkButton } from "@/components/ui/button";

const HERO_IMAGES = [
  { src: "/images/products/lattafa-al-noble-ameer.webp", alt: "Lattafa Al Noble Ameer" },
  { src: "/images/products/lattafa-yara-elixir-edp.webp", alt: "Lattafa Yara Elixir EDP" },
  { src: "/images/products/badee-al-oud-amethyst-edp.webp", alt: "Badee Al Oud Amethyst EDP" },
];

export function Hero() {
  return (
    <section className="relative overflow-hidden bg-bordo text-marfim">
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_75%_20%,rgba(196,154,85,0.18),transparent_55%),radial-gradient(ellipse_at_10%_90%,rgba(89,21,30,0.9),transparent_60%)]"
      />
      <div className="container-luxe relative grid items-center gap-12 py-14 md:py-20 lg:grid-cols-[1.05fr_1fr] lg:py-24">
        <div className="max-w-xl animate-fade-up">
          <p className="eyebrow mb-6">Leia Pereira Perfumaria</p>
          <h1 className="font-serif text-[2.6rem] leading-[1.05] text-marfim sm:text-6xl lg:text-[4.4rem]">
            Uma essência.
            <br />
            Uma assinatura.
            <br />
            <em className="text-dourado not-italic">Uma presença.</em>
          </h1>
          <div className="my-8 h-px w-24 bg-dourado/70" />
          <p className="max-w-md text-sm leading-relaxed text-champagne/85 sm:text-base">
            Descubra fragrâncias que revelam sua personalidade. Encontre perfumes nacionais e importados selecionados especialmente para você.
          </p>
          <div className="mt-10">
            <LinkButton href="/perfumes" variant="gold" size="lg">
              Explorar fragrâncias
            </LinkButton>
          </div>
        </div>

        <div className="relative mx-auto h-[22rem] w-full max-w-md sm:h-[28rem] lg:h-[34rem] lg:max-w-none" aria-hidden>
          <div className="absolute top-6 left-1/2 h-[88%] w-[56%] -translate-x-1/2 overflow-hidden rounded-t-full border border-dourado/50 bg-black shadow-2xl">
            <Image src={HERO_IMAGES[0].src} alt="" fill preload sizes="(min-width: 1024px) 320px, 56vw" className="object-cover" />
          </div>
          <div className="absolute bottom-0 left-0 h-[52%] w-[36%] overflow-hidden rounded-t-full border border-dourado/40 bg-white shadow-xl">
            <Image src={HERO_IMAGES[1].src} alt="" fill sizes="(min-width: 1024px) 200px, 36vw" className="object-cover" />
          </div>
          <div className="absolute right-0 bottom-10 h-[52%] w-[36%] overflow-hidden rounded-t-full border border-dourado/40 bg-white shadow-xl">
            <Image src={HERO_IMAGES[2].src} alt="" fill sizes="(min-width: 1024px) 200px, 36vw" className="object-cover" />
          </div>
          <div className="absolute top-0 left-1/2 h-full w-px -translate-x-1/2 bg-gradient-to-b from-dourado/0 via-dourado/30 to-dourado/0" />
        </div>
      </div>
    </section>
  );
}
