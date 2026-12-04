-- LUMO SCHOOL — phase 4: move privileged database functions out of exposed API schema
-- SECURITY DEFINER helpers remain available to RLS, but are no longer public RPC endpoints.

create schema if not exists private;
revoke all on schema private from public, anon, authenticated;
grant usage on schema private to authenticated;

alter function public.is_platform_admin() set schema private;
alter function public.is_school_member(uuid) set schema private;
alter function public.has_school_role(uuid, public.school_role[]) set schema private;
alter function public.is_parent_of_student(uuid) set schema private;
alter function public.handle_new_user() set schema private;
alter function public.issue_license_code(integer) set schema private;
alter function public.redeem_license(text, text, text) set schema private;

create or replace function private.issue_license_code(p_duration_months integer)
returns text language plpgsql security definer
set search_path = 'public, extensions, private'
as $$
declare v_code text; v_hash text;
begin
  if not private.is_platform_admin() then raise exception 'Not authorized'; end if;
  if p_duration_months not in (3,6,9) then raise exception 'Invalid duration'; end if;
  v_code := upper(encode(gen_random_bytes(10),'hex'));
  v_hash := encode(digest(v_code,'sha256'),'hex');
  insert into public.license_codes(code_hash,duration_months,status,created_by)
  values(v_hash,p_duration_months,'available',auth.uid());
  return v_code;
end;
$$;

create or replace function public.issue_license_code(p_duration_months integer)
returns text language sql security invoker
set search_path = 'public, private'
as $$ select private.issue_license_code(p_duration_months); $$;

create or replace function public.redeem_license(
  p_code text, p_school_name text, p_slug text
)
returns uuid language sql security invoker
set search_path = 'public, private'
as $$ select private.redeem_license(p_code,p_school_name,p_slug); $$;

revoke execute on all functions in schema public from public, anon;
revoke execute on function public.issue_license_code(integer) from public, anon;
revoke execute on function public.redeem_license(text,text,text) from public, anon;
grant execute on function public.issue_license_code(integer) to authenticated;
grant execute on function public.redeem_license(text,text,text) to authenticated;

revoke execute on all functions in schema private from public, anon, authenticated;
grant execute on function private.is_platform_admin() to authenticated;
grant execute on function private.is_school_member(uuid) to authenticated;
grant execute on function private.has_school_role(uuid,public.school_role[]) to authenticated;
grant execute on function private.is_parent_of_student(uuid) to authenticated;
grant execute on function private.issue_license_code(integer) to authenticated;
grant execute on function private.redeem_license(text,text,text) to authenticated;

-- Trigger functions are invoked by PostgreSQL; they do not need to be exposed as RPCs.
