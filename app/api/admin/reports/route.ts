import type { NextRequest } from "next/server";
import { authorizeAdmin } from "@/lib/auth";
import { resolvePeriod } from "@/lib/admin/period";
import { buildReport, isReportType, reportToCsv, reportToPdf } from "@/lib/admin/reports";

export async function GET(request: NextRequest) {
  let ctx;
  try {
    ctx = await authorizeAdmin();
  } catch {
    return new Response("Não autorizado.", { status: 401 });
  }

  const sp = request.nextUrl.searchParams;
  const type = sp.get("tipo") ?? "";
  const format = sp.get("formato");
  if (!isReportType(type) || (format !== "csv" && format !== "pdf")) {
    return new Response("Parâmetros inválidos.", { status: 400 });
  }
  const period = resolvePeriod(sp.get("periodo") ?? "", sp.get("de") ?? "", sp.get("ate") ?? "", "30d");

  try {
    const report = await buildReport(ctx.supabase, type, period);
    const { data: settings } = await ctx.supabase.from("store_settings").select("store_name").maybeSingle();
    const filename = `relatorio-${type}-${period.fromDate}_${period.toDate}`;
    const headers = { "Cache-Control": "no-store", "X-Content-Type-Options": "nosniff" };

    if (format === "csv") {
      return new Response(reportToCsv(report), {
        headers: { ...headers, "Content-Type": "text/csv; charset=utf-8", "Content-Disposition": `attachment; filename="${filename}.csv"` },
      });
    }
    const pdf = await reportToPdf(report, settings?.store_name ?? "Leia Pereira Perfumaria");
    return new Response(pdf, {
      headers: { ...headers, "Content-Type": "application/pdf", "Content-Disposition": `attachment; filename="${filename}.pdf"` },
    });
  } catch (error) {
    console.error("[reports]", error);
    return new Response("Não foi possível gerar o relatório.", { status: 500 });
  }
}
