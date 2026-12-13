-- =====================================================================
-- Leia Pereira Perfumaria — esquema inicial
-- Tabelas, relacionamentos, índices, RLS, funções transacionais (RPC),
-- auditoria e Storage.
-- =====================================================================

create schema if not exists private;

-- ---------------------------------------------------------------------
-- Utilitários
-- ---------------------------------------------------------------------
create or replace function private.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

-- ---------------------------------------------------------------------
-- Perfis administrativos
-- Não há trigger de criação automática: um cadastro público no Auth NÃO
-- gera acesso ao painel. Perfis são criados apenas com a chave secreta
-- (scripts/create-admin.mjs) ou via SQL pelo dono do projeto.
-- ---------------------------------------------------------------------
create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  full_name text not null default '',
  email text,
  role text not null default 'admin' check (role in ('admin')),
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create trigger profiles_set_updated_at
  before update on public.profiles
  for each row execute function private.set_updated_at();

-- Verifica se o usuário autenticado é administrador ativo.
-- SECURITY DEFINER para evitar recursão de RLS em profiles; fica em schema
-- não exposto pela Data API.
create or replace function private.is_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.profiles p
    where p.id = (select auth.uid())
      and p.role = 'admin'
      and p.is_active
  );
$$;

create or replace function private.require_admin()
returns uuid
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_uid uuid := (select auth.uid());
begin
  if v_uid is null or not private.is_admin() then
    raise exception 'Acesso negado: operação restrita a administradores.'
      using errcode = '42501';
  end if;
  return v_uid;
end;
$$;

-- ---------------------------------------------------------------------
-- Categorias e marcas
-- ---------------------------------------------------------------------
create table public.categories (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(btrim(name)) between 2 and 60),
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  description text check (char_length(description) <= 500),
  image_url text,
  sort_order integer not null default 0,
  show_in_menu boolean not null default true,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create unique index categories_name_lower_key on public.categories (lower(name));
create index categories_active_order_idx on public.categories (is_active, sort_order);

create trigger categories_set_updated_at
  before update on public.categories
  for each row execute function private.set_updated_at();

create table public.brands (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(btrim(name)) between 1 and 80),
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  logo_url text,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create unique index brands_name_lower_key on public.brands (lower(name));

create trigger brands_set_updated_at
  before update on public.brands
  for each row execute function private.set_updated_at();

-- ---------------------------------------------------------------------
-- Produtos
-- ---------------------------------------------------------------------
create table public.products (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(btrim(name)) between 2 and 160),
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  sku text unique check (char_length(sku) <= 60),
  brand_id uuid references public.brands (id) on delete set null,
  description text check (char_length(description) <= 5000),
  volume_ml integer check (volume_ml > 0 and volume_ml <= 5000),
  concentration text check (concentration in (
    'parfum', 'extrait_de_parfum', 'eau_de_parfum', 'eau_de_toilette',
    'eau_de_cologne', 'elixir', 'body_splash', 'outro'
  )),
  gender text check (gender in ('feminino', 'masculino', 'unissex')),
  origin text check (origin in ('nacional', 'importado', 'arabe')),
  olfactory_family text check (char_length(olfactory_family) <= 60),
  price numeric(10, 2) not null check (price > 0),
  promotional_price numeric(10, 2) check (promotional_price > 0),
  is_active boolean not null default true,
  is_featured boolean not null default false,
  is_new_arrival boolean not null default false,
  is_best_seller boolean not null default false,
  -- Mantido exclusivamente pelas funções de venda (confirmar/cancelar).
  units_sold integer not null default 0 check (units_sold >= 0),
  created_by uuid default auth.uid() references public.profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint products_promo_lower_than_price
    check (promotional_price is null or promotional_price < price)
);
create unique index products_name_lower_key on public.products (lower(name));
create index products_brand_id_idx on public.products (brand_id);
create index products_active_idx on public.products (is_active, created_at desc);
create index products_created_by_idx on public.products (created_by);

create trigger products_set_updated_at
  before update on public.products
  for each row execute function private.set_updated_at();

create table public.product_categories (
  product_id uuid not null references public.products (id) on delete cascade,
  category_id uuid not null references public.categories (id) on delete cascade,
  primary key (product_id, category_id)
);
create index product_categories_category_idx on public.product_categories (category_id);

create table public.product_images (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products (id) on delete cascade,
  url text not null,
  storage_path text,
  alt_text text check (char_length(alt_text) <= 200),
  sort_order integer not null default 0,
  created_at timestamptz not null default now()
);
create index product_images_product_idx on public.product_images (product_id, sort_order);

-- ---------------------------------------------------------------------
-- Estoque
-- is_tracked = false significa "quantidade inicial pendente de cadastro".
-- ---------------------------------------------------------------------
create table public.inventory (
  product_id uuid primary key references public.products (id) on delete cascade,
  quantity integer not null default 0 check (quantity >= 0),
  min_quantity integer not null default 0 check (min_quantity >= 0),
  is_tracked boolean not null default false,
  updated_at timestamptz not null default now()
);
create index inventory_low_stock_idx on public.inventory (is_tracked, quantity);

create or replace function private.create_inventory_row()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.inventory (product_id) values (new.id)
  on conflict (product_id) do nothing;
  return new;
end;
$$;

create trigger products_create_inventory
  after insert on public.products
  for each row execute function private.create_inventory_row();

-- ---------------------------------------------------------------------
-- Clientes
-- ---------------------------------------------------------------------
create table public.customers (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(btrim(name)) between 2 and 120),
  phone text check (phone ~ '^[0-9]{10,13}$'),
  email text check (email ~* '^[^@\s]+@[^@\s]+\.[^@\s]+$'),
  notes text check (char_length(notes) <= 2000),
  created_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create unique index customers_phone_key on public.customers (phone) where phone is not null;
create index customers_name_idx on public.customers (lower(name));
create index customers_created_by_idx on public.customers (created_by);

create trigger customers_set_updated_at
  before update on public.customers
  for each row execute function private.set_updated_at();

-- ---------------------------------------------------------------------
-- Vendas
-- ---------------------------------------------------------------------
create table public.sales (
  id uuid primary key default gen_random_uuid(),
  order_number bigint generated always as identity unique,
  customer_id uuid references public.customers (id) on delete set null,
  customer_name text not null check (char_length(btrim(customer_name)) between 2 and 120),
  customer_phone text check (customer_phone ~ '^[0-9]{10,13}$'),
  status text not null default 'em_atendimento' check (status in (
    'em_atendimento', 'aguardando_pagamento', 'confirmada', 'concluida', 'cancelada'
  )),
  payment_method text check (payment_method in (
    'pix', 'dinheiro', 'cartao_credito', 'cartao_debito', 'transferencia', 'outro'
  )),
  subtotal numeric(12, 2) not null default 0 check (subtotal >= 0),
  discount numeric(12, 2) not null default 0 check (discount >= 0),
  total numeric(12, 2) not null default 0 check (total >= 0),
  sale_date timestamptz not null default now(),
  notes text check (char_length(notes) <= 2000),
  -- true enquanto a baixa de estoque desta venda estiver efetivada.
  stock_applied boolean not null default false,
  confirmed_at timestamptz,
  completed_at timestamptz,
  cancelled_at timestamptz,
  cancel_reason text check (char_length(cancel_reason) <= 500),
  created_by uuid references public.profiles (id) on delete set null,
  updated_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint sales_discount_lte_subtotal check (discount <= subtotal)
);
create index sales_status_date_idx on public.sales (status, sale_date desc);
create index sales_sale_date_idx on public.sales (sale_date desc);
create index sales_customer_idx on public.sales (customer_id);
create index sales_created_by_idx on public.sales (created_by);
create index sales_updated_by_idx on public.sales (updated_by);

create trigger sales_set_updated_at
  before update on public.sales
  for each row execute function private.set_updated_at();

create table public.sale_items (
  id uuid primary key default gen_random_uuid(),
  sale_id uuid not null references public.sales (id) on delete cascade,
  product_id uuid references public.products (id) on delete set null,
  product_name text not null,
  quantity integer not null check (quantity > 0 and quantity <= 1000),
  unit_price numeric(10, 2) not null check (unit_price >= 0),
  line_total numeric(12, 2) not null check (line_total >= 0),
  created_at timestamptz not null default now(),
  constraint sale_items_unique_product unique (sale_id, product_id)
);
create index sale_items_product_idx on public.sale_items (product_id);

-- ---------------------------------------------------------------------
-- Movimentações de estoque (histórico imutável para auditoria)
-- quantity é o delta aplicado (positivo = entrada, negativo = saída).
-- ---------------------------------------------------------------------
create table public.inventory_movements (
  id bigint generated always as identity primary key,
  product_id uuid references public.products (id) on delete set null,
  product_name text not null,
  movement_type text not null check (movement_type in (
    'entrada', 'saida', 'ajuste', 'perda', 'venda', 'estorno'
  )),
  quantity integer not null,
  quantity_before integer not null check (quantity_before >= 0),
  quantity_after integer not null check (quantity_after >= 0),
  sale_id uuid references public.sales (id) on delete set null,
  note text check (char_length(note) <= 500),
  created_by uuid references public.profiles (id) on delete set null,
  created_by_name text,
  created_at timestamptz not null default now(),
  constraint inventory_movements_nonzero check (quantity <> 0 or movement_type = 'ajuste'),
  constraint inventory_movements_consistent check (quantity_after = quantity_before + quantity)
);
create index inventory_movements_product_idx on public.inventory_movements (product_id, created_at desc);
create index inventory_movements_created_idx on public.inventory_movements (created_at desc);
create index inventory_movements_sale_idx on public.inventory_movements (sale_id);
create index inventory_movements_created_by_idx on public.inventory_movements (created_by);
-- Impede baixa ou estorno duplicados da mesma venda.
create unique index inventory_movements_sale_once
  on public.inventory_movements (sale_id, product_id, movement_type)
  where sale_id is not null;

create or replace function private.protect_inventory_movements()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if tg_op = 'DELETE' then
    raise exception 'O histórico de movimentações não pode ser excluído.';
  end if;
  -- Única alteração permitida: desvincular referências (ON DELETE SET NULL).
  if new.id = old.id
     and new.movement_type = old.movement_type
     and new.quantity = old.quantity
     and new.quantity_before = old.quantity_before
     and new.quantity_after = old.quantity_after
     and new.created_at = old.created_at
     and new.product_name = old.product_name
     and new.note is not distinct from old.note
     and (new.product_id is null or new.product_id = old.product_id)
     and (new.sale_id is null or new.sale_id = old.sale_id)
     and (new.created_by is null or new.created_by = old.created_by) then
    return new;
  end if;
  raise exception 'O histórico de movimentações não pode ser alterado.';
end;
$$;

create trigger inventory_movements_immutable
  before update or delete on public.inventory_movements
  for each row execute function private.protect_inventory_movements();

-- ---------------------------------------------------------------------
-- Configurações da loja (linha única)
-- ---------------------------------------------------------------------
create table public.store_settings (
  id smallint primary key default 1 check (id = 1),
  store_name text not null default 'Leia Pereira Perfumaria',
  logo_url text,
  whatsapp_number text check (whatsapp_number is null or whatsapp_number ~ '^[0-9]{12,13}$'),
  instagram_url text,
  contact_email text,
  address text,
  business_hours text,
  whatsapp_default_message text,
  about_text text,
  delivery_info text,
  payment_info text,
  privacy_policy text,
  exchange_policy text,
  updated_by uuid references public.profiles (id) on delete set null,
  updated_at timestamptz not null default now()
);
create index store_settings_updated_by_idx on public.store_settings (updated_by);

create trigger store_settings_set_updated_at
  before update on public.store_settings
  for each row execute function private.set_updated_at();

-- ---------------------------------------------------------------------
-- Auditoria de alterações relevantes
-- ---------------------------------------------------------------------
create table public.audit_logs (
  id bigint generated always as identity primary key,
  actor_id uuid,
  action text not null check (action in ('insert', 'update', 'delete')),
  table_name text not null,
  record_id text,
  changes jsonb,
  created_at timestamptz not null default now()
);
create index audit_logs_created_idx on public.audit_logs (created_at desc);
create index audit_logs_table_record_idx on public.audit_logs (table_name, record_id);

create or replace function private.audit_row()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_changes jsonb;
  v_record_id text;
begin
  if tg_op = 'INSERT' then
    v_changes := to_jsonb(new);
    v_record_id := to_jsonb(new) ->> 'id';
  elsif tg_op = 'DELETE' then
    v_changes := to_jsonb(old);
    v_record_id := to_jsonb(old) ->> 'id';
  else
    select jsonb_object_agg(n.key, jsonb_build_object('de', o.value, 'para', n.value))
      into v_changes
    from jsonb_each(to_jsonb(new)) n
    join jsonb_each(to_jsonb(old)) o using (key)
    where n.value is distinct from o.value
      and n.key not in ('updated_at', 'updated_by');
    if v_changes is null then
      return new;
    end if;
    v_record_id := to_jsonb(new) ->> 'id';
  end if;

  insert into public.audit_logs (actor_id, action, table_name, record_id, changes)
  values ((select auth.uid()), lower(tg_op), tg_table_name, v_record_id, v_changes);

  return coalesce(new, old);
end;
$$;

create trigger audit_products after insert or update or delete on public.products
  for each row execute function private.audit_row();
create trigger audit_categories after insert or update or delete on public.categories
  for each row execute function private.audit_row();
create trigger audit_brands after insert or update or delete on public.brands
  for each row execute function private.audit_row();
create trigger audit_customers after insert or update or delete on public.customers
  for each row execute function private.audit_row();
create trigger audit_sales after insert or update or delete on public.sales
  for each row execute function private.audit_row();
create trigger audit_store_settings after insert or update on public.store_settings
  for each row execute function private.audit_row();
create trigger audit_profiles after insert or update or delete on public.profiles
  for each row execute function private.audit_row();

-- =====================================================================
-- Row Level Security
-- =====================================================================
alter table public.profiles enable row level security;
alter table public.categories enable row level security;
alter table public.brands enable row level security;
alter table public.products enable row level security;
alter table public.product_categories enable row level security;
alter table public.product_images enable row level security;
alter table public.inventory enable row level security;
alter table public.inventory_movements enable row level security;
alter table public.customers enable row level security;
alter table public.sales enable row level security;
alter table public.sale_items enable row level security;
alter table public.store_settings enable row level security;
alter table public.audit_logs enable row level security;

-- Perfis: o próprio usuário lê seu perfil; somente admins gerenciam.
create policy "profiles_select_own_or_admin" on public.profiles
  for select to authenticated
  using (id = (select auth.uid()) or (select private.is_admin()));
create policy "profiles_update_admin" on public.profiles
  for update to authenticated
  using ((select private.is_admin()))
  with check ((select private.is_admin()));

-- Catálogo público: visitantes leem apenas registros ativos.
create policy "categories_public_read" on public.categories
  for select to anon, authenticated
  using (is_active or (select private.is_admin()));
create policy "categories_admin_insert" on public.categories
  for insert to authenticated with check ((select private.is_admin()));
create policy "categories_admin_update" on public.categories
  for update to authenticated
  using ((select private.is_admin())) with check ((select private.is_admin()));
create policy "categories_admin_delete" on public.categories
  for delete to authenticated using ((select private.is_admin()));

create policy "brands_public_read" on public.brands
  for select to anon, authenticated
  using (is_active or (select private.is_admin()));
create policy "brands_admin_insert" on public.brands
  for insert to authenticated with check ((select private.is_admin()));
create policy "brands_admin_update" on public.brands
  for update to authenticated
  using ((select private.is_admin())) with check ((select private.is_admin()));
create policy "brands_admin_delete" on public.brands
  for delete to authenticated using ((select private.is_admin()));

create policy "products_public_read" on public.products
  for select to anon, authenticated
  using (is_active or (select private.is_admin()));
create policy "products_admin_insert" on public.products
  for insert to authenticated with check ((select private.is_admin()));
create policy "products_admin_update" on public.products
  for update to authenticated
  using ((select private.is_admin())) with check ((select private.is_admin()));
create policy "products_admin_delete" on public.products
  for delete to authenticated using ((select private.is_admin()));

create policy "product_categories_public_read" on public.product_categories
  for select to anon, authenticated
  using (
    (select private.is_admin())
    or exists (select 1 from public.products p where p.id = product_id and p.is_active)
  );
create policy "product_categories_admin_insert" on public.product_categories
  for insert to authenticated with check ((select private.is_admin()));
create policy "product_categories_admin_delete" on public.product_categories
  for delete to authenticated using ((select private.is_admin()));

create policy "product_images_public_read" on public.product_images
  for select to anon, authenticated
  using (
    (select private.is_admin())
    or exists (select 1 from public.products p where p.id = product_id and p.is_active)
  );
create policy "product_images_admin_insert" on public.product_images
  for insert to authenticated with check ((select private.is_admin()));
create policy "product_images_admin_update" on public.product_images
  for update to authenticated
  using ((select private.is_admin())) with check ((select private.is_admin()));
create policy "product_images_admin_delete" on public.product_images
  for delete to authenticated using ((select private.is_admin()));

-- Estoque e histórico: somente leitura para admins; escrita apenas via RPC.
create policy "inventory_admin_read" on public.inventory
  for select to authenticated using ((select private.is_admin()));
create policy "inventory_movements_admin_read" on public.inventory_movements
  for select to authenticated using ((select private.is_admin()));

-- Clientes: dados administrativos.
create policy "customers_admin_read" on public.customers
  for select to authenticated using ((select private.is_admin()));
create policy "customers_admin_insert" on public.customers
  for insert to authenticated with check ((select private.is_admin()));
create policy "customers_admin_update" on public.customers
  for update to authenticated
  using ((select private.is_admin())) with check ((select private.is_admin()));
create policy "customers_admin_delete" on public.customers
  for delete to authenticated using ((select private.is_admin()));

-- Vendas: leitura para admins; escrita apenas via RPC transacional.
create policy "sales_admin_read" on public.sales
  for select to authenticated using ((select private.is_admin()));
create policy "sale_items_admin_read" on public.sale_items
  for select to authenticated using ((select private.is_admin()));

-- Configurações: leitura pública (dados institucionais), escrita admin.
create policy "store_settings_public_read" on public.store_settings
  for select to anon, authenticated using (true);
create policy "store_settings_admin_update" on public.store_settings
  for update to authenticated
  using ((select private.is_admin())) with check ((select private.is_admin()));

create policy "audit_logs_admin_read" on public.audit_logs
  for select to authenticated using ((select private.is_admin()));

-- =====================================================================
-- Privilégios (Data API)
-- =====================================================================
revoke all on all tables in schema public from anon, authenticated;
revoke all on all sequences in schema public from anon, authenticated;

grant select on public.categories, public.brands, public.products,
  public.product_categories, public.product_images, public.store_settings
  to anon, authenticated;

grant insert, update, delete on public.categories, public.brands,
  public.product_images to authenticated;
grant delete on public.products to authenticated;
grant insert (name, slug, sku, brand_id, description, volume_ml, concentration, gender,
  origin, olfactory_family, price, promotional_price, is_active, is_featured,
  is_new_arrival, is_best_seller, created_by)
  on public.products to authenticated;
grant insert, delete on public.product_categories to authenticated;
grant select, insert, update, delete on public.customers to authenticated;
grant select on public.inventory, public.inventory_movements,
  public.sales, public.sale_items, public.audit_logs to authenticated;
grant select, update (full_name, is_active) on public.profiles to authenticated;
grant update (store_name, logo_url, whatsapp_number, instagram_url, contact_email,
  address, business_hours, whatsapp_default_message, about_text, delivery_info,
  payment_info, privacy_policy, exchange_policy, updated_by)
  on public.store_settings to authenticated;

-- Colunas mantidas pelo sistema (units_sold, timestamps) não podem ser alteradas diretamente.
grant update (name, slug, sku, brand_id, description, volume_ml, concentration, gender,
  origin, olfactory_family, price, promotional_price, is_active, is_featured,
  is_new_arrival, is_best_seller)
  on public.products to authenticated;

grant usage on schema private to anon, authenticated;

-- =====================================================================
-- Funções de catálogo (públicas)
-- =====================================================================

-- Disponibilidade pública derivada do estoque real, sem expor quantidades.
-- 'consultar' = estoque ainda não cadastrado pela loja.
create or replace function private.product_availability(p_product_id uuid)
returns text
language sql
stable
security definer
set search_path = ''
as $$
  select case
    when i.product_id is null or not i.is_tracked then 'consultar'
    when i.quantity = 0 then 'indisponivel'
    when i.min_quantity > 0 and i.quantity <= i.min_quantity then 'ultimas_unidades'
    else 'disponivel'
  end
  from (select p_product_id as id) x
  left join public.inventory i on i.product_id = x.id;
$$;

create or replace function public.catalog_search(
  p_search text default null,
  p_category text default null,
  p_brand text default null,
  p_gender text default null,
  p_origin text default null,
  p_family text default null,
  p_min_price numeric default null,
  p_max_price numeric default null,
  p_availability text default null,
  p_on_sale boolean default false,
  p_featured boolean default false,
  p_new_arrival boolean default false,
  p_best_seller boolean default false,
  p_slug text default null,
  p_exclude_id uuid default null,
  p_sort text default 'relevancia',
  p_limit integer default 24,
  p_offset integer default 0
)
returns table (
  id uuid,
  name text,
  slug text,
  description text,
  volume_ml integer,
  concentration text,
  gender text,
  origin text,
  olfactory_family text,
  price numeric,
  promotional_price numeric,
  effective_price numeric,
  is_featured boolean,
  is_new_arrival boolean,
  is_best_seller boolean,
  brand_name text,
  brand_slug text,
  cover_image text,
  availability text,
  category_slugs text[],
  created_at timestamptz,
  total_count bigint
)
language sql
stable
security invoker
set search_path = ''
as $$
  with base as (
    select
      p.*,
      coalesce(p.promotional_price, p.price) as eff_price,
      b.name as b_name,
      b.slug as b_slug,
      private.product_availability(p.id) as avail,
      coalesce((
        select array_agg(c.slug order by c.sort_order)
        from public.product_categories pc
        join public.categories c on c.id = pc.category_id and c.is_active
        where pc.product_id = p.id
      ), '{}'::text[]) as cat_slugs
    from public.products p
    left join public.brands b on b.id = p.brand_id and b.is_active
    where p.is_active
      and (p_slug is null or p.slug = p_slug)
      and (p_exclude_id is null or p.id <> p_exclude_id)
      and (
        nullif(btrim(p_search), '') is null
        or p.name ilike '%' || replace(replace(replace(btrim(p_search), '\', '\\'), '%', '\%'), '_', '\_') || '%'
        or b.name ilike '%' || replace(replace(replace(btrim(p_search), '\', '\\'), '%', '\%'), '_', '\_') || '%'
      )
      and (p_brand is null or b.slug = p_brand)
      and (p_gender is null or p.gender = p_gender)
      and (p_origin is null or p.origin = p_origin)
      and (p_family is null or lower(p.olfactory_family) = lower(p_family))
      and (not coalesce(p_on_sale, false) or p.promotional_price is not null)
      and (not coalesce(p_featured, false) or p.is_featured)
      and (not coalesce(p_new_arrival, false) or p.is_new_arrival)
      and (not coalesce(p_best_seller, false) or p.is_best_seller or p.units_sold > 0)
      and (
        p_category is null
        or exists (
          select 1
          from public.product_categories pc
          join public.categories c on c.id = pc.category_id
          where pc.product_id = p.id and c.slug = p_category and c.is_active
        )
      )
  ),
  filtered as (
    select *
    from base
    where (p_min_price is null or eff_price >= p_min_price)
      and (p_max_price is null or eff_price <= p_max_price)
      and (
        p_availability is null
        or (p_availability = 'disponivel' and avail in ('disponivel', 'ultimas_unidades'))
        or (p_availability = 'indisponivel' and avail = 'indisponivel')
        or (p_availability = 'consultar' and avail = 'consultar')
      )
  )
  select
    f.id, f.name, f.slug, f.description, f.volume_ml, f.concentration, f.gender,
    f.origin, f.olfactory_family, f.price, f.promotional_price, f.eff_price,
    f.is_featured, f.is_new_arrival, f.is_best_seller, f.b_name, f.b_slug,
    (
      select pi.url from public.product_images pi
      where pi.product_id = f.id
      order by pi.sort_order, pi.created_at
      limit 1
    ),
    f.avail, f.cat_slugs, f.created_at,
    count(*) over ()
  from filtered f
  order by
    case when p_sort = 'menor_preco' then f.eff_price end asc nulls last,
    case when p_sort = 'maior_preco' then f.eff_price end desc nulls last,
    case when p_sort = 'mais_vendidos' then f.units_sold end desc nulls last,
    case when p_sort = 'mais_vendidos' then f.is_best_seller end desc nulls last,
    case when p_sort = 'lancamentos' then f.is_new_arrival end desc nulls last,
    case when p_sort = 'lancamentos' then f.created_at end desc nulls last,
    case when p_sort = 'relevancia' or p_sort is null then f.is_featured end desc nulls last,
    case when p_sort = 'relevancia' or p_sort is null then
      (case f.avail when 'indisponivel' then 1 else 0 end) end asc nulls last,
    f.name asc
  limit least(greatest(coalesce(p_limit, 24), 1), 100)
  offset greatest(coalesce(p_offset, 0), 0);
$$;
grant execute on function public.catalog_search(
  text, text, text, text, text, text, numeric, numeric, text, boolean, boolean,
  boolean, boolean, text, uuid, text, integer, integer
) to anon, authenticated;

-- Opções de filtro disponíveis a partir dos produtos ativos.
create or replace function public.catalog_facets()
returns jsonb
language sql
stable
security invoker
set search_path = ''
as $$
  select jsonb_build_object(
    'brands', coalesce((
      select jsonb_agg(jsonb_build_object('name', b.name, 'slug', b.slug, 'count', b.cnt) order by b.name)
      from (
        select br.name, br.slug, count(*) as cnt
        from public.products p
        join public.brands br on br.id = p.brand_id and br.is_active
        where p.is_active
        group by br.name, br.slug
      ) b
    ), '[]'::jsonb),
    'families', coalesce((
      select jsonb_agg(f.family order by f.family)
      from (
        select distinct p.olfactory_family as family
        from public.products p
        where p.is_active and p.olfactory_family is not null and btrim(p.olfactory_family) <> ''
      ) f
    ), '[]'::jsonb),
    'genders', coalesce((
      select jsonb_agg(distinct p.gender) from public.products p
      where p.is_active and p.gender is not null
    ), '[]'::jsonb),
    'origins', coalesce((
      select jsonb_agg(distinct p.origin) from public.products p
      where p.is_active and p.origin is not null
    ), '[]'::jsonb),
    'min_price', (select min(coalesce(p.promotional_price, p.price)) from public.products p where p.is_active),
    'max_price', (select max(coalesce(p.promotional_price, p.price)) from public.products p where p.is_active)
  );
$$;
grant execute on function public.catalog_facets() to anon, authenticated;

-- =====================================================================
-- Estoque — funções transacionais
-- =====================================================================

-- Aplica um delta de estoque com bloqueio de linha, impedindo saldo negativo
-- e registrando a movimentação. Uso interno.
create or replace function private.apply_stock_change(
  p_product_id uuid,
  p_delta integer,
  p_type text,
  p_sale_id uuid,
  p_note text,
  p_actor uuid
)
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_inv public.inventory%rowtype;
  v_name text;
  v_actor_name text;
  v_after integer;
begin
  select * into v_inv from public.inventory where product_id = p_product_id for update;
  if not found then
    raise exception 'Produto não encontrado no estoque.' using errcode = 'P0002';
  end if;

  select name into v_name from public.products where id = p_product_id;

  if not v_inv.is_tracked and p_type in ('saida', 'perda', 'venda') then
    raise exception 'O estoque de "%" ainda não foi cadastrado. Registre uma entrada ou ajuste antes.', v_name
      using errcode = 'P0001';
  end if;

  v_after := v_inv.quantity + p_delta;
  if v_after < 0 then
    raise exception 'Estoque insuficiente para "%": disponível %, solicitado %.', v_name, v_inv.quantity, abs(p_delta)
      using errcode = 'P0001';
  end if;

  select coalesce(nullif(full_name, ''), email) into v_actor_name
  from public.profiles where id = p_actor;

  update public.inventory
     set quantity = v_after,
         is_tracked = true,
         updated_at = now()
   where product_id = p_product_id;

  insert into public.inventory_movements (
    product_id, product_name, movement_type, quantity, quantity_before, quantity_after,
    sale_id, note, created_by, created_by_name
  ) values (
    p_product_id, v_name, p_type, p_delta, v_inv.quantity, v_after,
    p_sale_id, nullif(btrim(p_note), ''), p_actor, v_actor_name
  );

  return v_after;
end;
$$;

-- Movimentações manuais: entrada, saída, ajuste (quantidade contada) e perda/avaria.
create or replace function public.admin_register_stock_movement(
  p_product_id uuid,
  p_type text,
  p_quantity integer,
  p_note text default null
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_actor uuid := private.require_admin();
  v_current integer;
  v_tracked boolean;
  v_delta integer;
  v_after integer;
begin
  if p_type not in ('entrada', 'saida', 'ajuste', 'perda') then
    raise exception 'Tipo de movimentação inválido.' using errcode = '22023';
  end if;
  if p_quantity is null or p_quantity < 0 or p_quantity > 100000 then
    raise exception 'Quantidade inválida.' using errcode = '22023';
  end if;
  if p_type in ('ajuste', 'perda') and nullif(btrim(coalesce(p_note, '')), '') is null then
    raise exception 'Informe uma observação para ajustes e perdas.' using errcode = '22023';
  end if;

  select quantity, is_tracked into v_current, v_tracked
  from public.inventory where product_id = p_product_id for update;
  if not found then
    raise exception 'Produto não encontrado.' using errcode = 'P0002';
  end if;

  if p_type = 'ajuste' then
    v_delta := p_quantity - v_current;
    if v_delta = 0 and v_tracked then
      raise exception 'A quantidade informada é igual ao saldo atual.' using errcode = '22023';
    end if;
  else
    if p_quantity = 0 then
      raise exception 'A quantidade deve ser maior que zero.' using errcode = '22023';
    end if;
    v_delta := case when p_type = 'entrada' then p_quantity else -p_quantity end;
  end if;

  v_after := private.apply_stock_change(p_product_id, v_delta, p_type, null, p_note, v_actor);
  return jsonb_build_object('product_id', p_product_id, 'quantity', v_after);
end;
$$;

create or replace function public.admin_set_min_quantity(
  p_product_id uuid,
  p_min_quantity integer
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform private.require_admin();
  if p_min_quantity is null or p_min_quantity < 0 or p_min_quantity > 100000 then
    raise exception 'Quantidade mínima inválida.' using errcode = '22023';
  end if;
  update public.inventory set min_quantity = p_min_quantity, updated_at = now()
   where product_id = p_product_id;
  if not found then
    raise exception 'Produto não encontrado.' using errcode = 'P0002';
  end if;
end;
$$;

-- =====================================================================
-- Vendas — funções transacionais
-- =====================================================================

-- Baixa de estoque de todos os itens da venda (idempotente via stock_applied).
create or replace function private.apply_sale_stock(p_sale_id uuid, p_actor uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_sale public.sales%rowtype;
  v_item record;
begin
  select * into v_sale from public.sales where id = p_sale_id for update;
  if v_sale.stock_applied then
    return;
  end if;

  for v_item in
    select * from public.sale_items where sale_id = p_sale_id order by product_id
  loop
    if v_item.product_id is null then
      raise exception 'O produto "%" foi removido do cadastro e não pode ser baixado do estoque.', v_item.product_name
        using errcode = 'P0001';
    end if;
    perform private.apply_stock_change(
      v_item.product_id, -v_item.quantity, 'venda', p_sale_id,
      'Pedido #' || v_sale.order_number, p_actor
    );
    update public.products set units_sold = units_sold + v_item.quantity
     where id = v_item.product_id;
  end loop;

  update public.sales set stock_applied = true where id = p_sale_id;
end;
$$;

-- Estorno de estoque de uma venda (idempotente via stock_applied).
create or replace function private.revert_sale_stock(p_sale_id uuid, p_actor uuid, p_restock boolean)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_sale public.sales%rowtype;
  v_item record;
begin
  select * into v_sale from public.sales where id = p_sale_id for update;
  if not v_sale.stock_applied then
    return;
  end if;

  for v_item in
    select * from public.sale_items where sale_id = p_sale_id and product_id is not null order by product_id
  loop
    update public.products set units_sold = greatest(units_sold - v_item.quantity, 0)
     where id = v_item.product_id;
    if p_restock then
      perform private.apply_stock_change(
        v_item.product_id, v_item.quantity, 'estorno', p_sale_id,
        'Cancelamento do pedido #' || v_sale.order_number, p_actor
      );
    end if;
  end loop;

  if p_restock then
    update public.sales set stock_applied = false where id = p_sale_id;
  end if;
end;
$$;

-- Cria ou atualiza uma venda (itens + totais calculados no banco).
-- p_sale: { id?, customer_id?, customer_name, customer_phone?, customer_email?,
--           payment_method?, discount?, sale_date?, notes?, status? }
-- p_items: [{ product_id, quantity, unit_price }]
create or replace function public.admin_save_sale(p_sale jsonb, p_items jsonb)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_actor uuid := private.require_admin();
  v_sale_id uuid := nullif(p_sale ->> 'id', '')::uuid;
  v_existing public.sales%rowtype;
  v_customer_id uuid := nullif(p_sale ->> 'customer_id', '')::uuid;
  v_customer_name text := nullif(btrim(p_sale ->> 'customer_name'), '');
  v_customer_phone text := nullif(regexp_replace(coalesce(p_sale ->> 'customer_phone', ''), '\D', '', 'g'), '');
  v_customer_email text := nullif(btrim(p_sale ->> 'customer_email'), '');
  v_status text := coalesce(nullif(p_sale ->> 'status', ''), 'em_atendimento');
  v_payment text := nullif(p_sale ->> 'payment_method', '');
  v_discount numeric(12, 2) := coalesce(nullif(p_sale ->> 'discount', '')::numeric, 0);
  v_sale_date timestamptz := coalesce(nullif(p_sale ->> 'sale_date', '')::timestamptz, now());
  v_notes text := nullif(btrim(p_sale ->> 'notes'), '');
  v_subtotal numeric(12, 2);
  v_item jsonb;
  v_count integer;
  v_distinct integer;
begin
  if p_items is null or jsonb_typeof(p_items) <> 'array' or jsonb_array_length(p_items) = 0 then
    raise exception 'Adicione pelo menos um produto à venda.' using errcode = '22023';
  end if;
  if v_status not in ('em_atendimento', 'aguardando_pagamento', 'confirmada', 'concluida') then
    raise exception 'Status inicial inválido.' using errcode = '22023';
  end if;
  if v_discount < 0 then
    raise exception 'O desconto não pode ser negativo.' using errcode = '22023';
  end if;

  -- Validação dos itens
  select count(*), count(distinct (i ->> 'product_id'))
    into v_count, v_distinct
  from jsonb_array_elements(p_items) i;
  if v_count <> v_distinct then
    raise exception 'O mesmo produto foi informado mais de uma vez.' using errcode = '22023';
  end if;
  for v_item in select * from jsonb_array_elements(p_items) loop
    if (v_item ->> 'quantity')::integer is null or (v_item ->> 'quantity')::integer <= 0 then
      raise exception 'Quantidade inválida em um dos itens.' using errcode = '22023';
    end if;
    if (v_item ->> 'unit_price')::numeric is null or (v_item ->> 'unit_price')::numeric < 0 then
      raise exception 'Valor unitário inválido em um dos itens.' using errcode = '22023';
    end if;
    if not exists (select 1 from public.products where id = (v_item ->> 'product_id')::uuid) then
      raise exception 'Produto não encontrado.' using errcode = 'P0002';
    end if;
  end loop;

  -- Cliente: vínculo existente, por telefone, ou novo cadastro.
  if v_customer_id is not null then
    select name, phone into v_customer_name, v_customer_phone
    from public.customers where id = v_customer_id;
    if not found then
      raise exception 'Cliente não encontrado.' using errcode = 'P0002';
    end if;
  else
    if v_customer_name is null then
      raise exception 'Informe o nome do cliente.' using errcode = '22023';
    end if;
    if v_customer_phone is not null then
      if v_customer_phone !~ '^[0-9]{10,13}$' then
        raise exception 'Telefone inválido. Informe DDD + número.' using errcode = '22023';
      end if;
      select id into v_customer_id from public.customers where phone = v_customer_phone;
      if v_customer_id is null then
        insert into public.customers (name, phone, email, created_by)
        values (v_customer_name, v_customer_phone, v_customer_email, v_actor)
        returning id into v_customer_id;
      end if;
    end if;
  end if;

  if v_sale_id is null then
    insert into public.sales (
      customer_id, customer_name, customer_phone, status, payment_method, discount,
      sale_date, notes, created_by, updated_by
    ) values (
      v_customer_id, v_customer_name, v_customer_phone, 'em_atendimento', v_payment, 0,
      v_sale_date, v_notes, v_actor, v_actor
    ) returning id into v_sale_id;
  else
    select * into v_existing from public.sales where id = v_sale_id for update;
    if not found then
      raise exception 'Venda não encontrada.' using errcode = 'P0002';
    end if;
    if v_existing.status in ('confirmada', 'concluida', 'cancelada') or v_existing.stock_applied then
      raise exception 'Vendas confirmadas, concluídas ou canceladas não podem ter itens alterados.'
        using errcode = 'P0001';
    end if;
    update public.sales
       set customer_id = v_customer_id,
           customer_name = v_customer_name,
           customer_phone = v_customer_phone,
           payment_method = v_payment,
           sale_date = v_sale_date,
           notes = v_notes,
           updated_by = v_actor
     where id = v_sale_id;
    delete from public.sale_items where sale_id = v_sale_id;
  end if;

  insert into public.sale_items (sale_id, product_id, product_name, quantity, unit_price, line_total)
  select
    v_sale_id,
    p.id,
    p.name,
    (i ->> 'quantity')::integer,
    round((i ->> 'unit_price')::numeric, 2),
    round((i ->> 'quantity')::integer * (i ->> 'unit_price')::numeric, 2)
  from jsonb_array_elements(p_items) i
  join public.products p on p.id = (i ->> 'product_id')::uuid;

  select coalesce(sum(line_total), 0) into v_subtotal from public.sale_items where sale_id = v_sale_id;
  if v_discount > v_subtotal then
    raise exception 'O desconto não pode ser maior que o subtotal.' using errcode = '22023';
  end if;

  update public.sales
     set subtotal = v_subtotal,
         discount = v_discount,
         total = v_subtotal - v_discount
   where id = v_sale_id;

  if v_status <> coalesce(v_existing.status, 'em_atendimento') then
    perform public.admin_set_sale_status(v_sale_id, v_status, true, null);
  end if;

  return v_sale_id;
end;
$$;

-- Atualiza o status com regras de transição, baixa e estorno seguros.
create or replace function public.admin_set_sale_status(
  p_sale_id uuid,
  p_status text,
  p_restock boolean default true,
  p_reason text default null
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_actor uuid := private.require_admin();
  v_sale public.sales%rowtype;
begin
  if p_status not in ('em_atendimento', 'aguardando_pagamento', 'confirmada', 'concluida', 'cancelada') then
    raise exception 'Status inválido.' using errcode = '22023';
  end if;

  select * into v_sale from public.sales where id = p_sale_id for update;
  if not found then
    raise exception 'Venda não encontrada.' using errcode = 'P0002';
  end if;
  if v_sale.status = p_status then
    raise exception 'A venda já está com este status.' using errcode = '22023';
  end if;
  if v_sale.status = 'cancelada' then
    raise exception 'Vendas canceladas não podem ser reabertas. Registre uma nova venda.' using errcode = 'P0001';
  end if;
  if v_sale.status = 'concluida' and p_status <> 'cancelada' then
    raise exception 'Vendas concluídas só podem ser canceladas.' using errcode = 'P0001';
  end if;
  if v_sale.status = 'confirmada' and p_status in ('em_atendimento', 'aguardando_pagamento') then
    raise exception 'Vendas confirmadas não podem voltar para atendimento. Cancele a venda se necessário.'
      using errcode = 'P0001';
  end if;

  if p_status in ('confirmada', 'concluida') then
    if not exists (select 1 from public.sale_items where sale_id = p_sale_id) then
      raise exception 'A venda não possui itens.' using errcode = 'P0001';
    end if;
    perform private.apply_sale_stock(p_sale_id, v_actor);
    update public.sales
       set status = p_status,
           confirmed_at = coalesce(confirmed_at, now()),
           completed_at = case when p_status = 'concluida' then now() else completed_at end,
           updated_by = v_actor
     where id = p_sale_id;
  elsif p_status = 'cancelada' then
    perform private.revert_sale_stock(p_sale_id, v_actor, coalesce(p_restock, true));
    update public.sales
       set status = 'cancelada',
           cancelled_at = now(),
           cancel_reason = nullif(btrim(p_reason), ''),
           updated_by = v_actor
     where id = p_sale_id;
  else
    update public.sales set status = p_status, updated_by = v_actor where id = p_sale_id;
  end if;

  select * into v_sale from public.sales where id = p_sale_id;
  return jsonb_build_object('id', v_sale.id, 'status', v_sale.status, 'stock_applied', v_sale.stock_applied);
end;
$$;

-- Dados que podem ser editados mesmo após a confirmação.
create or replace function public.admin_update_sale_details(
  p_sale_id uuid,
  p_payment_method text,
  p_notes text,
  p_sale_date timestamptz
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_actor uuid := private.require_admin();
begin
  if p_payment_method is not null and p_payment_method not in (
    'pix', 'dinheiro', 'cartao_credito', 'cartao_debito', 'transferencia', 'outro'
  ) then
    raise exception 'Forma de pagamento inválida.' using errcode = '22023';
  end if;
  update public.sales
     set payment_method = p_payment_method,
         notes = nullif(btrim(p_notes), ''),
         sale_date = coalesce(p_sale_date, sale_date),
         updated_by = v_actor
   where id = p_sale_id;
  if not found then
    raise exception 'Venda não encontrada.' using errcode = 'P0002';
  end if;
end;
$$;

-- =====================================================================
-- Visões administrativas (respeitam RLS do usuário)
-- =====================================================================
create view public.inventory_overview
with (security_invoker = true) as
select
  p.id as product_id,
  p.name,
  p.slug,
  p.is_active,
  p.price,
  p.promotional_price,
  b.name as brand_name,
  (
    select pi.url from public.product_images pi
    where pi.product_id = p.id order by pi.sort_order, pi.created_at limit 1
  ) as cover_image,
  i.quantity,
  i.min_quantity,
  i.is_tracked,
  i.updated_at,
  case
    when not i.is_tracked then 'pendente'
    when i.quantity = 0 then 'zerado'
    when i.min_quantity > 0 and i.quantity <= i.min_quantity then 'baixo'
    else 'ok'
  end as stock_status
from public.products p
join public.inventory i on i.product_id = p.id
left join public.brands b on b.id = p.brand_id;

create view public.customer_summaries
with (security_invoker = true) as
select
  c.id,
  c.name,
  c.phone,
  c.email,
  c.notes,
  c.created_at,
  c.updated_at,
  coalesce(s.orders_count, 0) as orders_count,
  coalesce(s.total_spent, 0) as total_spent,
  s.last_purchase_at
from public.customers c
left join lateral (
  select count(*) as orders_count, sum(total) as total_spent, max(sale_date) as last_purchase_at
  from public.sales
  where customer_id = c.id and status in ('confirmada', 'concluida')
) s on true;

grant select on public.inventory_overview, public.customer_summaries to authenticated;

-- =====================================================================
-- Indicadores e relatórios
-- Vendas válidas = status confirmada ou concluida.
-- =====================================================================
create or replace function public.admin_dashboard(p_from timestamptz, p_to timestamptz)
returns jsonb
language plpgsql
stable
security invoker
set search_path = ''
as $$
declare
  v_tz constant text := 'America/Sao_Paulo';
  v_bucket text;
  v_result jsonb;
begin
  perform private.require_admin();
  if p_from is null or p_to is null or p_from > p_to then
    raise exception 'Período inválido.' using errcode = '22023';
  end if;
  v_bucket := case when p_to - p_from > interval '62 days' then 'month' else 'day' end;

  with valid_sales as (
    select * from public.sales where status in ('confirmada', 'concluida')
  ),
  period_sales as (
    select * from valid_sales where sale_date >= p_from and sale_date < p_to
  ),
  period_items as (
    select si.* from public.sale_items si join period_sales s on s.id = si.sale_id
  )
  select jsonb_build_object(
    'bucket', v_bucket,
    'products_total', (select count(*) from public.products),
    'products_active', (select count(*) from public.products where is_active),
    'out_of_stock', (select count(*) from public.inventory where is_tracked and quantity = 0),
    'low_stock', (select count(*) from public.inventory
                   where is_tracked and quantity > 0 and min_quantity > 0 and quantity <= min_quantity),
    'stock_pending', (select count(*) from public.inventory where not is_tracked),
    'sales_count', (select count(*) from period_sales),
    'revenue', (select coalesce(sum(total), 0) from period_sales),
    'items_sold', (select coalesce(sum(quantity), 0) from period_items),
    'average_ticket', (select coalesce(round(avg(total), 2), 0) from period_sales),
    'revenue_all_time', (select coalesce(sum(total), 0) from valid_sales),
    'sales_all_time', (select count(*) from valid_sales),
    'revenue_month', (
      select coalesce(sum(total), 0) from valid_sales
      where sale_date >= (date_trunc('month', now() at time zone v_tz) at time zone v_tz)
    ),
    'open_sales', (select count(*) from public.sales where status in ('em_atendimento', 'aguardando_pagamento')),
    'revenue_series', coalesce((
      select jsonb_agg(jsonb_build_object('bucket', g.bucket, 'revenue', g.revenue, 'sales', g.sales) order by g.bucket)
      from (
        select to_char(date_trunc(v_bucket, sale_date at time zone v_tz), 'YYYY-MM-DD') as bucket,
               sum(total) as revenue, count(*) as sales
        from period_sales group by 1
      ) g
    ), '[]'::jsonb),
    'monthly_sales', coalesce((
      select jsonb_agg(jsonb_build_object('month', m.month, 'sales', m.sales, 'revenue', m.revenue) order by m.month)
      from (
        select to_char(date_trunc('month', sale_date at time zone v_tz), 'YYYY-MM') as month,
               count(*) as sales, sum(total) as revenue
        from valid_sales
        where sale_date >= (date_trunc('month', now() at time zone v_tz) at time zone v_tz) - interval '11 months'
        group by 1
      ) m
    ), '[]'::jsonb),
    'top_products', coalesce((
      select jsonb_agg(t order by t.quantity desc, t.revenue desc)
      from (
        select si.product_id, si.product_name as name, sum(si.quantity) as quantity, sum(si.line_total) as revenue
        from period_items si group by si.product_id, si.product_name
        order by sum(si.quantity) desc, sum(si.line_total) desc
        limit 5
      ) t
    ), '[]'::jsonb),
    'category_distribution', coalesce((
      select jsonb_agg(c order by c.revenue desc)
      from (
        select coalesce(cat.name, 'Sem categoria') as name,
               sum(si.quantity) as quantity, sum(si.line_total) as revenue
        from period_items si
        left join public.product_categories pc on pc.product_id = si.product_id
        left join public.categories cat on cat.id = pc.category_id
        group by 1
      ) c
    ), '[]'::jsonb)
  ) into v_result;

  return v_result;
end;
$$;

create or replace function public.admin_report_top_products(
  p_from timestamptz,
  p_to timestamptz,
  p_limit integer default 50
)
returns table (product_id uuid, product_name text, quantity bigint, revenue numeric, orders bigint)
language plpgsql
stable
security invoker
set search_path = ''
as $$
begin
  perform private.require_admin();
  return query
  select si.product_id, si.product_name, sum(si.quantity)::bigint, sum(si.line_total), count(distinct s.id)::bigint
  from public.sale_items si
  join public.sales s on s.id = si.sale_id
  where s.status in ('confirmada', 'concluida')
    and s.sale_date >= p_from and s.sale_date < p_to
  group by si.product_id, si.product_name
  order by 3 desc, 4 desc
  limit least(greatest(coalesce(p_limit, 50), 1), 500);
end;
$$;

create or replace function public.admin_report_revenue(p_from timestamptz, p_to timestamptz)
returns table (day date, sales_count bigint, items_sold bigint, gross numeric, discounts numeric, revenue numeric)
language plpgsql
stable
security invoker
set search_path = ''
as $$
begin
  perform private.require_admin();
  return query
  select
    (s.sale_date at time zone 'America/Sao_Paulo')::date,
    count(distinct s.id)::bigint,
    coalesce(sum((select sum(si.quantity) from public.sale_items si where si.sale_id = s.id)), 0)::bigint,
    sum(s.subtotal),
    sum(s.discount),
    sum(s.total)
  from public.sales s
  where s.status in ('confirmada', 'concluida')
    and s.sale_date >= p_from and s.sale_date < p_to
  group by 1
  order by 1;
end;
$$;

-- Funções administrativas: sem acesso para visitantes.
revoke execute on function public.admin_register_stock_movement(uuid, text, integer, text) from public, anon;
revoke execute on function public.admin_set_min_quantity(uuid, integer) from public, anon;
revoke execute on function public.admin_save_sale(jsonb, jsonb) from public, anon;
revoke execute on function public.admin_set_sale_status(uuid, text, boolean, text) from public, anon;
revoke execute on function public.admin_update_sale_details(uuid, text, text, timestamptz) from public, anon;
revoke execute on function public.admin_dashboard(timestamptz, timestamptz) from public, anon;
revoke execute on function public.admin_report_top_products(timestamptz, timestamptz, integer) from public, anon;
revoke execute on function public.admin_report_revenue(timestamptz, timestamptz) from public, anon;

grant execute on function public.admin_register_stock_movement(uuid, text, integer, text) to authenticated;
grant execute on function public.admin_set_min_quantity(uuid, integer) to authenticated;
grant execute on function public.admin_save_sale(jsonb, jsonb) to authenticated;
grant execute on function public.admin_set_sale_status(uuid, text, boolean, text) to authenticated;
grant execute on function public.admin_update_sale_details(uuid, text, text, timestamptz) to authenticated;
grant execute on function public.admin_dashboard(timestamptz, timestamptz) to authenticated;
grant execute on function public.admin_report_top_products(timestamptz, timestamptz, integer) to authenticated;
grant execute on function public.admin_report_revenue(timestamptz, timestamptz) to authenticated;

-- Funções internas: somente as usadas em políticas/consultas públicas ficam executáveis.
revoke all on all functions in schema private from public, anon, authenticated;
grant execute on function private.is_admin() to anon, authenticated;
grant execute on function private.require_admin() to authenticated;
grant execute on function private.product_availability(uuid) to anon, authenticated;

-- =====================================================================
-- Storage: bucket público para imagens; escrita restrita a admins.
-- =====================================================================
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'media', 'media', true, 5242880,
  array['image/jpeg', 'image/png', 'image/webp', 'image/avif']
)
on conflict (id) do nothing;

create policy "media_admin_insert" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'media' and (select private.is_admin()));
create policy "media_admin_select" on storage.objects
  for select to authenticated
  using (bucket_id = 'media' and (select private.is_admin()));
create policy "media_admin_update" on storage.objects
  for update to authenticated
  using (bucket_id = 'media' and (select private.is_admin()))
  with check (bucket_id = 'media' and (select private.is_admin()));
create policy "media_admin_delete" on storage.objects
  for delete to authenticated
  using (bucket_id = 'media' and (select private.is_admin()));
