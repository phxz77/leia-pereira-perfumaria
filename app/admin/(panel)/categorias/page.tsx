import type { Metadata } from "next";
import { Suspense } from "react";
import { requireAdmin } from "@/lib/auth";
import { AdminSkeleton, PageHeader } from "@/components/admin/ui";
import { CategoryManager, type CategoryRow } from "@/components/admin/taxonomy/category-manager";

export const metadata: Metadata = { title: "Categorias" };

export default function CategoriesPage() {
  return (
    <>
      <PageHeader title="Categorias" description="Organize o catálogo. Categorias ativas marcadas “No menu” aparecem no cabeçalho do site." />
      <Suspense fallback={<AdminSkeleton />}>
        <CategoriesList />
      </Suspense>
    </>
  );
}

async function CategoriesList() {
  const { supabase } = await requireAdmin();
  const { data, error } = await supabase.from("categories").select("*, product_categories(count)").order("sort_order").order("name");
  if (error) return <p className="rounded-md bg-[#fbeaea] p-4 text-sm text-[#9b1c1c]">Não foi possível carregar as categorias.</p>;
  const rows: CategoryRow[] = (data ?? []).map(({ product_categories, ...c }) => ({
    ...c,
    product_count: (product_categories as { count: number }[] | null)?.[0]?.count ?? 0,
  }));
  return <CategoryManager categories={rows} />;
}
