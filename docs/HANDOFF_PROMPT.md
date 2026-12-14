# FOR:JOB 작업 인계 프롬프트

> 다른 컴퓨터에서 Claude Code(또는 다른 AI 코딩 도구)를 열고, 아래 "프롬프트" 블록 전체를 첫 메시지로 붙여넣으세요.
> 마지막 갱신: 2026-12-14 (main 커밋 335a4d9 기준)

## 새 컴퓨터 준비 (사람이 직접)

1. Node.js 20.19 이상, Git 설치
2. `git clone https://github.com/phsy0524-vv/FOR-JOB.git` → `cd FOR-JOB` → `npm install`
3. 프로젝트 폴더에 `.env.local` 파일을 만들고 두 줄을 넣습니다 (이 파일은 절대 커밋하지 않습니다).
   ```
   VITE_SUPABASE_URL=https://yuzsipqqarvnfhsavtqk.supabase.co
   VITE_SUPABASE_ANON_KEY=(Supabase 대시보드 → Project Settings → API Keys의 publishable 키)
   ```
   이 파일이 없으면 브라우저에만 저장되는 데모 모드로 실행됩니다.
4. `npm run dev` → http://localhost:5173

---

## 프롬프트

```
이 저장소는 "FOR:JOB"(Forest Job 일자리 매칭 플랫폼)이라는 대학 전공 기반 아르바이트 매칭 플랫폼이다.
산림 분야부터 시작했고, 창업아이디어 공모전 MVP로 출발해 지금은 Supabase 실서버 + Vercel 배포로 실제 회원가입·공고 등록이 동작한다.
아래 맥락을 읽고 이어서 작업해 줘.

## 0. 작업 방식 (반드시 지킬 것)
- 답변은 항상 한국어로 한다. 내가 영어 오류 메시지를 붙여넣어도, 짧은 답변이어도 한국어로 답한다. UI 문구도 한국어.
- 기능은 한 번에 하나씩 추가한다.
- 커밋·푸시는 내가 요청할 때만 한다. main에 push하면 Vercel이 바로 배포한다.
  커밋할 때는 그 기능에 해당하는 파일만 골라 올린다(보류 중인 작업이 섞이지 않게).
- git reset --hard, git clean, force push 같은 되돌릴 수 없는 명령은 쓰지 않는다.
- 비밀 값(service_role 키, 공공데이터 인증키, 메일 비밀번호 등)은 나에게 받지 않는다. 내가 Supabase Vault나 Vercel 환경 변수에 직접 넣는다.
  .env, .env.local은 커밋하지 않는다(.gitignore 처리됨). 브라우저에는 publishable(anon) 키만 둔다.
- 라이선스가 불분명한 외부 이미지·에셋은 쓰지 않는다(배경·로고는 직접 그린 SVG).
- 변경 후에는 npm test, npm run build, npx oxlint를 돌리고, 화면이 바뀌면 실제 브라우저로 확인한다(아래 6번).

## 1. 저장소·배포·DB
- GitHub: https://github.com/phsy0524-vv/FOR-JOB (main)
- 배포: https://for-job-kappa.vercel.app (Vercel Production/Preview 환경 변수에 VITE_SUPABASE_URL, VITE_SUPABASE_ANON_KEY 설정됨)
- Supabase 프로젝트 ref: yuzsipqqarvnfhsavtqk (Seoul). Authentication의 Confirm email 켜짐, 인증 메일 정상 발송 확인됨.
- DB 변경 방식: supabase/migrations/에 여러 번 실행해도 안전한(idempotent) SQL 파일을 만들고, 내가 Supabase SQL Editor에 붙여넣어 실행한다.
  SQL Editor에서는 임시 테이블(create temporary table)이 "relation does not exist"로 실패했으므로 inline VALUES를 쓴다.
  SQL을 실행해야 하는 기능은 "SQL 실행 → 그다음 코드 배포" 순서로 안내한다(반대로 하면 배포 사이트에서 기능이 깨질 수 있음).
- 실서버에 실행 완료: 0001_init → 0002_signup_verification → seed.sql → 0003_other_certifications → remove_sample_data.sql(샘플 삭제)
  → 0004_job_categories_v2 → 0005_delete_account. (0006은 보류, 실행 안 함)
- 실서버에는 샘플 데이터가 없고 실제 가입자만 있다. 홈의 모집 중 공고·참여 기업·등록 대학생 수는 실제 DB 값이다.

## 2. 기술 스택
React 19 + TypeScript(erasableSyntaxOnly, enum 금지) + Vite 8 + Tailwind CSS v4(@theme 토큰, src/index.css) + React Router 7
+ lucide-react + @supabase/supabase-js, Vitest, oxlint, tsx(시드 생성). 새 패키지는 꼭 필요할 때만 추가한다.

## 3. 구조
- 두 가지 모드: .env.local에 Supabase 값이 있으면 'supabase' 모드(실제 DB·로그인), 없으면 'local' 데모 모드(LocalStorage, 가상 데이터, 계정 전환).
  화면 문구는 mode에 따라 달라진다(데모 모드에서만 "가상 데이터·시연용" 안내).
- src/config/brand.ts: 서비스명·부제('Forest Job 일자리 매칭 플랫폼')·문구
- src/types/index.ts: 데이터 모델 (DB 표와 1:1)
- src/data/masterData.ts: 산업·직무 카테고리(산림 10개)·전공·기술·자격증·지역. 화면의 "N개 직무"는 데이터 개수로 자동 표시
- src/data/sampleData.ts: 데모 모드 가상 데이터(기업 10, 공고 22, 학생 12)
- src/lib/matching.ts: 규칙 기반 매칭 0~100점(전공30/기술30/지역15/일정15/자격증10, 요구하지 않는 항목은 빼고 환산).
  "조건 적합도이지 채용 확률이 아님"을 항상 표기
- src/lib/customEntry.ts: 기업이 공고에 직접 입력한 전공·기술·자격증. 기존 id 배열에 "custom:이름"으로 저장(DB 변경 없음).
  매칭: 직접 입력 전공·자격증은 이름 비교(공백·기호 무시, 학생 기타 자격증 포함)로 반영, 직접 입력 기술은 점수에서 제외
- src/lib/jobs.ts: 검색·필터·정렬, 급여 시급 환산, MIN_HOURLY_WAGE=10,320(2026년)
- src/lib/lookup.ts: nameById 등 (custom: 항목은 이름 그대로 표시)
- src/services/operations.ts: 비즈니스 규칙 순수 함수 (db, 요청) → 새 db. 새 기능도 여기 → AppContext.mutate 경로를 따르면 두 모드에서 함께 동작
- src/services/supabase.ts: 로딩(비로그인은 MEMBER_ONLY_TABLES 요청 안 함, 권한 없음 42501은 빈 목록), 인증 오류 한글화
- src/services/sync.ts: 변경 전/후 스냅샷 비교로 바뀐 행·컬럼만 저장
- src/store/AppContext.tsx: mode, ready, mutate, 로그인·가입·비밀번호 재설정, 회원 탈퇴(deleteAccount), 매칭 캐시
- src/pages/EmailAuthPages.tsx: 로그인(/login 유형 선택 → /login/student, /login/company), 회원가입(/signup 유형 선택 → 학생/기업 폼),
  인증 메일 안내, 인증 콜백, 비밀번호 찾기·재설정. 다른 유형으로 로그인해도 로그인은 되고 그 계정 화면으로 이동하며 안내(A안)
- src/pages/AuthPages.tsx: 데모 모드 계정 전환·데모 가입
- src/components/account/DeleteAccountSection.tsx: 학생 프로필·기업 정보 화면 하단 회원 탈퇴("탈퇴" 입력 확인)
- src/components/ui/index.tsx: 공통 컴포넌트. MultiSelect의 allowCustom = 직접 입력(Enter/추가 버튼, 한글 조합 중 Enter 무시)
- src/assets/logo.svg(채택한 로고를 SVG로 다시 그림, 짙은 초록 #023824·연두 #59a005), public/favicon.svg(가방+나무 아이콘)
- src/assets/hero-mountains.svg, cta-mountains.svg: 홈 두 초록 상자의 산 배경(직접 생성, 위아래 다른 구도) + index.css의 오버레이
- supabase/migrations/: 0001 스키마·RLS·가입 트리거, 0002 약관 동의·사업자번호·users 본인만 조회, 0003 기타 자격증,
  0004 직무 10개 개편, 0005 회원 탈퇴 RPC delete_my_account()
- supabase/seed.sql: 자동 생성(npm run seed:sql), 직접 수정 금지
- supabase/email-templates/: 한국어 인증·비밀번호 재설정 메일 템플릿
- src/test: 매칭·시나리오·동기화·검증·카테고리·탈퇴·직접 입력 테스트 (main 기준 54개)

## 4. 지켜야 할 결정 사항
- 권한은 화면이 아니라 RLS·DB 함수로 보장한다. 역할은 가입 트리거가 정하고 변경 불가. users 행은 본인만 조회.
- 앱 사용자 id = auth.users.id 문자열. public.users에서 cascade로 프로필·공고·지원·찜이 지워진다.
- 사업자등록번호는 현재 형식·검증번호(체크섬)만 확인한다(company_verifications.status = 'format_ok').
- 디자인: 산림 브랜드 토큰(Primary #1B4332, Secondary #2D6A4F, Accent #95B8A2, Background #F8F9F5 등, src/index.css). 카드는 흰색, 배경은 canvas.
  Pretendard는 CSS에 이름만 있고 로드하지 않음(Windows는 맑은 고딕으로 표시).

## 5. 보류 중인 작업: 사업자등록번호 국세청 상태조회 API
- 브랜치 hold/nts-business-check 에 있다(main에 합치지 않음). 사용자가 다시 진행하자고 하면 이어서 한다.
- 내용: 0006_nts_business_check.sql(Supabase http 확장으로 api.odcloud.kr/api/nts-businessman/v1/status 호출, 인증키는 Vault 'nts_service_key',
  check_business_number(번호) RPC는 결과 코드만 반환, 가입 트리거가 계속사업자(b_stt_cd '01')만 통과시켜 status='verified'),
  가입 화면의 [사업자 조회] 버튼과 제출 시 자동 조회(src/lib/businessCheck.ts). 조회 실패(키 미설정·장애)면 기업 가입을 막는다.
- 재개 순서: 공공데이터포털에서 "국세청_사업자등록정보 진위확인 및 상태조회 서비스" 활용신청 → 사용자가 SQL Editor에서
  select vault.create_secret('인증키(Decoding)', 'nts_service_key'); → 0006 실행 → select public.check_business_number('실제번호'); 가 'active'인지 확인
  → 그다음 main에 합쳐 배포. 실제 국세청 연결은 아직 검증하지 않았다(가짜 응답으로 27개 항목만 검증).

## 6. 검증 방법
- npm test, npm run build, npx oxlint (oxlint 경고 5개는 기존부터 있던 것)
- 브라우저 확인: 저장소 밖 임시 폴더에 npm i playwright-core 후 설치된 Chrome(executablePath)으로 자동 확인했다.
  데모 모드: VITE_SUPABASE_URL= VITE_SUPABASE_ANON_KEY= npx vite --port 5190
  실서버 흉내: VITE_SUPABASE_URL=https://fake.supabase.test VITE_SUPABASE_ANON_KEY=fake npx vite 후 page.route로 Supabase 응답을 가짜로 만든다.
  vite는 한 프로젝트에서 개발 서버를 하나만 띄울 수 있다. 띄운 서버는 끝나면 직접 종료한다.
- SQL 검증: 임시 폴더에 npm i @electric-sql/pglite 후 auth 스키마·auth.uid()·anon/authenticated 역할을 흉내 내서 마이그레이션을 실행해 확인했다
  (db.query는 여러 문장을 못 받으므로 db.exec 사용).

## 7. 과거에 겪은 함정
- 최신 Chrome에서 window.scrollTo가 Promise를 반환해 useEffect(() => window.scrollTo(...))가 흰 화면을 냈다. effect는 중괄호로 감싼다.
- Tailwind v4에서 inline-flex가 hidden을 덮어쓴다. 반응형 숨김은 max-sm:hidden 같은 변형 클래스로.
- React Router 7의 navigate는 트랜지션이라, 로그아웃 상태를 먼저 반영하면 RequireRole이 /login으로 보낸다.
  "이동 + 로그아웃"(회원 탈퇴)은 같은 startTransition 안에서 처리한다.
- 로그인 직후 데이터를 다시 불러오는 동안 화면이 다시 그려져 컴포넌트 상태가 사라진다. 로그인 유형(pendingLoginRole)은 컴포넌트 밖 변수로 보관한다.
- supabase.auth.onAuthStateChange 콜백 안에서 Supabase를 바로 호출하면 교착될 수 있어 setTimeout으로 미룬다.
- 같은 이메일 재가입 시 Supabase는 오류 대신 identities가 빈 사용자를 돌려준다.
- 한글 입력 중 Enter는 keydown이 두 번 온다. e.nativeEvent.isComposing(또는 keyCode 229)일 때는 무시한다.
- 가입 트리거에서 예외가 나면 Supabase는 원인 없이 "Database error saving new user"만 돌려준다.

## 8. 다음 할 일 후보
- 사업자 API 재개(5번), 관리자 페이지(기업 인증·공고 검수), 지원 시점 매칭 점수를 서버 함수로 이동, 서버 검색·페이지네이션,
  이용약관/개인정보 초안의 전문가 검토, 도메인 구매 후 메일 발송 서비스 전환(Resend/Brevo), 실서비스 전 법률 확인
  (직업안정법상 직업정보제공사업 신고/직업소개사업 등록 해당 여부, 개인정보보호법).

먼저 npm install, npm test, npm run build로 상태를 확인하고 결과를 한국어로 알려 준 뒤, 무엇부터 할지 나에게 물어봐 줘.
```
