-- LUMO SCHOOL: academic periods and archived official documents.
create table if not exists public.school_academic_periods (
  id uuid primary key default gen_random_uuid(),
  school_id uuid not null references public.schools(id) on delete cascade,
  name text not null check (length(trim(name)) between 1 and 120),
  period_type text not null check (period_type in ('academic_year','term','semester','trimester')),
  starts_on date not null,
  ends_on date not null,
  is_current boolean not null default false,
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  check (ends_on >= starts_on)
);
create index if not exists school_academic_periods_school_dates_idx
  on public.school_academic_periods(school_id, period_type, starts_on desc);
create unique index if not exists school_academic_periods_one_current_idx
  on public.school_academic_periods(school_id, period_type) where is_current;
alter table public.school_academic_periods enable row level security;
drop policy if exists "school_academic_periods_read_members" on public.school_academic_periods;
create policy "school_academic_periods_read_members"
on public.school_academic_periods for select to authenticated
using (private.is_platform_admin() or private.is_school_member(school_id));
drop policy if exists "school_academic_periods_manage_admin" on public.school_academic_periods;
create policy "school_academic_periods_manage_admin"
on public.school_academic_periods for all to authenticated
using (private.is_platform_admin() or private.has_school_role(school_id, array['school_admin']::public.school_role[]))
with check (private.is_platform_admin() or private.has_school_role(school_id, array['school_admin']::public.school_role[]));
grant select, insert, update, delete on public.school_academic_periods to authenticated;

create table public.school_academic_documents (
  id uuid primary key default gen_random_uuid(),
  school_id uuid not null references public.schools(id) on delete cascade,
  student_id uuid not null,
  unit_id uuid,
  academic_period_id uuid references public.school_academic_periods(id) on delete set null,
  document_type text not null check (document_type in ('report_card','success_certificate')),
  serial_number text not null unique,
  verification_token uuid not null default gen_random_uuid() unique,
  status text not null default 'published' check (status in ('draft','published','revoked')),
  average numeric(5,2) not null check (average >= 0 and average <= 20),
  payload jsonb not null default '{}'::jsonb,
  issued_by uuid references auth.users(id) on delete set null,
  issued_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  constraint school_academic_documents_student_school_fk
    foreign key (student_id, school_id) references public.students(id, school_id) on delete cascade,
  constraint school_academic_documents_unit_school_fk
    foreign key (unit_id, school_id) references public.school_units(id, school_id) on delete cascade
);
create index if not exists school_academic_documents_school_period_idx
  on public.school_academic_documents(school_id, academic_period_id, issued_at desc);
create index if not exists school_academic_documents_student_idx
  on public.school_academic_documents(student_id, issued_at desc);
alter table public.school_academic_documents enable row level security;
create policy "school_academic_documents_read_authorized"
on public.school_academic_documents for select to authenticated
using (
  private.is_platform_admin()
  or (private.has_school_role(school_id, array['school_admin']::public.school_role[]) or exists (
    select 1 from public.school_unit_memberships um
    where um.school_id = school_academic_documents.school_id
      and um.unit_id = school_academic_documents.unit_id
      and um.user_id = (select auth.uid()) and um.is_active = true
      and um.role = any(array['director_primary','dg_college','proviseur_lycee','director_technical','rector_higher','deputy_director','general_secretary']::public.school_unit_role[])
  ))
  or exists (select 1 from public.students s where s.id = student_id and s.profile_id = (select auth.uid()))
  or private.is_parent_of_student(student_id)
);
create policy "school_academic_documents_manage_admin"
on public.school_academic_documents for all to authenticated
using (
  private.is_platform_admin()
  or (private.has_school_role(school_id, array['school_admin']::public.school_role[]) or exists (
    select 1 from public.school_unit_memberships um
    where um.school_id = school_academic_documents.school_id
      and um.unit_id = school_academic_documents.unit_id
      and um.user_id = (select auth.uid()) and um.is_active = true
      and um.role = any(array['director_primary','dg_college','proviseur_lycee','director_technical','rector_higher','deputy_director','general_secretary']::public.school_unit_role[])
  ))
)
with check (
  private.is_platform_admin()
  or (private.has_school_role(school_id, array['school_admin']::public.school_role[]) or exists (
    select 1 from public.school_unit_memberships um
    where um.school_id = school_academic_documents.school_id
      and um.unit_id = school_academic_documents.unit_id
      and um.user_id = (select auth.uid()) and um.is_active = true
      and um.role = any(array['director_primary','dg_college','proviseur_lycee','director_technical','rector_higher','deputy_director','general_secretary']::public.school_unit_role[])
  ))
);
grant select, insert, update, delete on public.school_academic_documents to authenticated;
create or replace function public.verify_school_academic_document(p_token uuid)
returns table (valid boolean, school_name text, student_name text, document_type text, serial_number text, average numeric, period_name text, issued_at timestamptz)
language sql stable security definer set search_path = ''
as $$
  select true, sc.name, st.first_name || ' ' || st.last_name, d.document_type,
    d.serial_number, d.average, ap.name, d.issued_at
  from public.school_academic_documents d
  join public.schools sc on sc.id = d.school_id
  join public.students st on st.id = d.student_id and st.school_id = d.school_id
  left join public.school_academic_periods ap on ap.id = d.academic_period_id
  where d.verification_token = p_token and d.status = 'published'
  limit 1;
$$;
revoke all on function public.verify_school_academic_document(uuid) from public;
grant execute on function public.verify_school_academic_document(uuid) to anon, authenticated;
