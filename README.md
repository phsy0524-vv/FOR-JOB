# FOR:JOB · 전공 특화 아르바이트 매칭 플랫폼 (MVP)

> 전공을 경험으로, 경험을 커리어로.
> 창업아이디어 공모전 시연용 시제품입니다. **모든 기업·공고·인물·학교 정보는 가상 데이터**이며 실제 모집 공고가 아닙니다.

## 실행 방법

```bash
npm install
npm run dev        # http://localhost:5173
npm test           # 매칭 알고리즘·시나리오 단위 테스트 (Vitest)
npm run build      # 타입 체크 + 프로덕션 빌드 (dist/)
npm run preview    # 빌드 결과 미리보기
```

외부 API·DB·인증 서버 없이 브라우저 LocalStorage만으로 동작합니다.
시연 데이터를 처음 상태로 되돌리려면 푸터의 **시연 데이터 초기화**를 누르세요.

## 시연 순서 (최종 검증 시나리오)

1. `로그인` → **기업 계정** 탭 → `숲결포레스트랩` 선택
2. `공고 등록` → 관련 전공·필수 기술 입력 후 등록 → 전체 공고 목록에 즉시 노출
3. `회원가입` → 대학생 → 프로필에 전공·보유 기술·희망 지역·요일 등록
4. `맞춤 공고` → 매칭률과 추천 이유 확인 → 공고 상세에서 **지원하기**
5. 기업 계정으로 전환 → 대시보드 → 지원자 → **선발**
6. 대학생 계정으로 전환 → 마이페이지에서 **선발 완료** 확인 → 새로고침해도 유지

> 데모 계정 전환은 시연용 기능이며 실제 인증·권한 보안 기능이 아닙니다.

## 폴더 구조

```
src/
├─ config/brand.ts          서비스명·로고 문구 (이름 변경 시 여기와 index.html만 수정)
├─ types/index.ts           데이터 모델 (users, student_profiles, company_profiles, job_posts, …)
├─ data/
│  ├─ masterData.ts         산업·직무 카테고리·전공·기술·자격증·지역 (데이터로 관리)
│  └─ sampleData.ts         가상 기업 10 / 공고 22 / 학생 12 / 지원 16 / 관심 공고
├─ lib/
│  ├─ matching.ts           규칙 기반 매칭 알고리즘 (0~100점 + 추천 이유)
│  ├─ jobs.ts               검색·필터·정렬, 급여 시급 환산
│  └─ date.ts, lookup.ts    날짜·표시용 유틸
├─ services/
│  ├─ operations.ts         비즈니스 규칙 (등록·지원·선발·관심 공고, 권한·검증) — 순수 함수
│  └─ storage.ts            LocalStorage 영속 계층 (백엔드 연동 시 교체 지점)
├─ store/                   React Context (현재 계정, mutate, 토스트, 매칭 캐시)
├─ components/              공통 UI·레이아웃·공고 카드·매칭 패널
├─ pages/                   홈, 공고 목록/상세, 맞춤 공고, 기업 서비스, 계정, 학생, 기업 화면
└─ test/                    matching.test.ts, scenario.test.ts
```

## 매칭 기준

| 항목 | 배점 | 판정 |
| --- | --- | --- |
| 관련 전공 | 30 | 전공 일치 100%, 같은 계열 50% |
| 보유 기술 | 30 | 필수 기술 2배 가중 + 우대 기술 일치 비율 |
| 근무 지역 | 15 | 희망 지역 포함 여부 (원격 근무는 제외) |
| 근무 일정 | 15 | 근무 요일 × 근무 가능 기간 겹침 비율 |
| 자격증 | 10 | 우대 자격증 중 하나 이상 보유 |

공고가 요구하지 않는 항목은 평가에서 제외하고 나머지를 100점으로 환산합니다.
매칭률은 채용 성공 확률이 아닌 **조건 적합도 점수**입니다.

## 산업 확장

`masterData.ts`의 `industries`에 산업을 추가하고 `jobCategories`/`majors`/`skills`/`certifications`에
`industryId`를 연결하면 UI·필터·매칭이 그대로 동작합니다. 브랜드 색은 `src/index.css`의 `--color-brand-*` 토큰만 바꾸면 됩니다.

## Supabase 연동 (실제 DB·로그인)

환경 변수가 없으면 **LocalStorage 데모 모드**, 있으면 **Supabase 모드**(이메일 로그인, 데이터 공유)로 동작합니다.

1. [supabase.com](https://supabase.com)에서 새 프로젝트 생성 (Region: Northeast Asia (Seoul) 권장)
2. **SQL Editor**에서 `0001_init.sql` → `0002_signup_verification.sql` → `0003_other_certifications.sql` → `0004_job_categories_v2.sql` → `0005_delete_account.sql` → `0006_nts_business_check.sql` 순서로 실행 (모두 `supabase/migrations/`)
   - 시연용 샘플이 필요하면 `supabase/seed.sql`도 실행합니다. 실제 운영으로 넘어갈 때는 `supabase/remove_sample_data.sql`로 샘플만 지웁니다.
3. **Project Settings → API**의 Project URL과 anon(publishable) 키를 아래에 입력
   - 로컬: `.env.example`을 `.env.local`로 복사 후 값 입력 → `npm run dev`
   - Vercel: Settings → Environment Variables에 `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY` 추가 → Redeploy
   - service_role(secret) 키는 절대 넣지 마세요.

### 이메일 인증 설정 (무료: Gmail SMTP)
Supabase 기본 메일 서버는 **프로젝트 팀원 주소로만, 시간당 2통 정도만** 보내므로 실제 가입에는 쓸 수 없습니다.
도메인이 생기기 전까지는 **서비스 전용 Gmail 계정의 SMTP**(무료, 하루 약 500통)를 씁니다.

1. 서비스 전용 Gmail 계정 생성 → Google 계정 **2단계 인증** 켜기 → [앱 비밀번호](https://myaccount.google.com/apppasswords) 16자리 발급
2. Supabase **Authentication → Emails → SMTP Settings** → Enable custom SMTP
   - Sender email: 그 Gmail 주소 / Sender name: `FOR:JOB`
   - Host `smtp.gmail.com` / Port `465` / Username: Gmail 주소 / Password: 앱 비밀번호(공백 없이)
3. **Authentication → Rate Limits**: 이메일 발송 한도를 시간당 30 → 필요에 맞게(예: 100) 조정
4. **Authentication → Sign In / Providers → Email**: *Confirm email* 켜기, 최소 비밀번호 길이 8
5. **Authentication → URL Configuration**
   - Site URL: `https://for-job-kappa.vercel.app`
   - Redirect URLs: `http://localhost:5173/**`, `https://for-job-kappa.vercel.app/**`
6. **Authentication → Emails → Templates**에 `supabase/email-templates/`의 한국어 템플릿 붙여넣기
   (Confirm signup, Reset password. 제목은 각 파일 맨 위 주석 참고)

> 나중에 도메인(예: forjob.kr)을 사면 Resend(무료 하루 100통) 또는 Brevo(무료 하루 300통)로 바꾸고
> SPF·DKIM을 설정하세요. 스팸함으로 갈 확률이 크게 줄고, 보내는 주소도 `no-reply@도메인`이 됩니다.

### 가입·인증 흐름
- `/signup` → 대학생/기업 선택 → `/signup/student`, `/signup/company`
  - 기업: 기업명, 사업자등록번호(형식·검증번호 확인), 담당자 이름
  - 공통: 이메일, 비밀번호(8자 이상, 영문+숫자), 필수 약관·개인정보 동의, 선택 마케팅 수신
- `/signup/check-email`: 인증 메일 안내, 60초 간격 재발송
- 메일 링크 → `/auth/callback`: 인증 완료 후 프로필 작성 화면으로 이동 (만료 링크는 재발송 안내)
- `/forgot-password` → 메일 링크 → `/reset-password`: 비밀번호 재설정
- 사업자등록번호는 지금은 형식 확인(`format_ok`)까지만 하며, 국세청 진위 확인 API 연동은 다음 단계입니다.

### 구조
- `supabase/migrations/0001_init.sql`: 테이블, 제약조건, 가입 트리거, RLS 정책(권한은 서버에서 보장)
- `supabase/migrations/0002_signup_verification.sql`: 약관 동의 기록, 기업 사업자등록번호(`company_verifications`), users 본인만 조회
- `supabase/migrations/0003_other_certifications.sql`: 학생 '기타 자격증'(직접 입력), 공개 통계에서 샘플 제외
- `supabase/migrations/0004_job_categories_v2.sql`: 직무 카테고리 10개로 개편 (없어진 직무는 합쳐진 직무로 이동)
- `supabase/migrations/0005_delete_account.sql`: 회원 탈퇴 RPC `delete_my_account()` (본인 계정만, 관련 데이터는 외래키로 함께 삭제)
- `supabase/migrations/0006_nts_business_check.sql`: 사업자등록번호 국세청 상태조회. 기업 회원은 계속사업자만 가입(가입 트리거에서 강제)
  - 실행 전 공공데이터포털에서 "국세청_사업자등록정보 진위확인 및 상태조회 서비스"를 활용신청하고,
    SQL Editor에서 `select vault.create_secret('발급받은_인증키(Decoding)', 'nts_service_key');` 로 키를 저장합니다.
    키는 저장소·`.env`·채팅에 남기지 않습니다.
  - 국세청 조회가 실패하면(키 미설정·장애) 기업 가입은 막히고 다시 시도하라는 안내가 나옵니다. 학생 가입은 영향 없음.
- `supabase/remove_sample_data.sql`: 시연용 샘플(is_sample) 삭제. 실제 회원·공고와 기준 정보는 유지
- `supabase/email-templates/`: 한국어 인증·비밀번호 재설정 메일
- `supabase/seed.sql`: 샘플 데이터 (`npm run seed:sql`로 재생성, 날짜는 실행 시점 기준 상대값)
- `src/services/supabase.ts`: 로그인 사용자 권한으로 데이터 로딩, 변경분 저장
- `src/services/sync.ts`: 화면의 변경 전/후를 비교해 바뀐 행·컬럼만 서버로 전송

### 권한 요약 (RLS)
| 대상 | 비로그인 | 대학생 | 기업 |
| --- | --- | --- | --- |
| 공고·기업 정보 | 조회 | 조회 | 조회, 본인 공고 등록·수정·마감 |
| 학생 프로필 | ✘ | 본인만 조회·수정 | 내 공고에 지원한 학생만 조회 |
| 지원 내역 | ✘ | 본인 지원·조회, 검토 전 취소 | 내 공고 지원자 조회, 상태만 변경 |
| 관심 공고 | ✘ | 본인만 | ✘ |

회원 유형은 가입 시 정해지며 변경할 수 없고, 관리자(admin) 권한은 가입으로 얻을 수 없습니다.

### 알려진 한계 (베타)
- 데이터를 한 번에 최대 1000행까지 불러옵니다. 공고가 많아지면 서버 검색·페이지네이션이 필요합니다.
- 매칭 점수(지원 시점)는 브라우저에서 계산해 저장합니다. 정식 서비스에서는 서버 함수로 옮기는 것이 안전합니다.
- 회원 탈퇴, 관리자 페이지(기업 인증 승인), 사업자 진위 확인은 아직 없습니다.
- 이용약관·개인정보 안내(`/terms`, `/privacy`)는 베타 초안이며 정식 출시 전 전문가 검토가 필요합니다.
