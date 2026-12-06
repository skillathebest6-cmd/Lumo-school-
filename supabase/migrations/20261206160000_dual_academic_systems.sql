-- LUMO SCHOOL: configurable francophone and anglophone assessment systems.
-- Existing schools remain francophone by default; existing assessment rows are preserved as legacy.
alter table public.schools
  add column if not exists academic_system text not null default 'francophone'
  check (academic_system in ('francophone','anglophone'));

alter table public.student_assessments
  add column if not exists assessment_type text not null default 'legacy'
  check (assessment_type in ('legacy','monthly_evaluation','quarterly_composition','monthly_quiz','term_test','term_exam')),
  add column if not exists academic_period_id uuid references public.school_academic_periods(id) on delete set null;

create index if not exists student_assessments_school_type_date_idx
  on public.student_assessments(school_id, assessment_type, assessment_date desc);
create index if not exists student_assessments_academic_period_idx
  on public.student_assessments(academic_period_id);

-- Optional category weights are configurable per school and class.
-- No default percentages are imposed: a school must configure them explicitly before
-- a weighted category calculation is considered authoritative.
create table if not exists public.school_assessment_weights (
  id uuid primary key default gen_random_uuid(),
  school_id uuid not null references public.schools(id) on delete cascade,
  class_label text not null check (length(trim(class_label)) between 1 and 100),
  assessment_type text not null check (assessment_type in ('monthly_evaluation','quarterly_composition','monthly_quiz','term_test','term_exam')),
  weight_percent numeric(5,2) not null check (weight_percent >= 0 and weight_percent <= 100),
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (school_id, class_label, assessment_type)
);

create index if not exists school_assessment_weights_school_class_idx
  on public.school_assessment_weights(school_id, class_label);

alter table public.school_assessment_weights enable row level security;

drop policy if exists school_assessment_weights_read_members on public.school_assessment_weights;
create policy school_assessment_weights_read_members
on public.school_assessment_weights for select to authenticated
using (private.is_platform_admin() or private.is_school_member(school_id));

drop policy if exists school_assessment_weights_manage_admin on public.school_assessment_weights;
create policy school_assessment_weights_manage_admin
on public.school_assessment_weights for all to authenticated
using (
  private.is_platform_admin()
  or private.has_school_role(school_id, array['school_admin','director','deputy_director','general_secretary']::public.school_role[])
)
with check (
  private.is_platform_admin()
  or private.has_school_role(school_id, array['school_admin','director','deputy_director','general_secretary']::public.school_role[])
);

grant select, insert, update, delete on public.school_assessment_weights to authenticated;
