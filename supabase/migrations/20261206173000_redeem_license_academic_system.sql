-- Create licensed schools with their selected academic system in one transaction.
create or replace function private.redeem_license(
  p_code text,
  p_school_name text,
  p_slug text,
  p_academic_system text
)
returns uuid
language plpgsql
security definer
set search_path = 'public, extensions, private'
as $$
declare
  v_user uuid := auth.uid();
  v_school uuid;
  v_license public.license_codes%rowtype;
  v_hash text;
  v_system text := lower(trim(coalesce(p_academic_system, 'francophone')));
begin
  if v_user is null then raise exception 'Authentication required'; end if;
  if length(trim(coalesce(p_school_name,''))) < 2 then raise exception 'School name required'; end if;
  if p_slug !~ '^[a-z0-9]+(-[a-z0-9]+)*$' then raise exception 'Invalid school slug'; end if;
  if v_system not in ('francophone','anglophone') then raise exception 'Invalid academic system'; end if;

  v_hash := encode(digest(upper(trim(p_code)),'sha256'),'hex');
  select * into v_license
    from public.license_codes
    where code_hash = v_hash and status = 'available'
    for update;
  if not found then raise exception 'Invalid or already used license code'; end if;

  insert into public.schools(name,slug,status,academic_system)
    values(trim(p_school_name),p_slug,'active',v_system)
    returning id into v_school;
  insert into public.school_memberships(school_id,user_id,role)
    values(v_school,v_user,'school_admin');

  update public.license_codes
    set status='assigned', school_id=v_school, assigned_at=now(),
        redeemed_at=now(),
        expires_at=now() + make_interval(months => v_license.duration_months)
    where id=v_license.id;

  insert into public.school_subscriptions(school_id,license_id,ends_at)
    values(v_school,v_license.id,now() + make_interval(months => v_license.duration_months));
  update public.schools
    set license_expires_at=now() + make_interval(months => v_license.duration_months)
    where id=v_school;
  return v_school;
end;
$$;

create or replace function public.redeem_license(
  p_code text,
  p_school_name text,
  p_slug text,
  p_academic_system text
)
returns uuid
language sql
security invoker
set search_path = 'public, private'
as $$
  select private.redeem_license(p_code,p_school_name,p_slug,p_academic_system);
$$;

revoke execute on function private.redeem_license(text,text,text,text) from public, anon;
grant execute on function private.redeem_license(text,text,text,text) to authenticated;
revoke execute on function public.redeem_license(text,text,text,text) from public, anon;
grant execute on function public.redeem_license(text,text,text,text) to authenticated;
