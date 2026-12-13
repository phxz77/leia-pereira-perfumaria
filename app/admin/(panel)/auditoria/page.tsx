import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { ScrollText } from "lucide-react";
import { requireAdmin } from "@/lib/auth";
import { hrefWith, pageParam, param, type SearchParams } from "@/lib/admin/params";
import { resolvePeriod } from "@/lib/admin/period";
import { formatDate, formatNumber } from "@/lib/utils/format";
import { AdminSkeleton, PageHeader, TableWrap, Td, Th } from "@/components/admin/ui";
import { FilterBar, FilterField } from "@/components/admin/filter-bar";
import { PeriodFilter } from "@/components/admin/period-filter";
import { Badge } from "@/components/ui/badge";
import { EmptyState } from "@/components/ui/empty-state";
import { Pagination } from "@/components/catalog/pagination";

export const metadata: Metadata = { title: "Auditoria" };
const PER_PAGE = 40;

const TABLES: Record<string, { label: string; href?: (id: string) => string; nameKey: string }> = {
  products: { label: "Produto", href: (id) => `/admin/produtos/${id}`, nameKey: "name" },
  categories: { label: "Categoria", href: () => "/admin/categorias", nameKey: "name" },
  brands: { label: "Marca", href: () => "/admin/marcas", nameKey: "name" },
  customers: { label: "Cliente", href: (id) => `/admin/clientes/${id}`, nameKey: "name" },
  sales: { label: "Venda", href: (id) => `/admin/vendas/${id}`, nameKey: "customer_name" },
  store_settings: { label: "Configurações", href: () => "/admin/configuracoes", nameKey: "store_name" },
  profiles: { label: "Usuário", nameKey: "full_name" },
};
const ACTIONS = { insert: { label: "Criação", tone: "success" }, update: { label: "Alteração", tone: "info" }, delete: { label: "Exclusão", tone: "danger" } } as const;
const HIDDEN_FIELDS = new Set(["id", "created_at", "updated_at", "updated_by", "created_by"]);

type Log = { id: number; actor_id: string | null; action: keyof typeof ACTIONS; table_name: string; record_id: string | null; changes: Record<string, unknown> | null; created_at: string };

function describe(log: Log) {
  const changes = log.changes ?? {};
  const nameKey = TABLES[log.table_name]?.nameKey;
  if (log.action !== "update") {
    const name = nameKey ? (changes[nameKey] as string | undefined) : undefined;
    return name ?? "";
  }
  const fields = Object.keys(changes).filter((k) => !HIDDEN_FIELDS.has(k));
  const name = nameKey && changes[nameKey] ? ((changes[nameKey] as { para: string }).para ?? "") : "";
  return `${name ? `${name} · ` : ""}Campos: ${fields.join(", ")}`;
}

export default function AuditPage({ searchParams }: PageProps<"/admin/auditoria">) {
  return (
    <>
      <PageHeader title="Auditoria" description="Registro automático de criações, alterações e exclusões feitas no painel." />
      <Suspense fallback={<AdminSkeleton />}>
        <AuditList searchParams={searchParams} />
      </Suspense>
    </>
  );
}

async function AuditList({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const sp = await searchParams;
  const { supabase } = await requireAdmin();
  const tabela = param(sp, "tabela");
  const acao = param(sp, "acao");
  const page = pageParam(sp);
  const period = resolvePeriod(param(sp, "periodo"), param(sp, "de"), param(sp, "ate"), "30d");

  let query = supabase.from("audit_logs").select("*", { count: "exact" }).gte("created_at", period.from).lt("created_at", period.to);
  if (tabela in TABLES) query = query.eq("table_name", tabela);
  if (acao in ACTIONS) query = query.eq("action", acao);
  const { data, count, error } = await query.order("created_at", { ascending: false }).range((page - 1) * PER_PAGE, page * PER_PAGE - 1);
  const rows = (data ?? []) as Log[];

  const actorIds = [...new Set(rows.map((r) => r.actor_id).filter(Boolean))] as string[];
  const { data: actors } = actorIds.length ? await supabase.from("profiles").select("id, full_name, email").in("id", actorIds) : { data: [] };
  const actorName = (id: string | null) => {
    const a = (actors ?? []).find((x) => x.id === id);
    return a ? a.full_name || a.email : id ? "Usuário removido" : "Sistema";
  };

  return (
    <>
      <div className="mb-4">
        <PeriodFilter path="/admin/auditoria" sp={sp} period={period} keep={["tabela", "acao"]} />
      </div>
      <FilterBar action="/admin/auditoria" clearHref={hrefWith("/admin/auditoria", sp, { tabela: null, acao: null, pagina: null })} active={Boolean(tabela || acao)}>
        {["periodo", "de", "ate"].map((k) => (param(sp, k) ? <input key={k} type="hidden" name={k} value={param(sp, k)} /> : null))}
        <FilterField label="Módulo">
          <select name="tabela" defaultValue={tabela} className="field-input h-9">
            <option value="">Todos</option>
            {Object.entries(TABLES).map(([v, t]) => (
              <option key={v} value={v}>
                {t.label}
              </option>
            ))}
          </select>
        </FilterField>
        <FilterField label="Ação">
          <select name="acao" defaultValue={acao} className="field-input h-9">
            <option value="">Todas</option>
            {Object.entries(ACTIONS).map(([v, a]) => (
              <option key={v} value={v}>
                {a.label}
              </option>
            ))}
          </select>
        </FilterField>
      </FilterBar>

      {error ? (
        <p className="rounded-md bg-[#fbeaea] p-4 text-sm text-[#9b1c1c]">Não foi possível carregar a auditoria.</p>
      ) : rows.length === 0 ? (
        <EmptyState icon={<ScrollText className="size-10" strokeWidth={1.2} />} title="Nenhum registro" description={`Sem alterações no período: ${period.label.toLowerCase()}.`} />
      ) : (
        <>
          <p className="mb-3 text-xs text-grafite-soft">{formatNumber(count)} registro(s)</p>
          <TableWrap>
            <thead>
              <tr>
                <Th>Data</Th>
                <Th>Usuário</Th>
                <Th>Ação</Th>
                <Th>Módulo</Th>
                <Th>Detalhes</Th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => {
                const table = TABLES[r.table_name];
                const href = r.action !== "delete" && r.record_id && table?.href ? table.href(r.record_id) : null;
                return (
                  <tr key={r.id}>
                    <Td className="text-xs whitespace-nowrap">{formatDate(r.created_at, true)}</Td>
                    <Td className="text-xs">{actorName(r.actor_id)}</Td>
                    <Td>
                      <Badge tone={ACTIONS[r.action].tone}>{ACTIONS[r.action].label}</Badge>
                    </Td>
                    <Td className="text-xs">{href ? <Link href={href} className="text-bordo hover:underline">{table.label}</Link> : (table?.label ?? r.table_name)}</Td>
                    <Td className="max-w-md text-xs break-words text-grafite-soft">{describe(r) || "—"}</Td>
                  </tr>
                );
              })}
            </tbody>
          </TableWrap>
          <Pagination page={page} totalPages={Math.ceil((count ?? 0) / PER_PAGE)} hrefFor={(n) => hrefWith("/admin/auditoria", sp, { pagina: n === 1 ? null : n })} />
        </>
      )}
    </>
  );
}
