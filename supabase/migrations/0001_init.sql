-- FOR:JOB 초기 스키마
-- Supabase SQL Editor에서 이 파일 → seed.sql 순서로 실행합니다.
--
-- 원칙
-- * 앱 사용자 id = auth.users.id(uuid)를 문자열로 저장. 샘플 계정('c1','s1' 등)은 로그인할 수 없는 가상 행입니다.
-- * 역할(role)은 가입 시 트리거가 한 번만 기록하며 사용자가 바꿀 수 없습니다. admin은 가입으로 얻을 수 없습니다.
-- * 학생 프로필은 본인 + 그 학생이 지원한 공고의 기업만 조회할 수 있습니다.
-- * 권한은 화면이 아니라 이 RLS 정책으로 보장합니다.

-- ───────────── 기준 정보 ─────────────

create table public.industries (
  id text primary key,
  name text not null,
  description text not null default '',
  active boolean not null default false,
  "order" int not null default 0
);

create table public.job_categories (
  id text primary key,
  industry_id text not null references public.industries(id),
  name text not null,
  description text not null default '',
  icon text not null default 'Briefcase',
  "order" int not null default 0
);

create table public.majors (
  id text primary key,
  name text not null,
  "group" text not null,
  industry_ids text[] not null default '{}'
);

create table public.skills (
  id text primary key,
  name text not null,
  "group" text not null,
  industry_ids text[] not null default '{}'
);

create table public.certifications (
  id text primary key,
  name text not null,
  issuer text not null default '',
  industry_ids text[] not null default '{}'
);

create table public.regions (
  id text primary key,
  name text not null,
  short_name text not null
);

-- ───────────── 사용자 ─────────────

create table public.users (
  id text primary key,
  role text not null check (role in ('student', 'company', 'admin')),
  display_name text not null check (char_length(display_name) between 1 and 40),
  email text not null default '',
  is_sample boolean not null default false,
  created_at timestamptz not null default now()
);

create table public.student_profiles (
  user_id text primary key references public.users(id) on delete cascade,
  name text not null default '' check (char_length(name) <= 20),
  university text not null default '' check (char_length(university) <= 40),
  major_ids text[] not null default '{}' check (cardinality(major_ids) <= 3),
  grade int not null default 1 check (grade between 1 and 5),
  certification_ids text[] not null default '{}',
  skill_ids text[] not null default '{}',
  preferred_region_ids text[] not null default '{}',
  available_days text[] not null default '{}',
  available_from date,
  available_until date,
  interest_category_ids text[] not null default '{}',
  intro text not null default '' check (char_length(intro) <= 1000),
  updated_at timestamptz not null default now(),
  check (available_from is null or available_until is null or available_from <= available_until)
);

create table public.company_profiles (
  user_id text primary key references public.users(id) on delete cascade,
  company_name text not null check (char_length(company_name) between 1 and 40),
  company_type text not null default '민간기업',
  industry_id text not null default 'forest' references public.industries(id),
  region_id text not null default '',
  address text not null default '' check (char_length(address) <= 60),
  manager_name text not null default '' check (char_length(manager_name) <= 20),
  intro text not null default '' check (char_length(intro) <= 1000),
  business_category_ids text[] not null default '{}',
  updated_at timestamptz not null default now()
);

-- ───────────── 채용 ─────────────

create table public.job_posts (
  id text primary key default gen_random_uuid()::text,
  company_id text not null references public.users(id) on delete cascade,
  industry_id text not null references public.industries(id),
  category_id text not null references public.job_categories(id),
  title text not null check (char_length(title) between 5 and 60),
  position text not null check (char_length(position) between 1 and 30),
  description text not null check (char_length(description) between 10 and 1500),
  qualifications text not null default '' check (char_length(qualifications) <= 500),
  region_id text not null references public.regions(id),
  location_detail text not null default '' check (char_length(location_detail) <= 60),
  work_type text not null check (work_type in ('현장 근무', '사무 근무', '원격 근무', '혼합 근무')),
  start_date date not null,
  end_date date not null,
  work_days text[] not null check (cardinality(work_days) between 1 and 7),
  work_start_time text not null check (work_start_time ~ '^\d{2}:\d{2}$'),
  work_end_time text not null check (work_end_time ~ '^\d{2}:\d{2}$'),
  pay_type text not null check (pay_type in ('hourly', 'daily', 'monthly', 'project')),
  pay_amount int not null check (pay_amount > 0),
  headcount int not null check (headcount between 1 and 100),
  deadline date not null,
  major_ids text[] not null default '{}',
  required_skill_ids text[] not null default '{}',
  preferred_skill_ids text[] not null default '{}',
  preferred_certification_ids text[] not null default '{}',
  safety_training boolean not null default false,
  safety_gear boolean not null default false,
  safety_notes text not null default '' check (char_length(safety_notes) <= 500),
  transport_support boolean not null default false,
  lodging_support boolean not null default false,
  status text not null default 'open' check (status in ('open', 'closed')),
  is_sample boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (start_date <= end_date),
  check (work_start_time < work_end_time),
  check (deadline <= end_date)
);
create index job_posts_company_idx on public.job_posts(company_id);

create table public.applications (
  id text primary key default gen_random_uuid()::text,
  job_id text not null references public.job_posts(id) on delete cascade,
  student_id text not null references public.users(id) on delete cascade,
  status text not null default 'applied' check (status in ('applied', 'reviewing', 'accepted', 'rejected')),
  message text not null default '' check (char_length(message) <= 500),
  match_score_at_apply int check (match_score_at_apply between 0 and 100),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (job_id, student_id)
);
create index applications_student_idx on public.applications(student_id);

create table public.bookmarks (
  id text primary key default gen_random_uuid()::text,
  student_id text not null references public.users(id) on delete cascade,
  job_id text not null references public.job_posts(id) on delete cascade,
  created_at timestamptz not null default now(),
  unique (student_id, job_id)
);

-- ───────────── 헬퍼 함수 ─────────────

create or replace function public.current_app_role()
returns text
language sql stable security definer set search_path = public
as $$
  select role from public.users where id = auth.uid()::text
$$;

create or replace function public.owns_job(p_job_id text)
returns boolean
language sql stable security definer set search_path = public
as $$
  select exists (select 1 from public.job_posts where id = p_job_id and company_id = auth.uid()::text)
$$;

-- 공개 통계 (학생 프로필 자체는 공개하지 않고 숫자만)
create or replace function public.get_public_stats()
returns json
language sql stable security definer set search_path = public
as $$
  select json_build_object('students', (select count(*) from public.student_profiles))
$$;

-- 가입 시 앱 사용자 행과 빈 프로필 생성. role은 student/company만 허용(그 외는 student).
create or replace function public.handle_new_user()
returns trigger
language plpgsql security definer set search_path = public
as $$
declare
  v_role text := coalesce(new.raw_user_meta_data ->> 'role', 'student');
  v_name text := left(coalesce(nullif(trim(new.raw_user_meta_data ->> 'display_name'), ''), split_part(new.email, '@', 1)), 40);
begin
  if v_role not in ('student', 'company') then
    v_role := 'student';
  end if;
  insert into public.users (id, role, display_name, email) values (new.id::text, v_role, v_name, coalesce(new.email, ''));
  if v_role = 'student' then
    insert into public.student_profiles (user_id, name) values (new.id::text, left(v_name, 20));
  else
    insert into public.company_profiles (user_id, company_name) values (new.id::text, v_name);
  end if;
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ───────────── 권한 (최소 권한 + RLS) ─────────────

alter table public.industries enable row level security;
alter table public.job_categories enable row level security;
alter table public.majors enable row level security;
alter table public.skills enable row level security;
alter table public.certifications enable row level security;
alter table public.regions enable row level security;
alter table public.users enable row level security;
alter table public.student_profiles enable row level security;
alter table public.company_profiles enable row level security;
alter table public.job_posts enable row level security;
alter table public.applications enable row level security;
alter table public.bookmarks enable row level security;

revoke all on all tables in schema public from anon, authenticated;

-- 기준 정보·공고·기업: 누구나 조회
grant select on public.industries, public.job_categories, public.majors, public.skills,
  public.certifications, public.regions, public.company_profiles, public.job_posts to anon, authenticated;
create policy "public read" on public.industries for select using (true);
create policy "public read" on public.job_categories for select using (true);
create policy "public read" on public.majors for select using (true);
create policy "public read" on public.skills for select using (true);
create policy "public read" on public.certifications for select using (true);
create policy "public read" on public.regions for select using (true);
create policy "public read" on public.company_profiles for select using (true);
create policy "public read" on public.job_posts for select using (true);

-- users: 본인 행 + 기업 행만 조회, 표시 이름만 수정
grant select on public.users to authenticated;
grant update (display_name) on public.users to authenticated;
create policy "read self or companies" on public.users for select to authenticated
  using (id = auth.uid()::text or role = 'company');
create policy "update self" on public.users for update to authenticated
  using (id = auth.uid()::text) with check (id = auth.uid()::text);

-- 학생 프로필: 본인 + 지원받은 기업만 조회, 본인만 수정
grant select on public.student_profiles to authenticated;
grant update (name, university, major_ids, grade, certification_ids, skill_ids, preferred_region_ids,
  available_days, available_from, available_until, interest_category_ids, intro, updated_at)
  on public.student_profiles to authenticated;
create policy "read self or applied companies" on public.student_profiles for select to authenticated
  using (
    user_id = auth.uid()::text
    or exists (
      select 1 from public.applications a
      join public.job_posts j on j.id = a.job_id
      where a.student_id = student_profiles.user_id and j.company_id = auth.uid()::text
    )
  );
create policy "update self" on public.student_profiles for update to authenticated
  using (user_id = auth.uid()::text) with check (user_id = auth.uid()::text);

-- 기업 프로필: 본인만 수정
grant update (company_name, company_type, industry_id, region_id, address, manager_name, intro,
  business_category_ids, updated_at) on public.company_profiles to authenticated;
create policy "update self" on public.company_profiles for update to authenticated
  using (user_id = auth.uid()::text) with check (user_id = auth.uid()::text);

-- 공고: 기업 계정이 본인 명의로만 등록·수정 (삭제는 마감으로 대체)
grant insert on public.job_posts to authenticated;
grant update (category_id, title, position, description, qualifications, region_id, location_detail,
  work_type, start_date, end_date, work_days, work_start_time, work_end_time, pay_type, pay_amount,
  headcount, deadline, major_ids, required_skill_ids, preferred_skill_ids, preferred_certification_ids,
  safety_training, safety_gear, safety_notes, transport_support, lodging_support, status, updated_at)
  on public.job_posts to authenticated;
create policy "company inserts own" on public.job_posts for insert to authenticated
  with check (company_id = auth.uid()::text and public.current_app_role() = 'company'
    and is_sample = false and status = 'open' and deadline >= current_date);
create policy "company updates own" on public.job_posts for update to authenticated
  using (company_id = auth.uid()::text) with check (company_id = auth.uid()::text);

-- 지원: 학생 본인 + 해당 공고 기업만 조회
grant select, insert, delete on public.applications to authenticated;
grant update (status, updated_at) on public.applications to authenticated;
create policy "read own or received" on public.applications for select to authenticated
  using (student_id = auth.uid()::text or public.owns_job(job_id));
create policy "student applies to open job" on public.applications for insert to authenticated
  with check (
    student_id = auth.uid()::text
    and public.current_app_role() = 'student'
    and status = 'applied'
    and exists (select 1 from public.job_posts j where j.id = job_id and j.status = 'open' and j.deadline >= current_date)
  );
create policy "company updates status" on public.applications for update to authenticated
  using (public.owns_job(job_id)) with check (public.owns_job(job_id));
create policy "student cancels before review" on public.applications for delete to authenticated
  using (student_id = auth.uid()::text and status = 'applied');

-- 관심 공고: 본인 것만
grant select, insert, delete on public.bookmarks to authenticated;
create policy "own bookmarks read" on public.bookmarks for select to authenticated using (student_id = auth.uid()::text);
create policy "own bookmarks insert" on public.bookmarks for insert to authenticated
  with check (student_id = auth.uid()::text and public.current_app_role() = 'student');
create policy "own bookmarks delete" on public.bookmarks for delete to authenticated using (student_id = auth.uid()::text);

-- 함수 실행 권한: 기본 PUBLIC 권한을 거두고 필요한 역할에만 부여
revoke execute on function public.current_app_role(), public.owns_job(text), public.get_public_stats(),
  public.handle_new_user() from public, anon, authenticated;
grant execute on function public.current_app_role(), public.owns_job(text) to authenticated;
grant execute on function public.get_public_stats() to anon, authenticated;
