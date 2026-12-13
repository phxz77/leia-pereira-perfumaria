import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { Users } from "lucide-react";
import { requireAdmin } from "@/lib/auth";
import { hrefWith, ilikeTerm, pageParam, param, type SearchParams } from "@/lib/admin/params";
import { formatCurrency, formatDate, formatNumber, formatPhone } from "@/lib/utils/format";
import { AdminSkeleton, PageHeader, TableWrap, Td, Th } from "@/components/admin/ui";
import { FilterBar, FilterField } from "@/components/admin/filter-bar";
import { NewCustomerButton } from "@/components/admin/customers/customer-form";
import { EmptyState } from "@/components/ui/empty-state";
import { Pagination } from "@/components/catalog/pagination";
import type { CustomerSummary } from "@/types";

export const metadata: Metadata = { title: "Clientes" };
const PER_PAGE = 25;
const SORTS = {
  nome: { column: "name", ascending: true, label: "Nome (A–Z)" },
  gasto: { column: "total_spent", ascending: false, label: "Maior valor gasto" },
  recente: { column: "last_purchase_at", ascending: false, label: "Compra mais recente" },
  cadastro: { column: "created_at", ascending: false, label: "Cadastro mais recente" },
} as const;

export default function CustomersPage({ searchParams }: PageProps<"/admin/clientes">) {
  return (
    <>
      <PageHeader title="Clientes" description="Histórico de compras e total gasto consideram apenas vendas confirmadas ou concluídas." actions={<NewCustomerButton />} />
      <Suspense fallback={<AdminSkeleton />}>
        <CustomersList searchParams={searchParams} />
      </Suspense>
    </>
  );
}

async function CustomersList({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const sp = await searchParams;
  const { supabase } = await requireAdmin();
  const q = param(sp, "q");
  const ordem = (param(sp, "ordem") in SORTS ? param(sp, "ordem") : "nome") as keyof typeof SORTS;
  const page = pageParam(sp);
  const sort = SORTS[ordem];

  let query = supabase.from("customer_summaries").select("*", { count: "exact" });
  if (q) {
    const digits = q.replace(/\D/g, "");
    const filters = [`name.ilike.${ilikeTerm(q)}`, `email.ilike.${ilikeTerm(q)}`];
    if (digits.length >= 4) filters.push(`phone.like.%${digits}%`);
    query = query.or(filters.join(","));
  }
  const { data, count, error } = await query
    .order(sort.column, { ascending: sort.ascending, nullsFirst: false })
    .order("name")
    .range((page - 1) * PER_PAGE, page * PER_PAGE - 1);
  const rows = (data ?? []) as CustomerSummary[];
  const total = count ?? 0;

  return (
    <>
      <FilterBar action="/admin/clientes" clearHref="/admin/clientes" active={Boolean(q || param(sp, "ordem"))}>
        <FilterField label="Buscar" className="flex min-w-56 flex-1 flex-col gap-1">
          <input name="q" defaultValue={q} placeholder="Nome, telefone ou e-mail" className="field-input h-9" />
        </FilterField>
        <FilterField label="Ordenar por">
          <select name="ordem" defaultValue={ordem} className="field-input h-9">
            {Object.entries(SORTS).map(([v, s]) => (
              <option key={v} value={v}>
                {s.label}
              </option>
            ))}
          </select>
        </FilterField>
      </FilterBar>

      {error ? (
        <p className="rounded-md bg-[#fbeaea] p-4 text-sm text-[#9b1c1c]">Não foi possível carregar os clientes.</p>
      ) : rows.length === 0 ? (
        <EmptyState
          icon={<Users className="size-10" strokeWidth={1.2} />}
          title={q ? "Nenhum cliente encontrado" : "Nenhum cliente cadastrado"}
          description={q ? "Tente outro termo de busca." : "Clientes são cadastrados aqui ou automaticamente ao registrar uma venda com telefone."}
        />
      ) : (
        <>
          <p className="mb-3 text-xs text-grafite-soft">{formatNumber(total)} cliente(s)</p>
          <TableWrap>
            <thead>
              <tr>
                <Th>Nome</Th>
                <Th>Telefone</Th>
                <Th className="text-right">Pedidos</Th>
                <Th className="text-right">Total gasto</Th>
                <Th>Última compra</Th>
              </tr>
            </thead>
            <tbody>
              {rows.map((c) => (
                <tr key={c.id} className="hover:bg-marfim/50">
                  <Td>
                    <Link href={`/admin/clientes/${c.id}`} className="font-medium hover:text-bordo">
                      {c.name}
                    </Link>
                    {c.email && <p className="text-xs text-grafite-soft">{c.email}</p>}
                  </Td>
                  <Td className="whitespace-nowrap">{formatPhone(c.phone)}</Td>
                  <Td className="text-right tabular-nums">{c.orders_count}</Td>
                  <Td className="text-right font-medium tabular-nums">{formatCurrency(c.total_spent)}</Td>
                  <Td className="text-xs">{formatDate(c.last_purchase_at)}</Td>
                </tr>
              ))}
            </tbody>
          </TableWrap>
          <Pagination page={page} totalPages={Math.ceil(total / PER_PAGE)} hrefFor={(n) => hrefWith("/admin/clientes", sp, { pagina: n === 1 ? null : n })} />
        </>
      )}
    </>
  );
}
