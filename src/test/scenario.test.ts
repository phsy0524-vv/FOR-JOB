import { describe, expect, it } from 'vitest'
import { createSeedDatabase } from '../services/storage'
import {
  DomainError,
  applyToJob,
  cancelApplication,
  createDemoUser,
  createJobPost,
  setJobStatus,
  toggleBookmark,
  updateApplicationStatus,
  updateStudentProfile,
  type JobPostInput,
} from '../services/operations'
import { EMPTY_FILTERS, filterJobs, isJobOpen, sortJobs } from '../lib/jobs'
import { computeMatch } from '../lib/matching'
import { addDays } from '../lib/date'

const lookupOf = (db: ReturnType<typeof createSeedDatabase>) => ({
  companies: db.companyProfiles,
  categories: db.jobCategories,
  regions: db.regions,
  skills: db.skills,
})

function newJobInput(): JobPostInput {
  const now = new Date()
  return {
    categoryId: 'lidar',
    title: '시연용 LiDAR 수관 추출 보조',
    position: 'LiDAR 분석 보조',
    description: '• 점군 데이터에서 수관 경계 추출\n• 결과 검수',
    qualifications: '',
    regionId: 'gangwon',
    locationDetail: '강원특별자치도 춘천시',
    workType: '혼합 근무',
    startDate: addDays(now, 10),
    endDate: addDays(now, 40),
    workDays: ['mon', 'wed', 'fri'],
    workStartTime: '10:00',
    workEndTime: '17:00',
    payType: 'hourly',
    payAmount: 13000,
    headcount: 1,
    deadline: addDays(now, 7),
    majorIds: ['forest-resources', 'geoinformatics'],
    requiredSkillIds: ['lidar-processing'],
    preferredSkillIds: ['python'],
    preferredCertificationIds: [],
    safetyTraining: false,
    safetyGear: false,
    safetyNotes: '',
    transportSupport: false,
    lodgingSupport: false,
  }
}

describe('시드 데이터', () => {
  it('요구 수량 이상의 가상 데이터를 생성한다', () => {
    const db = createSeedDatabase()
    expect(db.companyProfiles.length).toBeGreaterThanOrEqual(8)
    expect(db.jobPosts.length).toBeGreaterThanOrEqual(20)
    expect(db.studentProfiles.length).toBeGreaterThanOrEqual(10)
    expect(db.applications.length).toBeGreaterThan(0)
    expect(db.jobCategories.filter((c) => c.industryId === 'forest')).toHaveLength(12)
    expect(db.jobPosts.every((j) => j.isSample)).toBe(true)
  })

  it('모든 참조 id가 기준 데이터에 존재한다', () => {
    const db = createSeedDatabase()
    const ids = (list: { id: string }[]) => new Set(list.map((x) => x.id))
    const [majors, skills, certs, regions, cats] = [db.majors, db.skills, db.certifications, db.regions, db.jobCategories].map(ids)
    for (const j of db.jobPosts) {
      expect(cats.has(j.categoryId), j.id).toBe(true)
      expect(regions.has(j.regionId), j.id).toBe(true)
      j.majorIds.forEach((m) => expect(majors.has(m), `${j.id} ${m}`).toBe(true))
      ;[...j.requiredSkillIds, ...j.preferredSkillIds].forEach((s) => expect(skills.has(s), `${j.id} ${s}`).toBe(true))
      j.preferredCertificationIds.forEach((c) => expect(certs.has(c), `${j.id} ${c}`).toBe(true))
      expect(db.companyProfiles.some((c) => c.userId === j.companyId)).toBe(true)
    }
    for (const s of db.studentProfiles) {
      s.majorIds.forEach((m) => expect(majors.has(m)).toBe(true))
      s.skillIds.forEach((x) => expect(skills.has(x)).toBe(true))
      s.certificationIds.forEach((c) => expect(certs.has(c)).toBe(true))
      s.preferredRegionIds.forEach((r) => expect(regions.has(r)).toBe(true))
    }
  })
})

describe('최종 검증 시나리오 (기업 등록 → 학생 지원 → 기업 선발)', () => {
  it('공고 등록부터 선발 결과 반영까지 동작한다', () => {
    let db = createSeedDatabase()
    const companyId = 'c1'

    // 1~3. 기업이 공고를 등록하면 전체 공고 목록에 나타난다
    const created = createJobPost(db, companyId, newJobInput())
    db = created.db
    const listed = sortJobs(filterJobs(db.jobPosts, EMPTY_FILTERS, lookupOf(db)), 'latest')
    expect(listed[0].id).toBe(created.job.id)
    expect(isJobOpen(created.job)).toBe(true)

    // 4~5. 새 대학생 계정이 전공과 기술을 등록한다
    const signup = createDemoUser(db, 'student', '시연학생')
    db = signup.db
    const studentId = signup.user.id
    const profile = db.studentProfiles.find((p) => p.userId === studentId)!
    db = updateStudentProfile(db, studentId, {
      ...profile,
      university: '시연대학교',
      majorIds: ['geoinformatics'],
      skillIds: ['lidar-processing', 'python'],
      preferredRegionIds: ['gangwon'],
      availableDays: ['mon', 'wed', 'fri'],
    })

    // 6. 전공·기술에 맞는 공고가 매칭률 상위에 추천된다
    const me = db.studentProfiles.find((p) => p.userId === studentId)!
    const match = computeMatch(me, created.job, db)
    expect(match.score).toBe(100)
    const byMatch = sortJobs(filterJobs(db.jobPosts, EMPTY_FILTERS, lookupOf(db)), 'match', (j) => computeMatch(me, j, db).score)
    expect(byMatch[0].id).toBe(created.job.id)

    // 7. 지원한다
    const applied = applyToJob(db, studentId, created.job.id, '지원합니다')
    db = applied.db
    expect(applied.application.status).toBe('applied')
    expect(applied.application.matchScoreAtApply).toBe(100)
    expect(() => applyToJob(db, studentId, created.job.id, '')).toThrow('이미 지원한 공고입니다.')

    // 8. 기업이 지원자를 확인한다
    const companyApps = db.applications.filter((a) => db.jobPosts.find((j) => j.id === a.jobId)?.companyId === companyId)
    expect(companyApps.some((a) => a.studentId === studentId)).toBe(true)

    // 9~10. 선발하면 학생의 지원 상태가 선발 완료가 된다
    db = updateApplicationStatus(db, companyId, applied.application.id, 'accepted')
    expect(db.applications.find((a) => a.id === applied.application.id)?.status).toBe('accepted')

    // 11. 직렬화 후에도 데이터가 유지된다 (LocalStorage 저장 형태)
    const restored = JSON.parse(JSON.stringify(db))
    expect(restored.applications.find((a: { id: string }) => a.id === applied.application.id).status).toBe('accepted')
    expect(restored.jobPosts.some((j: { id: string }) => j.id === created.job.id)).toBe(true)
  })
})

describe('권한·검증 규칙', () => {
  it('다른 기업의 지원자는 처리할 수 없다', () => {
    const db = createSeedDatabase()
    const app = db.applications.find((a) => a.jobId === 'j1')! // c1 공고
    expect(() => updateApplicationStatus(db, 'c2', app.id, 'accepted')).toThrow(DomainError)
  })

  it('학생 계정은 공고를 등록할 수 없다', () => {
    const db = createSeedDatabase()
    expect(() => createJobPost(db, 's1', newJobInput())).toThrow('기업 계정에서만')
  })

  it('프로필이 미완성이면 지원할 수 없다', () => {
    const { db, user } = createDemoUser(createSeedDatabase(), 'student', '새학생')
    expect(() => applyToJob(db, user.id, 'j1', '')).toThrow('프로필')
  })

  it('마감된 공고에는 지원할 수 없다', () => {
    let db = createSeedDatabase()
    db = setJobStatus(db, 'c1', 'j22', 'closed')
    expect(() => applyToJob(db, 's1', 'j22', '')).toThrow('마감')
  })

  it('검토가 시작된 지원은 학생이 취소할 수 없다', () => {
    const db = createSeedDatabase()
    const reviewing = db.applications.find((a) => a.studentId === 's1' && a.status === 'reviewing')!
    expect(() => cancelApplication(db, 's1', reviewing.id)).toThrow('취소할 수 없습니다')
  })

  it('잘못된 공고 입력은 거부한다', () => {
    const db = createSeedDatabase()
    expect(() => createJobPost(db, 'c1', { ...newJobInput(), title: '짧음' })).toThrow('5자 이상')
    expect(() => createJobPost(db, 'c1', { ...newJobInput(), workStartTime: '18:00', workEndTime: '09:00' })).toThrow('종료 시간')
  })

  it('관심 공고는 토글된다', () => {
    let db = createSeedDatabase()
    const first = toggleBookmark(db, 's2', 'j1')
    expect(first.saved).toBe(true)
    db = first.db
    const second = toggleBookmark(db, 's2', 'j1')
    expect(second.saved).toBe(false)
  })
})

describe('검색·필터', () => {
  const db = createSeedDatabase()
  it('키워드는 기술명으로도 검색된다', () => {
    const r = filterJobs(db.jobPosts, { ...EMPTY_FILTERS, keyword: 'CloudCompare' }, lookupOf(db))
    expect(r.map((j) => j.id)).toContain('j2')
  })
  it('마감 공고는 기본적으로 제외된다', () => {
    const r = filterJobs(db.jobPosts, EMPTY_FILTERS, lookupOf(db))
    expect(r.some((j) => j.id === 'j21')).toBe(false)
    const withClosed = filterJobs(db.jobPosts, { ...EMPTY_FILTERS, includeClosed: true }, lookupOf(db))
    expect(withClosed.some((j) => j.id === 'j21')).toBe(true)
  })
  it('지역·근무형태 필터가 적용된다', () => {
    const r = filterJobs(db.jobPosts, { ...EMPTY_FILTERS, regionIds: ['gangwon'], workTypes: ['현장 근무'] }, lookupOf(db))
    expect(r.length).toBeGreaterThan(0)
    expect(r.every((j) => j.regionId === 'gangwon' && j.workType === '현장 근무')).toBe(true)
  })
  it('마감 임박순 정렬', () => {
    const r = sortJobs(filterJobs(db.jobPosts, EMPTY_FILTERS, lookupOf(db)), 'deadline')
    for (let i = 1; i < r.length; i++) expect(r[i - 1].deadline <= r[i].deadline).toBe(true)
  })
})
