import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { cn } from "@/lib/utils/cn";

export function SectionHeading({
  eyebrow,
  title,
  description,
  href,
  linkLabel = "Ver todos",
  align = "left",
  light,
}: {
  eyebrow: string;
  title: string;
  description?: string;
  href?: string;
  linkLabel?: string;
  align?: "left" | "center";
  light?: boolean;
}) {
  return (
    <div className={cn("mb-10 flex flex-col gap-4 md:mb-12", align === "center" ? "items-center text-center" : "md:flex-row md:items-end md:justify-between")}>
      <div className={cn("max-w-2xl", align === "center" && "flex flex-col items-center")}>
        <p className="eyebrow mb-3">{eyebrow}</p>
        <h2 className={cn("font-serif text-4xl leading-tight md:text-5xl", light ? "text-marfim" : "text-bordo")}>{title}</h2>
        {description && <p className={cn("mt-3 text-sm leading-relaxed", light ? "text-champagne/80" : "text-grafite-soft")}>{description}</p>}
      </div>
      {href && (
        <Link
          href={href}
          className={cn(
            "inline-flex shrink-0 items-center gap-2 text-[0.7rem] font-medium tracking-[0.22em] uppercase transition",
            light ? "text-champagne hover:text-dourado" : "text-bordo hover:text-dourado-escuro"
          )}
        >
          {linkLabel} <ArrowRight className="size-3.5" />
        </Link>
      )}
    </div>
  );
}
