-- LUMO SCHOOL — phase 3: founder authority and hierarchical school management
-- Apply AFTER 0001 and 0002. This adds organizational units without weakening tenant RLS.

create type public.school_unit_level as enum (
  'primary', 'college', 'lycee', 'technical', 'higher'
);

create type public.school_unit_role as enum (
  'director_primary',
  'dg_college',
  'proviseur_lycee',
  'director_technical',
  'rector_higher',
  'deputy_director',
  'general_secretary',
  'unit_teacher',
  'unit_accountant'
);

create table public.school_units (
  id uuid primary key default gen_random_uuid(),
  school_id uuid not null references public.schools(id) on delete cascade,
  level public.school_unit_level not null,
  name text not null,
  manager_title text not null,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  unique (school_id, level, name),
  unique (id, school_id)
);
create index school_units_school_idx on public.school_units(school_id, level);

create table public.school_unit_memberships (
  id uuid primary key default gen_random_uuid(),
  school_id uuid not null,
  unit_id uuid not null,
  user_id uuid not null references auth.users(id) on delete cascade,
  role public.school_unit_role not null,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  constraint unit_membership_unit_school_fk
    foreign key (unit_id, school_id)
    references public.school_units(id, school_id) on delete cascade,
  unique (unit_id, user_id)
);
create index school_unit_memberships_user_idx
  on public.school_unit_memberships(user_id, school_id, unit_id);

alter table public.school_units enable row level security;
alter table public.school_unit_memberships enable row level security;

-- The platform founder remains the only global authority (app_metadata platform_role).
create policy "school_units_read_scoped"
on public.school_units for select to authenticated
using (
  public.is_platform_admin()
  or public.is_school_member(school_id)
);

create policy "school_units_manage_school_admins"
on public.school_units for all to authenticated
using (
  public.is_platform_admin()
  or public.has_school_role(school_id, array['school_admin']::public.school_role[])
)
with check (
  public.is_platform_admin()
  or public.has_school_role(school_id, array['school_admin']::public.school_role[])
);

create policy "unit_memberships_read_scoped"
on public.school_unit_memberships for select to authenticated
using (
  public.is_platform_admin()
  or user_id = (select auth.uid())
  or public.is_school_member(school_id)
);

create policy "unit_memberships_manage_school_admins"
on public.school_unit_memberships for all to authenticated
using (
  public.is_platform_admin()
  or public.has_school_role(school_id, array['school_admin']::public.school_role[])
)
with check (
  public.is_platform_admin()
  or public.has_school_role(school_id, array['school_admin']::public.school_role[])
);

grant select, insert, update, delete on public.school_units,
  public.school_unit_memberships to authenticated;

comment on table public.school_units is
  'Separate management units inside a school: primary, college, lycee, technical or higher education.';
comment on table public.school_unit_memberships is
  'Unit-scoped roles. The platform founder retains global authority through trusted auth app_metadata.';
