"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState, useTransition, type ReactNode } from "react";
import { SlidersHorizontal, X } from "lucide-react";
import { catalogHref } from "@/lib/catalog-params";

const SORT_OPTIONS = [
  { value: "relevancia", label: "Relevância" },
  { value: "menor_preco", label: "Menor preço" },
  { value: "maior_preco", label: "Maior preço" },
  { value: "mais_vendidos", label: "Mais vendidos" },
  { value: "lancamentos", label: "Lançamentos" },
];

export function SortSelect({ params }: { params: Record<string, string> }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  return (
    <label className="flex items-center gap-2 text-xs text-grafite-soft">
      <span className="hidden sm:inline">Ordenar por</span>
      <select
        aria-label="Ordenar produtos"
        value={params.ordem ?? "relevancia"}
        disabled={pending}
        onChange={(e) => startTransition(() => router.push(catalogHref(params, { ordem: e.target.value }), { scroll: false }))}
        className="field-input h-10 w-auto py-0 pr-8 text-sm"
      >
        {SORT_OPTIONS.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
    </label>
  );
}

/** No mobile, exibe os filtros em uma gaveta; no desktop ficam fixos na lateral. */
export function FiltersDrawer({ children, activeCount, filterKey }: { children: ReactNode; activeCount: number; filterKey: string }) {
  const [open, setOpen] = useState(false);
  const [lastKey, setLastKey] = useState(filterKey);
  if (lastKey !== filterKey) {
    setLastKey(filterKey);
    setOpen(false);
  }

  useEffect(() => {
    document.body.style.overflow = open ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [open]);

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="inline-flex h-10 items-center gap-2 rounded-sm border border-linha bg-white px-4 text-[0.68rem] font-medium tracking-[0.18em] text-bordo uppercase lg:hidden"
      >
        <SlidersHorizontal className="size-4" /> Filtros
        {activeCount > 0 && <span className="rounded-full bg-vinho px-1.5 text-[0.6rem] text-white">{activeCount}</span>}
      </button>

      <aside className="hidden lg:block" aria-label="Filtros">
        {children}
      </aside>

      {open && (
        <div className="fixed inset-0 z-50 lg:hidden" role="dialog" aria-modal="true" aria-label="Filtros">
          <div className="absolute inset-0 bg-bordo-900/60 animate-fade-in" onClick={() => setOpen(false)} />
          <div className="absolute inset-y-0 right-0 flex w-[88%] max-w-sm flex-col bg-marfim shadow-2xl animate-fade-up">
            <div className="flex items-center justify-between border-b border-linha px-5 py-4">
              <h2 className="font-serif text-2xl text-bordo">Filtros</h2>
              <button type="button" onClick={() => setOpen(false)} className="inline-flex size-11 items-center justify-center" aria-label="Fechar filtros">
                <X className="size-5" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto px-5 py-5">{children}</div>
          </div>
        </div>
      )}
    </>
  );
}
