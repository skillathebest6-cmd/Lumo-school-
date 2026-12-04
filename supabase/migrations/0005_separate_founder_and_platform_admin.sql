-- LUMO SCHOOL — phase 5: separate founder authority from delegated platform administration
-- Founder is the ultimate owner; platform_admin is an operational, delegated role.
-- Legacy super_admin is treated as founder for backward compatibility.

create or replace function private.is_founder()
returns boolean
language sql stable security definer
set search_path = ''
as $$
  select coalesce(
    (auth.jwt() -> 'app_metadata' ->> 'platform_role') in ('founder', 'super_admin'),
    false
  );
$$;

create or replace function private.is_platform_admin()
returns boolean
language sql stable security definer
set search_path = ''
as $$
  select coalesce(
    (auth.jwt() -> 'app_metadata' ->> 'platform_role') in ('founder', 'super_admin', 'platform_admin'),
    false
  );
$$;

-- This helper is reserved for future founder-only administrative operations.
create or replace function private.can_manage_platform_roles()
returns boolean
language sql stable security definer
set search_path = ''
as $$
  select private.is_founder();
$$;

revoke execute on function private.is_founder() from public, anon;
revoke execute on function private.is_platform_admin() from public, anon;
revoke execute on function private.can_manage_platform_roles() from public, anon;
grant execute on function private.is_founder() to authenticated;
grant execute on function private.is_platform_admin() to authenticated;
grant execute on function private.can_manage_platform_roles() to authenticated;

comment on function private.is_founder() is
  'True only for the trusted founder role (legacy super_admin remains founder).';
comment on function private.is_platform_admin() is
  'True for founder and delegated platform_admin roles; never grants founder-only authority.';
comment on function private.can_manage_platform_roles() is
  'Founder-only authorization gate for platform role administration.';
