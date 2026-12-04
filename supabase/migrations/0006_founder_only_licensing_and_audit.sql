-- LUMO SCHOOL phase 6: founder-only licensing and platform audit trail
-- The delegated platform administrator must never issue or revoke licenses.

create table if not exists public.platform_audit_logs (
  id uuid primary key default gen_random_uuid(),
  actor_user_id uuid references auth.users(id) on delete set null,
  action text not null,
  entity_type text not null,
  entity_id uuid,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);
create index if not exists platform_audit_logs_created_at_idx
  on public.platform_audit_logs(created_at desc);
create index if not exists platform_audit_logs_actor_idx
  on public.platform_audit_logs(actor_user_id, created_at desc);
alter table public.platform_audit_logs enable row level security;
revoke all on public.platform_audit_logs from anon, authenticated;
grant select on public.platform_audit_logs to authenticated;
create policy "founder_reads_platform_audit_logs"
on public.platform_audit_logs for select to authenticated
using (private.is_founder());

create or replace function private.issue_license_code(p_duration_months integer)
returns text
language plpgsql
security definer
set search_path = 'public, extensions, private'
as $$
declare
  v_code text;
  v_hash text;
  v_license_id uuid;
begin
  if not private.is_founder() then
    raise exception 'Founder authority required' using errcode = '42501';
  end if;
  if p_duration_months not in (3,6,9) then
    raise exception 'Invalid duration';
  end if;

  v_code := upper(encode(gen_random_bytes(10),'hex'));
  v_hash := encode(digest(v_code,'sha256'),'hex');

  insert into public.license_codes(code_hash,duration_months,status,created_by)
  values(v_hash,p_duration_months,'available',auth.uid())
  returning id into v_license_id;

  insert into public.platform_audit_logs(actor_user_id,action,entity_type,entity_id,metadata)
  values(auth.uid(),'license.generated','license',v_license_id,
    jsonb_build_object('duration_months',p_duration_months));

  return v_code;
end;
$$;

drop policy if exists "licenses_admin_only" on public.license_codes;
create policy "platform_admins_read_license_metadata"
on public.license_codes for select to authenticated
using (private.is_platform_admin());
create policy "founder_updates_license_metadata"
on public.license_codes for update to authenticated
using (private.is_founder())
with check (private.is_founder());
create policy "founder_deletes_license_metadata"
on public.license_codes for delete to authenticated
using (private.is_founder());

comment on table public.platform_audit_logs is
  'Founder-visible audit trail for sensitive platform administration actions.';
comment on function private.issue_license_code(integer) is
  'Generates a one-time plaintext license code; founder-only, delegated platform admins cannot call successfully.';
