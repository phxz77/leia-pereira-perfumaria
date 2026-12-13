export type SearchParams = Record<string, string | string[] | undefined>;

export function param(sp: SearchParams, key: string): string {
  const v = sp[key];
  return (Array.isArray(v) ? v[0] : v)?.trim() ?? "";
}

export function pageParam(sp: SearchParams) {
  const n = Number(param(sp, "pagina"));
  return Number.isInteger(n) && n > 0 ? n : 1;
}

/** Monta URL preservando filtros atuais; valores vazios removem o parâmetro. */
export function hrefWith(path: string, sp: SearchParams, changes: Record<string, string | number | null>) {
  const q = new URLSearchParams();
  for (const [k, v] of Object.entries(sp)) {
    const value = Array.isArray(v) ? v[0] : v;
    if (value) q.set(k, value);
  }
  for (const [k, v] of Object.entries(changes)) {
    if (v === null || v === "" || v === undefined) q.delete(k);
    else q.set(k, String(v));
  }
  const s = q.toString();
  return s ? `${path}?${s}` : path;
}

/** Escapa curingas para filtros ilike do PostgREST. */
export function ilikeTerm(term: string) {
  return `%${term.replace(/[%_\\,()]/g, " ").trim()}%`;
}
