-- Access codes page: "+7 days" adds days to a teacher's trial, free access or pass
-- without ending it and giving it again. Owner only (is_site_admin), like the other admin_ functions.
-- Run once in the Supabase SQL editor. Safe to run again.

create or replace function public.admin_extend(p_id uuid, p_days int)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if not public.is_site_admin() then raise exception 'forbidden'; end if;
  if p_days is null or p_days < 1 or p_days > 366 then raise exception 'bad_days'; end if;
  update entitlements
     set ends_at = greatest(ends_at, now()) + make_interval(days => p_days)
   where id = p_id;
  if not found then raise exception 'not_found'; end if;
end;
$$;

revoke all on function public.admin_extend(uuid, int) from public, anon;
grant execute on function public.admin_extend(uuid, int) to authenticated;
