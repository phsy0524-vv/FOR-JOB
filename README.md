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

## 백엔드(Supabase 등) 연동 시

- `services/storage.ts`의 load/save를 API 호출로 교체
- `services/operations.ts`의 권한·검증 규칙을 서버(RLS/RPC)에서 동일하게 재검증
- `User.role`에 `admin`이 예약되어 있어 관리자 기능을 추가할 수 있습니다
