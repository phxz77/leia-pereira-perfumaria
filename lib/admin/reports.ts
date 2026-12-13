import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { ResolvedPeriod } from "@/lib/admin/period";
import {
  MOVEMENT_LABELS,
  PAYMENT_LABELS,
  SALE_STATUS_LABELS,
  STOCK_STATUS_LABELS,
  formatDate,
  formatPhone,
  formatPlainMoney,
  orderNumber,
} from "@/lib/utils/format";
import type { InventoryMovement, InventoryOverview, MovementType, PaymentMethod, SaleStatus, StockStatus } from "@/types";

export const REPORT_TYPES = {
  vendas: { label: "Vendas", usesPeriod: true },
  faturamento: { label: "Faturamento", usesPeriod: true },
  mais_vendidos: { label: "Produtos mais vendidos", usesPeriod: true },
  movimentacoes: { label: "Movimentações de estoque", usesPeriod: true },
  estoque: { label: "Estoque atual", usesPeriod: false },
  sem_estoque: { label: "Sem estoque / estoque baixo", usesPeriod: false },
} as const;
export type ReportType = keyof typeof REPORT_TYPES;

export function isReportType(v: string): v is ReportType {
  return v in REPORT_TYPES;
}

export interface ReportColumn {
  label: string;
  align?: "left" | "right";
}

export interface Report {
  type: ReportType;
  title: string;
  subtitle: string;
  columns: ReportColumn[];
  rows: string[][];
  totals?: string[];
  summary: { label: string; value: string }[];
}

const MAX_ROWS = 5000;
const money = (v: unknown) => formatPlainMoney(Number(v ?? 0));
const R: ReportColumn["align"] = "right";

export async function buildReport(supabase: SupabaseClient, type: ReportType, period: ResolvedPeriod): Promise<Report> {
  const meta = REPORT_TYPES[type];
  const subtitle = meta.usesPeriod ? `Período: ${period.fromDate.split("-").reverse().join("/")} a ${period.toDate.split("-").reverse().join("/")}` : `Posição em ${formatDate(new Date(), true)}`;
  const base = { type, title: meta.label, subtitle };

  switch (type) {
    case "vendas": {
      const { data, error } = await supabase
        .from("sales")
        .select("order_number, sale_date, customer_name, customer_phone, payment_method, status, subtotal, discount, total, sale_items(quantity)")
        .gte("sale_date", period.from)
        .lt("sale_date", period.to)
        .order("sale_date")
        .limit(MAX_ROWS);
      if (error) throw error;
      type Row = {
        order_number: number;
        sale_date: string;
        customer_name: string;
        customer_phone: string | null;
        payment_method: PaymentMethod | null;
        status: SaleStatus;
        subtotal: number;
        discount: number;
        total: number;
        sale_items: { quantity: number }[];
      };
      const rows = (data ?? []) as Row[];
      const valid = rows.filter((r) => r.status === "confirmada" || r.status === "concluida");
      const validTotal = valid.reduce((s, r) => s + Number(r.total), 0);
      return {
        ...base,
        columns: [{ label: "Pedido" }, { label: "Data" }, { label: "Cliente" }, { label: "Telefone" }, { label: "Itens", align: R }, { label: "Pagamento" }, { label: "Status" }, { label: "Subtotal", align: R }, { label: "Desconto", align: R }, { label: "Total", align: R }],
        rows: rows.map((r) => [
          orderNumber(r.order_number),
          formatDate(r.sale_date, true),
          r.customer_name,
          r.customer_phone ? formatPhone(r.customer_phone) : "",
          String(r.sale_items.reduce((s, i) => s + i.quantity, 0)),
          r.payment_method ? PAYMENT_LABELS[r.payment_method] : "",
          SALE_STATUS_LABELS[r.status],
          money(r.subtotal),
          money(r.discount),
          money(r.total),
        ]),
        summary: [
          { label: "Pedidos no período", value: String(rows.length) },
          { label: "Vendas válidas", value: String(valid.length) },
          { label: "Canceladas", value: String(rows.filter((r) => r.status === "cancelada").length) },
          { label: "Faturamento (válidas)", value: `R$ ${money(validTotal)}` },
        ],
      };
    }

    case "faturamento": {
      const { data, error } = await supabase.rpc("admin_report_revenue", { p_from: period.from, p_to: period.to });
      if (error) throw error;
      const rows = (data ?? []) as { day: string; sales_count: number; items_sold: number; gross: number; discounts: number; revenue: number }[];
      const sum = (k: keyof (typeof rows)[number]) => rows.reduce((s, r) => s + Number(r[k]), 0);
      const revenue = sum("revenue");
      const count = sum("sales_count");
      return {
        ...base,
        columns: [{ label: "Dia" }, { label: "Vendas", align: R }, { label: "Itens", align: R }, { label: "Bruto (R$)", align: R }, { label: "Descontos (R$)", align: R }, { label: "Faturamento (R$)", align: R }],
        rows: rows.map((r) => [r.day.split("-").reverse().join("/"), String(r.sales_count), String(r.items_sold), money(r.gross), money(r.discounts), money(r.revenue)]),
        totals: ["Total", String(count), String(sum("items_sold")), money(sum("gross")), money(sum("discounts")), money(revenue)],
        summary: [
          { label: "Faturamento", value: `R$ ${money(revenue)}` },
          { label: "Vendas válidas", value: String(count) },
          { label: "Ticket médio", value: `R$ ${money(count ? revenue / count : 0)}` },
        ],
      };
    }

    case "mais_vendidos": {
      const { data, error } = await supabase.rpc("admin_report_top_products", { p_from: period.from, p_to: period.to, p_limit: 500 });
      if (error) throw error;
      const rows = (data ?? []) as { product_name: string; quantity: number; revenue: number; orders: number }[];
      return {
        ...base,
        columns: [{ label: "#", align: R }, { label: "Produto" }, { label: "Unidades", align: R }, { label: "Pedidos", align: R }, { label: "Faturamento (R$)", align: R }],
        rows: rows.map((r, i) => [String(i + 1), r.product_name, String(r.quantity), String(r.orders), money(r.revenue)]),
        summary: [
          { label: "Produtos diferentes vendidos", value: String(rows.length) },
          { label: "Unidades", value: String(rows.reduce((s, r) => s + Number(r.quantity), 0)) },
        ],
      };
    }

    case "movimentacoes": {
      const { data, error } = await supabase
        .from("inventory_movements")
        .select("*")
        .gte("created_at", period.from)
        .lt("created_at", period.to)
        .order("created_at")
        .limit(MAX_ROWS);
      if (error) throw error;
      const rows = (data ?? []) as InventoryMovement[];
      const byType = (t: MovementType) => rows.filter((r) => r.movement_type === t).reduce((s, r) => s + Math.abs(r.quantity), 0);
      return {
        ...base,
        columns: [{ label: "Data" }, { label: "Produto" }, { label: "Tipo" }, { label: "Qtd.", align: R }, { label: "Antes", align: R }, { label: "Depois", align: R }, { label: "Usuário" }, { label: "Observação" }],
        rows: rows.map((r) => [
          formatDate(r.created_at, true),
          r.product_name,
          MOVEMENT_LABELS[r.movement_type],
          r.quantity > 0 ? `+${r.quantity}` : String(r.quantity),
          String(r.quantity_before),
          String(r.quantity_after),
          r.created_by_name ?? "",
          r.note ?? "",
        ]),
        summary: [
          { label: "Movimentações", value: String(rows.length) },
          { label: "Unidades de entrada", value: String(byType("entrada")) },
          { label: "Unidades vendidas", value: String(byType("venda")) },
          { label: "Perdas / avarias", value: String(byType("perda")) },
        ],
      };
    }

    case "estoque":
    case "sem_estoque": {
      let query = supabase.from("inventory_overview").select("*").order("name").limit(MAX_ROWS);
      if (type === "sem_estoque") query = query.in("stock_status", ["zerado", "baixo"]);
      const { data, error } = await query;
      if (error) throw error;
      const rows = (data ?? []) as InventoryOverview[];
      const valueOf = (r: InventoryOverview) => r.quantity * Number(r.promotional_price ?? r.price);
      const total = rows.reduce((s, r) => s + valueOf(r), 0);
      return {
        ...base,
        columns: [{ label: "Produto" }, { label: "Marca" }, { label: "Situação" }, { label: "Saldo", align: R }, { label: "Mínimo", align: R }, { label: "Preço (R$)", align: R }, { label: "Valor em estoque (R$)", align: R }],
        rows: rows.map((r) => [
          r.name + (r.is_active ? "" : " (inativo)"),
          r.brand_name ?? "",
          STOCK_STATUS_LABELS[r.stock_status as StockStatus],
          r.is_tracked ? String(r.quantity) : "—",
          String(r.min_quantity),
          money(r.promotional_price ?? r.price),
          money(valueOf(r)),
        ]),
        totals: type === "estoque" ? ["Total", "", "", String(rows.reduce((s, r) => s + r.quantity, 0)), "", "", money(total)] : undefined,
        summary:
          type === "estoque"
            ? [
                { label: "Produtos", value: String(rows.length) },
                { label: "Unidades", value: String(rows.reduce((s, r) => s + r.quantity, 0)) },
                { label: "Valor de venda em estoque", value: `R$ ${money(total)}` },
              ]
            : [
                { label: "Sem estoque", value: String(rows.filter((r) => r.stock_status === "zerado").length) },
                { label: "Estoque baixo", value: String(rows.filter((r) => r.stock_status === "baixo").length) },
              ],
      };
    }
  }
}

/** CSV com BOM e separador ";" (abre corretamente no Excel em português). */
export function reportToCsv(report: Report) {
  const esc = (v: string) => (/[";\n\r]/.test(v) ? `"${v.replace(/"/g, '""')}"` : v);
  const lines = [report.columns.map((c) => esc(c.label)).join(";"), ...report.rows.map((r) => r.map(esc).join(";"))];
  if (report.totals) lines.push(report.totals.map(esc).join(";"));
  return `\uFEFF${lines.join("\r\n")}`;
}

export async function reportToPdf(report: Report, storeName: string) {
  const { jsPDF } = await import("jspdf");
  const { autoTable } = await import("jspdf-autotable");
  const wide = report.columns.length > 6;
  const doc = new jsPDF({ orientation: wide ? "landscape" : "portrait", unit: "pt", format: "a4" });
  const width = doc.internal.pageSize.getWidth();

  doc.setFillColor(53, 9, 15);
  doc.rect(0, 0, width, 64, "F");
  doc.setTextColor(233, 216, 185);
  doc.setFont("times", "bold");
  doc.setFontSize(18);
  doc.text(storeName, 40, 30);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(10);
  doc.text(`${report.title} — ${report.subtitle}`, 40, 48);

  doc.setTextColor(41, 39, 36);
  doc.setFontSize(9);
  const summary = report.summary.map((s) => `${s.label}: ${s.value}`).join("   ·   ");
  doc.text(doc.splitTextToSize(summary, width - 80), 40, 86);

  autoTable(doc, {
    startY: 102,
    head: [report.columns.map((c) => c.label)],
    body: report.rows.length ? report.rows : [[{ content: "Nenhum registro.", colSpan: report.columns.length }]],
    foot: report.totals ? [report.totals] : undefined,
    styles: { fontSize: 8, cellPadding: 4, textColor: [41, 39, 36], lineColor: [231, 223, 210], lineWidth: 0.5 },
    headStyles: { fillColor: [89, 21, 30], textColor: [248, 244, 237], fontStyle: "bold" },
    footStyles: { fillColor: [233, 216, 185], textColor: [53, 9, 15], fontStyle: "bold" },
    alternateRowStyles: { fillColor: [248, 244, 237] },
    columnStyles: Object.fromEntries(report.columns.map((c, i) => [i, { halign: c.align ?? "left" }])),
    margin: { left: 40, right: 40, bottom: 40 },
    didDrawPage: () => {
      const pageHeight = doc.internal.pageSize.getHeight();
      doc.setFontSize(8);
      doc.setTextColor(95, 90, 83);
      doc.text(`Gerado em ${formatDate(new Date(), true)} · Página ${doc.getNumberOfPages()}`, 40, pageHeight - 20);
    },
  });

  return doc.output("arraybuffer");
}
