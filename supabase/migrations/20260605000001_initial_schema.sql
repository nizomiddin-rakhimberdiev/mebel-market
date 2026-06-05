-- LuxFurniture — Single Store Schema
-- Drop old tables if migrating

-- Extensions
create extension if not exists "uuid-ossp";

-- =============================================
-- USER ROLES (for admin access)
-- =============================================
create table if not exists user_roles (
  id          uuid primary key default uuid_generate_v4(),
  user_id     uuid references auth.users(id) on delete cascade not null,
  role        text not null check (role in ('admin', 'store_owner')),
  created_at  timestamptz default now() not null,
  unique(user_id, role)
);

alter table user_roles enable row level security;

create policy "Users can read own roles" on user_roles
  for select using (auth.uid() = user_id);

create policy "Admin can manage roles" on user_roles
  for all using (
    exists (select 1 from user_roles where user_id = auth.uid() and role = 'admin')
  );

-- =============================================
-- STORE SETTINGS (single row)
-- =============================================
create table if not exists store_settings (
  id                  uuid primary key default uuid_generate_v4(),
  name                text not null default 'LuxFurniture',
  description         text,
  logo_url            text,
  banner_url          text,
  phone               text,
  email               text,
  address             text,
  city                text,
  latitude            float,
  longitude           float,
  working_hours       text,
  instagram_url       text,
  telegram_url        text,
  telegram_bot_token  text,
  telegram_chat_id    text,
  updated_at          timestamptz default now() not null
);

alter table store_settings enable row level security;

create policy "Anyone can read store settings" on store_settings
  for select using (true);

create policy "Admin can update store settings" on store_settings
  for update using (
    exists (select 1 from user_roles where user_id = auth.uid() and role in ('admin', 'store_owner'))
  );

-- Seed single settings row
insert into store_settings (name, city) values ('LuxFurniture', 'Toshkent')
  on conflict do nothing;

-- =============================================
-- CATEGORIES
-- =============================================
create table if not exists categories (
  id          uuid primary key default uuid_generate_v4(),
  name        text not null,
  slug        text not null unique,
  image_url   text,
  sort_order  int not null default 0,
  is_active   boolean not null default true,
  created_at  timestamptz default now() not null,
  updated_at  timestamptz default now() not null
);

alter table categories enable row level security;

create policy "Anyone can read categories" on categories
  for select using (true);

create policy "Admin can manage categories" on categories
  for all using (
    exists (select 1 from user_roles where user_id = auth.uid() and role in ('admin', 'store_owner'))
  );

-- Seed furniture categories
insert into categories (name, slug, sort_order) values
  ('Yotoqxona', 'yotoqxona', 1),
  ('Mehmonxona', 'mehmonxona', 2),
  ('Oshxona', 'oshxona', 3),
  ('Bolalar xonasi', 'bolalar-xonasi', 4),
  ('Ofis', 'ofis', 5)
on conflict (slug) do nothing;

-- =============================================
-- PRODUCTS
-- =============================================
create table if not exists products (
  id              uuid primary key default uuid_generate_v4(),
  category_id     uuid references categories(id) on delete set null,
  name            text not null,
  slug            text not null unique,
  description     text,
  sku             text,
  price           numeric(12,2) not null default 0,
  old_price       numeric(12,2),
  stock_qty       int not null default 0,
  min_order_qty   int not null default 1,
  is_active       boolean not null default true,
  is_featured     boolean not null default false,
  created_at      timestamptz default now() not null,
  updated_at      timestamptz default now() not null
);

alter table products enable row level security;

create policy "Anyone can read active products" on products
  for select using (is_active = true);

create policy "Admin can manage products" on products
  for all using (
    exists (select 1 from user_roles where user_id = auth.uid() and role in ('admin', 'store_owner'))
  );

-- =============================================
-- PRODUCT IMAGES
-- =============================================
create table if not exists product_images (
  id          uuid primary key default uuid_generate_v4(),
  product_id  uuid references products(id) on delete cascade not null,
  image_url   text not null,
  is_main     boolean not null default false,
  sort_order  int not null default 0,
  created_at  timestamptz default now() not null
);

alter table product_images enable row level security;

create policy "Anyone can read product images" on product_images
  for select using (true);

create policy "Admin can manage product images" on product_images
  for all using (
    exists (select 1 from user_roles where user_id = auth.uid() and role in ('admin', 'store_owner'))
  );

-- =============================================
-- PRODUCT VARIANTS
-- =============================================
create table if not exists product_variants (
  id              uuid primary key default uuid_generate_v4(),
  product_id      uuid references products(id) on delete cascade not null,
  name            text not null,
  value           text not null default '',
  price_override  numeric(12,2),
  stock_qty       int not null default 0,
  is_active       boolean not null default true,
  created_at      timestamptz default now() not null
);

alter table product_variants enable row level security;

create policy "Anyone can read variants" on product_variants
  for select using (true);

create policy "Admin can manage variants" on product_variants
  for all using (
    exists (select 1 from user_roles where user_id = auth.uid() and role in ('admin', 'store_owner'))
  );

-- =============================================
-- ORDERS
-- =============================================
create table if not exists orders (
  id                    uuid primary key default uuid_generate_v4(),
  order_number          text not null unique,
  customer_name         text not null,
  customer_phone        text not null,
  delivery_type         text not null check (delivery_type in ('pickup', 'delivery')),
  delivery_lat          float,
  delivery_lng          float,
  delivery_address_text text,
  payment_type          text not null check (payment_type in ('cash', 'card', 'click', 'payme')),
  payment_status        text not null default 'pending' check (payment_status in ('pending', 'paid', 'failed')),
  status                text not null default 'new' check (status in ('new', 'processing', 'ready', 'delivered', 'canceled')),
  total_amount          numeric(14,2) not null default 0,
  comment               text,
  created_at            timestamptz default now() not null,
  updated_at            timestamptz default now() not null
);

alter table orders enable row level security;

create policy "Anyone can create orders" on orders
  for insert with check (true);

create policy "Anyone can read own order by number" on orders
  for select using (true);

create policy "Admin can manage orders" on orders
  for all using (
    exists (select 1 from user_roles where user_id = auth.uid() and role in ('admin', 'store_owner'))
  );

-- =============================================
-- ORDER ITEMS
-- =============================================
create table if not exists order_items (
  id                    uuid primary key default uuid_generate_v4(),
  order_id              uuid references orders(id) on delete cascade not null,
  product_id            uuid references products(id) on delete set null,
  variant_id            uuid references product_variants(id) on delete set null,
  quantity              int not null default 1,
  unit_price            numeric(12,2) not null,
  line_total            numeric(14,2) not null,
  product_name_snapshot text not null,
  variant_name_snapshot text,
  created_at            timestamptz default now() not null
);

alter table order_items enable row level security;

create policy "Anyone can create order items" on order_items
  for insert with check (true);

create policy "Anyone can read order items" on order_items
  for select using (true);

create policy "Admin can manage order items" on order_items
  for all using (
    exists (select 1 from user_roles where user_id = auth.uid() and role in ('admin', 'store_owner'))
  );

-- =============================================
-- STORAGE BUCKET
-- =============================================
insert into storage.buckets (id, name, public)
  values ('products', 'products', true)
  on conflict (id) do nothing;

create policy "Anyone can read product images" on storage.objects
  for select using (bucket_id = 'products');

create policy "Admin can upload product images" on storage.objects
  for insert with check (
    bucket_id = 'products'
    and exists (select 1 from user_roles where user_id = auth.uid() and role in ('admin', 'store_owner'))
  );

create policy "Admin can delete product images" on storage.objects
  for delete using (
    bucket_id = 'products'
    and exists (select 1 from user_roles where user_id = auth.uid() and role in ('admin', 'store_owner'))
  );

-- =============================================
-- FUNCTIONS & TRIGGERS
-- =============================================
create or replace function update_updated_at()
returns trigger as $$
begin
  new.updated_at = now();
  return new;
end;
$$ language plpgsql;

create trigger set_updated_at_products before update on products
  for each row execute function update_updated_at();

create trigger set_updated_at_categories before update on categories
  for each row execute function update_updated_at();

create trigger set_updated_at_orders before update on orders
  for each row execute function update_updated_at();
