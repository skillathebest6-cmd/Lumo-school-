-- Tighten teacher access: a teacher can only read students in assigned classes.
drop policy if exists "school staff read students" on public.students;
create policy "role scoped student read" on public.students for select to authenticated
using (
  public.is_platform_admin()
  or public.has_school_role(school_id, array['director','accountant']::public.school_role[])
  or profile_id = auth.uid()
  or public.is_parent_of_student(id)
  or (
    public.has_school_role(school_id, array['teacher']::public.school_role[])
    and exists (
      select 1 from public.teacher_assignments ta
      where ta.school_id = students.school_id
        and ta.teacher_user_id = auth.uid()
        and ta.class_label = students.class_label
    )
  )
);
