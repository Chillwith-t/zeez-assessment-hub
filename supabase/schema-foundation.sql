-- Zeez Assessment Hub: initial schema foundation
-- Run only in a BRAND-NEW Supabase project after reviewing.
create extension if not exists pgcrypto;

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null,
  username text unique,
  role text not null check (role in ('admin','student')),
  created_at timestamptz not null default now()
);

create table if not exists public.students (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid not null unique references public.profiles(id) on delete cascade,
  admission_number text unique,
  class_name text not null default 'Not assigned',
  created_at timestamptz not null default now()
);

create sequence if not exists public.student_admission_seq start 1;

create or replace function public.generate_student_admission_number()
returns trigger language plpgsql set search_path=public as $$
declare n text;
begin
  if new.admission_number is null or btrim(new.admission_number) = '' then
    n := nextval('public.student_admission_seq')::text;
    new.admission_number := case when length(n) < 3 then lpad(n, 3, '0') else n end;
  end if;
  return new;
end;
$$;

drop trigger if exists set_student_admission_number on public.students;
create trigger set_student_admission_number
before insert on public.students
for each row execute function public.generate_student_admission_number();

create table if not exists public.exams (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  description text,
  duration_minutes integer not null default 30 check (duration_minutes > 0),
  is_published boolean not null default false,
  created_by uuid references public.profiles(id),
  created_at timestamptz not null default now()
);

create table if not exists public.exam_questions (
  id uuid primary key default gen_random_uuid(),
  exam_id uuid not null references public.exams(id) on delete cascade,
  question_text text not null,
  option_a text not null,
  option_b text not null,
  option_c text not null,
  option_d text not null,
  correct_option text not null check (correct_option in ('A','B','C','D')),
  marks numeric not null default 1 check (marks > 0),
  position integer not null default 1
);

create table if not exists public.exam_attempts (
  id uuid primary key default gen_random_uuid(),
  exam_id uuid not null references public.exams(id),
  student_id uuid not null references public.profiles(id),
  started_at timestamptz not null default now(),
  submitted_at timestamptz,
  score numeric,
  status text not null default 'in_progress'
    check (status in ('in_progress','submitted','graded'))
);

create table if not exists public.exam_answers (
  id uuid primary key default gen_random_uuid(),
  attempt_id uuid not null references public.exam_attempts(id) on delete cascade,
  question_id uuid not null references public.exam_questions(id),
  selected_option text check (selected_option in ('A','B','C','D')),
  unique(attempt_id, question_id)
);

alter table public.profiles enable row level security;
alter table public.students enable row level security;
alter table public.exams enable row level security;
alter table public.exam_questions enable row level security;
alter table public.exam_attempts enable row level security;
alter table public.exam_answers enable row level security;

-- Deliberately no permissive public policies are added here.
-- Next setup phase must add tested policies and secure Edge Functions.
