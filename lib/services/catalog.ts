import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { createPublicClient } from "@/lib/supabase/public";
import type { Availability, CatalogFacets, CatalogProduct, Category, ProductImage, StoreSettings } from "@/types";

export const CATALOG_TAG = "catalog";
export const SETTINGS_TAG = "settings";

export const DEFAULT_LOGO = "/logo/leia-pereira-logo.png";

export const DEFAULT_SETTINGS: StoreSettings = {
  store_name: "Leia Pereira Perfumaria",
  logo_url: DEFAULT_LOGO,
  whatsapp_number: null,
  instagram_url: null,
  contact_email: null,
  address: null,
  business_hours: null,
  whatsapp_default_message: null,
  about_text: null,
  delivery_info: null,
  payment_info: null,
  privacy_policy: null,
  exchange_policy: null,
};

export const SORT_OPTIONS = [
  { value: "relevancia", label: "Relevância" },
  { value: "menor_preco", label: "Menor preço" },
  { value: "maior_preco", label: "Maior preço" },
  { value: "mais_vendidos", label: "Mais vendidos" },
  { value: "lancamentos", label: "Lançamentos" },
] as const;
export type SortOption = (typeof SORT_OPTIONS)[number]["value"];

export interface CatalogFilters {
  q?: string;
  categoria?: string;
  marca?: string;
  genero?: string;
  origem?: string;
  familia?: string;
  min?: number;
  max?: number;
  disponibilidade?: string;
  ofertas?: boolean;
  destaques?: boolean;
  lancamentos?: boolean;
  maisVendidos?: boolean;
  ordem?: SortOption;
  pagina?: number;
}

export const PAGE_SIZE = 12;

function normalizeProduct(row: Record<string, unknown>): CatalogProduct {
  return {
    ...(row as unknown as CatalogProduct),
    price: Number(row.price),
    promotional_price: row.promotional_price === null ? null : Number(row.promotional_price),
    effective_price: Number(row.effective_price),
    total_count: Number(row.total_count ?? 0),
    availability: row.availability as Availability,
    category_slugs: (row.category_slugs as string[] | null) ?? [],
  };
}

export async function getStoreSettings(): Promise<StoreSettings> {
  "use cache";
  cacheTag(SETTINGS_TAG);
  cacheLife("hours");
  const supabase = createPublicClient();
  if (!supabase) return DEFAULT_SETTINGS;
  const { data, error } = await supabase.from("store_settings").select("*").eq("id", 1).maybeSingle();
  if (error || !data) return DEFAULT_SETTINGS;
  return { ...DEFAULT_SETTINGS, ...(data as StoreSettings) };
}

export async function getActiveCategories(): Promise<Category[]> {
  "use cache";
  cacheTag(CATALOG_TAG);
  cacheLife("hours");
  const supabase = createPublicClient();
  if (!supabase) return [];
  const { data } = await supabase
    .from("categories")
    .select("id, name, slug, description, image_url, sort_order, show_in_menu, is_active")
    .eq("is_active", true)
    .order("sort_order")
    .order("name");
  return (data as Category[] | null) ?? [];
}

export async function searchCatalog(filters: CatalogFilters, limit = PAGE_SIZE) {
  "use cache";
  cacheTag(CATALOG_TAG);
  cacheLife("hours");
  const supabase = createPublicClient();
  if (!supabase) return { products: [] as CatalogProduct[], total: 0, error: "not_configured" as const };
  const page = Math.max(1, filters.pagina ?? 1);
  const { data, error } = await supabase.rpc("catalog_search", {
    p_search: filters.q || null,
    p_category: filters.categoria || null,
    p_brand: filters.marca || null,
    p_gender: filters.genero || null,
    p_origin: filters.origem || null,
    p_family: filters.familia || null,
    p_min_price: filters.min ?? null,
    p_max_price: filters.max ?? null,
    p_availability: filters.disponibilidade || null,
    p_on_sale: !!filters.ofertas,
    p_featured: !!filters.destaques,
    p_new_arrival: !!filters.lancamentos,
    p_best_seller: !!filters.maisVendidos,
    p_sort: filters.ordem ?? "relevancia",
    p_limit: limit,
    p_offset: (page - 1) * limit,
  });
  if (error) {
    console.error("catalog_search", error.message);
    return { products: [] as CatalogProduct[], total: 0, error: "query_failed" as const };
  }
  const products = ((data as Record<string, unknown>[]) ?? []).map(normalizeProduct);
  return { products, total: products[0]?.total_count ?? 0, error: null };
}

export async function getCatalogFacets(): Promise<CatalogFacets> {
  "use cache";
  cacheTag(CATALOG_TAG);
  cacheLife("hours");
  const empty: CatalogFacets = { brands: [], families: [], genders: [], origins: [], min_price: null, max_price: null };
  const supabase = createPublicClient();
  if (!supabase) return empty;
  const { data, error } = await supabase.rpc("catalog_facets");
  if (error || !data) return empty;
  return data as CatalogFacets;
}

export async function getProductBySlug(slug: string) {
  "use cache";
  cacheTag(CATALOG_TAG);
  cacheLife("hours");
  const supabase = createPublicClient();
  if (!supabase) return null;
  const { data } = await supabase.rpc("catalog_search", { p_slug: slug, p_limit: 1 });
  const row = (data as Record<string, unknown>[] | null)?.[0];
  if (!row) return null;
  const product = normalizeProduct(row);
  const [{ data: images }, { data: cats }] = await Promise.all([
    supabase
      .from("product_images")
      .select("id, product_id, url, storage_path, alt_text, sort_order")
      .eq("product_id", product.id)
      .order("sort_order")
      .order("created_at"),
    supabase.from("categories").select("name, slug").in("slug", product.category_slugs.length ? product.category_slugs : ["-"]),
  ]);
  return {
    product,
    images: (images as ProductImage[] | null) ?? [],
    categories: (cats as { name: string; slug: string }[] | null) ?? [],
  };
}

export async function getRelatedProducts(product: CatalogProduct, limit = 4) {
  "use cache";
  cacheTag(CATALOG_TAG);
  cacheLife("hours");
  const supabase = createPublicClient();
  if (!supabase) return [];
  const attempts: Record<string, unknown>[] = [];
  if (product.brand_slug) attempts.push({ p_brand: product.brand_slug });
  if (product.category_slugs[0]) attempts.push({ p_category: product.category_slugs[0] });
  if (product.gender) attempts.push({ p_gender: product.gender });
  attempts.push({});

  const seen = new Set<string>([product.id]);
  const result: CatalogProduct[] = [];
  for (const params of attempts) {
    if (result.length >= limit) break;
    const { data } = await supabase.rpc("catalog_search", {
      ...params,
      p_exclude_id: product.id,
      p_sort: "relevancia",
      p_limit: limit * 2,
    });
    for (const row of (data as Record<string, unknown>[] | null) ?? []) {
      const p = normalizeProduct(row);
      if (!seen.has(p.id) && result.length < limit) {
        seen.add(p.id);
        result.push(p);
      }
    }
  }
  return result;
}

export async function getAllProductSlugs() {
  "use cache";
  cacheTag(CATALOG_TAG);
  cacheLife("hours");
  const supabase = createPublicClient();
  if (!supabase) return [];
  const { data } = await supabase.from("products").select("slug, updated_at").eq("is_active", true);
  return (data as { slug: string; updated_at: string }[] | null) ?? [];
}
