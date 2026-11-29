-- LURANIA initial database schema
-- Run only in the dedicated LURANIA Supabase project.
-- Public catalogue content is readable by visitors. Customer data is owner-scoped.
-- Admin access is granted only through trusted app_metadata.role = 'admin'.

create extension if not exists pgcrypto;

create or replace function public.is_lurania_admin()
returns boolean
language sql
stable
set search_path = ''
as $
  select coalesce((select auth.jwt() -> 'app_metadata' ->> 'role'), '') = 'admin';
$;

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text,
  avatar_url text,
  skin_type text,
  hair_type text,
  locale text not null default 'en',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.categories (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  slug text not null unique,
  description text,
  sort_order integer not null default 0,
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

create table if not exists public.products (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  slug text not null unique,
  brand text not null default 'LURANIA',
  category text not null,
  description text,
  price_cents integer not null check (price_cents >= 0),
  currency text not null default 'EUR' check (currency ~ '^[A-Z]{3}$'),
  product_type text not null default 'physical' check (product_type in ('physical','digital')),
  image_url text,
  images jsonb not null default '[]'::jsonb,
  variants jsonb not null default '[]'::jsonb,
  is_active boolean not null default false,
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.articles (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  slug text not null unique,
  category text not null default 'Self-care',
  excerpt text,
  body jsonb not null default '[]'::jsonb,
  read_minutes integer not null default 3 check (read_minutes > 0),
  cover_image_url text,
  is_published boolean not null default false,
  published_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.article_products (
  article_id uuid not null references public.articles(id) on delete cascade,
  product_id uuid not null references public.products(id) on delete cascade,
  sort_order integer not null default 0,
  primary key (article_id, product_id)
);

create table if not exists public.favorites (
  user_id uuid not null references auth.users(id) on delete cascade,
  product_id uuid not null references public.products(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, product_id)
);

create table if not exists public.routines (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null default 'My ritual',
  answers jsonb not null default '[]'::jsonb,
  details jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.routine_logs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  log_date date not null default current_date,
  completed_steps jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, log_date)
);

create table if not exists public.addresses (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  recipient_name text not null,
  phone text,
  line1 text not null,
  line2 text,
  city text not null,
  postal_code text,
  region text,
  country_code text not null check (country_code ~ '^[A-Z]{2}$'),
  is_default boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.orders (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete restrict,
  order_number text not null unique,
  status text not null default 'pending' check (status in ('pending','paid','processing','shipped','delivered','cancelled','refunded')),
  currency text not null default 'EUR' check (currency ~ '^[A-Z]{3}$'),
  subtotal_cents integer not null check (subtotal_cents >= 0),
  shipping_cents integer not null default 0 check (shipping_cents >= 0),
  total_cents integer not null check (total_cents >= 0),
  shipping_address jsonb not null,
  payment_provider text,
  payment_reference text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.order_items (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete cascade,
  product_id uuid references public.products(id) on delete set null,
  product_name text not null,
  variant jsonb not null default '{}'::jsonb,
  quantity integer not null check (quantity > 0),
  unit_price_cents integer not null check (unit_price_cents >= 0),
  line_total_cents integer not null check (line_total_cents >= 0)
);

create table if not exists public.newsletter_subscribers (
  id uuid primary key default gen_random_uuid(),
  email text not null unique check (email = lower(trim(email))),
  consent_at timestamptz not null,
  source text not null default 'website',
  unsubscribed_at timestamptz,
  created_at timestamptz not null default now()
);

-- Index foreign keys used by owner filters and joins.
create index if not exists addresses_user_id_idx on public.addresses(user_id);
create index if not exists article_products_product_id_idx on public.article_products(product_id);
create index if not exists favorites_product_id_idx on public.favorites(product_id);
create index if not exists order_items_order_id_idx on public.order_items(order_id);
create index if not exists order_items_product_id_idx on public.order_items(product_id);
create index if not exists orders_user_id_idx on public.orders(user_id);
create index if not exists routines_user_id_idx on public.routines(user_id);

-- Create a profile after a successful Auth signup. This trigger is the only
-- privileged function; execution is revoked from API roles.
create or replace function public.handle_lurania_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, full_name, avatar_url)
  values (
    new.id,
    nullif(new.raw_user_meta_data ->> 'full_name', ''),
    nullif(new.raw_user_meta_data ->> 'avatar_url', '')
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_lurania_auth_user_created on auth.users;
create trigger on_lurania_auth_user_created
after insert on auth.users
for each row execute procedure public.handle_lurania_new_user();

revoke all on function public.handle_lurania_new_user() from public, anon, authenticated;

-- Data API access must be explicitly granted for newly-created projects.
grant usage on schema public to anon, authenticated;
grant select on public.categories, public.products, public.articles, public.article_products to anon, authenticated;
grant insert, update, delete on public.categories, public.products, public.articles, public.article_products to authenticated;
grant select, insert, update, delete on public.profiles, public.favorites, public.routines, public.routine_logs, public.addresses to authenticated;
grant select on public.orders, public.order_items to authenticated;
grant insert on public.newsletter_subscribers to anon, authenticated;
grant select, update, delete on public.newsletter_subscribers to authenticated;
grant execute on function public.is_lurania_admin() to anon, authenticated;

alter table public.profiles enable row level security;
alter table public.categories enable row level security;
alter table public.products enable row level security;
alter table public.articles enable row level security;
alter table public.article_products enable row level security;
alter table public.favorites enable row level security;
alter table public.routines enable row level security;
alter table public.routine_logs enable row level security;
alter table public.addresses enable row level security;
alter table public.orders enable row level security;
alter table public.order_items enable row level security;
alter table public.newsletter_subscribers enable row level security;

create policy "Profiles are readable by their owner or admin" on public.profiles
for select to authenticated using ((select auth.uid()) = id or (select public.is_lurania_admin()));
create policy "Users update their own profile" on public.profiles
for update to authenticated using ((select auth.uid()) = id)
with check ((select auth.uid()) = id);

create policy "Active categories are public" on public.categories
for select to anon, authenticated using (is_active or (select public.is_lurania_admin()));
create policy "Admins insert categories" on public.categories for insert to authenticated
with check ((select public.is_lurania_admin()));
create policy "Admins update categories" on public.categories for update to authenticated
using ((select public.is_lurania_admin())) with check ((select public.is_lurania_admin()));
create policy "Admins delete categories" on public.categories for delete to authenticated
using ((select public.is_lurania_admin()));

create policy "Active products are public" on public.products
for select to anon, authenticated using (is_active or (select public.is_lurania_admin()));
create policy "Admins insert products" on public.products for insert to authenticated
with check ((select public.is_lurania_admin()));
create policy "Admins update products" on public.products for update to authenticated
using ((select public.is_lurania_admin())) with check ((select public.is_lurania_admin()));
create policy "Admins delete products" on public.products for delete to authenticated
using ((select public.is_lurania_admin()));

create policy "Published articles are public" on public.articles
for select to anon, authenticated using (is_published or (select public.is_lurania_admin()));
create policy "Admins insert articles" on public.articles for insert to authenticated
with check ((select public.is_lurania_admin()));
create policy "Admins update articles" on public.articles for update to authenticated
using ((select public.is_lurania_admin())) with check ((select public.is_lurania_admin()));
create policy "Admins delete articles" on public.articles for delete to authenticated
using ((select public.is_lurania_admin()));

create policy "Article product links are public for published articles" on public.article_products
for select to anon, authenticated using (
  exists (select 1 from public.articles a where a.id = article_id and a.is_published)
  or (select public.is_lurania_admin())
);
create policy "Admins insert article product links" on public.article_products for insert to authenticated
with check ((select public.is_lurania_admin()));
create policy "Admins update article product links" on public.article_products for update to authenticated
using ((select public.is_lurania_admin())) with check ((select public.is_lurania_admin()));
create policy "Admins delete article product links" on public.article_products for delete to authenticated
using ((select public.is_lurania_admin()));

create policy "Users manage their own favorites" on public.favorites
for all to authenticated using ((select auth.uid()) = user_id)
with check ((select auth.uid()) = user_id);

create policy "Users manage their own routines" on public.routines
for all to authenticated using ((select auth.uid()) = user_id)
with check ((select auth.uid()) = user_id);

create policy "Users manage their own routine logs" on public.routine_logs
for all to authenticated using ((select auth.uid()) = user_id)
with check ((select auth.uid()) = user_id);

create policy "Users manage their own addresses" on public.addresses
for all to authenticated using ((select auth.uid()) = user_id)
with check ((select auth.uid()) = user_id);

create policy "Users read their own orders" on public.orders
for select to authenticated using ((select auth.uid()) = user_id or (select public.is_lurania_admin()));
create policy "Users read their own order items" on public.order_items
for select to authenticated using (
  exists (select 1 from public.orders o where o.id = order_id and (o.user_id = (select auth.uid()) or (select public.is_lurania_admin())))
);

-- Public visitors may submit an email address with an explicit consent timestamp.
create policy "Visitors can subscribe to newsletter" on public.newsletter_subscribers
for insert to anon, authenticated with check (consent_at is not null and unsubscribed_at is null);

-- No public reads/updates/deletes on newsletter addresses. Admin access only.
create policy "Admins read newsletter subscribers" on public.newsletter_subscribers for select to authenticated
using ((select public.is_lurania_admin()));
create policy "Admins update newsletter subscribers" on public.newsletter_subscribers for update to authenticated
using ((select public.is_lurania_admin())) with check ((select public.is_lurania_admin()));
create policy "Admins delete newsletter subscribers" on public.newsletter_subscribers for delete to authenticated
using ((select public.is_lurania_admin()));

-- Storage: public read for product/editorial media; uploads and edits restricted to admins.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values
  ('product-media', 'product-media', true, 10485760, array['image/jpeg','image/png','image/webp','image/avif']),
  ('editorial-media', 'editorial-media', true, 10485760, array['image/jpeg','image/png','image/webp','image/avif']),
  ('customer-media', 'customer-media', false, 5242880, array['image/jpeg','image/png','image/webp'])
on conflict (id) do nothing;

create policy "Public can view catalogue media" on storage.objects
for select to anon, authenticated using (bucket_id in ('product-media','editorial-media'));
create policy "Admins upload catalogue media" on storage.objects
for insert to authenticated with check (
  bucket_id in ('product-media','editorial-media') and (select public.is_lurania_admin())
);
create policy "Admins update catalogue media" on storage.objects
for update to authenticated using (
  bucket_id in ('product-media','editorial-media') and (select public.is_lurania_admin())
) with check (
  bucket_id in ('product-media','editorial-media') and (select public.is_lurania_admin())
);
create policy "Admins delete catalogue media" on storage.objects
for delete to authenticated using (
  bucket_id in ('product-media','editorial-media') and (select public.is_lurania_admin())
);

create policy "Customers read their own private media" on storage.objects
for select to authenticated using (
  bucket_id = 'customer-media' and (storage.foldername(name))[1] = (select auth.uid())::text
);
create policy "Customers upload their own private media" on storage.objects
for insert to authenticated with check (
  bucket_id = 'customer-media' and (storage.foldername(name))[1] = (select auth.uid())::text
);
create policy "Customers update their own private media" on storage.objects
for update to authenticated using (
  bucket_id = 'customer-media' and (storage.foldername(name))[1] = (select auth.uid())::text
) with check (
  bucket_id = 'customer-media' and (storage.foldername(name))[1] = (select auth.uid())::text
);
create policy "Customers delete their own private media" on storage.objects
for delete to authenticated using (
  bucket_id = 'customer-media' and (storage.foldername(name))[1] = (select auth.uid())::text
);
