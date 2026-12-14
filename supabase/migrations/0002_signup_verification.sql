-- 0002: 회원가입 고도화 (약관 동의 기록, 기업 사업자등록번호, users 조회 범위 축소)
-- 0001_init.sql 실행 후 SQL Editor에서 실행합니다. 여러 번 실행해도 안전합니다.

-- ───────────── 약관 동의 기록 ─────────────
alter table public.users add column if not exists terms_agreed_at timestamptz;
alter table public.users add column if not exists privacy_agreed_at timestamptz;
alter table public.users add column if not exists marketing_opt_in boolean not null default false;

-- users는 이제 본인 행만 조회 (기업 이메일·동의 기록 노출 방지. 기업 표시 정보는 company_profiles 사용)
drop policy if exists "read self or companies" on public.users;
drop policy if exists "read self" on public.users;
create policy "read self" on public.users for select to authenticated using (id = auth.uid()::text);

-- ───────────── 기업 인증 정보 (본인만 조회, 상태는 관리자/서버만 변경) ─────────────
create table if not exists public.company_verifications (
  user_id text primary key references public.users(id) on delete cascade,
  business_number text check (business_number is null or business_number ~ '^\d{10}$'),
  -- format_ok: 형식·검증번호 통과 / verified: 국세청 진위확인 완료(향후) / rejected: 확인 실패
  status text not null default 'unverified' check (status in ('unverified', 'format_ok', 'verified', 'rejected')),
  updated_at timestamptz not null default now()
);
alter table public.company_verifications enable row level security;
revoke all on public.company_verifications from anon, authenticated;
grant select on public.company_verifications to authenticated;
drop policy if exists "read self" on public.company_verifications;
create policy "read self" on public.company_verifications for select to authenticated using (user_id = auth.uid()::text);

-- 사업자등록번호 검증번호(체크섬) 확인 (src/lib/validation.ts와 같은 규칙)
create or replace function public.is_valid_business_number(p text)
returns boolean
language plpgsql immutable
as $$
declare
  w int[] := array[1, 3, 7, 1, 3, 7, 1, 3, 5];
  s int := 0;
  i int;
begin
  if p is null or p !~ '^\d{10}$' then
    return false;
  end if;
  for i in 1..9 loop
    s := s + substr(p, i, 1)::int * w[i];
  end loop;
  s := s + (substr(p, 9, 1)::int * 5) / 10;
  return (10 - s % 10) % 10 = substr(p, 10, 1)::int;
end;
$$;

-- ───────────── 가입 트리거 교체 ─────────────
-- 메타데이터: role, display_name, manager_name, business_number, terms, privacy, marketing
create or replace function public.handle_new_user()
returns trigger
language plpgsql security definer set search_path = public
as $$
declare
  meta jsonb := coalesce(new.raw_user_meta_data, '{}'::jsonb);
  v_role text := coalesce(meta ->> 'role', 'student');
  v_name text := left(coalesce(nullif(trim(meta ->> 'display_name'), ''), split_part(new.email, '@', 1)), 40);
  v_bn text := nullif(regexp_replace(coalesce(meta ->> 'business_number', ''), '\D', '', 'g'), '');
begin
  if v_role not in ('student', 'company') then
    v_role := 'student';
  end if;

  insert into public.users (id, role, display_name, email, terms_agreed_at, privacy_agreed_at, marketing_opt_in)
  values (
    new.id::text, v_role, v_name, coalesce(new.email, ''),
    case when (meta ->> 'terms') = 'true' then now() end,
    case when (meta ->> 'privacy') = 'true' then now() end,
    coalesce((meta ->> 'marketing') = 'true', false)
  );

  if v_role = 'student' then
    insert into public.student_profiles (user_id, name) values (new.id::text, left(v_name, 20));
  else
    insert into public.company_profiles (user_id, company_name, manager_name)
    values (new.id::text, v_name, left(coalesce(trim(meta ->> 'manager_name'), ''), 20));
    insert into public.company_verifications (user_id, business_number, status)
    values (
      new.id::text,
      case when v_bn ~ '^\d{10}$' then v_bn end,
      case when public.is_valid_business_number(v_bn) then 'format_ok' else 'unverified' end
    );
  end if;
  return new;
end;
$$;

revoke execute on function public.handle_new_user() from public, anon, authenticated;
