-- 0005: 회원 탈퇴 (본인 계정 삭제)
-- 0004까지 실행한 뒤 SQL Editor에서 실행합니다. 여러 번 실행해도 안전합니다.
--
-- 로그인한 사용자가 rpc('delete_my_account')를 호출하면 본인 계정만 지웁니다.
--  1) public.users 행 삭제 → 외래키 on delete cascade로 함께 삭제:
--     학생: student_profiles, applications(본인 지원), bookmarks
--     기업: company_profiles, company_verifications, job_posts
--           → 그 공고의 applications·bookmarks
--  2) auth.users 행 삭제 → 로그인 계정·세션 삭제 (같은 이메일로 다시 가입 가능)
-- 다른 사용자의 계정은 지울 수 없습니다(auth.uid()만 사용, 인자 없음).

create or replace function public.delete_my_account()
returns void
language plpgsql security definer set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
begin
  if v_uid is null then
    raise exception 'not authenticated' using errcode = '42501';
  end if;

  delete from public.users where id = v_uid::text;
  delete from auth.users where id = v_uid;
end;
$$;

revoke execute on function public.delete_my_account() from public, anon;
grant execute on function public.delete_my_account() to authenticated;
