-- 0003: 학생 프로필 '기타 자격증'(직접 입력) + 공개 통계에서 시연용 샘플 제외
-- 0002 실행 후 SQL Editor에서 실행합니다. 여러 번 실행해도 안전합니다.

alter table public.student_profiles add column if not exists other_certifications text not null default '';
alter table public.student_profiles drop constraint if exists student_profiles_other_certifications_len;
alter table public.student_profiles add constraint student_profiles_other_certifications_len
  check (char_length(other_certifications) <= 100);

-- 본인 프로필 수정 권한(컬럼 단위)에 새 컬럼 추가. 행 범위는 기존 "update self" 정책이 제한합니다.
grant update (other_certifications) on public.student_profiles to authenticated;

-- 첫 화면 "등록 대학생" 수: 실제 가입 회원만 셉니다 (is_sample 샘플 제외)
create or replace function public.get_public_stats()
returns json
language sql stable security definer set search_path = public
as $$
  select json_build_object(
    'students', (
      select count(*) from public.student_profiles sp
      join public.users u on u.id = sp.user_id
      where not u.is_sample
    )
  );
$$;
revoke execute on function public.get_public_stats() from public;
grant execute on function public.get_public_stats() to anon, authenticated;
