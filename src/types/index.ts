/**
 * 도메인 데이터 모델.
 * 각 타입은 향후 Supabase 등의 테이블과 1:1로 대응하도록 설계했습니다.
 * (users, student_profiles, company_profiles, job_posts, applications, bookmarks,
 *  industries, majors, skills, certifications, job_categories, regions)
 */

export type ID = string
/** ISO 날짜(YYYY-MM-DD) */
export type DateString = string
/** ISO 일시 */
export type DateTimeString = string

// ───────────── 기준 정보(마스터 데이터) ─────────────

export interface Industry {
  id: ID
  name: string
  description: string
  /** 베타 오픈 여부: false면 '준비 중'으로 표시 */
  active: boolean
  order: number
}

export interface JobCategory {
  id: ID
  industryId: ID
  name: string
  description: string
  /** lucide-react 아이콘 이름 (src/components/ui/CategoryIcon.tsx에서 매핑) */
  icon: string
  order: number
}

export interface Major {
  id: ID
  name: string
  /** 유사 전공 판정에 쓰이는 계열 */
  group: string
  industryIds: ID[]
}

export interface Skill {
  id: ID
  name: string
  group: string
  industryIds: ID[]
}

export interface Certification {
  id: ID
  name: string
  issuer: string
  industryIds: ID[]
}

export interface Region {
  id: ID
  name: string
  shortName: string
}

// ───────────── 사용자 ─────────────

/** admin은 향후 관리자 기능을 위한 예약 역할입니다(MVP 미구현). */
export type UserRole = 'student' | 'company' | 'admin'

export interface User {
  id: ID
  role: UserRole
  displayName: string
  /** 시연용 가상 이메일. 실제 개인정보를 수집하지 않습니다. */
  email: string
  isSample: boolean
  createdAt: DateTimeString
  /** [Supabase 모드] 약관 동의 시각 */
  termsAgreedAt?: DateTimeString | null
  privacyAgreedAt?: DateTimeString | null
  marketingOptIn?: boolean
}

export type Weekday = 'mon' | 'tue' | 'wed' | 'thu' | 'fri' | 'sat' | 'sun'

export interface StudentProfile {
  userId: ID
  name: string
  university: string
  /** 첫 번째가 주전공, 이후는 복수/부전공 */
  majorIds: ID[]
  /** 1~4학년, 5 = 졸업예정/초과학기 */
  grade: number
  certificationIds: ID[]
  /** 목록에 없는 자격증(직접 입력, 쉼표로 구분). 매칭 점수에는 반영되지 않습니다 */
  otherCertifications?: string
  skillIds: ID[]
  preferredRegionIds: ID[]
  availableDays: Weekday[]
  /** 근무 가능 기간(선택). 비워두면 기간 제한 없음 */
  availableFrom: DateString | null
  availableUntil: DateString | null
  interestCategoryIds: ID[]
  intro: string
  updatedAt: DateTimeString
}

export const COMPANY_TYPES = ['민간기업', '스타트업', '공공기관', '연구기관', '협회·단체', '사회적기업'] as const
export type CompanyType = (typeof COMPANY_TYPES)[number]

export interface CompanyProfile {
  userId: ID
  companyName: string
  companyType: CompanyType
  industryId: ID
  regionId: ID
  address: string
  managerName: string
  intro: string
  /** 주요 업무 분야 = 직무 카테고리 id 목록 */
  businessCategoryIds: ID[]
  updatedAt: DateTimeString
}

/** 기업 인증 정보 (본인만 조회. Supabase 모드 전용) */
export type CompanyVerificationStatus = 'unverified' | 'format_ok' | 'verified' | 'rejected'

export interface CompanyVerification {
  userId: ID
  businessNumber: string | null
  status: CompanyVerificationStatus
  updatedAt: DateTimeString
}

// ───────────── 채용 ─────────────

export const WORK_TYPES = ['현장 근무', '사무 근무', '원격 근무', '혼합 근무'] as const
export type WorkType = (typeof WORK_TYPES)[number]

export type PayType = 'hourly' | 'daily' | 'monthly' | 'project'

export type JobStatus = 'open' | 'closed'

export interface JobPost {
  id: ID
  companyId: ID
  industryId: ID
  categoryId: ID
  title: string
  /** 모집 직무명 */
  position: string
  description: string
  qualifications: string
  regionId: ID
  locationDetail: string
  workType: WorkType
  startDate: DateString
  endDate: DateString
  workDays: Weekday[]
  workStartTime: string
  workEndTime: string
  payType: PayType
  payAmount: number
  headcount: number
  deadline: DateString
  majorIds: ID[]
  requiredSkillIds: ID[]
  preferredSkillIds: ID[]
  preferredCertificationIds: ID[]
  safetyTraining: boolean
  safetyGear: boolean
  safetyNotes: string
  transportSupport: boolean
  lodgingSupport: boolean
  status: JobStatus
  isSample: boolean
  createdAt: DateTimeString
  updatedAt: DateTimeString
}

export type ApplicationStatus = 'applied' | 'reviewing' | 'accepted' | 'rejected'

export interface Application {
  id: ID
  jobId: ID
  studentId: ID
  status: ApplicationStatus
  message: string
  /** 지원 시점 매칭 점수 기록(조건 적합도) */
  matchScoreAtApply: number | null
  createdAt: DateTimeString
  updatedAt: DateTimeString
}

export interface Bookmark {
  id: ID
  studentId: ID
  jobId: ID
  createdAt: DateTimeString
}

/** 저장소 전체 스냅샷 */
export interface Database {
  schemaVersion: number
  industries: Industry[]
  jobCategories: JobCategory[]
  majors: Major[]
  skills: Skill[]
  certifications: Certification[]
  regions: Region[]
  users: User[]
  studentProfiles: StudentProfile[]
  companyProfiles: CompanyProfile[]
  jobPosts: JobPost[]
  applications: Application[]
  bookmarks: Bookmark[]
  /** Supabase 모드: 본인 기업 인증 정보 */
  companyVerifications?: CompanyVerification[]
  /** Supabase 모드: 학생 프로필은 RLS로 숨겨지므로 공개 통계만 별도로 받습니다. */
  publicStats?: { students: number }
}
