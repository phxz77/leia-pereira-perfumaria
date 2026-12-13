import { getStoreSettings } from "@/lib/services/catalog";
import { buildWhatsAppLink } from "@/lib/whatsapp";
import { WhatsAppIcon } from "@/components/ui/icons";

export async function FloatingWhatsApp() {
  const settings = await getStoreSettings();
  const href = buildWhatsAppLink(settings.whatsapp_number, settings.whatsapp_default_message);
  if (!href) return null;
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      aria-label="Atendimento pelo WhatsApp"
      className="fixed right-4 bottom-4 z-30 inline-flex size-14 items-center justify-center rounded-full bg-[#1f7a4d] text-white shadow-[0_10px_30px_-8px_rgba(31,122,77,0.6)] ring-2 ring-dourado/50 transition hover:scale-105 md:right-6 md:bottom-6"
    >
      <WhatsAppIcon className="size-7" />
    </a>
  );
}
