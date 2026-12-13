import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { SaleFormCustomer, SaleFormProduct } from "@/components/admin/sales/sale-form";
import type { InventoryOverview } from "@/types";

export async function loadSaleFormData(supabase: SupabaseClient) {
  const [{ data: products }, { data: customers }] = await Promise.all([
    supabase.from("inventory_overview").select("*").order("name"),
    supabase.from("customers").select("id, name, phone").order("name"),
  ]);
  return {
    products: ((products ?? []) as InventoryOverview[]).map<SaleFormProduct>((p) => ({
      id: p.product_id,
      name: p.name,
      brand_name: p.brand_name,
      price: Number(p.price),
      promotional_price: p.promotional_price === null ? null : Number(p.promotional_price),
      quantity: p.quantity,
      is_tracked: p.is_tracked,
      is_active: p.is_active,
    })),
    customers: (customers ?? []) as SaleFormCustomer[],
  };
}
