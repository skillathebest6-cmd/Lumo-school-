-- LUMO SCHOOL — multi-tenant foundation
-- Apply in Supabase SQL Editor. This migration creates the secure data model only.
create extension if not exists pgcrypto;

create type public.school_role as enum ('school_admin','teacher','student','parent','accountant');
create type public.school_status as enum ('pending','active','suspended','expired');
create type public.license_status as enum ('available','assigned','revoked','expired');

create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null default '',
  preferred_language text not null default 'fr' check (preferred_language in ('fr','en','ar')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.schools (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  slug text not null unique,
  email text,
  phone text,
  address text,
  status public.school_status not null default 'pending',
  license_expires_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.school_memberships (
  id uuid primary key default gen_random_uuid(),
  school_id uuid not null references public.schools(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  role public.school_role not null,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  unique (school_id, user_id)
);

-- Only a hash is stored. Plain license codes must be shown once at creation time.
create table public.license_codes (
  id uuid primary key default gen_random_uuid(),
  code_hash text not null unique,
  duration_months integer not null check (duration_months in (3,6,9)),
  status public.license_status not null default 'available',
  school_id uuid references public.schools(id) on delete set null,
  created_by uuid references auth.users(id) on delete set null,
  assigned_at timestamptz,
  redeemed_at timestamptz,
  expires_at timestamptz,
  created_at timestamptz not null default now()
);

create index school_memberships_user_school_idx on public.school_memberships(user_id, school_id);
create index license_codes_status_idx on public.license_codes(status);

-- Platform super-admin is controlled only by trusted auth app_metadata, never user-editable profile data.
create or replace function public.is_platform_admin()
returns boolean language sql stable security definer
set search_path = '' as $$
  select coalesce((auth.jwt() -> 'app_metadata' ->> 'platform_role') = 'super_admin', false);
$$;

create or replace function public.is_school_member(target_school uuid)
returns boolean language sql stable security definer
set search_path = '' as $$
  select exists (
    select 1 from public.school_memberships m
    where m.school_id = target_school and m.user_id = (select auth.uid()) and m.is_active = true
  );
$$;

alter table public.profiles enable row level security;
alter table public.schools enable row level security;
alter table public.school_memberships enable row level security;
alter table public.license_codes enable row level security;

create policy "profiles_select_self_or_admin" on public.profiles
for select to authenticated using (id = (select auth.uid()) or public.is_platform_admin());
create policy "profiles_insert_self" on public.profiles
for insert to authenticated with check (id = (select auth.uid()));
create policy "profiles_update_self" on public.profiles
for update to authenticated using (id = (select auth.uid())) with check (id = (select auth.uid()));

create policy "schools_select_members_or_admin" on public.schools
for select to authenticated using (public.is_platform_admin() or public.is_school_member(id));
create policy "schools_insert_admin_only" on public.schools
for insert to authenticated with check (public.is_platform_admin());
create policy "schools_update_admin_only" on public.schools
for update to authenticated using (public.is_platform_admin()) with check (public.is_platform_admin());

create policy "memberships_select_same_school_or_admin" on public.school_memberships
for select to authenticated using (user_id = (select auth.uid()) or public.is_platform_admin() or public.is_school_member(school_id));
create policy "memberships_manage_admin_only" on public.school_memberships
for all to authenticated using (public.is_platform_admin()) with check (public.is_platform_admin());

create policy "licenses_admin_only" on public.license_codes
for all to authenticated using (public.is_platform_admin()) with check (public.is_platform_admin());

-- Default privileges: no anonymous access. Further school-owned tables must carry school_id
-- and enforce school membership in every RLS policy.
revoke all on public.profiles, public.schools, public.school_memberships, public.license_codes from anon;
grant select, insert, update on public.profiles to authenticated;
grant select, insert, update on public.schools to authenticated;
grant select, insert, update, delete on public.school_memberships to authenticated;
grant select, insert, update, delete on public.license_codes to authenticated;

