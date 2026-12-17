-- Run in the Supabase SQL editor before deploying the updated frontend.
-- Access codes are looked up only through this authenticated RPC so students
-- cannot enumerate the exams table from the browser.
alter table public.exams
  add column if not exists access_code text,
  add column if not exists subject text not null default 'General',
  add column if not exists instructions text,
  add column if not exists status text not null default 'draft';

do $$
begin
  if exists (
    select 1 from information_schema.columns
    where table_schema = 'public' and table_name = 'exams' and column_name = 'is_published'
  ) then
    execute 'update public.exams set status = case when is_published then ''published'' else ''draft'' end where status = ''draft''';
  end if;
end;
$$;

create unique index if not exists exams_access_code_unique
  on public.exams (upper(access_code))
  where access_code is not null;

-- Give existing examinations codes too, including drafts that can be published later.
update public.exams
set access_code = upper(substr(encode(gen_random_bytes(4), 'hex'), 1, 8))
where access_code is null;

create or replace function public.student_exam_by_access_code(code_input text)
returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  found_exam public.exams%rowtype;
begin
  if auth.uid() is null then
    raise exception 'Sign in as a student to use an examination code.' using errcode = '28000';
  end if;

  if not exists (
    select 1 from public.profiles p
    where p.id = auth.uid() and p.role = 'student'
  ) then
    raise exception 'Only student accounts can use an examination code.' using errcode = '42501';
  end if;

  select * into found_exam
  from public.exams e
  where upper(e.access_code) = upper(btrim(code_input))
    and e.status = 'published'
  limit 1;

  if not found then
    raise exception 'That code is invalid, or its examination is not available.' using errcode = 'P0002';
  end if;

  return jsonb_build_object(
    'id', found_exam.id,
    'title', found_exam.title,
    'subject', found_exam.subject,
    'duration_minutes', found_exam.duration_minutes,
    'instructions', found_exam.instructions
  );
end;
$$;

revoke all on function public.student_exam_by_access_code(text) from public;
grant execute on function public.student_exam_by_access_code(text) to authenticated;
