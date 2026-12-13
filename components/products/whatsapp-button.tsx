import { buildWhatsAppLink, productWhatsAppMessage } from "@/lib/whatsapp";
import { WhatsAppIcon } from "@/components/ui/icons";
import { buttonClasses } from "@/components/ui/button";
import { cn } from "@/lib/utils/cn";

export function WhatsAppProductButton({
  whatsappNumber,
  productName,
  price,
  size = "md",
  className,
  label = "Consultar pelo WhatsApp",
}: {
  whatsappNumber: string | null;
  productName: string;
  price: number;
  size?: "sm" | "md" | "lg";
  className?: string;
  label?: string;
}) {
  const href = buildWhatsAppLink(whatsappNumber, productWhatsAppMessage(productName, price));
  if (!href) return null;
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className={cn(buttonClasses("gold", size), "h-auto min-h-9 w-full py-2 text-center leading-snug", className)}
      aria-label={`${label}: ${productName}`}
    >
      <WhatsAppIcon className="size-4" />
      {label}
    </a>
  );
}
