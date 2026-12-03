-- LUMO SCHOOL — phase 2: role scope, license lifecycle and school data
-- Apply AFTER 0001_platform_foundation.sql.
-- Existing platform admin identity is trusted auth.app_metadata.platform_role=super_admin.

create table public.school_subscriptions (
  id uuid primary key default gen_random_uuid(),
  school_id uuid not null references public.schools(id) on delete cascade,
  license_id uuid not null unique references public.license_codes(id),
  starts_at timestamptz not null default now(),
  ends_at timestamptz not null,
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);
create index if not exists school_subscriptions_school_idx
  on public.school_subscriptions(school_id, ends_at desc);

create table public.students (
  id uuid primary key default gen_random_uuid(),
  school_id uuid not null references public.schools(id) on delete cascade,
  profile_id uuid references public.profiles(id) on delete set null,
  student_number text not null,
  first_name text not null,
  last_name text not null,
  date_of_birth date,
  class_label text,
  status text not null default 'active'
    check (status in ('active','transferred','graduated','suspended')),
  created_at timestamptz not null default now(),
  unique (school_id, student_number),
  unique (school_id, profile_id)
);
create index students_school_idx on public.students(school_id);

alter table public.students add constraint students_id_school_unique unique (id, school_id);

create table public.parent_student_links (
  id uuid primary key default gen_random_uuid(),
  school_id uuid not null references public.schools(id) on delete cascade,
  parent_user_id uuid not null references auth.users(id) on delete cascade,
  student_id uuid not null references public.students(id) on delete cascade,
  relationship text,
  created_at timestamptz not null default now(),
  unique(parent_user_id, student_id),
  constraint parent_link_student_school_fk
    foreign key (student_id, school_id) references public.students(id, school_id) on delete cascade
);

create table public.teacher_assignments (
  id uuid primary key default gen_random_uuid(),
  school_id uuid not null references public.schools(id) on delete cascade,
  teacher_user_id uuid not null references auth.users(id) on delete cascade,
  class_label text not null,
  subject_label text not null,
  created_at timestamptz not null default now(),
  unique(school_id, teacher_user_id, class_label, subject_label)
);

-- Profile records are created by the database, not by a client-supplied role or profile ID.
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer
set search_path = ''
as $$
begin
  insert into public.profiles(id, full_name)
  values (new.id, coalesce(new.raw_user_meta_data->>'full_name',''))
  on conflict (id) do nothing;
  return new;
end;
$$;
drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
after insert on auth.users
for each row execute procedure public.handle_new_user();

create or replace function public.has_school_role(
  p_school_id uuid,
  p_roles public.school_role[] default null
)
returns boolean language sql stable security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.school_memberships m
    join public.schools s on s.id = m.school_id
    where m.school_id = p_school_id
      and m.user_id = (select auth.uid())
      and m.is_active = true
      and s.status = 'active'
      and (p_roles is null or m.role = any(p_roles))
  );
$$;

create or replace function public.is_parent_of_student(p_student_id uuid)
returns boolean language sql stable security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.parent_student_links l
    where l.student_id = p_student_id and l.parent_user_id = (select auth.uid())
  );
$$;

-- Issue a unique code. Plaintext is returned once; only its SHA-256 hash is stored.
create or replace function public.issue_license_code(p_duration_months integer)
returns text language plpgsql security definer
set search_path = 'public, extensions'
as $$
declare v_code text; v_hash text;
begin
  if not public.is_platform_admin() then raise exception 'Not authorized'; end if;
  if p_duration_months not in (3,6,9) then raise exception 'Invalid duration'; end if;
  v_code := upper(encode(gen_random_bytes(10),'hex'));
  v_hash := encode(digest(v_code,'sha256'),'hex');
  insert into public.license_codes(code_hash,duration_months,status,created_by)
  values(v_hash,p_duration_months,'available',auth.uid());
  return v_code;
end;
$$;

-- Redeem exactly once; the authenticated account becomes this school's establishment administrator.
create or replace function public.redeem_license(
  p_code text, p_school_name text, p_slug text
)
returns uuid language plpgsql security definer
set search_path = 'public, extensions'
as $$
declare
  v_user uuid := auth.uid();
  v_school uuid;
  v_license public.license_codes%rowtype;
  v_hash text;
begin
  if v_user is null then raise exception 'Authentication required'; end if;
  if length(trim(coalesce(p_school_name,''))) < 2 then raise exception 'School name required'; end if;
  if p_slug !~ '^[a-z0-9]+(-[a-z0-9]+)*$' then raise exception 'Invalid school slug'; end if;
  v_hash := encode(digest(upper(trim(p_code)),'sha256'),'hex');
  select * into v_license
    from public.license_codes
    where code_hash = v_hash and status = 'available'
    for update;
  if not found then raise exception 'Invalid or already used license code'; end if;

  insert into public.schools(name,slug,status)
    values(trim(p_school_name),p_slug,'active')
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

alter table public.school_subscriptions enable row level security;
alter table public.students enable row level security;
alter table public.parent_student_links enable row level security;
alter table public.teacher_assignments enable row level security;

-- Establishment administrators can update their own school's profile, but cannot change its membership roster.
create policy "school_admin_update_own_school"
on public.schools for update to authenticated
using (public.has_school_role(id, array['school_admin']::public.school_role[]))
with check (public.has_school_role(id, array['school_admin']::public.school_role[]));

create policy "school_members_read_subscription"
on public.school_subscriptions for select to authenticated
using (public.is_platform_admin() or public.is_school_member(school_id));

create policy "role_scoped_student_read"
on public.students for select to authenticated
using (
  public.is_platform_admin()
  or public.has_school_role(school_id, array['school_admin','accountant']::public.school_role[])
  or profile_id = (select auth.uid())
  or public.is_parent_of_student(id)
  or (
    public.has_school_role(school_id, array['teacher']::public.school_role[])
    and exists (
      select 1 from public.teacher_assignments ta
      where ta.school_id = students.school_id
        and ta.teacher_user_id = (select auth.uid())
        and ta.class_label = students.class_label
    )
  )
);
create policy "school_admin_manage_students"
on public.students for all to authenticated
using (public.is_platform_admin() or public.has_school_role(school_id, array['school_admin']::public.school_role[]))
with check (public.is_platform_admin() or public.has_school_role(school_id, array['school_admin']::public.school_role[]));

create policy "parent_read_linked_students"
on public.parent_student_links for select to authenticated
using (parent_user_id = (select auth.uid()) or public.is_platform_admin()
  or public.has_school_role(school_id, array['school_admin']::public.school_role[]));
create policy "school_admin_manage_parent_links"
on public.parent_student_links for all to authenticated
using (public.is_platform_admin() or public.has_school_role(school_id, array['school_admin']::public.school_role[]))
with check (public.is_platform_admin() or public.has_school_role(school_id, array['school_admin']::public.school_role[]));

create policy "school_members_read_teacher_assignments"
on public.teacher_assignments for select to authenticated
using (public.is_platform_admin()
  or public.has_school_role(school_id, array['school_admin']::public.school_role[])
  or (public.has_school_role(school_id, array['teacher']::public.school_role[])
      and teacher_user_id = (select auth.uid())));
create policy "school_admin_manage_teacher_assignments"
on public.teacher_assignments for all to authenticated
using (public.is_platform_admin() or public.has_school_role(school_id, array['school_admin']::public.school_role[]))
with check (public.is_platform_admin() or public.has_school_role(school_id, array['school_admin']::public.school_role[]));

grant select on public.school_subscriptions to authenticated;
grant select, insert, update, delete on public.students,
  public.parent_student_links, public.teacher_assignments to authenticated;
grant execute on function public.issue_license_code(integer) to authenticated;
grant execute on function public.redeem_license(text,text,text) to authenticated;
grant execute on function public.has_school_role(uuid,public.school_role[]) to authenticated;
grant execute on function public.is_parent_of_student(uuid) to authenticated;
