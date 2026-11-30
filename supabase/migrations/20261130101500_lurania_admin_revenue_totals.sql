create or replace function public.lurania_admin_revenue_totals()
returns table(currency text, revenue_cents bigint, paid_orders bigint)
language sql
security definer
set search_path = ''
as $$
  select o.currency,
         coalesce(sum(o.total_cents), 0)::bigint,
         count(*)::bigint
    from public.orders o
   where o.status in ('paid','processing','shipped','delivered')
   group by o.currency;
$$;
revoke all on function public.lurania_admin_revenue_totals() from public, anon, authenticated;
grant execute on function public.lurania_admin_revenue_totals() to service_role;