import Form from "next/form";
import Link from "next/link";
import type { ReactNode } from "react";
import { Search, X } from "lucide-react";
import { Button } from "@/components/ui/button";

/** Barra de filtros via GET (URL compartilhável, funciona sem JS). */
export function FilterBar({ action, children, clearHref, active }: { action: string; children: ReactNode; clearHref: string; active: boolean }) {
  return (
    <Form action={action} className="mb-5 flex flex-wrap items-end gap-3 rounded-lg border border-linha bg-white p-4">
      {children}
      <div className="flex gap-2">
        <Button type="submit" size="sm" icon={<Search className="size-3.5" />}>
          Filtrar
        </Button>
        {active && (
          <Link href={clearHref} className="inline-flex h-9 items-center gap-1 px-2 text-xs text-grafite-soft hover:text-bordo">
            <X className="size-3.5" /> Limpar
          </Link>
        )}
      </div>
    </Form>
  );
}

export function FilterField({ label, children, className }: { label: string; children: ReactNode; className?: string }) {
  return (
    <label className={className ?? "flex min-w-40 flex-col gap-1"}>
      <span className="text-[0.65rem] font-medium tracking-[0.12em] text-grafite-soft uppercase">{label}</span>
      {children}
    </label>
  );
}
