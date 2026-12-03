-- LUMO SCHOOL: multi-tenant foundation
-- Apply in Supabase SQL Editor. Never expose service_role keys in the browser.
create extension if not exists pgcrypto;

create type public.platform_role as enum ('platform_admin');
create type public.school_role as enum ('director','teacher','student','parent','accountant');
create type public.school_status as enum ('pending','active','suspended','archived');
create type public.license_status as enum ('available','redeemed','revoked','expired');

create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null default '',
  preferred_language text not null default 'fr' check (preferred_language in ('fr','en','ar')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.platform_admins (
  user_id uuid primary key references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now()
);

create table public.schools (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  slug text not null unique,
  status public.school_status not null default 'pending',
  country text,
  timezone text not null default 'Africa/Conakry',
  preferred_language text not null default 'fr' check (preferred_language in ('fr','en','ar')),
  logo_url text,
  academic_year_label text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.school_memberships (
  id uuid primary key default gen_random_uuid(),
  school_id uuid not null references public.schools(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  role public.school_role not null,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  unique (school_id, user_id)
);
create index school_memberships_user_idx on public.school_memberships(user_id, school_id);

create table public.license_codes (
  id uuid primary key default gen_random_uuid(),
  code_hash text not null unique,
  duration_months integer not null check (duration_months in (3,6,9)),
  status public.license_status not null default 'available',
  created_by uuid not null references public.profiles(id),
  redeemed_by uuid references public.profiles(id),
  school_id uuid references public.schools(id),
  created_at timestamptz not null default now(),
  redeemed_at timestamptz,
  expires_at timestamptz,
  revoked_at timestamptz,
  check (
    (status = 'available' and school_id is null and redeemed_by is null and redeemed_at is null)
    or (status = 'redeemed' and school_id is not null and redeemed_by is not null and redeemed_at is not null)
    or (status in ('revoked','expired'))
  )
);
create index license_codes_status_idx on public.license_codes(status);

create table public.school_subscriptions (
  id uuid primary key default gen_random_uuid(),
  school_id uuid not null references public.schools(id) on delete cascade,
  license_id uuid not null unique references public.license_codes(id),
  starts_at timestamptz not null default now(),
  ends_at timestamptz not null,
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);
create index school_subscriptions_school_idx on public.school_subscriptions(school_id, ends_at desc);

create table public.students (
  id uuid primary key default gen_random_uuid(),
  school_id uuid not null references public.schools(id) on delete cascade,
  profile_id uuid references public.profiles(id) on delete set null,
  student_number text not null,
  first_name text not null,
  last_name text not null,
  date_of_birth date,
  class_label text,
  status text not null default 'active' check (status in ('active','transferred','graduated','suspended')),
  created_at timestamptz not null default now(),
  unique (school_id, student_number),
  unique (school_id, profile_id)
);
create index students_school_idx on public.students(school_id);

create table public.parent_student_links (
  id uuid primary key default gen_random_uuid(),
  school_id uuid not null references public.schools(id) on delete cascade,
  parent_user_id uuid not null references public.profiles(id) on delete cascade,
  student_id uuid not null references public.students(id) on delete cascade,
  relationship text,
  created_at timestamptz not null default now(),
  unique(parent_user_id, student_id)
);

create table public.teacher_assignments (
  id uuid primary key default gen_random_uuid(),
  school_id uuid not null references public.schools(id) on delete cascade,
  teacher_user_id uuid not null references public.profiles(id) on delete cascade,
  class_label text not null,
  subject_label text not null,
  created_at timestamptz not null default now(),
  unique(school_id, teacher_user_id, class_label, subject_label)
);

create or replace function public.is_platform_admin()
returns boolean language sql stable security definer
set search_path = public
as $$ select exists(select 1 from public.platform_admins where user_id = auth.uid()) $$;

create or replace function public.has_school_role(p_school_id uuid, p_roles public.school_role[] default null)
returns boolean language sql stable security definer
set search_path = public
as $$
  select exists (
    select 1 from public.school_memberships m
    join public.schools s on s.id = m.school_id
    where m.school_id = p_school_id
      and m.user_id = auth.uid()
      and m.is_active = true
      and s.status = 'active'
      and (p_roles is null or m.role = any(p_roles))
  )
$$;

create or replace function public.is_parent_of_student(p_student_id uuid)
returns boolean language sql stable security definer
set search_path = public
as $$
  select exists (
    select 1 from public.parent_student_links l
    where l.student_id = p_student_id and l.parent_user_id = auth.uid()
  )
$$;

-- Create a profile automatically when a person signs up.
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer
set search_path = public
as $$
begin
  insert into public.profiles(id, full_name)
  values (new.id, coalesce(new.raw_user_meta_data->>'full_name',''));
  return new;
end
$$;
drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
after insert on auth.users
for each row execute procedure public.handle_new_user();

-- Only platform administrators can issue license codes. Plaintext is returned once;
-- only its SHA-256 hash is stored in the database.
create or replace function public.issue_license_code(p_duration_months integer)
returns text language plpgsql security definer
set search_path = public, extensions
as $$
declare v_code text; v_hash text;
begin
  if not public.is_platform_admin() then raise exception 'Not authorized'; end if;
  if p_duration_months not in (3,6,9) then raise exception 'Invalid duration'; end if;
  v_code := upper(encode(gen_random_bytes(6),'hex'));
  v_hash := encode(digest(v_code,'sha256'),'hex');
  insert into public.license_codes(code_hash,duration_months,created_by)
  values(v_hash,p_duration_months,auth.uid());
  return v_code;
end
$$;

-- A newly registered school owner redeems a code once and becomes its director.
create or replace function public.redeem_license(p_code text, p_school_name text, p_slug text)
returns uuid language plpgsql security definer
set search_path = public, extensions
as $$
declare v_user uuid := auth.uid(); v_school uuid; v_license public.license_codes%rowtype;
begin
  if v_user is null then raise exception 'Authentication required'; end if;
  if length(trim(coalesce(p_school_name,''))) < 2 then raise exception 'School name required'; end if;
  if p_slug !~ '^[a-z0-9]+(-[a-z0-9]+)*$' then raise exception 'Invalid school slug'; end if;
  select * into v_license from public.license_codes
   where code_hash = encode(digest(upper(trim(p_code)),'sha256'),'hex')
     and status = 'available'
   for update;
  if not found then raise exception 'Invalid or already used license code'; end if;
  insert into public.schools(name,slug,status) values(trim(p_school_name),p_slug,'active')
  returning id into v_school;
  insert into public.school_memberships(school_id,user_id,role)
  values(v_school,v_user,'director');
  update public.license_codes set status='redeemed', school_id=v_school,
    redeemed_by=v_user, redeemed_at=now(),
    expires_at=now() + make_interval(months => v_license.duration_months)
  where id=v_license.id;
  insert into public.school_subscriptions(school_id,license_id,ends_at)
  values(v_school,v_license.id,now() + make_interval(months => v_license.duration_months));
  return v_school;
end
$$;

-- RLS: deny by default, then grant only role-scoped access.
alter table public.profiles enable row level security;
alter table public.platform_admins enable row level security;
alter table public.schools enable row level security;
alter table public.school_memberships enable row level security;
alter table public.license_codes enable row level security;
alter table public.school_subscriptions enable row level security;
alter table public.students enable row level security;
alter table public.parent_student_links enable row level security;
alter table public.teacher_assignments enable row level security;

create policy "profile self read" on public.profiles for select to authenticated using (id = auth.uid() or public.is_platform_admin());
create policy "profile self update" on public.profiles for update to authenticated using (id = auth.uid()) with check (id = auth.uid());
create policy "platform admin read admins" on public.platform_admins for select to authenticated using (user_id = auth.uid() or public.is_platform_admin());

create policy "school members read own school" on public.schools for select to authenticated
using (public.is_platform_admin() or public.has_school_role(id));
create policy "school director update own school" on public.schools for update to authenticated
using (public.is_platform_admin() or public.has_school_role(id, array['director']::public.school_role[]))
with check (public.is_platform_admin() or public.has_school_role(id, array['director']::public.school_role[]));

create policy "members see own memberships" on public.school_memberships for select to authenticated
using (user_id = auth.uid() or public.is_platform_admin() or public.has_school_role(school_id, array['director']::public.school_role[]));
create policy "platform admin manage memberships" on public.school_memberships for all to authenticated
using (public.is_platform_admin()) with check (public.is_platform_admin());

create policy "platform admin manage licenses" on public.license_codes for all to authenticated
using (public.is_platform_admin()) with check (public.is_platform_admin());
create policy "school members read subscription" on public.school_subscriptions for select to authenticated
using (public.is_platform_admin() or public.has_school_role(school_id));

create policy "school staff read students" on public.students for select to authenticated
using (public.is_platform_admin() or public.has_school_role(school_id, array['director','teacher','accountant']::public.school_role[])
  or (profile_id = auth.uid()) or public.is_parent_of_student(id));
create policy "school director and authorized staff manage students" on public.students for all to authenticated
using (public.is_platform_admin() or public.has_school_role(school_id, array['director']::public.school_role[]))
with check (public.is_platform_admin() or public.has_school_role(school_id, array['director']::public.school_role[]));

create policy "parents see own links" on public.parent_student_links for select to authenticated
using (parent_user_id = auth.uid() or public.is_platform_admin()
  or public.has_school_role(school_id, array['director']::public.school_role[]));
create policy "directors manage parent links" on public.parent_student_links for all to authenticated
using (public.is_platform_admin() or public.has_school_role(school_id, array['director']::public.school_role[]))
with check (public.is_platform_admin() or public.has_school_role(school_id, array['director']::public.school_role[]));

create policy "school members read teacher assignments" on public.teacher_assignments for select to authenticated
using (public.is_platform_admin() or public.has_school_role(school_id));
create policy "directors manage teacher assignments" on public.teacher_assignments for all to authenticated
using (public.is_platform_admin() or public.has_school_role(school_id, array['director']::public.school_role[]))
with check (public.is_platform_admin() or public.has_school_role(school_id, array['director']::public.school_role[]));

grant usage on schema public to authenticated;
grant select, update on public.profiles to authenticated;
grant select on public.platform_admins, public.schools, public.school_memberships, public.school_subscriptions,
  public.students, public.parent_student_links, public.teacher_assignments to authenticated;
grant insert, update, delete on public.schools, public.school_memberships, public.students,
  public.parent_student_links, public.teacher_assignments to authenticated;
revoke all on public.license_codes from anon, authenticated;
grant execute on function public.issue_license_code(integer) to authenticated;
grant execute on function public.redeem_license(text,text,text) to authenticated;
grant execute on function public.is_platform_admin() to authenticated;
grant execute on function public.has_school_role(uuid,public.school_role[]) to authenticated;

-- Bootstrap the first platform admin manually after the owner has signed up:
-- insert into public.platform_admins(user_id)
-- select id from public.profiles where id = 'AUTH_USER_UUID';
