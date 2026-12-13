import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { Suspense } from "react";
import { requireAdmin } from "@/lib/auth";
import { localDateTime } from "@/lib/admin/period";
import { loadSaleFormData } from "@/lib/admin/sale-form-data";
import { orderNumber } from "@/lib/utils/format";
import { AdminSkeleton, PageHeader } from "@/components/admin/ui";
import { SaleForm } from "@/components/admin/sales/sale-form";
import type { Sale, SaleItem } from "@/types";

export const metadata: Metadata = { title: "Editar venda" };
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export default function EditSalePage({ params }: PageProps<"/admin/vendas/[id]/editar">) {
  return (
    <Suspense fallback={<AdminSkeleton />}>
      <EditSale params={params} />
    </Suspense>
  );
}

async function EditSale({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!UUID.test(id)) notFound();
  const { supabase } = await requireAdmin();
  const { data } = await supabase.from("sales").select("*, sale_items(*)").eq("id", id).maybeSingle();
  if (!data) notFound();
  const sale = data as Sale & { sale_items: SaleItem[] };
  if (sale.status !== "em_atendimento" && sale.status !== "aguardando_pagamento") redirect(`/admin/vendas/${id}`);

  const { products, customers } = await loadSaleFormData(supabase);
  const removed = sale.sale_items.filter((i) => !i.product_id);

  return (
    <>
      <PageHeader title={`Editar pedido ${orderNumber(sale.order_number)}`} back={{ href: `/admin/vendas/${id}`, label: "Detalhes da venda" }} />
      {removed.length > 0 && (
        <p className="mb-4 rounded-md bg-[#fdf3e1] p-3 text-sm text-[#8a5a00]">
          Itens de produtos excluídos do cadastro serão removidos ao salvar: {removed.map((i) => i.product_name).join(", ")}.
        </p>
      )}
      <SaleForm
        products={products}
        customers={customers}
        defaultDate={localDateTime(new Date())}
        initial={{
          id: sale.id,
          customer_id: sale.customer_id,
          customer_name: sale.customer_name,
          customer_phone: sale.customer_phone,
          payment_method: sale.payment_method,
          discount: Number(sale.discount),
          sale_date: localDateTime(new Date(sale.sale_date)),
          notes: sale.notes,
          status: sale.status,
          items: sale.sale_items
            .filter((i) => i.product_id)
            .map((i) => ({ product_id: i.product_id!, quantity: i.quantity, unit_price: Number(i.unit_price) })),
        }}
      />
    </>
  );
}
