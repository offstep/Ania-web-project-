create policy "Service role manages payment events"
on public.payment_events for all to service_role
using (true) with check (true);

grant update on public.orders to authenticated;
create policy "Admins update orders"
on public.orders for update to authenticated
using ((select public.is_lurania_admin()))
with check ((select public.is_lurania_admin()));

create policy "Customers and admins read shipments"
on public.shipments for select to authenticated
using (
  exists (select 1 from public.orders o where o.id = order_id and o.user_id = (select auth.uid()))
  or (select public.is_lurania_admin())
);