import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { FileDown, FileSpreadsheet } from "lucide-react";
import { requireAdmin } from "@/lib/auth";
import { hrefWith, param, type SearchParams } from "@/lib/admin/params";
import { resolvePeriod } from "@/lib/admin/period";
import { REPORT_TYPES, buildReport, isReportType, type ReportType } from "@/lib/admin/reports";
import { cn } from "@/lib/utils/cn";
import { AdminSkeleton, PageHeader, StatCard, TableWrap, Td, Th } from "@/components/admin/ui";
import { PeriodFilter } from "@/components/admin/period-filter";
import { buttonClasses } from "@/components/ui/button";

export const metadata: Metadata = { title: "Relatórios" };
const PREVIEW_ROWS = 200;

export default function ReportsPage({ searchParams }: PageProps<"/admin/relatorios">) {
  return (
    <>
      <PageHeader title="Relatórios" description="Visualize e exporte em CSV (Excel) ou PDF. Faturamento considera apenas vendas confirmadas e concluídas." />
      <Suspense fallback={<AdminSkeleton />}>
        <ReportView searchParams={searchParams} />
      </Suspense>
    </>
  );
}

async function ReportView({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const sp = await searchParams;
  const { supabase } = await requireAdmin();
  const tipoParam = param(sp, "tipo");
  const type: ReportType = isReportType(tipoParam) ? tipoParam : "vendas";
  const period = resolvePeriod(param(sp, "periodo"), param(sp, "de"), param(sp, "ate"), "30d");

  let report;
  try {
    report = await buildReport(supabase, type, period);
  } catch {
    return <p className="rounded-md bg-[#fbeaea] p-4 text-sm text-[#9b1c1c]">Não foi possível gerar o relatório.</p>;
  }

  const exportQuery = new URLSearchParams({ tipo: type, periodo: period.preset, de: period.fromDate, ate: period.toDate });
  const preview = report.rows.slice(0, PREVIEW_ROWS);

  return (
    <div className="space-y-6">
      <nav aria-label="Tipo de relatório" className="flex flex-wrap gap-2">
        {(Object.entries(REPORT_TYPES) as [ReportType, (typeof REPORT_TYPES)[ReportType]][]).map(([value, meta]) => (
          <Link
            key={value}
            href={hrefWith("/admin/relatorios", sp, { tipo: value })}
            aria-current={type === value ? "page" : undefined}
            className={cn(
              "rounded-md border px-4 py-2 text-sm transition",
              type === value ? "border-bordo bg-bordo text-champagne" : "border-linha bg-white hover:border-dourado"
            )}
          >
            {meta.label}
          </Link>
        ))}
      </nav>

      {REPORT_TYPES[type].usesPeriod && <PeriodFilter path="/admin/relatorios" sp={sp} period={period} keep={["tipo"]} />}

      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h2 className="font-serif text-3xl text-bordo">{report.title}</h2>
          <p className="text-sm text-grafite-soft">{report.subtitle}</p>
        </div>
        <div className="flex gap-2">
          <a href={`/api/admin/reports?${exportQuery}&formato=csv`} className={buttonClasses("outline", "sm")} download>
            <FileSpreadsheet className="size-4" /> Exportar CSV
          </a>
          <a href={`/api/admin/reports?${exportQuery}&formato=pdf`} className={buttonClasses("bordo", "sm")} download>
            <FileDown className="size-4" /> Exportar PDF
          </a>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {report.summary.map((s) => (
          <StatCard key={s.label} label={s.label} value={<span className="text-2xl">{s.value}</span>} />
        ))}
      </div>

      {report.rows.length === 0 ? (
        <p className="rounded-lg border border-dashed border-linha bg-white/60 p-8 text-center text-sm text-grafite-soft">Nenhum registro para este relatório.</p>
      ) : (
        <>
          <TableWrap>
            <thead>
              <tr>
                {report.columns.map((c) => (
                  <Th key={c.label} className={c.align === "right" ? "text-right" : undefined}>
                    {c.label}
                  </Th>
                ))}
              </tr>
            </thead>
            <tbody>
              {preview.map((row, i) => (
                <tr key={i}>
                  {row.map((cell, j) => (
                    <Td key={j} className={cn("text-xs", report.columns[j].align === "right" && "text-right tabular-nums")}>
                      {cell}
                    </Td>
                  ))}
                </tr>
              ))}
            </tbody>
            {report.totals && (
              <tfoot>
                <tr className="bg-champagne/40 font-semibold">
                  {report.totals.map((cell, j) => (
                    <Td key={j} className={cn("text-xs", report.columns[j].align === "right" && "text-right tabular-nums")}>
                      {cell}
                    </Td>
                  ))}
                </tr>
              </tfoot>
            )}
          </TableWrap>
          {report.rows.length > PREVIEW_ROWS && (
            <p className="text-xs text-grafite-soft">
              Exibindo {PREVIEW_ROWS} de {report.rows.length} linhas. Exporte para ver o relatório completo.
            </p>
          )}
        </>
      )}
    </div>
  );
}
