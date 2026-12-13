import Image from "next/image";
import Link from "next/link";
import { cacheLife } from "next/cache";
import { Clock, Mail, MapPin } from "lucide-react";
import { DEFAULT_LOGO, getActiveCategories, getStoreSettings } from "@/lib/services/catalog";
import { buildWhatsAppLink } from "@/lib/whatsapp";
import { formatPhone } from "@/lib/utils/format";
import { InstagramIcon, WhatsAppIcon } from "@/components/ui/icons";

async function CopyrightYear() {
  "use cache";
  cacheLife("days");
  return <>{new Date().getFullYear()}</>;
}

export async function Footer() {
  const [settings, categories] = await Promise.all([getStoreSettings(), getActiveCategories()]);
  const whatsapp = buildWhatsAppLink(settings.whatsapp_number, settings.whatsapp_default_message);

  return (
    <footer className="mt-auto bg-bordo text-champagne/85">
      <div className="h-px bg-gradient-to-r from-transparent via-dourado/60 to-transparent" />
      <div className="container-luxe grid gap-12 py-16 md:grid-cols-2 lg:grid-cols-[1.3fr_1fr_1fr_1.2fr]">
        <div className="space-y-5">
          <div className="relative h-24 w-32">
            <Image src={settings.logo_url || DEFAULT_LOGO} alt={settings.store_name} fill sizes="128px" className="object-contain object-left" />
          </div>
          <p className="max-w-sm text-sm leading-relaxed text-champagne/75">
            {settings.about_text ??
              "Mais do que fragrâncias, experiências que permanecem na memória. Perfumes nacionais e importados, com destaque para fragrâncias árabes."}
          </p>
          <div className="flex gap-3">
            {whatsapp && (
              <a
                href={whatsapp}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex size-11 items-center justify-center rounded-full border border-dourado/40 text-dourado transition hover:bg-dourado hover:text-bordo"
                aria-label="WhatsApp"
              >
                <WhatsAppIcon className="size-5" />
              </a>
            )}
            {settings.instagram_url && (
              <a
                href={settings.instagram_url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex size-11 items-center justify-center rounded-full border border-dourado/40 text-dourado transition hover:bg-dourado hover:text-bordo"
                aria-label="Instagram"
              >
                <InstagramIcon className="size-5" />
              </a>
            )}
          </div>
        </div>

        <div>
          <h2 className="eyebrow mb-5">Navegação</h2>
          <ul className="space-y-3 text-sm">
            <li>
              <Link href="/" className="hover:text-dourado">
                Início
              </Link>
            </li>
            <li>
              <Link href="/perfumes" className="hover:text-dourado">
                Todos os perfumes
              </Link>
            </li>
            {categories.map((c) => (
              <li key={c.id}>
                <Link href={`/perfumes?categoria=${c.slug}`} className="hover:text-dourado">
                  {c.name}
                </Link>
              </li>
            ))}
            <li>
              <Link href="/perfumes?ofertas=1" className="hover:text-dourado">
                Ofertas
              </Link>
            </li>
          </ul>
        </div>

        <div>
          <h2 className="eyebrow mb-5">Institucional</h2>
          <ul className="space-y-3 text-sm">
            <li>
              <Link href="/sobre" className="hover:text-dourado">
                Sobre a loja
              </Link>
            </li>
            <li>
              <Link href="/politica-de-privacidade" className="hover:text-dourado">
                Política de privacidade
              </Link>
            </li>
            <li>
              <Link href="/trocas-e-devolucoes" className="hover:text-dourado">
                Trocas e devoluções
              </Link>
            </li>
          </ul>
        </div>

        <div>
          <h2 className="eyebrow mb-5">Atendimento</h2>
          <ul className="space-y-4 text-sm">
            {settings.whatsapp_number && (
              <li className="flex items-start gap-3">
                <WhatsAppIcon className="mt-0.5 size-4 shrink-0 text-dourado" />
                <a href={whatsapp ?? "#"} target="_blank" rel="noopener noreferrer" className="hover:text-dourado">
                  {formatPhone(settings.whatsapp_number)}
                </a>
              </li>
            )}
            {settings.contact_email && (
              <li className="flex items-start gap-3">
                <Mail className="mt-0.5 size-4 shrink-0 text-dourado" />
                <a href={`mailto:${settings.contact_email}`} className="break-all hover:text-dourado">
                  {settings.contact_email}
                </a>
              </li>
            )}
            {settings.business_hours && (
              <li className="flex items-start gap-3">
                <Clock className="mt-0.5 size-4 shrink-0 text-dourado" />
                <span className="whitespace-pre-line">{settings.business_hours}</span>
              </li>
            )}
            {settings.address && (
              <li className="flex items-start gap-3">
                <MapPin className="mt-0.5 size-4 shrink-0 text-dourado" />
                <span className="whitespace-pre-line">{settings.address}</span>
              </li>
            )}
            {!settings.whatsapp_number && !settings.contact_email && !settings.business_hours && !settings.address && (
              <li className="text-champagne/60">Informações de contato em breve.</li>
            )}
          </ul>
        </div>
      </div>
      <div className="border-t border-dourado/15">
        <div className="container-luxe flex flex-col items-center justify-between gap-2 py-6 text-[0.7rem] tracking-wider text-champagne/55 md:flex-row">
          <p>
            © <CopyrightYear /> {settings.store_name}. Todos os direitos reservados.
          </p>
          <p className="tracking-[0.3em] uppercase">Uma essência. Uma assinatura. Uma presença.</p>
        </div>
      </div>
    </footer>
  );
}
