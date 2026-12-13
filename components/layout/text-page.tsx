import type { ReactNode } from "react";

export function TextPage({ eyebrow, title, children }: { eyebrow: string; title: string; children: ReactNode }) {
  return (
    <div className="bg-white">
      <div className="container-luxe max-w-3xl py-14 md:py-20">
        <p className="eyebrow mb-3">{eyebrow}</p>
        <h1 className="font-serif text-4xl text-bordo md:text-5xl">{title}</h1>
        <div className="my-8 h-px w-20 bg-dourado/70" />
        <div className="space-y-4 text-[0.95rem] leading-relaxed text-grafite">{children}</div>
      </div>
    </div>
  );
}
