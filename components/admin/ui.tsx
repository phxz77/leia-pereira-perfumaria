import Link from "next/link";
import type { ReactNode } from "react";
import { ChevronLeft } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/empty-state";
import { SALE_STATUS_LABELS, STOCK_STATUS_LABELS } from "@/lib/utils/format";
import { cn } from "@/lib/utils/cn";
import type { SaleStatus, StockStatus } from "@/types";

export function PageHeader({
  title,
  description,
  actions,
  back,
}: {
  title: string;
  description?: ReactNode;
  actions?: ReactNode;
  back?: { href: string; label: string };
}) {
  return (
    <div className="mb-8">
      {back && (
        <Link href={back.href} className="mb-3 inline-flex items-center gap-1 text-xs text-grafite-soft hover:text-bordo">
          <ChevronLeft className="size-3.5" /> {back.label}
        </Link>
      )}
      <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
        <div>
          <h1 className="font-serif text-4xl leading-tight text-bordo">{title}</h1>
          {description && <p className="mt-1 text-sm text-grafite-soft">{description}</p>}
        </div>
        {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
      </div>
    </div>
  );
}

export function Panel({ title, actions, children, className, bodyClassName }: { title?: ReactNode; actions?: ReactNode; children: ReactNode; className?: string; bodyClassName?: string }) {
  return (
    <section className={cn("rounded-lg border border-linha bg-white", className)}>
      {(title || actions) && (
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-linha px-5 py-4">
          {title && <h2 className="font-serif text-xl text-bordo">{title}</h2>}
          {actions}
        </div>
      )}
      <div className={cn("p-5", bodyClassName)}>{children}</div>
    </section>
  );
}

export function StatCard({
  label,
  value,
  hint,
  icon,
  tone = "default",
}: {
  label: string;
  value: ReactNode;
  hint?: ReactNode;
  icon?: ReactNode;
  tone?: "default" | "warning" | "danger" | "highlight";
}) {
  return (
    <div
      className={cn(
        "rounded-lg border bg-white p-5",
        tone === "default" && "border-linha",
        tone === "warning" && "border-[#f2d9a6]",
        tone === "danger" && "border-[#f1c4c4]",
        tone === "highlight" && "border-bordo bg-bordo text-marfim"
      )}
    >
      <div className="flex items-start justify-between gap-3">
        <p className={cn("text-[0.68rem] font-medium tracking-[0.16em] uppercase", tone === "highlight" ? "text-champagne/80" : "text-grafite-soft")}>{label}</p>
        {icon && <span className={cn(tone === "highlight" ? "text-dourado" : "text-dourado-escuro")}>{icon}</span>}
      </div>
      <p className={cn("mt-3 font-serif text-3xl font-semibold", tone === "highlight" ? "text-marfim" : "text-bordo")}>{value}</p>
      {hint && <p className={cn("mt-1 text-xs", tone === "highlight" ? "text-champagne/70" : "text-grafite-soft")}>{hint}</p>}
    </div>
  );
}

export function TableWrap({ children }: { children: ReactNode }) {
  return (
    <div className="overflow-x-auto rounded-lg border border-linha bg-white">
      <table className="w-full min-w-[640px] text-left text-sm">{children}</table>
    </div>
  );
}

export function Th({ children, className }: { children?: ReactNode; className?: string }) {
  return (
    <th scope="col" className={cn("border-b border-linha bg-[#faf7f2] px-4 py-3 text-[0.65rem] font-semibold tracking-[0.14em] text-grafite-soft uppercase", className)}>
      {children}
    </th>
  );
}

export function Td({ children, className }: { children?: ReactNode; className?: string }) {
  return <td className={cn("border-b border-linha/70 px-4 py-3 align-middle", className)}>{children}</td>;
}

export function SaleStatusBadge({ status }: { status: SaleStatus }) {
  const tone = {
    em_atendimento: "info",
    aguardando_pagamento: "warning",
    confirmada: "gold",
    concluida: "success",
    cancelada: "danger",
  } as const;
  return <Badge tone={tone[status]}>{SALE_STATUS_LABELS[status]}</Badge>;
}

export function StockStatusBadge({ status }: { status: StockStatus }) {
  const tone = { pendente: "neutral", zerado: "danger", baixo: "warning", ok: "success" } as const;
  return <Badge tone={tone[status]}>{STOCK_STATUS_LABELS[status]}</Badge>;
}

export function AdminSkeleton() {
  return (
    <div className="space-y-6">
      <Skeleton className="h-10 w-64" />
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <Skeleton key={i} className="h-28" />
        ))}
      </div>
      <Skeleton className="h-80" />
    </div>
  );
}

export function SetupNotice() {
  return (
    <div className="rounded-lg border border-[#f2d9a6] bg-[#fdf3e1] p-5 text-sm text-[#8a5a00]">
      Supabase não configurado. Preencha <code>NEXT_PUBLIC_SUPABASE_URL</code> e <code>NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY</code> em{" "}
      <code>.env.local</code> e reinicie o servidor.
    </div>
  );
}
