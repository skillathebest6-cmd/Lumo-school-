-- Create the expense ledger before applying its approval workflow.
create table if not exists public.school_expenses (
  id uuid primary key default gen_random_uuid(),
  school_id uuid not null references public.schools(id) on delete cascade,
  expense_date date not null default current_date,
  category text not null check (length(trim(category)) between 1 and 100),
  description text not null check (length(trim(description)) between 1 and 500),
  amount numeric(14,2) not null check (amount > 0),
  currency_code text not null default 'GNF' check (currency_code ~ '^[A-Z]{3}$'),
  payment_method text not null default 'cash' check (payment_method in ('cash','bank_transfer','mobile_money','card','other')),
  vendor text,
  reference text,
  created_by uuid not null references auth.users(id) on delete restrict,
  status text not null default 'pending' check (status in ('pending','approved','rejected','legacy_record')),
  attachment_path text,
  approved_by uuid references auth.users(id) on delete set null,
  approved_at timestamptz,
  approval_note text,
  created_at timestamptz not null default now()
);
create index if not exists school_expenses_school_date_idx
  on public.school_expenses(school_id, expense_date desc);
alter table public.school_expenses enable row level security;
grant select, insert, update on public.school_expenses to authenticated;

-- Expense approval workflow: accountant prepares, school administrator decides.
alter table public.school_expenses
  add column if not exists status text not null default 'pending',
  add column if not exists attachment_path text,
  add column if not exists approved_by uuid references auth.users(id) on delete set null,
  add column if not exists approved_at timestamptz,
  add column if not exists approval_note text;

alter table public.school_expenses
  drop constraint if exists school_expenses_status_check;
alter table public.school_expenses
  add constraint school_expenses_status_check
  check (status in ('pending','approved','rejected','legacy_record'));

-- Existing expenses predate the approval workflow and remain visible as historical records.
update public.school_expenses
set status = 'legacy_record'
where status = 'pending' and approved_by is null and approved_at is null
  and created_at < now();

create index if not exists school_expenses_school_status_date_idx
  on public.school_expenses (school_id, status, expense_date desc);

drop policy if exists "Finance team manages expenses" on public.school_expenses;
drop policy if exists "Finance team reads expenses" on public.school_expenses;
drop policy if exists "school_expenses_select_finance" on public.school_expenses;
drop policy if exists "school_expenses_insert_finance" on public.school_expenses;
drop policy if exists "school_expenses_update_accountant_pending" on public.school_expenses;
drop policy if exists "school_expenses_review_admin" on public.school_expenses;

create policy "school_expenses_select_finance"
on public.school_expenses for select to authenticated
using (private.has_school_role(school_id, array['school_admin','accountant']::public.school_role[]));

create policy "school_expenses_insert_finance"
on public.school_expenses for insert to authenticated
with check (
  private.has_school_role(school_id, array['school_admin','accountant']::public.school_role[])
  and created_by = (select auth.uid())
  and status = 'pending'
  and approved_by is null
  and approved_at is null
);

create policy "school_expenses_update_accountant_pending"
on public.school_expenses for update to authenticated
using (
  private.has_school_role(school_id, array['accountant']::public.school_role[])
  and created_by = (select auth.uid())
  and status = 'pending'
)
with check (
  private.has_school_role(school_id, array['accountant']::public.school_role[])
  and created_by = (select auth.uid())
  and status = 'pending'
  and approved_by is null
  and approved_at is null
);

create policy "school_expenses_review_admin"
on public.school_expenses for update to authenticated
using (
  private.has_school_role(school_id, array['school_admin']::public.school_role[])
  and status = 'pending'
  and created_by <> (select auth.uid())
)
with check (
  private.has_school_role(school_id, array['school_admin']::public.school_role[])
  and status in ('approved','rejected')
  and approved_by = (select auth.uid())
  and approved_at is not null
);

create or replace function private.guard_school_expense_review()
returns trigger
language plpgsql
security invoker
set search_path = public, private
as $$
begin
  if old.status <> 'pending' then
    raise exception 'Une dépense déjà traitée ne peut plus être modifiée.';
  end if;

  if new.status = 'pending' then
    if new.approved_by is not null or new.approved_at is not null then
      raise exception 'Une dépense en attente ne peut pas porter de décision.';
    end if;
    return new;
  end if;

  if new.status not in ('approved','rejected') then
    raise exception 'Décision de dépense invalide.';
  end if;
  if old.created_by = (select auth.uid()) then
    raise exception 'Vous ne pouvez pas approuver votre propre dépense.';
  end if;
  if not private.has_school_role(old.school_id, array['school_admin']::public.school_role[]) then
    raise exception 'Seul l’Administrateur de l’établissement peut décider.';
  end if;
  if new.approved_by is distinct from (select auth.uid()) or new.approved_at is null then
    raise exception 'La décision doit être signée par l’Administrateur connecté.';
  end if;
  if (to_jsonb(new) - array['status','approved_by','approved_at','approval_note'])
     is distinct from
     (to_jsonb(old) - array['status','approved_by','approved_at','approval_note']) then
    raise exception 'Les détails financiers ne peuvent pas être modifiés pendant la validation.';
  end if;
  return new;
end;
$$;

drop trigger if exists school_expenses_guard_review on public.school_expenses;
create trigger school_expenses_guard_review
before update on public.school_expenses
for each row execute function private.guard_school_expense_review();

grant select, insert, update on public.school_expenses to authenticated;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('school-expense-documents','school-expense-documents',false,10485760,array['application/pdf','image/jpeg','image/png'])
on conflict (id) do update
set public = false, file_size_limit = 10485760,
    allowed_mime_types = array['application/pdf','image/jpeg','image/png'];

drop policy if exists "school_expense_docs_read" on storage.objects;
drop policy if exists "school_expense_docs_insert" on storage.objects;

create policy "school_expense_docs_read"
on storage.objects for select to authenticated
using (
  bucket_id = 'school-expense-documents'
  and private.has_school_role((storage.foldername(name))[1]::uuid, array['school_admin','accountant']::public.school_role[])
);

create policy "school_expense_docs_insert"
on storage.objects for insert to authenticated
with check (
  bucket_id = 'school-expense-documents'
  and private.has_school_role((storage.foldername(name))[1]::uuid, array['school_admin','accountant']::public.school_role[])
);
