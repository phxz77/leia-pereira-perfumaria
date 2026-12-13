import type { Metadata } from "next";
import { Suspense } from "react";
import { requireAdmin } from "@/lib/auth";
import { AdminSkeleton, PageHeader } from "@/components/admin/ui";
import { ProductForm } from "@/components/admin/products/product-form";
import type { Brand, Category } from "@/types";

export const metadata: Metadata = { title: "Novo produto" };

export default function NewProductPage() {
  return (
    <>
      <PageHeader title="Novo produto" back={{ href: "/admin/produtos", label: "Produtos" }} description="Após cadastrar, informe a quantidade inicial no módulo de Estoque." />
      <Suspense fallback={<AdminSkeleton />}>
        <NewProductForm />
      </Suspense>
    </>
  );
}

async function NewProductForm() {
  const { supabase } = await requireAdmin();
  const [{ data: categories }, { data: brands }] = await Promise.all([
    supabase.from("categories").select("*").order("sort_order").order("name"),
    supabase.from("brands").select("*").order("name"),
  ]);
  return <ProductForm categories={(categories ?? []) as Category[]} brands={(brands ?? []) as Brand[]} />;
}
