import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { AlertTriangle, Boxes, CircleSlash, DollarSign, Package, Receipt, ShoppingBag, Sparkles, TrendingUp, Wallet } from "lucide-react";
import { requireAdmin } from "@/lib/auth";
import { param, type SearchParams } from "@/lib/admin/params";
import { localDate, resolvePeriod } from "@/lib/admin/period";
import { formatCurrency, formatNumber } from "@/lib/utils/format";
import { AdminSkeleton, PageHeader, Panel, StatCard } from "@/components/admin/ui";
import { PeriodFilter } from "@/components/admin/period-filter";
import { CategoryChart, MonthlySalesChart, RevenueChart, TopProductsChart } from "@/components/admin/dashboard/charts";
import type { DashboardData } from "@/types";

export const metadata: Metadata = { title: "Dashboard" };

const MONTHS = ["jan", "fev", "mar", "abr", "mai", "jun", "jul", "ago", "set", "out", "nov", "dez"];

function monthsBetween(fromYm: string, toYm: string) {
  const out: string[] = [];
  let [y, m] = fromYm.split("-").map(Number);
  const [ty, tm] = toYm.split("-").map(Number);
  while (y < ty || (y === ty && m <= tm)) {
    out.push(`${y}-${String(m).padStart(2, "0")}`);
    m++;
    if (m > 12) {
      m = 1;
      y++;
    }
  }
  return out;
}

function daysBetween(from: string, to: string) {
  const out: string[] = [];
  const d = new Date(`${from}T12:00:00Z`);
  const end = new Date(`${to}T12:00:00Z`);
  while (d <= end) {
    out.push(d.toISOString().slice(0, 10));
    d.setUTCDate(d.getUTCDate() + 1);
  }
  return out;
}

const monthLabel = (ym: string) => `${MONTHS[Number(ym.slice(5, 7)) - 1]}/${ym.slice(2, 4)}`;

export default function DashboardPage({ searchParams }: PageProps<"/admin">) {
  return (
    <>
      <PageHeader title="Dashboard" description="Indicadores calculados a partir das vendas confirmadas e concluídas." />
      <Suspense fallback={<AdminSkeleton />}>
        <Dashboard searchParams={searchParams} />
      </Suspense>
    </>
  );
}

async function Dashboard({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const sp = await searchParams;
  const { supabase } = await requireAdmin();
  const now = new Date();
  const period = resolvePeriod(param(sp, "periodo"), param(sp, "de"), param(sp, "ate"), "30d", now);

  const { data, error } = await supabase.rpc("admin_dashboard", { p_from: period.from, p_to: period.to });
  if (error || !data) {
    return <p className="rounded-md bg-[#fbeaea] p-4 text-sm text-[#9b1c1c]">Não foi possível carregar os indicadores. Verifique a conexão com o Supabase.</p>;
  }
  const d = data as DashboardData;

  const seriesMap = new Map(d.revenue_series.map((r) => [d.bucket === "month" ? r.bucket.slice(0, 7) : r.bucket, r]));
  const revenueSeries =
    d.bucket === "month"
      ? monthsBetween(period.fromDate.slice(0, 7), period.toDate.slice(0, 7)).map((ym) => ({
          label: monthLabel(ym),
          revenue: Number(seriesMap.get(ym)?.revenue ?? 0),
          sales: Number(seriesMap.get(ym)?.sales ?? 0),
        }))
      : daysBetween(period.fromDate, period.toDate).map((day) => ({
          label: `${day.slice(8, 10)}/${day.slice(5, 7)}`,
          revenue: Number(seriesMap.get(day)?.revenue ?? 0),
          sales: Number(seriesMap.get(day)?.sales ?? 0),
        }));

  const currentMonth = localDate(now).slice(0, 7);
  const [cy, cm] = currentMonth.split("-").map(Number);
  const firstMonth = cm === 12 ? `${cy}-01` : `${cy - 1}-${String(cm + 1).padStart(2, "0")}`;
  const monthlyMap = new Map(d.monthly_sales.map((m) => [m.month, m]));
  const monthly = monthsBetween(firstMonth, currentMonth).map((ym) => ({
    label: monthLabel(ym),
    sales: Number(monthlyMap.get(ym)?.sales ?? 0),
    revenue: Number(monthlyMap.get(ym)?.revenue ?? 0),
  }));

  const top = d.top_products.map((t) => ({ name: t.name, quantity: Number(t.quantity), revenue: Number(t.revenue) }));
  const categories = d.category_distribution.map((c) => ({ name: c.name, quantity: Number(c.quantity), revenue: Number(c.revenue) }));

  return (
    <div className="space-y-8">
      <PeriodFilter path="/admin" sp={sp} period={period} />

      <section aria-label="Vendas no período">
        <h2 className="mb-3 text-[0.68rem] font-semibold tracking-[0.18em] text-grafite-soft uppercase">Período: {period.label}</h2>
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <StatCard label="Faturamento" value={formatCurrency(d.revenue)} tone="highlight" icon={<DollarSign className="size-5" />} />
          <StatCard label="Vendas" value={formatNumber(d.sales_count)} icon={<ShoppingBag className="size-5" />} hint="Confirmadas e concluídas" />
          <StatCard label="Produtos vendidos" value={formatNumber(d.items_sold)} icon={<Package className="size-5" />} hint="Unidades" />
          <StatCard label="Ticket médio" value={formatCurrency(d.average_ticket)} icon={<Receipt className="size-5" />} />
        </div>
      </section>

      <section aria-label="Visão geral">
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <StatCard label="Faturamento do mês" value={formatCurrency(d.revenue_month)} icon={<TrendingUp className="size-5" />} />
          <StatCard label="Faturamento total" value={formatCurrency(d.revenue_all_time)} icon={<Wallet className="size-5" />} hint={`${formatNumber(d.sales_all_time)} venda(s) no total`} />
          <Link href="/admin/vendas?status=em_atendimento&periodo=ano">
            <StatCard label="Vendas em aberto" value={formatNumber(d.open_sales)} icon={<Sparkles className="size-5" />} hint="Em atendimento ou aguardando pagamento" />
          </Link>
          <Link href="/admin/produtos">
            <StatCard label="Produtos" value={formatNumber(d.products_total)} icon={<Boxes className="size-5" />} hint={`${formatNumber(d.products_active)} ativo(s) no site`} />
          </Link>
        </div>
      </section>

      <section aria-label="Alertas de estoque" className="grid gap-4 sm:grid-cols-3">
        <Link href="/admin/estoque?estoque=zerado">
          <StatCard label="Sem estoque" value={formatNumber(d.out_of_stock)} tone={d.out_of_stock ? "danger" : "default"} icon={<CircleSlash className="size-5" />} />
        </Link>
        <Link href="/admin/estoque?estoque=baixo">
          <StatCard label="Estoque baixo" value={formatNumber(d.low_stock)} tone={d.low_stock ? "warning" : "default"} icon={<AlertTriangle className="size-5" />} />
        </Link>
        <Link href="/admin/estoque?estoque=pendente">
          <StatCard label="Estoque não informado" value={formatNumber(d.stock_pending)} icon={<Boxes className="size-5" />} hint={d.stock_pending ? "Cadastre a quantidade inicial" : undefined} />
        </Link>
      </section>

      <div className="grid gap-6 xl:grid-cols-2">
        <Panel title={d.bucket === "month" ? "Faturamento por mês" : "Faturamento por dia"}>
          <RevenueChart data={revenueSeries} />
        </Panel>
        <Panel title="Vendas por mês (últimos 12 meses)">
          <MonthlySalesChart data={monthly} />
        </Panel>
        <Panel title="Mais vendidos no período" actions={<Link href="/admin/relatorios?tipo=mais_vendidos" className="text-xs text-bordo hover:underline">Relatório completo</Link>}>
          <TopProductsChart data={top} />
        </Panel>
        <Panel title="Faturamento por categoria">
          <CategoryChart data={categories} />
          {categories.length > 0 && <p className="mt-2 text-xs text-grafite-soft">Produtos em mais de uma categoria são contabilizados em cada uma delas.</p>}
        </Panel>
      </div>
    </div>
  );
}
