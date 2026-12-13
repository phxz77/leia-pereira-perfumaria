import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { Plus, Trash2 } from "lucide-react";
import { requireAdmin } from "@/lib/auth";
import { buildWhatsAppLink } from "@/lib/whatsapp";
import { formatCurrency, formatDate, formatNumber, orderNumber } from "@/lib/utils/format";
import { AdminSkeleton, PageHeader, Panel, SaleStatusBadge, StatCard, TableWrap, Td, Th } from "@/components/admin/ui";
import { CustomerForm } from "@/components/admin/customers/customer-form";
import { DeleteCustomerButton } from "@/components/admin/customers/delete-customer-button";
import { LinkButton } from "@/components/ui/button";
import { WhatsAppIcon } from "@/components/ui/icons";
import type { CustomerSummary, Sale } from "@/types";

export const metadata: Metadata = { title: "Cliente" };
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export default function CustomerPage({ params }: PageProps<"/admin/clientes/[id]">) {
  return (
    <Suspense fallback={<AdminSkeleton />}>
      <CustomerDetail params={params} />
    </Suspense>
  );
}

async function CustomerDetail({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!UUID.test(id)) notFound();
  const { supabase } = await requireAdmin();
  const [{ data: customer }, { data: sales }] = await Promise.all([
    supabase.from("customer_summaries").select("*").eq("id", id).maybeSingle(),
    supabase.from("sales").select("*, sale_items(product_name, quantity)").eq("customer_id", id).order("sale_date", { ascending: false }),
  ]);
  if (!customer) notFound();
  const c = customer as CustomerSummary;
  const list = (sales ?? []) as (Sale & { sale_items: { product_name: string; quantity: number }[] })[];
  const whatsapp = buildWhatsAppLink(c.phone);
  const average = c.orders_count ? Number(c.total_spent) / c.orders_count : 0;

  return (
    <>
      <PageHeader
        title={c.name}
        back={{ href: "/admin/clientes", label: "Clientes" }}
        description={`Cliente desde ${formatDate(c.created_at)}`}
        actions={
          <>
            {whatsapp && (
              <a href={whatsapp} target="_blank" rel="noopener noreferrer" className="inline-flex h-11 items-center gap-2 rounded-sm bg-[#1f7a4d] px-5 text-[0.7rem] font-medium tracking-[0.14em] text-white uppercase hover:bg-[#19663f]">
                <WhatsAppIcon className="size-4" /> WhatsApp
              </a>
            )}
            <LinkButton href={`/admin/vendas/nova?cliente=${c.id}`} icon={<Plus className="size-4" />}>
              Nova venda
            </LinkButton>
          </>
        }
      />

      <div className="mb-6 grid gap-4 sm:grid-cols-3">
        <StatCard label="Total gasto" value={formatCurrency(c.total_spent)} tone="highlight" />
        <StatCard label="Pedidos válidos" value={formatNumber(c.orders_count)} hint={c.orders_count ? `Ticket médio ${formatCurrency(average)}` : undefined} />
        <StatCard label="Última compra" value={<span className="text-2xl">{formatDate(c.last_purchase_at)}</span>} />
      </div>

      <div className="grid gap-6 lg:grid-cols-[1fr_22rem]">
        <div>
          <h2 className="mb-3 font-serif text-2xl text-bordo">Histórico de compras</h2>
          {list.length === 0 ? (
            <p className="rounded-lg border border-dashed border-linha bg-white/60 p-6 text-sm text-grafite-soft">Nenhuma venda registrada para este cliente.</p>
          ) : (
            <TableWrap>
              <thead>
                <tr>
                  <Th>Pedido</Th>
                  <Th>Data</Th>
                  <Th>Produtos</Th>
                  <Th className="text-right">Total</Th>
                  <Th>Status</Th>
                </tr>
              </thead>
              <tbody>
                {list.map((s) => (
                  <tr key={s.id} className="hover:bg-marfim/50">
                    <Td>
                      <Link href={`/admin/vendas/${s.id}`} className="font-semibold text-bordo">
                        {orderNumber(s.order_number)}
                      </Link>
                    </Td>
                    <Td className="text-xs whitespace-nowrap">{formatDate(s.sale_date, true)}</Td>
                    <Td className="text-xs text-grafite-soft">{s.sale_items.map((i) => `${i.quantity}× ${i.product_name}`).join(", ")}</Td>
                    <Td className="text-right font-medium tabular-nums">{formatCurrency(s.total)}</Td>
                    <Td>
                      <SaleStatusBadge status={s.status} />
                    </Td>
                  </tr>
                ))}
              </tbody>
            </TableWrap>
          )}
        </div>
        <div className="space-y-4">
          <Panel title="Dados do cliente">
            <CustomerForm key={c.updated_at} customer={c} />
          </Panel>
          <DeleteCustomerButton id={c.id} name={c.name} trigger={<Trash2 className="size-3.5" />} />
        </div>
      </div>
    </>
  );
}
