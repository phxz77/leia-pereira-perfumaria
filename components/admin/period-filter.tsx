import Form from "next/form";
import Link from "next/link";
import { hrefWith, type SearchParams } from "@/lib/admin/params";
import { PERIOD_PRESETS, type ResolvedPeriod } from "@/lib/admin/period";
import { cn } from "@/lib/utils/cn";

/** Atalhos de período + intervalo personalizado, via parâmetros de URL. */
export function PeriodFilter({ path, sp, period, keep = [] }: { path: string; sp: SearchParams; period: ResolvedPeriod; keep?: string[] }) {
  return (
    <div className="flex flex-wrap items-center gap-2">
      {PERIOD_PRESETS.filter((p) => p.value !== "personalizado").map((p) => (
        <Link
          key={p.value}
          href={hrefWith(path, sp, { periodo: p.value, de: null, ate: null, pagina: null })}
          aria-current={period.preset === p.value ? "true" : undefined}
          className={cn(
            "rounded-full border px-3.5 py-1.5 text-xs transition",
            period.preset === p.value ? "border-bordo bg-bordo text-champagne" : "border-linha bg-white text-grafite hover:border-dourado"
          )}
        >
          {p.label}
        </Link>
      ))}
      <Form
        action={path}
        className={cn(
          "flex flex-wrap items-center gap-1.5 rounded-full border px-3 py-1",
          period.preset === "personalizado" ? "border-bordo bg-white" : "border-linha bg-white"
        )}
      >
        {keep.map((k) => {
          const v = sp[k];
          const value = Array.isArray(v) ? v[0] : v;
          return value ? <input key={k} type="hidden" name={k} value={value} /> : null;
        })}
        <input type="hidden" name="periodo" value="personalizado" />
        <label className="sr-only" htmlFor={`${path}-de`}>
          Data inicial
        </label>
        <input id={`${path}-de`} type="date" name="de" defaultValue={period.fromDate} required className="bg-transparent text-xs outline-none" />
        <span className="text-xs text-grafite-soft">até</span>
        <label className="sr-only" htmlFor={`${path}-ate`}>
          Data final
        </label>
        <input id={`${path}-ate`} type="date" name="ate" defaultValue={period.toDate} required className="bg-transparent text-xs outline-none" />
        <button type="submit" className="ml-1 rounded-full bg-bordo px-2.5 py-1 text-[0.65rem] font-medium tracking-wider text-champagne uppercase hover:bg-vinho">
          Aplicar
        </button>
      </Form>
    </div>
  );
}
