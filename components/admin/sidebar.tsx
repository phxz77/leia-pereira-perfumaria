"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";
import {
  BarChart3,
  Boxes,
  ExternalLink,
  FileText,
  History,
  LayoutDashboard,
  Menu,
  Package,
  Settings,
  ShoppingBag,
  Tags,
  Users,
  Award,
  X,
} from "lucide-react";
import { cn } from "@/lib/utils/cn";

const NAV = [
  { href: "/admin", label: "Dashboard", icon: LayoutDashboard, exact: true },
  { href: "/admin/produtos", label: "Produtos", icon: Package },
  { href: "/admin/categorias", label: "Categorias", icon: Tags },
  { href: "/admin/marcas", label: "Marcas", icon: Award },
  { href: "/admin/estoque", label: "Estoque", icon: Boxes },
  { href: "/admin/vendas", label: "Vendas", icon: ShoppingBag },
  { href: "/admin/clientes", label: "Clientes", icon: Users },
  { href: "/admin/relatorios", label: "Relatórios", icon: BarChart3 },
  { href: "/admin/auditoria", label: "Auditoria", icon: History },
  { href: "/admin/configuracoes", label: "Configurações", icon: Settings },
];

function NavLinks({ onNavigate }: { onNavigate?: () => void }) {
  const pathname = usePathname();
  return (
    <ul className="space-y-0.5">
      {NAV.map(({ href, label, icon: Icon, exact }) => {
        const active = exact ? pathname === href : pathname === href || pathname.startsWith(`${href}/`);
        return (
          <li key={href}>
            <Link
              href={href}
              onClick={onNavigate}
              aria-current={active ? "page" : undefined}
              className={cn(
                "flex min-h-11 items-center gap-3 rounded-md px-3 text-sm transition",
                active ? "bg-white/10 font-medium text-dourado" : "text-champagne/80 hover:bg-white/5 hover:text-marfim"
              )}
            >
              <Icon className="size-[1.1rem] shrink-0" strokeWidth={1.6} />
              {label}
            </Link>
          </li>
        );
      })}
    </ul>
  );
}

function Brand() {
  return (
    <Link href="/admin" className="flex items-center gap-3">
      <span className="relative size-10 shrink-0">
        <Image src="/logo/leia-pereira-monograma.png" alt="" fill sizes="40px" className="object-contain" />
      </span>
      <span className="leading-tight">
        <span className="block font-serif text-lg text-marfim">Leia Pereira</span>
        <span className="block text-[0.6rem] tracking-[0.28em] text-dourado uppercase">Painel</span>
      </span>
    </Link>
  );
}

export function AdminSidebar({ userSlot }: { userSlot: ReactNode }) {
  const [open, setOpen] = useState(false);
  const pathname = usePathname();
  const [lastPath, setLastPath] = useState(pathname);
  if (pathname !== lastPath) {
    setLastPath(pathname);
    setOpen(false);
  }

  useEffect(() => {
    document.body.style.overflow = open ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [open]);

  const footer = (
    <div className="space-y-3 border-t border-white/10 pt-4">
      <a
        href="/"
        target="_blank"
        rel="noopener noreferrer"
        className="flex min-h-10 items-center gap-3 rounded-md px-3 text-xs text-champagne/70 hover:text-dourado"
      >
        <ExternalLink className="size-4" /> Ver site
      </a>
      <Link href="/admin/estoque/movimentacoes" className="flex min-h-10 items-center gap-3 rounded-md px-3 text-xs text-champagne/70 hover:text-dourado">
        <FileText className="size-4" /> Histórico de estoque
      </Link>
      {userSlot}
    </div>
  );

  return (
    <>
      <header className="sticky top-0 z-30 flex h-16 items-center justify-between bg-bordo px-4 lg:hidden">
        <Brand />
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="inline-flex size-11 items-center justify-center rounded-md text-champagne"
          aria-label="Abrir menu do painel"
        >
          <Menu className="size-6" />
        </button>
      </header>

      <aside className="fixed inset-y-0 left-0 z-20 hidden w-64 flex-col bg-bordo px-4 py-6 lg:flex">
        <div className="mb-8 px-2">
          <Brand />
        </div>
        <nav className="flex-1 overflow-y-auto" aria-label="Menu do painel">
          <NavLinks />
        </nav>
        {footer}
      </aside>

      {open && (
        <div className="fixed inset-0 z-50 lg:hidden" role="dialog" aria-modal="true" aria-label="Menu do painel">
          <div className="absolute inset-0 bg-black/50 animate-fade-in" onClick={() => setOpen(false)} />
          <div className="absolute inset-y-0 left-0 flex w-72 max-w-[85%] flex-col bg-bordo px-4 py-5 animate-fade-up">
            <div className="mb-6 flex items-center justify-between px-2">
              <Brand />
              <button type="button" onClick={() => setOpen(false)} className="inline-flex size-11 items-center justify-center text-champagne" aria-label="Fechar menu">
                <X className="size-6" />
              </button>
            </div>
            <nav className="flex-1 overflow-y-auto">
              <NavLinks onNavigate={() => setOpen(false)} />
            </nav>
            {footer}
          </div>
        </div>
      )}
    </>
  );
}
