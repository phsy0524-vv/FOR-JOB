# FOR:JOB 작업 인계 프롬프트

> 다른 컴퓨터에서 Claude Code(또는 다른 AI 코딩 도구)를 열고, 아래 "프롬프트" 블록 전체를 첫 메시지로 붙여넣으세요.
> 마지막 갱신: 2026-12-11 (커밋 a965170 기준)

---

## 프롬프트

```
이 저장소는 "FOR:JOB"(부제: 전공알바 · MAJOR JOB)이라는 전공 특화 대학생 아르바이트 매칭 플랫폼 MVP다.
창업아이디어 공모전 시연용으로 시작했고, 지금은 Supabase 실서버에 연결되어 실제 이메일 인증 회원가입까지 동작한다. 아래 맥락을 읽고 이어서 작업해 줘.
답변과 UI 문구는 한국어로 한다.

## 1. 저장소·배포
- GitHub: https://github.com/phsy0524-vv/FOR-JOB (main 브랜치, push하면 Vercel이 자동 배포)
- 배포: https://for-job-kappa.vercel.app (Vercel Production/Preview에 VITE_SUPABASE_URL·VITE_SUPABASE_ANON_KEY 설정됨 → Supabase 모드)
- Supabase: 0001·0002·seed 실행 완료, Confirm email 켬. 0003(기타 자격증)과 remove_sample_data.sql(샘플 삭제)은 사용자 실행 필요 여부를 확인할 것. 로컬은 .env.local(커밋 안 함)에 같은 두 값을 넣는다.
  비로그인 방문자에게 권한 없는 표는 요청하지 않으며(MEMBER_ONLY_TABLES), 권한 없음(42501)은 빈 목록으로 처리한다.
- 시작: git clone → npm install → npm run dev (http://localhost:5173)
- 검증 명령: npm test (Vitest 31개), npm run build (tsc + vite), npx oxlint
- 샘플 SQL 재생성: npm run seed:sql → supabase/seed.sql

## 2. 기술 스택
React 19 + TypeScript + Vite 8 + Tailwind CSS v4(@tailwindcss/vite) + React Router 7 + lucide-react,
@supabase/supabase-js, Vitest, tsx(시드 생성 스크립트용). Node 20.19 이상.

## 3. 구조 (UI / 비즈니스 규칙 / 저장 계층 분리)
- src/config/brand.ts: 서비스명·문구 (이름 변경은 여기 + index.html <title>)
- src/types/index.ts: 데이터 모델. users, student_profiles, company_profiles, job_posts, applications,
  bookmarks, industries, majors, skills, certifications, job_categories, regions 와 1:1 대응
- src/data/masterData.ts: 산업·직무 카테고리(산림 10개, 화면 문구의 직무 수는 데이터 개수로 자동 표시)·전공·기술·자격증·지역. 코드에 고정하지 않고 데이터로 관리
- src/data/sampleData.ts: 가상 데이터(기업 10, 공고 22, 학생 12, 지원 16). 날짜는 생성 시점 기준 상대값
- src/lib/matching.ts: 규칙 기반 매칭(0~100). 전공30/기술30/지역15/일정15/자격증10.
  공고가 요구하지 않는 항목은 제외 후 100점 환산. 같은 계열 전공 50%, 필수 기술 2배 가중,
  우대 자격증은 하나라도 있으면 만점, 원격 근무는 지역 평가 제외. "조건 적합도이지 채용 확률이 아님"을 항상 표기
- src/lib/jobs.ts: 검색·필터(8개 조건)·정렬(최신/급여/마감임박/매칭률), 급여 시급 환산, MIN_HOURLY_WAGE=10,320(2026년)
- src/services/operations.ts: 비즈니스 규칙 순수 함수 (db, 요청) → 새 db. 권한·검증 포함, DomainError로 실패
- src/services/storage.ts: LocalStorage 저장, 시드 생성
- src/services/supabase.ts: VITE_SUPABASE_URL/ANON_KEY가 있으면 Supabase 모드. RLS로 보이는 데이터 전체 로딩(최대 1000행)
- src/services/sync.ts: 변경 전/후 스냅샷을 비교해 바뀐 행·컬럼만 insert/update/delete (컬럼 단위 권한과 호환)
- src/store/AppContext.tsx: mode('local'|'supabase'), ready, mutate(낙관적 반영 → 저장, 서버 거부 시 reload), 로그인 함수, 매칭 캐시
- src/pages: 홈, 공고 목록/상세, 맞춤 공고, 기업 서비스, 데모 계정 전환(AuthPages), 이메일 로그인(EmailAuthPages),
  학생 마이페이지·프로필, 기업 대시보드·공고 등록/수정·지원자 관리·기업 정보
- supabase/migrations/0001_init.sql: 스키마, 제약조건, 가입 트리거(handle_new_user), RLS 정책, 헬퍼 함수
- supabase/migrations/0005_delete_account.sql: 회원 탈퇴 RPC delete_my_account() (auth.uid() 본인만, public.users 삭제 → 외래키 cascade, auth.users 삭제)
- src/components/account/DeleteAccountSection.tsx: 학생 프로필·기업 정보 화면 하단의 회원 탈퇴("탈퇴" 입력 확인)
- src/assets/hero-mountains.svg, cta-mountains.svg: 홈 배너·기업 안내 상자의 산 배경(직접 생성한 SVG, 외부 이미지 아님). index.css의 .bg-hero-mountains/.bg-cta-mountains
- supabase/seed.sql: 자동 생성 파일(직접 수정 금지)
- src/test: matching.test.ts, scenario.test.ts(최종 시나리오·권한), sync.test.ts

## 4. 지켜야 할 결정 사항
- 모든 샘플 기업·인물·학교·공고는 가상이며 화면에 "가상 데이터" 배지와 안내를 유지한다. 실제 기업명을 쓰지 않는다.
- 데모 모드의 계정 전환은 실제 보안이 아니라는 안내를 유지한다.
- Supabase 권한은 화면이 아니라 RLS로 보장한다:
  학생 프로필은 본인 + 그 학생이 지원한 공고의 기업만 조회, 지원 상태 변경은 공고 기업만(status, updated_at 컬럼만),
  학생은 'applied' 상태일 때만 지원 취소, 역할은 가입 트리거가 정하고 변경 불가, admin은 가입으로 얻을 수 없음.
- 앱 사용자 id = auth.users.id 문자열. 샘플 계정(c1, s1 등)은 로그인 불가한 데이터 행.
- 브라우저에는 anon/publishable 키만 둔다. service_role 키나 .env 파일은 절대 커밋하지 않는다(.gitignore 처리됨).
- 새 기능도 operations.ts(순수 함수) → AppContext.mutate 경로를 따르면 데모/Supabase 두 모드에서 함께 동작한다.
- 커밋·푸시는 사용자가 요청할 때만 한다. main에 push하면 바로 배포된다.

## 5. 지금까지 검증된 것
- 단위 테스트 31개, 타입 체크, 빌드 통과
- 실제 Chrome(playwright-core) 자동 시나리오 11단계 통과: 기업 전환 → 공고 등록 → 목록 노출 → 학생 가입·프로필 →
  추천 확인(매칭 100%) → 지원 → 기업 지원자 확인 → 선발 → 마이페이지 반영 → 새로고침 유지. 배포 주소에서도 통과
- 모바일 390px/360px에서 주요 10개 페이지 가로 넘침 없음
- PGlite(내장 PostgreSQL)에 Supabase 인증 환경을 흉내 내 0001_init.sql + seed.sql + RLS 33개 항목 검증 통과
- 0002_signup_verification.sql(동의 기록·사업자번호·users 본인만 조회) 22개 항목 검증 통과
- 0005_delete_account.sql 13개 항목 검증 통과(anon 실행 불가, 본인만 삭제, 기업 탈퇴 시 공고·지원 연쇄 삭제, 재가입 가능)
- 사업자등록번호는 형식·검증번호(체크섬)만 확인(status 'format_ok'). 국세청 진위확인 API는 아직 연동하지 않음
- 아직 실제 Supabase 프로젝트에서는 검증하지 않음

## 6. 과거에 겪은 함정
- 최신 Chrome에서 window.scrollTo가 Promise를 반환해 useEffect(() => window.scrollTo(...))가 흰 화면을 냈다. effect는 항상 중괄호로 감싼다.
- Tailwind v4에서 버튼 기본 클래스의 inline-flex가 hidden을 덮어쓴다. 반응형 숨김은 max-sm:hidden / max-lg:hidden 처럼 변형 클래스로 쓴다.
- React Router 7의 navigate는 트랜지션으로 처리돼, 로그아웃 상태를 먼저 반영하면 RequireRole이 /login으로 보낸다. 탈퇴처럼 "이동 + 로그아웃"은 같은 startTransition 안에서 처리한다.
- supabase.auth.onAuthStateChange 콜백 안에서 Supabase를 바로 호출하면 교착될 수 있어 setTimeout으로 미룬다.

## 7. 다음 할 일 (우선순위 순)
1. 사용자가 Supabase 프로젝트를 만든다(Region: Seoul) → SQL Editor에서 0001_init.sql, 0002_signup_verification.sql, seed.sql 순서로 실행 →
   README의 "이메일 인증 설정"대로 Gmail SMTP(앱 비밀번호)·Rate Limits·URL Configuration·한국어 템플릿을 설정 → Project URL과 anon 키를 받는다.
   (Supabase 기본 메일은 팀원 주소로만 시간당 약 2통이라 실제 가입 불가. 무료 프로젝트는 사용자 지정 SMTP가 있어야 템플릿 수정 가능)
2. 로컬 .env.local에 VITE_SUPABASE_URL, VITE_SUPABASE_ANON_KEY 입력 후 실제 메일로 가입(기업·학생 각 1개) → 인증 메일 → 공고 등록 → 지원 → 선발,
   비밀번호 재설정까지 브라우저로 검증한다. 문제는 고치고 테스트를 추가한다.
3. Vercel Settings > Environment Variables에 같은 두 값을 넣고 Redeploy → 배포 주소에서 재검증.
4. 이후 후보: 사업자등록번호 국세청 진위 확인(공공데이터포털 API, 서버 함수에서 호출), 지원 시점 매칭 점수를 서버 함수로 이동, 서버 검색·페이지네이션,
   관리자 페이지(기업 인증·공고 검수), 이용약관/개인정보 초안의 전문가 검토, 도메인 구매 후 Resend/Brevo로 메일 전환, 매칭 결과 백테스팅(실제 선발 데이터 확보 후).
5. 실서비스 전 확인 필요(법률): 직업안정법상 직업정보제공사업 신고 또는 직업소개사업 등록 해당 여부, 개인정보보호법 대응.

먼저 저장소를 clone해 npm install, npm test, npm run build로 상태를 확인한 뒤, 7번의 다음 할 일 중 어디서부터 할지 나에게 확인해 줘.
```
