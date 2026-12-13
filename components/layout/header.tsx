import Image from "next/image";
import Link from "next/link";
import { DEFAULT_LOGO, getActiveCategories, getStoreSettings } from "@/lib/services/catalog";
import { buildWhatsAppLink } from "@/lib/whatsapp";
import { WhatsAppIcon } from "@/components/ui/icons";
import { HeaderSearch } from "./header-search";
import { MobileMenu, type NavItem } from "./mobile-menu";

export async function Header() {
  const [settings, categories] = await Promise.all([getStoreSettings(), getActiveCategories()]);
  const whatsapp = buildWhatsAppLink(settings.whatsapp_number, settings.whatsapp_default_message);
  const logo = settings.logo_url || DEFAULT_LOGO;

  const nav: NavItem[] = [
    { label: "Início", href: "/" },
    ...categories.filter((c) => c.show_in_menu).map((c) => ({ label: c.name, href: `/perfumes?categoria=${c.slug}` })),
    { label: "Ofertas", href: "/perfumes?ofertas=1" },
  ];

  return (
    <header className="sticky top-0 z-40 bg-bordo text-champagne shadow-[0_1px_0_rgba(196,154,85,0.25)]">
      <div className="hidden border-b border-dourado/15 bg-bordo-900 md:block">
        <div className="container-luxe flex h-9 items-center justify-between text-[0.68rem] tracking-[0.2em] text-champagne/80 uppercase">
          <span>Perfumes nacionais, importados e árabes</span>
          <span>{settings.business_hours ? `Atendimento: ${settings.business_hours}` : "Atendimento personalizado pelo WhatsApp"}</span>
        </div>
      </div>

      <div className="container-luxe grid h-20 grid-cols-[1fr_auto_1fr] items-center gap-3 md:h-24">
        <div className="flex items-center gap-2">
          <MobileMenu items={nav} whatsappHref={whatsapp} instagramHref={settings.instagram_url} logoUrl={logo} storeName={settings.store_name} />
          <div className="hidden w-full max-w-xs md:block">
            <HeaderSearch variant="inline" />
          </div>
        </div>

        <Link href="/" className="relative block h-16 w-[5.5rem] md:h-20 md:w-[6.75rem]" aria-label={`${settings.store_name} — página inicial`}>
          <Image
            src={logo}
            alt={settings.store_name}
            fill
            preload
            sizes="(min-width: 768px) 108px, 88px"
            className="object-contain"
          />
        </Link>

        <div className="flex items-center justify-end gap-1">
          <div className="md:hidden">
            <HeaderSearch variant="icon" />
          </div>
          {whatsapp ? (
            <a
              href={whatsapp}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex h-11 items-center gap-2 rounded-full px-3 text-champagne transition hover:text-dourado"
              aria-label="Falar no WhatsApp"
            >
              <WhatsAppIcon className="size-5" />
              <span className="hidden text-[0.68rem] font-medium tracking-[0.2em] uppercase lg:inline">WhatsApp</span>
            </a>
          ) : (
            <span
              className="inline-flex h-11 items-center px-3 text-champagne/35"
              title="Número de WhatsApp ainda não configurado"
              aria-label="WhatsApp ainda não configurado"
            >
              <WhatsAppIcon className="size-5" />
            </span>
          )}
        </div>
      </div>

      <nav aria-label="Categorias" className="hidden border-t border-dourado/15 md:block">
        <ul className="container-luxe flex h-12 items-center justify-center gap-8 lg:gap-10">
          {nav.map((item) => (
            <li key={item.href}>
              <Link
                href={item.href}
                className="group relative py-3 text-[0.7rem] font-medium tracking-[0.24em] text-champagne/90 uppercase transition hover:text-dourado"
              >
                {item.label}
                <span className="absolute inset-x-0 -bottom-px h-px origin-center scale-x-0 bg-dourado transition-transform duration-500 group-hover:scale-x-100" />
              </Link>
            </li>
          ))}
        </ul>
      </nav>
    </header>
  );
}
