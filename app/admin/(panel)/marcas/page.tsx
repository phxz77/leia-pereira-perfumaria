import type { Metadata } from "next";
import { Suspense } from "react";
import { requireAdmin } from "@/lib/auth";
import { AdminSkeleton, PageHeader } from "@/components/admin/ui";
import { BrandManager, type BrandRow } from "@/components/admin/taxonomy/brand-manager";

export const metadata: Metadata = { title: "Marcas" };

export default function BrandsPage() {
  return (
    <>
      <PageHeader title="Marcas" description="Marcas usadas no cadastro de produtos e nos filtros do catálogo." />
      <Suspense fallback={<AdminSkeleton />}>
        <BrandsList />
      </Suspense>
    </>
  );
}

async function BrandsList() {
  const { supabase } = await requireAdmin();
  const { data, error } = await supabase.from("brands").select("*, products(count)").order("name");
  if (error) return <p className="rounded-md bg-[#fbeaea] p-4 text-sm text-[#9b1c1c]">Não foi possível carregar as marcas.</p>;
  const rows: BrandRow[] = (data ?? []).map(({ products, ...b }) => ({
    ...b,
    product_count: (products as { count: number }[] | null)?.[0]?.count ?? 0,
  }));
  return <BrandManager brands={rows} />;
}
