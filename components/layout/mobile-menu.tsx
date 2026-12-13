"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useState } from "react";
import { ChevronRight, Menu, X } from "lucide-react";
import { InstagramIcon, WhatsAppIcon } from "@/components/ui/icons";

export interface NavItem {
  label: string;
  href: string;
}

export function MobileMenu({
  items,
  whatsappHref,
  instagramHref,
  logoUrl,
  storeName,
}: {
  items: NavItem[];
  whatsappHref: string | null;
  instagramHref: string | null;
  logoUrl: string;
  storeName: string;
}) {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    document.body.style.overflow = open ? "hidden" : "";
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [open]);

  return (
    <div className="md:hidden">
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="inline-flex size-11 items-center justify-center rounded-full text-champagne transition hover:text-dourado"
        aria-label="Abrir menu"
        aria-expanded={open}
        aria-controls="menu-mobile"
      >
        <Menu className="size-6" />
      </button>

      {open && (
        <div className="fixed inset-0 z-50" role="dialog" aria-modal="true" id="menu-mobile" aria-label="Menu">
          <div className="absolute inset-0 bg-bordo-900/70 backdrop-blur-sm animate-fade-in" onClick={() => setOpen(false)} />
          <div className="absolute inset-y-0 left-0 flex w-[86%] max-w-sm flex-col bg-bordo text-champagne shadow-2xl animate-fade-up">
            <div className="flex items-center justify-between border-b border-dourado/20 px-5 py-4">
              <div className="relative h-14 w-20">
                <Image src={logoUrl} alt={storeName} fill sizes="80px" className="object-contain" />
              </div>
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="inline-flex size-11 items-center justify-center rounded-full hover:text-dourado"
                aria-label="Fechar menu"
              >
                <X className="size-6" />
              </button>
            </div>
            <nav className="flex-1 overflow-y-auto px-2 py-4" aria-label="Menu principal">
              <ul>
                {items.map((item) => (
                  <li key={item.href}>
                    <Link
                      href={item.href}
                      onClick={() => setOpen(false)}
                      className="flex min-h-12 items-center justify-between rounded px-4 font-serif text-2xl text-marfim transition hover:bg-white/5 hover:text-dourado"
                    >
                      {item.label}
                      <ChevronRight className="size-4 text-dourado" />
                    </Link>
                  </li>
                ))}
                <li>
                  <Link
                    href="/perfumes"
                    onClick={() => setOpen(false)}
                    className="flex min-h-12 items-center justify-between rounded px-4 font-serif text-2xl text-marfim transition hover:bg-white/5 hover:text-dourado"
                  >
                    Todos os perfumes
                    <ChevronRight className="size-4 text-dourado" />
                  </Link>
                </li>
              </ul>
            </nav>
            <div className="space-y-3 border-t border-dourado/20 p-5">
              {whatsappHref && (
                <a
                  href={whatsappHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex h-12 items-center justify-center gap-2 rounded-sm bg-dourado text-xs font-medium tracking-[0.18em] text-bordo uppercase"
                >
                  <WhatsAppIcon className="size-4" /> Atendimento no WhatsApp
                </a>
              )}
              {instagramHref && (
                <a
                  href={instagramHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex h-11 items-center justify-center gap-2 text-xs tracking-[0.18em] text-champagne/80 uppercase hover:text-dourado"
                >
                  <InstagramIcon className="size-4" /> Instagram
                </a>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
