import type { CatalogFilters, SortOption } from "@/lib/services/catalog";

export type RawSearchParams = Record<string, string | string[] | undefined>;

const SORTS: SortOption[] = ["relevancia", "menor_preco", "maior_preco", "mais_vendidos", "lancamentos"];
const KEYS = ["q", "categoria", "marca", "genero", "origem", "familia", "min", "max", "disponibilidade", "ofertas", "destaques", "lancamentos", "ordem", "pagina"] as const;

function first(v: string | string[] | undefined) {
  return (Array.isArray(v) ? v[0] : v)?.trim() || undefined;
}

function num(v: string | undefined) {
  if (!v) return undefined;
  const n = Number(v.replace(",", "."));
  return Number.isFinite(n) && n >= 0 ? n : undefined;
}

/** Normaliza os parâmetros da URL em filtros seguros (somente chaves conhecidas). */
export function parseCatalogParams(sp: RawSearchParams): { filters: CatalogFilters; params: Record<string, string> } {
  const params: Record<string, string> = {};
  for (const key of KEYS) {
    const v = first(sp[key]);
    if (v) params[key] = v.slice(0, 100);
  }
  const ordem = SORTS.includes(params.ordem as SortOption) ? (params.ordem as SortOption) : "relevancia";
  const filters: CatalogFilters = {
    q: params.q,
    categoria: params.categoria,
    marca: params.marca,
    genero: ["feminino", "masculino", "unissex"].includes(params.genero ?? "") ? params.genero : undefined,
    origem: ["nacional", "importado", "arabe"].includes(params.origem ?? "") ? params.origem : undefined,
    familia: params.familia,
    min: num(params.min),
    max: num(params.max),
    disponibilidade: ["disponivel", "indisponivel", "consultar"].includes(params.disponibilidade ?? "") ? params.disponibilidade : undefined,
    ofertas: params.ofertas === "1",
    destaques: params.destaques === "1",
    lancamentos: params.lancamentos === "1",
    ordem,
    pagina: Math.min(Math.max(1, Math.floor(num(params.pagina) ?? 1)), 500),
  };
  return { filters, params };
}

/** Monta a URL do catálogo aplicando alterações e reiniciando a paginação. */
export function catalogHref(current: Record<string, string>, changes: Record<string, string | null | undefined>, keepPage = false) {
  const next = new URLSearchParams();
  const merged: Record<string, string | null | undefined> = { ...current, ...changes };
  if (!keepPage && !("pagina" in changes)) delete merged.pagina;
  for (const [k, v] of Object.entries(merged)) {
    if (v !== null && v !== undefined && v !== "") next.set(k, v);
  }
  if (next.get("ordem") === "relevancia") next.delete("ordem");
  if (next.get("pagina") === "1") next.delete("pagina");
  const qs = next.toString();
  return qs ? `/perfumes?${qs}` : "/perfumes";
}
