export type Gender = "feminino" | "masculino" | "unissex";
export type Origin = "nacional" | "importado" | "arabe";
export type Concentration =
  | "parfum"
  | "extrait_de_parfum"
  | "eau_de_parfum"
  | "eau_de_toilette"
  | "eau_de_cologne"
  | "elixir"
  | "body_splash"
  | "outro";
export type Availability = "disponivel" | "ultimas_unidades" | "indisponivel" | "consultar";
export type SaleStatus = "em_atendimento" | "aguardando_pagamento" | "confirmada" | "concluida" | "cancelada";
export type PaymentMethod = "pix" | "dinheiro" | "cartao_credito" | "cartao_debito" | "transferencia" | "outro";
export type MovementType = "entrada" | "saida" | "ajuste" | "perda" | "venda" | "estorno";
export type StockStatus = "pendente" | "zerado" | "baixo" | "ok";

export interface StoreSettings {
  store_name: string;
  logo_url: string | null;
  whatsapp_number: string | null;
  instagram_url: string | null;
  contact_email: string | null;
  address: string | null;
  business_hours: string | null;
  whatsapp_default_message: string | null;
  about_text: string | null;
  delivery_info: string | null;
  payment_info: string | null;
  privacy_policy: string | null;
  exchange_policy: string | null;
  updated_at?: string;
}

export interface Category {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  image_url: string | null;
  sort_order: number;
  show_in_menu: boolean;
  is_active: boolean;
  created_at?: string;
}

export interface Brand {
  id: string;
  name: string;
  slug: string;
  logo_url: string | null;
  is_active: boolean;
  created_at?: string;
}

/** Produto como exposto pelo catálogo público (RPC catalog_search). */
export interface CatalogProduct {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  volume_ml: number | null;
  concentration: Concentration | null;
  gender: Gender | null;
  origin: Origin | null;
  olfactory_family: string | null;
  price: number;
  promotional_price: number | null;
  effective_price: number;
  is_featured: boolean;
  is_new_arrival: boolean;
  is_best_seller: boolean;
  brand_name: string | null;
  brand_slug: string | null;
  cover_image: string | null;
  availability: Availability;
  category_slugs: string[];
  created_at: string;
  total_count: number;
}

export interface ProductImage {
  id: string;
  product_id: string;
  url: string;
  storage_path: string | null;
  alt_text: string | null;
  sort_order: number;
}

export interface Product {
  id: string;
  name: string;
  slug: string;
  sku: string | null;
  brand_id: string | null;
  description: string | null;
  volume_ml: number | null;
  concentration: Concentration | null;
  gender: Gender | null;
  origin: Origin | null;
  olfactory_family: string | null;
  price: number;
  promotional_price: number | null;
  is_active: boolean;
  is_featured: boolean;
  is_new_arrival: boolean;
  is_best_seller: boolean;
  units_sold: number;
  created_at: string;
  updated_at: string;
}

export interface CatalogFacets {
  brands: { name: string; slug: string; count: number }[];
  families: string[];
  genders: Gender[];
  origins: Origin[];
  min_price: number | null;
  max_price: number | null;
}

export interface InventoryOverview {
  product_id: string;
  name: string;
  slug: string;
  is_active: boolean;
  price: number;
  promotional_price: number | null;
  brand_name: string | null;
  cover_image: string | null;
  quantity: number;
  min_quantity: number;
  is_tracked: boolean;
  updated_at: string;
  stock_status: StockStatus;
}

export interface InventoryMovement {
  id: number;
  product_id: string | null;
  product_name: string;
  movement_type: MovementType;
  quantity: number;
  quantity_before: number;
  quantity_after: number;
  sale_id: string | null;
  note: string | null;
  created_by_name: string | null;
  created_at: string;
}

export interface Customer {
  id: string;
  name: string;
  phone: string | null;
  email: string | null;
  notes: string | null;
  created_at: string;
  updated_at: string;
}

export interface CustomerSummary extends Customer {
  orders_count: number;
  total_spent: number;
  last_purchase_at: string | null;
}

export interface SaleItem {
  id: string;
  sale_id: string;
  product_id: string | null;
  product_name: string;
  quantity: number;
  unit_price: number;
  line_total: number;
}

export interface Sale {
  id: string;
  order_number: number;
  customer_id: string | null;
  customer_name: string;
  customer_phone: string | null;
  status: SaleStatus;
  payment_method: PaymentMethod | null;
  subtotal: number;
  discount: number;
  total: number;
  sale_date: string;
  notes: string | null;
  stock_applied: boolean;
  confirmed_at: string | null;
  completed_at: string | null;
  cancelled_at: string | null;
  cancel_reason: string | null;
  created_at: string;
  updated_at: string;
  sale_items?: SaleItem[];
}

export interface DashboardData {
  bucket: "day" | "month";
  products_total: number;
  products_active: number;
  out_of_stock: number;
  low_stock: number;
  stock_pending: number;
  sales_count: number;
  revenue: number;
  items_sold: number;
  average_ticket: number;
  revenue_all_time: number;
  sales_all_time: number;
  revenue_month: number;
  open_sales: number;
  revenue_series: { bucket: string; revenue: number; sales: number }[];
  monthly_sales: { month: string; sales: number; revenue: number }[];
  top_products: { product_id: string | null; name: string; quantity: number; revenue: number }[];
  category_distribution: { name: string; quantity: number; revenue: number }[];
}

export type ActionResult<T = undefined> =
  | { ok: true; message?: string; data?: T }
  | { ok: false; error: string; fieldErrors?: Record<string, string[] | undefined> };
