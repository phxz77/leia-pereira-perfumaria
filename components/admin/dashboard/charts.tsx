"use client";

import { Area, AreaChart, Bar, BarChart, CartesianGrid, Cell, Legend, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { formatCurrency, formatNumber } from "@/lib/utils/format";

const BORDO = "#59151E";
const DOURADO = "#C49A55";
const PALETTE = ["#35090F", "#C49A55", "#59151E", "#E9D8B9", "#8a5a2b", "#a57f3e", "#7d3a44", "#cbb48a"];
const axis = { fontSize: 11, fill: "#5f5a53" };

const compactMoney = (v: number) =>
  v >= 1000 ? `R$ ${new Intl.NumberFormat("pt-BR", { maximumFractionDigits: 1 }).format(v / 1000)} mil` : `R$ ${formatNumber(v)}`;

function Empty({ text = "Sem vendas válidas no período." }: { text?: string }) {
  return <div className="flex h-64 items-center justify-center rounded-md bg-marfim/60 text-sm text-grafite-soft">{text}</div>;
}

export function RevenueChart({ data }: { data: { label: string; revenue: number; sales: number }[] }) {
  if (!data.some((d) => d.revenue > 0)) return <Empty />;
  return (
    <div className="h-72">
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={data} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
          <defs>
            <linearGradient id="rev" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={DOURADO} stopOpacity={0.35} />
              <stop offset="100%" stopColor={DOURADO} stopOpacity={0} />
            </linearGradient>
          </defs>
          <CartesianGrid stroke="#eee7dc" vertical={false} />
          <XAxis dataKey="label" tick={axis} tickLine={false} axisLine={false} minTickGap={16} />
          <YAxis tick={axis} tickLine={false} axisLine={false} tickFormatter={compactMoney} width={72} />
          <Tooltip
            formatter={(value, name) => (name === "revenue" ? [formatCurrency(Number(value)), "Faturamento"] : [value, "Vendas"])}
            contentStyle={{ borderRadius: 6, borderColor: "#e7dfd2", fontSize: 12 }}
          />
          <Area type="monotone" dataKey="revenue" stroke={BORDO} strokeWidth={2} fill="url(#rev)" />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}

export function MonthlySalesChart({ data }: { data: { label: string; sales: number; revenue: number }[] }) {
  if (!data.some((d) => d.sales > 0)) return <Empty text="Nenhuma venda válida nos últimos 12 meses." />;
  return (
    <div className="h-72">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
          <CartesianGrid stroke="#eee7dc" vertical={false} />
          <XAxis dataKey="label" tick={axis} tickLine={false} axisLine={false} />
          <YAxis tick={axis} tickLine={false} axisLine={false} allowDecimals={false} width={32} />
          <Tooltip
            formatter={(value, name) => (name === "sales" ? [value, "Vendas"] : [formatCurrency(Number(value)), "Faturamento"])}
            contentStyle={{ borderRadius: 6, borderColor: "#e7dfd2", fontSize: 12 }}
            cursor={{ fill: "#f6f2eb" }}
          />
          <Bar dataKey="sales" fill={BORDO} radius={[3, 3, 0, 0]} maxBarSize={36} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

export function TopProductsChart({ data }: { data: { name: string; quantity: number; revenue: number }[] }) {
  if (!data.length) return <Empty />;
  return (
    <div style={{ height: Math.max(180, data.length * 48) }}>
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} layout="vertical" margin={{ top: 0, right: 16, left: 0, bottom: 0 }}>
          <CartesianGrid stroke="#eee7dc" horizontal={false} />
          <XAxis type="number" tick={axis} tickLine={false} axisLine={false} allowDecimals={false} />
          <YAxis type="category" dataKey="name" tick={{ ...axis, width: 150 }} width={160} tickLine={false} axisLine={false} />
          <Tooltip
            formatter={(value, name) => (name === "quantity" ? [value, "Unidades"] : [formatCurrency(Number(value)), "Faturamento"])}
            contentStyle={{ borderRadius: 6, borderColor: "#e7dfd2", fontSize: 12 }}
            cursor={{ fill: "#f6f2eb" }}
          />
          <Bar dataKey="quantity" fill={DOURADO} radius={[0, 3, 3, 0]} maxBarSize={26} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

export function CategoryChart({ data }: { data: { name: string; quantity: number; revenue: number }[] }) {
  if (!data.length) return <Empty />;
  return (
    <div className="h-72">
      <ResponsiveContainer width="100%" height="100%">
        <PieChart>
          <Pie data={data} dataKey="revenue" nameKey="name" innerRadius="52%" outerRadius="80%" paddingAngle={2} stroke="#fff">
            {data.map((d, i) => (
              <Cell key={d.name} fill={PALETTE[i % PALETTE.length]} />
            ))}
          </Pie>
          <Tooltip formatter={(value) => formatCurrency(Number(value))} contentStyle={{ borderRadius: 6, borderColor: "#e7dfd2", fontSize: 12 }} />
          <Legend iconType="circle" wrapperStyle={{ fontSize: 12 }} />
        </PieChart>
      </ResponsiveContainer>
    </div>
  );
}
