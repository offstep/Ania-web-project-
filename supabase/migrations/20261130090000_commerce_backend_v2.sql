-- LURANIA commerce backend v2
-- Inventory, digital fulfillment, order lifecycle and customer download access.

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

create index if not exists digital_assets_product_id_idx on public.digital_assets(product_id);
create index if not exists order_downloads_order_id_idx on public.order_downloads(order_id);

alter table public.product_inventory enable row level security;
alter table public.digital_assets enable row level security;
alter table public.order_downloads enable row level security;

grant select on public.product_inventory to anon, authenticated;
grant select on public.digital_assets to authenticated;
grant select on public.order_downloads to authenticated;
grant insert, update, delete on public.product_inventory to authenticated;
grant insert, update, delete on public.digital_assets to authenticated;

create policy "Public can view available inventory"
on public.product_inventory for select to anon, authenticated
using (stock_quantity - reserved_quantity > 0 or (select public.is_lurania_admin()));

create policy "Admins manage inventory"
on public.product_inventory for all to authenticated
using ((select public.is_lurania_admin()))
with check ((select public.is_lurania_admin()));

create policy "Admins manage digital assets"
on public.digital_assets for all to authenticated
using ((select public.is_lurania_admin()))
with check ((select public.is_lurania_admin()));

create policy "Customers read their downloads"
on public.order_downloads for select to authenticated
using (
  exists (
    select 1 from public.orders o
    where o.id = order_id
      and (o.user_id = (select auth.uid()) or (select public.is_lurania_admin()))
  )
);

-- Atomic stock reservation. Never trust a browser-side stock calculation.
create or replace function public.reserve_product_stock(p_product_id uuid, p_quantity integer)
returns boolean
language plpgsql
security invoker
set search_path = public
as $$
begin
  if p_quantity <= 0 then
    raise exception 'Quantity must be positive';
  end if;

  update public.product_inventory
  set reserved_quantity = reserved_quantity + p_quantity,
      updated_at = now()
  where product_id = p_product_id
    and stock_quantity - reserved_quantity >= p_quantity;

  return found;
end;
$$;

create or replace function public.release_product_stock(p_product_id uuid, p_quantity integer)
returns boolean
language plpgsql
security invoker
set search_path = public
as $$
begin
  if p_quantity <= 0 then
    raise exception 'Quantity must be positive';
  end if;

  update public.product_inventory
  set reserved_quantity = greatest(0, reserved_quantity - p_quantity),
      updated_at = now()
  where product_id = p_product_id;

  return found;
end;
$$;

grant execute on function public.reserve_product_stock(uuid, integer) to authenticated;
grant execute on function public.release_product_stock(uuid, integer) to authenticated;

-- A paid digital order gets a download entitlement. Actual payment webhooks
-- must call this after payment verification; clients cannot mark orders paid.
create or replace function public.fulfill_paid_digital_order(p_order_id uuid)
returns integer
language plpgsql
security invoker
set search_path = public
as $$
declare
  created_count integer := 0;
begin
  insert into public.order_downloads (order_id, order_item_id, digital_asset_id, expires_at)
  select oi.order_id, oi.id, da.id, now() + interval '30 days'
  from public.order_items oi
  join public.digital_assets da on da.product_id = oi.product_id and da.is_active
  where oi.order_id = p_order_id
    and exists (
      select 1 from public.orders o
      where o.id = p_order_id
        and o.status = 'paid'
        and o.user_id = (select auth.uid())
    )
  on conflict (order_item_id, digital_asset_id) do nothing;

  get diagnostics created_count = row_count;
  return created_count;
end;
$$;

grant execute on function public.fulfill_paid_digital_order(uuid) to authenticated;
