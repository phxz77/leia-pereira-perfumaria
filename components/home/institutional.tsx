import Image from "next/image";
import { Gem, MessageCircleHeart, ShieldCheck, Sparkles } from "lucide-react";
import { buildWhatsAppLink } from "@/lib/whatsapp";
import { WhatsAppIcon } from "@/components/ui/icons";
import { buttonClasses } from "@/components/ui/button";
import { SectionHeading } from "./section-heading";

export function InstitutionalBanner() {
  return (
    <section className="relative overflow-hidden bg-vinho text-marfim">
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,rgba(196,154,85,0.16),transparent_65%)]" aria-hidden />
      <div className="container-luxe relative flex flex-col items-center py-20 text-center md:py-28">
        <div className="relative mb-8 size-20 opacity-90">
          <Image src="/logo/leia-pereira-monograma.png" alt="" fill sizes="80px" className="object-contain" />
        </div>
        <p className="gold-divider eyebrow mb-6">Nossa essência</p>
        <blockquote className="max-w-3xl font-serif text-3xl leading-snug italic sm:text-4xl md:text-5xl">
          “Mais do que fragrâncias, experiências que permanecem na memória.”
        </blockquote>
      </div>
    </section>
  );
}

const DIFFERENTIALS = [
  {
    icon: MessageCircleHeart,
    title: "Atendimento personalizado",
    text: "Tire dúvidas e receba indicações diretamente pelo WhatsApp, no seu tempo.",
  },
  {
    icon: Gem,
    title: "Curadoria de fragrâncias",
    text: "Perfumes selecionados com cuidado para revelar a sua personalidade.",
  },
  {
    icon: Sparkles,
    title: "Nacionais, importados e árabes",
    text: "Uma seleção que vai das casas brasileiras às tradicionais perfumarias árabes.",
  },
  {
    icon: ShieldCheck,
    title: "Informação transparente",
    text: "Preços e disponibilidade atualizados pela própria loja no catálogo.",
  },
];

export function Differentials() {
  return (
    <section className="border-y border-linha bg-white py-16 md:py-20" aria-label="Diferenciais">
      <div className="container-luxe grid gap-10 sm:grid-cols-2 lg:grid-cols-4">
        {DIFFERENTIALS.map(({ icon: Icon, title, text }) => (
          <div key={title} className="flex flex-col items-center text-center">
            <span className="mb-5 inline-flex size-14 items-center justify-center rounded-full border border-dourado/40 text-dourado">
              <Icon className="size-6" strokeWidth={1.4} />
            </span>
            <h3 className="font-serif text-2xl text-bordo">{title}</h3>
            <p className="mt-2 max-w-xs text-sm leading-relaxed text-grafite-soft">{text}</p>
          </div>
        ))}
      </div>
    </section>
  );
}

export function PersonalServiceCta({ whatsappNumber, message }: { whatsappNumber: string | null; message: string | null }) {
  const href = buildWhatsAppLink(
    whatsappNumber,
    message || "Olá! Gostaria de uma indicação de perfume personalizada."
  );
  return (
    <section className="container-luxe py-20 md:py-24">
      <div className="relative overflow-hidden rounded-sm bg-bordo px-6 py-14 text-center text-marfim md:px-16 md:py-20">
        <div className="pointer-events-none absolute inset-4 rounded-sm border border-dourado/25" aria-hidden />
        <SectionHeading
          eyebrow="Atendimento personalizado"
          title="Não sabe qual fragrância escolher?"
          description="Conte o que você procura — ocasião, notas preferidas ou um perfume que ama — e receba indicações pensadas para você."
          align="center"
          light
        />
        {href ? (
          <a href={href} target="_blank" rel="noopener noreferrer" className={buttonClasses("gold", "lg", "relative")}>
            <WhatsAppIcon className="size-4" /> Falar com uma consultora
          </a>
        ) : (
          <p className="relative text-sm text-champagne/70">O canal de atendimento pelo WhatsApp estará disponível em breve.</p>
        )}
      </div>
    </section>
  );
}
