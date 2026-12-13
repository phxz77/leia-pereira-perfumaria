import type { Metadata } from "next";
import { Suspense } from "react";
import { requireAdmin } from "@/lib/auth";
import { localDateTime } from "@/lib/admin/period";
import { loadSaleFormData } from "@/lib/admin/sale-form-data";
import { AdminSkeleton, PageHeader } from "@/components/admin/ui";
import { SaleForm } from "@/components/admin/sales/sale-form";

export const metadata: Metadata = { title: "Nova venda" };

export default function NewSalePage({ searchParams }: PageProps<"/admin/vendas/nova">) {
  return (
    <>
      <PageHeader
        title="Nova venda"
        back={{ href: "/admin/vendas", label: "Vendas" }}
        description="Vendas em atendimento ou aguardando pagamento não alteram o estoque. A baixa acontece ao confirmar."
      />
      <Suspense fallback={<AdminSkeleton />}>
        <NewSale searchParams={searchParams} />
      </Suspense>
    </>
  );
}

async function NewSale({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const sp = await searchParams;
  const { supabase } = await requireAdmin();
  const { products, customers } = await loadSaleFormData(supabase);
  const customerId = typeof sp.cliente === "string" && customers.some((c) => c.id === sp.cliente) ? sp.cliente : null;

  return <SaleForm products={products} customers={customers} defaultDate={localDateTime(new Date())} defaultCustomerId={customerId} />;
}
