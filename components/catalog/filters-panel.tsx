import Link from "next/link";
import { Check } from "lucide-react";
import { catalogHref } from "@/lib/catalog-params";
import { GENDER_LABELS, ORIGIN_LABELS } from "@/lib/utils/format";
import { cn } from "@/lib/utils/cn";
import type { CatalogFacets, Category } from "@/types";

function Option({ href, active, children }: { href: string; active: boolean; children: React.ReactNode }) {
  return (
    <li>
      <Link
        href={href}
        scroll={false}
        aria-current={active ? "true" : undefined}
        className={cn(
          "flex min-h-10 items-center gap-2.5 rounded px-2 text-sm transition",
          active ? "font-medium text-bordo" : "text-grafite-soft hover:bg-bordo/5 hover:text-grafite"
        )}
      >
        <span
          className={cn(
            "inline-flex size-4 shrink-0 items-center justify-center rounded-sm border",
            active ? "border-vinho bg-vinho text-white" : "border-[#cfc5b5] bg-white"
          )}
        >
          {active && <Check className="size-3" strokeWidth={3} />}
        </span>
        {children}
      </Link>
    </li>
  );
}

function Group({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="border-b border-linha py-5 first:pt-0">
      <h3 className="mb-2 font-sans text-[0.68rem] font-semibold tracking-[0.22em] text-grafite uppercase">{title}</h3>
      <ul className="space-y-0.5">{children}</ul>
    </div>
  );
}

export function FiltersPanel({
  params,
  categories,
  facets,
}: {
  params: Record<string, string>;
  categories: Category[];
  facets: CatalogFacets;
}) {
  const toggle = (key: string, value: string) => catalogHref(params, { [key]: params[key] === value ? null : value });
  const { min, max, ...rest } = params;
  const minPrice = Math.floor(Number(facets.min_price ?? 0));
  const maxPrice = Math.ceil(Number(facets.max_price ?? 0));

  return (
    <div>
      {categories.length > 0 && (
        <Group title="Categoria">
          {categories.map((c) => (
            <Option key={c.id} href={toggle("categoria", c.slug)} active={params.categoria === c.slug}>
              {c.name}
            </Option>
          ))}
          <Option href={toggle("ofertas", "1")} active={params.ofertas === "1"}>
            Ofertas
          </Option>
        </Group>
      )}

      {facets.genders.length > 0 && (
        <Group title="Gênero">
          {facets.genders.map((g) => (
            <Option key={g} href={toggle("genero", g)} active={params.genero === g}>
              {GENDER_LABELS[g]}
            </Option>
          ))}
        </Group>
      )}

      {facets.brands.length > 0 && (
        <Group title="Marca">
          {facets.brands.map((b) => (
            <Option key={b.slug} href={toggle("marca", b.slug)} active={params.marca === b.slug}>
              {b.name} <span className="text-xs text-grafite-soft/70">({b.count})</span>
            </Option>
          ))}
        </Group>
      )}

      {facets.origins.length > 0 && (
        <Group title="Origem">
          {facets.origins.map((o) => (
            <Option key={o} href={toggle("origem", o)} active={params.origem === o}>
              {ORIGIN_LABELS[o]}
            </Option>
          ))}
        </Group>
      )}

      {facets.families.length > 0 && (
        <Group title="Família olfativa">
          {facets.families.map((f) => (
            <Option key={f} href={toggle("familia", f)} active={params.familia === f}>
              {f}
            </Option>
          ))}
        </Group>
      )}

      <Group title="Disponibilidade">
        <Option href={toggle("disponibilidade", "disponivel")} active={params.disponibilidade === "disponivel"}>
          Disponível em estoque
        </Option>
        <Option href={toggle("disponibilidade", "consultar")} active={params.disponibilidade === "consultar"}>
          Sob consulta
        </Option>
      </Group>

      <div className="py-5">
        <h3 className="mb-3 font-sans text-[0.68rem] font-semibold tracking-[0.22em] text-grafite uppercase">Faixa de preço</h3>
        <form action="/perfumes" className="space-y-3">
          {Object.entries(rest)
            .filter(([k]) => k !== "pagina")
            .map(([k, v]) => (
              <input key={k} type="hidden" name={k} value={v} />
            ))}
          <div className="grid grid-cols-2 gap-2">
            <label className="text-xs text-grafite-soft">
              Mínimo (R$)
              <input
                name="min"
                type="number"
                inputMode="decimal"
                min={0}
                step="1"
                defaultValue={min ?? ""}
                placeholder={minPrice ? String(minPrice) : "0"}
                className="field-input mt-1"
              />
            </label>
            <label className="text-xs text-grafite-soft">
              Máximo (R$)
              <input
                name="max"
                type="number"
                inputMode="decimal"
                min={0}
                step="1"
                defaultValue={max ?? ""}
                placeholder={maxPrice ? String(maxPrice) : ""}
                className="field-input mt-1"
              />
            </label>
          </div>
          <button
            type="submit"
            className="h-10 w-full rounded-sm border border-bordo/25 text-[0.65rem] font-medium tracking-[0.18em] text-bordo uppercase transition hover:border-dourado"
          >
            Aplicar faixa
          </button>
        </form>
      </div>
    </div>
  );
}
