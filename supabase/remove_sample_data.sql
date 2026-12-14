-- 시연용 가상 데이터(seed.sql) 삭제. 실제 기업·학생을 받기 시작할 때 SQL Editor에서 한 번 실행합니다.
-- 삭제 대상: is_sample = true 인 기업·학생 계정(c1~c10, s1~s12)과 그 공고·지원·관심 공고, is_sample 공고.
-- 실제 가입 회원과 그들이 만든 공고는 지우지 않습니다. 단, 실제 회원이 샘플 공고에 지원한 기록은 함께 삭제됩니다.
-- 직무 카테고리·전공·기술·자격증·지역 같은 기준 정보는 그대로 둡니다.
begin;
delete from public.job_posts where is_sample;
delete from public.users where is_sample;   -- 프로필·공고·지원·관심 공고는 on delete cascade로 함께 삭제
commit;

-- 확인: 모두 실제 데이터만 남아야 합니다
select
  (select count(*) from public.job_posts where is_sample) as 남은_샘플공고,
  (select count(*) from public.users where is_sample) as 남은_샘플회원,
  (select count(*) from public.job_posts) as 전체공고,
  (select count(*) from public.company_profiles) as 기업,
  (select count(*) from public.student_profiles) as 학생;
