import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { Boxes } from "lucide-react";
import { requireAdmin } from "@/lib/auth";
import { formatNumber } from "@/lib/utils/format";
import { AdminSkeleton, PageHeader, StockStatusBadge } from "@/components/admin/ui";
import { ProductForm } from "@/components/admin/products/product-form";
import { ProductRowActions } from "@/components/admin/products/product-row-actions";
import type { Brand, Category, InventoryOverview, Product, ProductImage } from "@/types";

export const metadata: Metadata = { title: "Editar produto" };

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export default function EditProductPage({ params }: PageProps<"/admin/produtos/[id]">) {
  return (
    <Suspense fallback={<AdminSkeleton />}>
      <EditProduct params={params} />
    </Suspense>
  );
}

async function EditProduct({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!UUID.test(id)) notFound();
  const { supabase } = await requireAdmin();

  const [{ data: product }, { data: images }, { data: links }, { data: categories }, { data: brands }, { data: stock }] = await Promise.all([
    supabase.from("products").select("*").eq("id", id).maybeSingle(),
    supabase.from("product_images").select("*").eq("product_id", id).order("sort_order").order("created_at"),
    supabase.from("product_categories").select("category_id").eq("product_id", id),
    supabase.from("categories").select("*").order("sort_order").order("name"),
    supabase.from("brands").select("*").order("name"),
    supabase.from("inventory_overview").select("*").eq("product_id", id).maybeSingle(),
  ]);
  if (!product) notFound();
  const p = product as Product;
  const inv = stock as InventoryOverview | null;

  return (
    <>
      <PageHeader
        title={p.name}
        back={{ href: "/admin/produtos", label: "Produtos" }}
        description={
          <span className="inline-flex flex-wrap items-center gap-2">
            <Boxes className="size-3.5" />
            {inv?.is_tracked ? `${formatNumber(inv.quantity)} em estoque` : "Estoque não informado"}
            {inv && <StockStatusBadge status={inv.stock_status} />}
            <Link href={`/admin/estoque?q=${encodeURIComponent(p.name)}`} className="text-bordo underline-offset-2 hover:underline">
              Movimentar estoque
            </Link>
            {p.units_sold > 0 && <span>· {formatNumber(p.units_sold)} vendido(s)</span>}
          </span>
        }
        actions={<ProductRowActions id={p.id} slug={p.slug} name={p.name} isActive={p.is_active} onDeletedHref="/admin/produtos" />}
      />
      <ProductForm
        key={p.updated_at}
        product={p}
        images={(images ?? []) as ProductImage[]}
        categories={(categories ?? []) as Category[]}
        brands={(brands ?? []) as Brand[]}
        selectedCategoryIds={(links ?? []).map((l) => l.category_id as string)}
      />
    </>
  );
}
