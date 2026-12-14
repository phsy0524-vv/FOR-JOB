import type {
  Application,
  ApplicationStatus,
  CompanyProfile,
  Database,
  JobPost,
  JobStatus,
  StudentProfile,
  User,
  UserRole,
} from '../types'
import { isJobOpen } from '../lib/jobs'
import { computeMatch } from '../lib/matching'
import { today } from '../lib/date'
import { CUSTOM_ENTRY_MAX, customName, isCustomId, splitOtherCertifications } from '../lib/customEntry'

/**
 * 비즈니스 규칙 계층.
 * 모든 함수는 (현재 DB, 요청) → 새 DB 를 반환하는 순수 함수이며 UI와 저장 방식에 의존하지 않습니다.
 * actorId 검사는 시연용 데모 권한 체크일 뿐 실제 보안 기능이 아닙니다.
 * 백엔드 연동 시 같은 규칙을 서버(RLS/RPC)에서 다시 검증해야 합니다.
 */

export class DomainError extends Error {}

export function newId(prefix: string): string {
  return `${prefix}_${Date.now().toString(36)}${Math.random().toString(36).slice(2, 7)}`
}

const nowIso = () => new Date().toISOString()

function requireUser(db: Database, userId: string, role: UserRole): User {
  const user = db.users.find((u) => u.id === userId)
  if (!user) throw new DomainError('로그인이 필요합니다.')
  if (user.role !== role) {
    throw new DomainError(role === 'student' ? '대학생 계정에서만 이용할 수 있습니다.' : '기업 계정에서만 이용할 수 있습니다.')
  }
  return user
}

function requireOwnJob(db: Database, companyId: string, jobId: string): JobPost {
  requireUser(db, companyId, 'company')
  const job = db.jobPosts.find((j) => j.id === jobId)
  if (!job) throw new DomainError('공고를 찾을 수 없습니다.')
  if (job.companyId !== companyId) throw new DomainError('본인 기업의 공고만 관리할 수 있습니다.')
  return job
}

// ───────────── 회원 ─────────────

export function emptyStudentProfile(userId: string, name: string): StudentProfile {
  return {
    userId,
    name,
    university: '',
    majorIds: [],
    grade: 1,
    certificationIds: [],
    otherCertifications: '',
    skillIds: [],
    preferredRegionIds: [],
    availableDays: [],
    availableFrom: null,
    availableUntil: null,
    interestCategoryIds: [],
    intro: '',
    updatedAt: nowIso(),
  }
}

export function emptyCompanyProfile(userId: string, name: string): CompanyProfile {
  return {
    userId,
    companyName: name,
    companyType: '민간기업',
    industryId: 'forest',
    regionId: '',
    address: '',
    managerName: '',
    intro: '',
    businessCategoryIds: [],
    updatedAt: nowIso(),
  }
}

export function createDemoUser(db: Database, role: 'student' | 'company', displayName: string): { db: Database; user: User } {
  const name = displayName.trim()
  if (name.length < 2) throw new DomainError(role === 'student' ? '이름을 2자 이상 입력해 주세요.' : '기업명을 2자 이상 입력해 주세요.')
  const id = newId(role === 'student' ? 'stu' : 'com')
  const user: User = { id, role, displayName: name, email: `${id}@demo.forjob.local`, isSample: false, createdAt: nowIso() }
  return {
    user,
    db: {
      ...db,
      users: [...db.users, user],
      studentProfiles: role === 'student' ? [...db.studentProfiles, emptyStudentProfile(id, name)] : db.studentProfiles,
      companyProfiles: role === 'company' ? [...db.companyProfiles, emptyCompanyProfile(id, name)] : db.companyProfiles,
    },
  }
}

export function validateStudentProfile(p: StudentProfile): Record<string, string> {
  const errors: Record<string, string> = {}
  if (p.name.trim().length < 2) errors.name = '이름을 2자 이상 입력해 주세요.'
  if (!p.university.trim()) errors.university = '대학교를 입력해 주세요.'
  if (p.majorIds.length === 0) errors.majorIds = '전공을 1개 이상 선택해 주세요.'
  if (!(p.grade >= 1 && p.grade <= 5)) errors.grade = '학년을 선택해 주세요.'
  if (p.availableFrom && p.availableUntil && p.availableFrom > p.availableUntil) {
    errors.availableUntil = '종료일은 시작일 이후여야 합니다.'
  }
  if (p.intro.length > 1000) errors.intro = '자기소개는 1000자 이내로 입력해 주세요.'
  if ((p.otherCertifications ?? '').length > OTHER_CERT_MAX) {
    errors.otherCertifications = `기타 자격증은 ${OTHER_CERT_MAX}자 이내로 입력해 주세요.`
  }
  return errors
}

export const OTHER_CERT_MAX = 100

/** 기타 자격증 입력값을 쉼표 기준 목록으로 나눕니다 */
// 기타 자격증 나누기는 매칭 계산에서도 쓰므로 lib에 두고 여기서 다시 내보냅니다.
export { splitOtherCertifications }

export function updateStudentProfile(db: Database, actorId: string, profile: StudentProfile): Database {
  const user = requireUser(db, actorId, 'student')
  if (profile.userId !== actorId) throw new DomainError('본인 프로필만 수정할 수 있습니다.')
  const errors = validateStudentProfile(profile)
  if (Object.keys(errors).length > 0) throw new DomainError(Object.values(errors)[0])
  const next = {
    ...profile,
    name: profile.name.trim(),
    university: profile.university.trim(),
    otherCertifications: splitOtherCertifications(profile.otherCertifications).join(', '),
    updatedAt: nowIso(),
  }
  return {
    ...db,
    users: db.users.map((u) => (u.id === user.id ? { ...u, displayName: next.name } : u)),
    studentProfiles: db.studentProfiles.some((p) => p.userId === actorId)
      ? db.studentProfiles.map((p) => (p.userId === actorId ? next : p))
      : [...db.studentProfiles, next],
  }
}

export function validateCompanyProfile(p: CompanyProfile): Record<string, string> {
  const errors: Record<string, string> = {}
  if (p.companyName.trim().length < 2) errors.companyName = '기업명을 2자 이상 입력해 주세요.'
  if (!p.regionId) errors.regionId = '소재지(시·도)를 선택해 주세요.'
  if (!p.managerName.trim()) errors.managerName = '담당자명을 입력해 주세요.'
  if (p.intro.length > 1000) errors.intro = '기업 소개는 1000자 이내로 입력해 주세요.'
  return errors
}

export function updateCompanyProfile(db: Database, actorId: string, profile: CompanyProfile): Database {
  requireUser(db, actorId, 'company')
  if (profile.userId !== actorId) throw new DomainError('본인 기업 정보만 수정할 수 있습니다.')
  const errors = validateCompanyProfile(profile)
  if (Object.keys(errors).length > 0) throw new DomainError(Object.values(errors)[0])
  const next = { ...profile, companyName: profile.companyName.trim(), updatedAt: nowIso() }
  return {
    ...db,
    users: db.users.map((u) => (u.id === actorId ? { ...u, displayName: next.companyName } : u)),
    companyProfiles: db.companyProfiles.some((p) => p.userId === actorId)
      ? db.companyProfiles.map((p) => (p.userId === actorId ? next : p))
      : [...db.companyProfiles, next],
  }
}

// ───────────── 공고 ─────────────

export type JobPostInput = Omit<JobPost, 'id' | 'companyId' | 'industryId' | 'status' | 'isSample' | 'createdAt' | 'updatedAt'>

/** 공고의 전공·기술·자격증 목록 각각 최대 개수 */
export const JOB_LIST_MAX = 20

export function validateJobPost(input: JobPostInput, mode: 'create' | 'edit' = 'create'): Record<string, string> {
  const e: Record<string, string> = {}
  if (input.title.trim().length < 5) e.title = '공고 제목을 5자 이상 입력해 주세요.'
  if (input.title.length > 60) e.title = '공고 제목은 60자 이내로 입력해 주세요.'
  if (!input.categoryId) e.categoryId = '직무 분야를 선택해 주세요.'
  if (!input.position.trim()) e.position = '모집 직무를 입력해 주세요.'
  if (input.description.trim().length < 10) e.description = '상세 업무를 10자 이상 입력해 주세요.'
  if (!input.regionId) e.regionId = '근무 지역을 선택해 주세요.'
  if (!input.startDate) e.startDate = '근무 시작일을 입력해 주세요.'
  if (!input.endDate) e.endDate = '근무 종료일을 입력해 주세요.'
  if (input.startDate && input.endDate && input.endDate < input.startDate) e.endDate = '종료일은 시작일 이후여야 합니다.'
  if (input.workDays.length === 0) e.workDays = '근무 요일을 1개 이상 선택해 주세요.'
  if (!input.workStartTime || !input.workEndTime || input.workEndTime <= input.workStartTime) {
    e.workTime = '근무 종료 시간은 시작 시간 이후여야 합니다.'
  }
  if (!Number.isFinite(input.payAmount) || input.payAmount <= 0) e.payAmount = '급여 금액을 입력해 주세요.'
  if (!Number.isInteger(input.headcount) || input.headcount < 1 || input.headcount > 100) {
    e.headcount = '모집 인원은 1~100명 사이로 입력해 주세요.'
  }
  if (!input.deadline) e.deadline = '모집 마감일을 입력해 주세요.'
  else if (mode === 'create' && input.deadline < today()) e.deadline = '마감일은 오늘 이후여야 합니다.'
  if (input.deadline && input.endDate && input.deadline > input.endDate) e.deadline = '마감일은 근무 종료일 이전이어야 합니다.'
  const lists: [keyof JobPostInput & string, string[], string][] = [
    ['majorIds', input.majorIds, '관련 전공'],
    ['requiredSkillIds', input.requiredSkillIds, '필수 기술'],
    ['preferredSkillIds', input.preferredSkillIds, '우대 기술'],
    ['preferredCertificationIds', input.preferredCertificationIds, '우대 자격증'],
  ]
  for (const [key, ids, label] of lists) {
    if (ids.length > JOB_LIST_MAX) e[key] = `${label}은(는) ${JOB_LIST_MAX}개까지 추가할 수 있습니다.`
    const bad = ids.filter(isCustomId).find((id) => {
      const name = customName(id)
      return !name || name !== name.trim() || name.length > CUSTOM_ENTRY_MAX
    })
    if (bad !== undefined) e[key] = `직접 입력한 ${label}은(는) 1~${CUSTOM_ENTRY_MAX}자로 입력해 주세요.`
  }
  return e
}

export function createJobPost(db: Database, companyId: string, input: JobPostInput): { db: Database; job: JobPost } {
  requireUser(db, companyId, 'company')
  const errors = validateJobPost(input, 'create')
  if (Object.keys(errors).length > 0) throw new DomainError(Object.values(errors)[0])
  const company = db.companyProfiles.find((c) => c.userId === companyId)
  const now = nowIso()
  const job: JobPost = {
    ...input,
    title: input.title.trim(),
    id: newId('job'),
    companyId,
    industryId: company?.industryId ?? 'forest',
    status: 'open',
    isSample: false,
    createdAt: now,
    updatedAt: now,
  }
  return { db: { ...db, jobPosts: [job, ...db.jobPosts] }, job }
}

export function updateJobPost(db: Database, companyId: string, jobId: string, input: JobPostInput): Database {
  const job = requireOwnJob(db, companyId, jobId)
  const errors = validateJobPost(input, 'edit')
  if (Object.keys(errors).length > 0) throw new DomainError(Object.values(errors)[0])
  const next: JobPost = { ...job, ...input, title: input.title.trim(), updatedAt: nowIso() }
  return { ...db, jobPosts: db.jobPosts.map((j) => (j.id === jobId ? next : j)) }
}

export function setJobStatus(db: Database, companyId: string, jobId: string, status: JobStatus): Database {
  const job = requireOwnJob(db, companyId, jobId)
  if (status === 'open' && job.deadline < today()) {
    throw new DomainError('마감일이 지난 공고입니다. 공고 수정에서 마감일을 변경한 뒤 다시 모집해 주세요.')
  }
  return {
    ...db,
    jobPosts: db.jobPosts.map((j) => (j.id === jobId ? { ...j, status, updatedAt: nowIso() } : j)),
  }
}

// ───────────── 지원 ─────────────

export function applyToJob(
  db: Database,
  studentId: string,
  jobId: string,
  message: string,
): { db: Database; application: Application } {
  requireUser(db, studentId, 'student')
  const profile = db.studentProfiles.find((p) => p.userId === studentId)
  if (!profile || Object.keys(validateStudentProfile(profile)).length > 0) {
    throw new DomainError('지원 전에 프로필(이름·대학교·전공)을 먼저 등록해 주세요.')
  }
  const job = db.jobPosts.find((j) => j.id === jobId)
  if (!job) throw new DomainError('공고를 찾을 수 없습니다.')
  if (!isJobOpen(job)) throw new DomainError('모집이 마감된 공고입니다.')
  if (db.applications.some((a) => a.jobId === jobId && a.studentId === studentId)) {
    throw new DomainError('이미 지원한 공고입니다.')
  }
  if (message.length > 500) throw new DomainError('지원 메시지는 500자 이내로 입력해 주세요.')
  const now = nowIso()
  const application: Application = {
    id: newId('app'),
    jobId,
    studentId,
    status: 'applied',
    message: message.trim(),
    matchScoreAtApply: computeMatch(profile, job, db).score,
    createdAt: now,
    updatedAt: now,
  }
  return { db: { ...db, applications: [application, ...db.applications] }, application }
}

/** 지원 완료 상태일 때만 학생이 지원을 취소할 수 있습니다. */
export function cancelApplication(db: Database, studentId: string, applicationId: string): Database {
  requireUser(db, studentId, 'student')
  const app = db.applications.find((a) => a.id === applicationId)
  if (!app || app.studentId !== studentId) throw new DomainError('지원 내역을 찾을 수 없습니다.')
  if (app.status !== 'applied') throw new DomainError('기업이 검토를 시작한 지원은 취소할 수 없습니다.')
  return { ...db, applications: db.applications.filter((a) => a.id !== applicationId) }
}

/**
 * 회원 탈퇴(데모 모드). 사용자와 프로필, 본인이 남긴 지원·찜을 지웁니다.
 * 기업이면 등록한 공고와 그 공고에 달린 지원·찜도 함께 지웁니다.
 * Supabase 모드에서는 같은 규칙을 delete_my_account() RPC(외래키 on delete cascade)가 처리합니다.
 */
export function deleteAccount(db: Database, userId: string): Database {
  const user = db.users.find((u) => u.id === userId)
  if (!user) throw new DomainError('계정을 찾을 수 없습니다.')
  const removedJobIds = new Set(db.jobPosts.filter((j) => j.companyId === userId).map((j) => j.id))
  return {
    ...db,
    users: db.users.filter((u) => u.id !== userId),
    studentProfiles: db.studentProfiles.filter((p) => p.userId !== userId),
    companyProfiles: db.companyProfiles.filter((p) => p.userId !== userId),
    ...(db.companyVerifications ? { companyVerifications: db.companyVerifications.filter((v) => v.userId !== userId) } : {}),
    jobPosts: db.jobPosts.filter((j) => !removedJobIds.has(j.id)),
    applications: db.applications.filter((a) => a.studentId !== userId && !removedJobIds.has(a.jobId)),
    bookmarks: db.bookmarks.filter((b) => b.studentId !== userId && !removedJobIds.has(b.jobId)),
  }
}

export function updateApplicationStatus(
  db: Database,
  companyId: string,
  applicationId: string,
  status: ApplicationStatus,
): Database {
  const app = db.applications.find((a) => a.id === applicationId)
  if (!app) throw new DomainError('지원 내역을 찾을 수 없습니다.')
  requireOwnJob(db, companyId, app.jobId)
  return {
    ...db,
    applications: db.applications.map((a) => (a.id === applicationId ? { ...a, status, updatedAt: nowIso() } : a)),
  }
}

// ───────────── 관심 공고 ─────────────

export function toggleBookmark(db: Database, studentId: string, jobId: string): { db: Database; saved: boolean } {
  requireUser(db, studentId, 'student')
  if (!db.jobPosts.some((j) => j.id === jobId)) throw new DomainError('공고를 찾을 수 없습니다.')
  const existing = db.bookmarks.find((b) => b.studentId === studentId && b.jobId === jobId)
  if (existing) return { db: { ...db, bookmarks: db.bookmarks.filter((b) => b.id !== existing.id) }, saved: false }
  return {
    db: { ...db, bookmarks: [{ id: newId('bm'), studentId, jobId, createdAt: nowIso() }, ...db.bookmarks] },
    saved: true,
  }
}
