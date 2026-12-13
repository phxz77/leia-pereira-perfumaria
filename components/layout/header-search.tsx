"use client";

import Form from "next/form";
import { useState } from "react";
import { Search, X } from "lucide-react";

export function HeaderSearch({ variant }: { variant: "inline" | "icon" }) {
  const [open, setOpen] = useState(false);

  if (variant === "inline") {
    return (
      <Form action="/perfumes" role="search" className="relative">
        <label htmlFor="busca-desktop" className="sr-only">
          Pesquisar perfumes
        </label>
        <input
          id="busca-desktop"
          name="q"
          type="search"
          placeholder="Buscar perfume ou marca"
          className="h-10 w-full rounded-full border border-champagne/25 bg-white/5 pr-10 pl-4 text-xs text-marfim placeholder:text-champagne/50 focus:border-dourado focus:bg-white/10 focus:outline-none"
        />
        <button type="submit" className="absolute top-1/2 right-1.5 -translate-y-1/2 rounded-full p-1.5 text-champagne/80 hover:text-dourado" aria-label="Pesquisar">
          <Search className="size-4" />
        </button>
      </Form>
    );
  }

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="inline-flex size-11 items-center justify-center rounded-full text-champagne transition hover:text-dourado"
        aria-label={open ? "Fechar busca" : "Abrir busca"}
        aria-expanded={open}
      >
        {open ? <X className="size-5" /> : <Search className="size-5" />}
      </button>
      {open && (
        <div className="absolute inset-x-0 top-full border-t border-dourado/20 bg-bordo px-5 py-3 shadow-lg animate-fade-in">
          <Form action="/perfumes" role="search" className="relative" onSubmit={() => setOpen(false)}>
            <label htmlFor="busca-mobile" className="sr-only">
              Pesquisar perfumes
            </label>
            <input
              id="busca-mobile"
              name="q"
              type="search"
              autoFocus
              placeholder="Buscar perfume ou marca"
              className="h-11 w-full rounded-full border border-champagne/30 bg-white/5 pr-12 pl-4 text-sm text-marfim placeholder:text-champagne/50 focus:border-dourado focus:outline-none"
            />
            <button type="submit" className="absolute top-1/2 right-2 -translate-y-1/2 p-2 text-champagne" aria-label="Pesquisar">
              <Search className="size-4" />
            </button>
          </Form>
        </div>
      )}
    </>
  );
}
