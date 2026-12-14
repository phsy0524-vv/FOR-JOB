import type { Certification, JobPost, Major, Region, Skill, StudentProfile } from '../types'
import { diffDays, formatWeekdays, parseDate } from './date'
import { customName, isCustomId, normalizeName, splitOtherCertifications } from './customEntry'

/**
 * 전공 기반 규칙 매칭 알고리즘 (AI 모델 미사용).
 *
 * 매칭률은 "채용 성공 확률"이 아니라 공고 조건과 학생 프로필의 "조건 적합도" 점수입니다.
 * - 관련 전공 30 / 보유 기술 30 / 근무 지역 15 / 근무 일정 15 / 자격증 10
 * - 공고가 요구하지 않는 항목은 평가에서 제외하고, 남은 항목 배점 합을 100점으로 환산합니다.
 */

export const MATCH_WEIGHTS = {
  major: 30,
  skill: 30,
  region: 15,
  schedule: 15,
  certification: 10,
} as const

export type CriterionKey = keyof typeof MATCH_WEIGHTS

export const MATCH_DISCLAIMER =
  '매칭률은 채용 성공 확률이 아닌, 공고 조건과 프로필 정보의 조건 적합도 점수입니다.'

/** 유사 계열 전공(전공명 불일치, 계열 일치)에 주는 비율 */
export const SIMILAR_MAJOR_RATIO = 0.5
/** 필수 기술은 우대 기술보다 2배 가중 */
const REQUIRED_SKILL_WEIGHT = 2
const PREFERRED_SKILL_WEIGHT = 1

export interface CriterionResult {
  key: CriterionKey
  label: string
  weight: number
  /** false면 공고가 요구하지 않아 평가 제외 */
  evaluated: boolean
  /** 0~1 일치 비율 */
  ratio: number
  reasons: string[]
  gaps: string[]
}

export interface MatchResult {
  /** 0~100. 평가 가능한 항목이 하나도 없으면 null */
  score: number | null
  criteria: CriterionResult[]
  reasons: string[]
  gaps: string[]
}

export interface MatchLookup {
  majors: Major[]
  skills: Skill[]
  certifications: Certification[]
  regions: Region[]
}

const nameOf = <T extends { id: string; name: string }>(list: T[], id: string) =>
  isCustomId(id) ? customName(id) : (list.find((x) => x.id === id)?.name ?? id)

/** 기업이 직접 입력한 항목 이름(정규화)들 */
const customKeys = (ids: string[]) => new Set(ids.filter(isCustomId).map((id) => normalizeName(customName(id))))

function matchMajor(student: StudentProfile, job: JobPost, lk: MatchLookup): CriterionResult {
  const base = { key: 'major' as const, label: '관련 전공', weight: MATCH_WEIGHTS.major }
  if (job.majorIds.length === 0) return { ...base, evaluated: false, ratio: 0, reasons: [], gaps: [] }

  // 직접 입력한 전공은 학생 전공 이름과 같으면(공백·기호 무시) 일치로 봅니다.
  const customMajors = customKeys(job.majorIds)
  const exact = student.majorIds.filter((m) => job.majorIds.includes(m) || customMajors.has(normalizeName(nameOf(lk.majors, m))))
  if (exact.length > 0) {
    return { ...base, evaluated: true, ratio: 1, reasons: exact.map((m) => `${nameOf(lk.majors, m)} 전공 일치`), gaps: [] }
  }
  const jobGroups = new Set(job.majorIds.map((id) => lk.majors.find((m) => m.id === id)?.group).filter(Boolean))
  const similar = student.majorIds
    .map((id) => lk.majors.find((m) => m.id === id))
    .find((m) => m && jobGroups.has(m.group))
  if (similar) {
    return { ...base, evaluated: true, ratio: SIMILAR_MAJOR_RATIO, reasons: [`유사 계열 전공(${similar.group})`], gaps: [] }
  }
  const wanted = job.majorIds.slice(0, 2).map((m) => nameOf(lk.majors, m)).join('·')
  return { ...base, evaluated: true, ratio: 0, reasons: [], gaps: [`우대 전공(${wanted} 등)과 불일치`] }
}

function matchSkill(student: StudentProfile, job: JobPost, lk: MatchLookup): CriterionResult {
  const base = { key: 'skill' as const, label: '보유 기술', weight: MATCH_WEIGHTS.skill }
  // 직접 입력한 기술은 학생이 목록에서만 고를 수 있어 확인할 방법이 없으므로 점수에서 제외합니다.
  const required = job.requiredSkillIds.filter((s) => !isCustomId(s))
  const preferred = job.preferredSkillIds.filter((s) => !required.includes(s) && !isCustomId(s))
  const total = required.length * REQUIRED_SKILL_WEIGHT + preferred.length * PREFERRED_SKILL_WEIGHT
  if (total === 0) return { ...base, evaluated: false, ratio: 0, reasons: [], gaps: [] }

  const has = new Set(student.skillIds)
  const reqHit = required.filter((s) => has.has(s))
  const prefHit = preferred.filter((s) => has.has(s))
  const earned = reqHit.length * REQUIRED_SKILL_WEIGHT + prefHit.length * PREFERRED_SKILL_WEIGHT
  return {
    ...base,
    evaluated: true,
    ratio: earned / total,
    reasons: [...reqHit, ...prefHit].map((s) => `${nameOf(lk.skills, s)} 역량 보유`),
    gaps: required.filter((s) => !has.has(s)).map((s) => `필수 기술 ${nameOf(lk.skills, s)} 미보유`),
  }
}

function matchRegion(student: StudentProfile, job: JobPost, lk: MatchLookup): CriterionResult {
  const base = { key: 'region' as const, label: '근무 지역', weight: MATCH_WEIGHTS.region }
  if (job.workType === '원격 근무') return { ...base, evaluated: false, ratio: 0, reasons: [], gaps: [] }

  const region = nameOf(lk.regions, job.regionId)
  if (student.preferredRegionIds.includes(job.regionId)) {
    return { ...base, evaluated: true, ratio: 1, reasons: [`${region} 근무 가능`], gaps: [] }
  }
  return {
    ...base,
    evaluated: true,
    ratio: 0,
    reasons: [],
    gaps: [student.preferredRegionIds.length === 0 ? '희망 근무 지역 미등록' : `희망 지역 외 근무(${region})`],
  }
}

function matchSchedule(student: StudentProfile, job: JobPost): CriterionResult {
  const base = { key: 'schedule' as const, label: '근무 일정', weight: MATCH_WEIGHTS.schedule }
  if (job.workDays.length === 0) return { ...base, evaluated: false, ratio: 0, reasons: [], gaps: [] }

  const covered = job.workDays.filter((d) => student.availableDays.includes(d))
  const dayRatio = covered.length / job.workDays.length

  // 학생이 근무 가능 기간을 지정한 경우, 공고 기간과 겹치는 비율을 곱합니다.
  let periodRatio = 1
  if (student.availableFrom || student.availableUntil) {
    const from = student.availableFrom && student.availableFrom > job.startDate ? student.availableFrom : job.startDate
    const until = student.availableUntil && student.availableUntil < job.endDate ? student.availableUntil : job.endDate
    const jobLen = diffDays(job.startDate, job.endDate) + 1
    const overlap = parseDate(until) >= parseDate(from) ? diffDays(from, until) + 1 : 0
    periodRatio = jobLen > 0 ? Math.min(1, overlap / jobLen) : 1
  }

  const ratio = dayRatio * periodRatio
  const reasons: string[] = []
  const gaps: string[] = []
  if (dayRatio === 1) reasons.push(`근무 요일(${formatWeekdays(job.workDays)}) 모두 가능`)
  else if (covered.length > 0) reasons.push(`근무 요일 ${job.workDays.length}일 중 ${covered.length}일 가능`)
  else gaps.push(student.availableDays.length === 0 ? '근무 가능 요일 미등록' : '근무 요일 불일치')
  if (periodRatio < 1) gaps.push(periodRatio === 0 ? '근무 가능 기간 불일치' : '근무 기간 일부만 가능')
  return { ...base, evaluated: true, ratio, reasons, gaps }
}

function matchCertification(student: StudentProfile, job: JobPost, lk: MatchLookup): CriterionResult {
  const base = { key: 'certification' as const, label: '자격증', weight: MATCH_WEIGHTS.certification }
  if (job.preferredCertificationIds.length === 0) return { ...base, evaluated: false, ratio: 0, reasons: [], gaps: [] }

  // 우대 자격증은 "이 중 하나 이상 보유" 조건으로 판단합니다.
  // 직접 입력한 자격증은 학생 자격증 이름이나 학생이 직접 적은 기타 자격증과 이름이 같으면 보유로 봅니다.
  const studentCertKeys = new Set([
    ...student.certificationIds.map((c) => normalizeName(nameOf(lk.certifications, c))),
    ...splitOtherCertifications(student.otherCertifications).map(normalizeName),
  ])
  const hit = job.preferredCertificationIds.filter((c) =>
    isCustomId(c) ? studentCertKeys.has(normalizeName(customName(c))) : student.certificationIds.includes(c),
  )
  if (hit.length > 0) {
    return { ...base, evaluated: true, ratio: 1, reasons: hit.map((c) => `${nameOf(lk.certifications, c)} 자격증 보유`), gaps: [] }
  }
  return { ...base, evaluated: true, ratio: 0, reasons: [], gaps: ['우대 자격증 미보유'] }
}

export function computeMatch(student: StudentProfile, job: JobPost, lookup: MatchLookup): MatchResult {
  const criteria = [
    matchMajor(student, job, lookup),
    matchSkill(student, job, lookup),
    matchRegion(student, job, lookup),
    matchSchedule(student, job),
    matchCertification(student, job, lookup),
  ]
  const evaluated = criteria.filter((c) => c.evaluated)
  const maxPoints = evaluated.reduce((sum, c) => sum + c.weight, 0)
  const earned = evaluated.reduce((sum, c) => sum + c.weight * c.ratio, 0)
  return {
    score: maxPoints === 0 ? null : Math.round((earned / maxPoints) * 100),
    criteria,
    reasons: evaluated.flatMap((c) => c.reasons),
    gaps: evaluated.flatMap((c) => c.gaps),
  }
}

/** 100점 환산 후 각 항목의 실제 반영 점수 */
export function scaledPoints(result: MatchResult): { key: CriterionKey; max: number; earned: number }[] {
  const evaluated = result.criteria.filter((c) => c.evaluated)
  const maxPoints = evaluated.reduce((s, c) => s + c.weight, 0)
  if (maxPoints === 0) return []
  return evaluated.map((c) => ({
    key: c.key,
    max: Math.round((c.weight / maxPoints) * 1000) / 10,
    earned: Math.round(((c.weight * c.ratio) / maxPoints) * 1000) / 10,
  }))
}

export function matchLevel(score: number | null): { label: string; tone: 'high' | 'mid' | 'low' | 'none' } {
  if (score === null) return { label: '평가 불가', tone: 'none' }
  if (score >= 80) return { label: '매우 적합', tone: 'high' }
  if (score >= 60) return { label: '적합', tone: 'mid' }
  return { label: '보통', tone: 'low' }
}
