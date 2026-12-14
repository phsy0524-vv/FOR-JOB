import { describe, expect, it } from 'vitest'
import { computeMatch, MATCH_WEIGHTS, scaledPoints } from '../lib/matching'
import { certifications, majors, regions, skills } from '../data/masterData'
import type { JobPost, StudentProfile } from '../types'

const lookup = { majors, skills, certifications, regions }

const student = (over: Partial<StudentProfile> = {}): StudentProfile => ({
  userId: 's',
  name: '테스트',
  university: '테스트대학교',
  majorIds: ['forest-management'],
  grade: 3,
  certificationIds: ['forest-engineer'],
  skillIds: ['arcgis', 'dbh'],
  preferredRegionIds: ['gangwon'],
  availableDays: ['mon', 'tue', 'wed', 'thu', 'fri'],
  availableFrom: null,
  availableUntil: null,
  interestCategoryIds: [],
  intro: '',
  updatedAt: '',
  ...over,
})

const job = (over: Partial<JobPost> = {}): JobPost => ({
  id: 'j',
  companyId: 'c',
  industryId: 'forest',
  categoryId: 'gis',
  title: '테스트 공고',
  position: '보조',
  description: '테스트 업무 설명입니다',
  qualifications: '',
  regionId: 'gangwon',
  locationDetail: '',
  workType: '현장 근무',
  startDate: '2027-01-04',
  endDate: '2027-01-29',
  workDays: ['mon', 'tue', 'wed', 'thu', 'fri'],
  workStartTime: '09:00',
  workEndTime: '18:00',
  payType: 'hourly',
  payAmount: 12000,
  headcount: 1,
  deadline: '2027-01-01',
  majorIds: ['forest-management'],
  requiredSkillIds: ['arcgis'],
  preferredSkillIds: ['dbh'],
  preferredCertificationIds: ['forest-engineer'],
  safetyTraining: false,
  safetyGear: false,
  safetyNotes: '',
  transportSupport: false,
  lodgingSupport: false,
  status: 'open',
  isSample: false,
  createdAt: '',
  updatedAt: '',
  ...over,
})

describe('computeMatch', () => {
  it('모든 조건이 일치하면 100점이고 추천 이유를 제시한다', () => {
    const r = computeMatch(student(), job(), lookup)
    expect(r.score).toBe(100)
    expect(r.reasons).toEqual(
      expect.arrayContaining(['산림경영학 전공 일치', 'ArcGIS 역량 보유', '산림기사 자격증 보유', '강원특별자치도 근무 가능']),
    )
    expect(r.gaps).toHaveLength(0)
  })

  it('배점 합은 100점이다 (30/30/15/15/10)', () => {
    expect(Object.values(MATCH_WEIGHTS).reduce((a, b) => a + b, 0)).toBe(100)
  })

  it('아무 조건도 맞지 않으면 0점이고 보완점을 제시한다', () => {
    const r = computeMatch(
      student({ majorIds: ['computer-science'], skillIds: [], certificationIds: [], preferredRegionIds: ['jeju'], availableDays: ['sat'] }),
      job(),
      lookup,
    )
    expect(r.score).toBe(0)
    expect(r.gaps).toContain('필수 기술 ArcGIS 미보유')
  })

  it('공고가 요구하지 않는 항목은 제외하고 100점 기준으로 환산한다', () => {
    // 자격증·전공 미요구 → 기술(30)+지역(15)+일정(15)=60점 만점 → 100점 환산
    const j = job({ majorIds: [], preferredCertificationIds: [] })
    const r = computeMatch(student({ certificationIds: [], majorIds: ['computer-science'] }), j, lookup)
    expect(r.score).toBe(100)
    expect(r.criteria.find((c) => c.key === 'major')?.evaluated).toBe(false)
    expect(r.criteria.find((c) => c.key === 'certification')?.evaluated).toBe(false)
    const pts = scaledPoints(r)
    expect(pts.reduce((s, p) => s + p.max, 0)).toBeCloseTo(100, 0)
  })

  it('지역만 불일치하면 85점이다', () => {
    const r = computeMatch(student({ preferredRegionIds: ['seoul'] }), job(), lookup)
    expect(r.score).toBe(85)
  })

  it('같은 계열 전공은 부분 점수(50%)를 받는다', () => {
    const r = computeMatch(student({ majorIds: ['landscape'] }), job(), lookup) // 산림·조경계열
    expect(r.criteria.find((c) => c.key === 'major')?.ratio).toBe(0.5)
    expect(r.score).toBe(85)
    expect(r.reasons).toContain('유사 계열 전공(산림·조경계열)')
  })

  it('필수 기술은 우대 기술보다 2배 가중한다', () => {
    const onlyRequired = computeMatch(student({ skillIds: ['arcgis'] }), job(), lookup)
    const onlyPreferred = computeMatch(student({ skillIds: ['dbh'] }), job(), lookup)
    expect(onlyRequired.criteria.find((c) => c.key === 'skill')?.ratio).toBeCloseTo(2 / 3)
    expect(onlyPreferred.criteria.find((c) => c.key === 'skill')?.ratio).toBeCloseTo(1 / 3)
  })

  it('근무 요일 일부만 가능하면 비율만큼 점수를 준다', () => {
    const r = computeMatch(student({ availableDays: ['mon', 'tue'] }), job(), lookup)
    expect(r.criteria.find((c) => c.key === 'schedule')?.ratio).toBeCloseTo(2 / 5)
    expect(r.reasons).toContain('근무 요일 5일 중 2일 가능')
  })

  it('근무 가능 기간이 공고 기간과 겹치지 않으면 일정 점수는 0이다', () => {
    const r = computeMatch(student({ availableFrom: '2027-03-01', availableUntil: '2027-03-31' }), job(), lookup)
    expect(r.criteria.find((c) => c.key === 'schedule')?.ratio).toBe(0)
  })

  it('원격 근무 공고는 지역 항목을 평가하지 않는다', () => {
    const r = computeMatch(student({ preferredRegionIds: [] }), job({ workType: '원격 근무' }), lookup)
    expect(r.criteria.find((c) => c.key === 'region')?.evaluated).toBe(false)
    expect(r.score).toBe(100)
  })

  it('평가할 항목이 없으면 점수는 null이다', () => {
    const r = computeMatch(
      student(),
      job({ majorIds: [], requiredSkillIds: [], preferredSkillIds: [], preferredCertificationIds: [], workDays: [], workType: '원격 근무' }),
      lookup,
    )
    expect(r.score).toBeNull()
  })
})

describe('기업이 직접 입력한 항목과 매칭', () => {
  const crit = (r: ReturnType<typeof computeMatch>, key: string) => r.criteria.find((c) => c.key === key)!

  it('직접 입력 전공: 학생 전공 이름과 같으면 일치, 다르면 불일치', () => {
    const same = computeMatch(student(), job({ majorIds: ['custom:산림 경영학'] }), lookup)
    expect(crit(same, 'major').ratio).toBe(1)
    const diff = computeMatch(student(), job({ majorIds: ['custom:해양학'] }), lookup)
    expect(crit(diff, 'major').ratio).toBe(0)
    expect(crit(diff, 'major').gaps[0]).toContain('해양학')
  })

  it('직접 입력 기술은 점수 계산에서 빠진다', () => {
    const r = computeMatch(student(), job({ requiredSkillIds: ['arcgis', 'custom:Pix4D'], preferredSkillIds: [] }), lookup)
    expect(crit(r, 'skill').ratio).toBe(1)
    const onlyCustom = computeMatch(student(), job({ requiredSkillIds: ['custom:Pix4D'], preferredSkillIds: [] }), lookup)
    expect(crit(onlyCustom, 'skill').evaluated).toBe(false)
  })

  it('직접 입력 자격증: 학생 자격증 이름이나 기타 자격증과 같으면 보유', () => {
    expect(crit(computeMatch(student(), job({ preferredCertificationIds: ['custom:산림기사'] }), lookup), 'certification').ratio).toBe(1)
    const etc = student({ certificationIds: [], otherCertifications: '드론 촬영 지도사, 수목치료기술자' })
    expect(crit(computeMatch(etc, job({ preferredCertificationIds: ['custom:수목치료 기술자'] }), lookup), 'certification').ratio).toBe(1)
    expect(crit(computeMatch(etc, job({ preferredCertificationIds: ['custom:측량기사'] }), lookup), 'certification').ratio).toBe(0)
  })
})
