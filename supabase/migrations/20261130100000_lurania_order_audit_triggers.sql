create or replace function public.lurania_record_order_status_change()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if old.status is distinct from new.status then
    insert into public.order_status_history (order_id, old_status, new_status, changed_by)
    values (new.id, old.status, new.status, auth.uid());
  end if;
  new.updated_at := now();
  return new;
end;
$$;
revoke all on function public.lurania_record_order_status_change() from public, anon, authenticated;

drop trigger if exists lurania_order_status_history_trigger on public.orders;
create trigger lurania_order_status_history_trigger
before update of status on public.orders
for each row execute function public.lurania_record_order_status_change();

create or replace function public.lurania_touch_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;
revoke all on function public.lurania_touch_updated_at() from public, anon, authenticated;

drop trigger if exists lurania_shipments_updated_at_trigger on public.shipments;
create trigger lurania_shipments_updated_at_trigger
before update on public.shipments
for each row execute function public.lurania_touch_updated_at();