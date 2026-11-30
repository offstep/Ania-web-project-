-- LURANIA commerce and administration backend
-- Shared database layer for the public storefront and the separate admin app.
-- Privileged checkout/payment operations are reserved for trusted Edge Functions.

create table if not exists public.product_inventory (
  product_id uuid primary key references public.products(id) on delete cascade,
  stock_quantity integer not null default 0 check (stock_quantity >= 0),
  reserved_quantity integer not null default 0 check (reserved_quantity >= 0 and reserved_quantity <= stock_quantity),
  updated_at timestamptz not null default now()
);

create table if not exists public.digital_assets (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products(id) on delete cascade,
  storage_path text not null unique,
  file_name text not null,
  version integer not null default 1 check (version > 0),
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

create table if not exists public.order_downloads (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete cascade,
  order_item_id uuid not null references public.order_items(id) on delete cascade,
  digital_asset_id uuid not null references public.digital_assets(id) on delete restrict,
  download_count integer not null default 0 check (download_count >= 0),
  last_downloaded_at timestamptz,
  expires_at timestamptz,
  created_at timestamptz not null default now(),
  unique(order_item_id, digital_asset_id)
);

create table if not exists public.coupons (
  id uuid primary key default gen_random_uuid(),
  code text not null unique check (code = upper(trim(code))),
  discount_type text not null check (discount_type in ('percentage','fixed')),
  discount_value integer not null check (discount_value > 0),
  currency text not null default 'EUR' check (currency ~ '^[A-Z]{3}$'),
  starts_at timestamptz,
  expires_at timestamptz,
  max_redemptions integer check (max_redemptions is null or max_redemptions > 0),
  redeemed_count integer not null default 0 check (redeemed_count >= 0),
  minimum_order_cents integer not null default 0 check (minimum_order_cents >= 0),
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  check (discount_type <> 'percentage' or discount_value <= 100)
);

create table if not exists public.shipments (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null unique references public.orders(id) on delete cascade,
  carrier text,
  tracking_number text,
  tracking_url text,
  status text not null default 'unfulfilled' check (status in ('unfulfilled','label_created','in_transit','delivered','exception','returned')),
  shipped_at timestamptz,
  delivered_at timestamptz,
  admin_note text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.order_status_history (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete cascade,
  old_status text,
  new_status text not null,
  note text,
  changed_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now()
);

create table if not exists public.payment_events (
  id uuid primary key default gen_random_uuid(),
  provider text not null,
  provider_event_id text not null,
  order_id uuid references public.orders(id) on delete set null,
  event_type text not null,
  payload jsonb not null default '{}'::jsonb,
  processed_at timestamptz,
  processing_error text,
  created_at timestamptz not null default now(),
  unique(provider, provider_event_id)
);

create table if not exists public.fulfillment_jobs (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete cascade,
  job_type text not null check (job_type in ('digital_delivery','shipping_notification','order_confirmation')),
  status text not null default 'pending' check (status in ('pending','processing','completed','failed','cancelled')),
  attempts integer not null default 0 check (attempts >= 0),
  available_at timestamptz not null default now(),
  last_error text,
  completed_at timestamptz,
  created_at timestamptz not null default now(),
  unique(order_id, job_type)
);

create table if not exists public.admin_audit_logs (
  id bigint generated always as identity primary key,
  actor_user_id uuid references auth.users(id) on delete set null,
  action text not null,
  resource_type text not null,
  resource_id text,
  details jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create index if not exists digital_assets_product_id_idx on public.digital_assets(product_id);
create index if not exists order_downloads_order_id_idx on public.order_downloads(order_id);
create index if not exists shipments_status_idx on public.shipments(status);
create index if not exists order_status_history_order_id_idx on public.order_status_history(order_id, created_at desc);
create index if not exists payment_events_order_id_idx on public.payment_events(order_id);
create index if not exists fulfillment_jobs_status_available_idx on public.fulfillment_jobs(status, available_at);
create index if not exists admin_audit_logs_created_at_idx on public.admin_audit_logs(created_at desc);

alter table public.product_inventory enable row level security;
alter table public.digital_assets enable row level security;
alter table public.order_downloads enable row level security;
alter table public.coupons enable row level security;
alter table public.shipments enable row level security;
alter table public.order_status_history enable row level security;
alter table public.payment_events enable row level security;
alter table public.fulfillment_jobs enable row level security;
alter table public.admin_audit_logs enable row level security;

grant select, insert, update, delete on public.product_inventory, public.digital_assets, public.coupons, public.shipments, public.order_status_history, public.admin_audit_logs to authenticated;
grant select on public.order_downloads to authenticated;
grant select on public.fulfillment_jobs to authenticated;
grant all on public.payment_events to service_role;
grant all on public.fulfillment_jobs to service_role;
grant all on public.order_downloads to service_role;

create policy "Admins manage inventory" on public.product_inventory
for all to authenticated using ((select public.is_lurania_admin()))
with check ((select public.is_lurania_admin()));

create policy "Admins manage digital assets" on public.digital_assets
for all to authenticated using ((select public.is_lurania_admin()))
with check ((select public.is_lurania_admin()));

create policy "Customers read their own digital downloads" on public.order_downloads
for select to authenticated using (
  exists (select 1 from public.orders o where o.id = order_id and o.user_id = (select auth.uid()))
  or (select public.is_lurania_admin())
);

create policy "Admins manage coupons" on public.coupons
for all to authenticated using ((select public.is_lurania_admin()))
with check ((select public.is_lurania_admin()));

create policy "Admins manage shipments" on public.shipments
for all to authenticated using ((select public.is_lurania_admin()))
with check ((select public.is_lurania_admin()));

create policy "Customers and admins read order status history" on public.order_status_history
for select to authenticated using (
  exists (select 1 from public.orders o where o.id = order_id and o.user_id = (select auth.uid()))
  or (select public.is_lurania_admin())
);
create policy "Admins add order status history" on public.order_status_history
for insert to authenticated with check ((select public.is_lurania_admin()));

create policy "Admins read fulfillment jobs" on public.fulfillment_jobs
for select to authenticated using ((select public.is_lurania_admin()));

create policy "Admins read audit logs" on public.admin_audit_logs
for select to authenticated using ((select public.is_lurania_admin()));
create policy "Admins write audit logs" on public.admin_audit_logs
for insert to authenticated with check ((select public.is_lurania_admin()));

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('digital-deliveries','digital-deliveries',false,52428800,
        array['application/pdf','application/zip','application/epub+zip','audio/mpeg','video/mp4'])
on conflict (id) do nothing;

create policy "Admins manage digital delivery files" on storage.objects
for all to authenticated using (
  bucket_id = 'digital-deliveries' and (select public.is_lurania_admin())
) with check (
  bucket_id = 'digital-deliveries' and (select public.is_lurania_admin())
);

create or replace function public.reserve_product_stock(p_product_id uuid, p_quantity integer)
returns boolean language plpgsql security definer set search_path = ''
as $$
begin
  if p_quantity <= 0 then raise exception 'Quantity must be positive'; end if;
  update public.product_inventory
     set reserved_quantity = reserved_quantity + p_quantity, updated_at = now()
   where product_id = p_product_id
     and stock_quantity - reserved_quantity >= p_quantity;
  return found;
end;
$$;
revoke all on function public.reserve_product_stock(uuid, integer) from public, anon, authenticated;
grant execute on function public.reserve_product_stock(uuid, integer) to service_role;

create or replace function public.release_product_stock(p_product_id uuid, p_quantity integer)
returns boolean language plpgsql security definer set search_path = ''
as $$
begin
  if p_quantity <= 0 then raise exception 'Quantity must be positive'; end if;
  update public.product_inventory
     set reserved_quantity = greatest(0, reserved_quantity - p_quantity), updated_at = now()
   where product_id = p_product_id;
  return found;
end;
$$;
revoke all on function public.release_product_stock(uuid, integer) from public, anon, authenticated;
grant execute on function public.release_product_stock(uuid, integer) to service_role;

create or replace function public.issue_digital_entitlements(p_order_id uuid)
returns integer language plpgsql security definer set search_path = ''
as $$
declare created_count integer := 0;
begin
  insert into public.order_downloads (order_id, order_item_id, digital_asset_id, expires_at)
  select oi.order_id, oi.id, da.id, now() + interval '30 days'
    from public.order_items oi
    join public.digital_assets da on da.product_id = oi.product_id and da.is_active
   where oi.order_id = p_order_id
     and exists (select 1 from public.orders o where o.id = p_order_id and o.status = 'paid')
  on conflict (order_item_id, digital_asset_id) do nothing;
  get diagnostics created_count = row_count;
  return created_count;
end;
$$;
revoke all on function public.issue_digital_entitlements(uuid) from public, anon, authenticated;
grant execute on function public.issue_digital_entitlements(uuid) to service_role;
