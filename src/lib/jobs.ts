import type { CompanyProfile, JobCategory, JobPost, PayType, Region, Skill, WorkType } from '../types'
import { countWorkDays, daysUntil, diffDays, hoursPerDay, today } from './date'
import { customName, isCustomId } from './customEntry'
import { nameById } from './lookup'

export const PAY_TYPE_LABEL: Record<PayType, string> = {
  hourly: '시급',
  daily: '일급',
  monthly: '월급',
  project: '건별',
}

/** 2026년 최저임금(시급). 연도가 바뀌면 갱신하세요. */
export const MIN_HOURLY_WAGE = 10_320

export function formatPay(job: Pick<JobPost, 'payType' | 'payAmount'>): string {
  return `${PAY_TYPE_LABEL[job.payType]} ${job.payAmount.toLocaleString('ko-KR')}원`
}

/** 정렬·필터용 시급 환산액(추정). 급여 유형이 달라도 비교할 수 있게 합니다. */
export function hourlyEquivalent(job: JobPost): number {
  const h = hoursPerDay(job.workStartTime, job.workEndTime) || 8
  switch (job.payType) {
    case 'hourly':
      return job.payAmount
    case 'daily':
      return job.payAmount / h
    case 'monthly': {
      const daysPerWeek = job.workDays.length || 5
      return job.payAmount / (h * daysPerWeek * 4.345)
    }
    case 'project': {
      const days = countWorkDays(job.startDate, job.endDate, job.workDays) || 1
      return job.payAmount / (days * h)
    }
  }
}

export const PERIOD_OPTIONS = [
  { id: 'week', label: '1주 이내', maxDays: 7 },
  { id: 'month', label: '1개월 이내', maxDays: 31 },
  { id: 'quarter', label: '1~3개월', maxDays: 92 },
  { id: 'long', label: '3개월 이상', maxDays: Infinity },
] as const
export type PeriodId = (typeof PERIOD_OPTIONS)[number]['id']

export function periodOf(job: Pick<JobPost, 'startDate' | 'endDate'>): PeriodId {
  const days = diffDays(job.startDate, job.endDate) + 1
  return PERIOD_OPTIONS.find((p) => days <= p.maxDays)!.id
}

export function periodLabel(job: Pick<JobPost, 'startDate' | 'endDate'>): string {
  const days = diffDays(job.startDate, job.endDate) + 1
  if (days <= 7) return `${days}일`
  if (days < 31) return `약 ${Math.round(days / 7)}주`
  return `약 ${Math.round(days / 30)}개월`
}

export const MIN_PAY_OPTIONS = [
  { value: 0, label: '전체' },
  { value: 11000, label: '시급 환산 11,000원 이상' },
  { value: 13000, label: '시급 환산 13,000원 이상' },
  { value: 15000, label: '시급 환산 15,000원 이상' },
]

export function isJobOpen(job: JobPost, now: string = today()): boolean {
  return job.status === 'open' && job.deadline >= now
}

export function deadlineLabel(job: JobPost, now: string = today()): string {
  if (job.status === 'closed') return '마감'
  const d = daysUntil(job.deadline, now)
  if (d < 0) return '마감'
  if (d === 0) return '오늘 마감'
  return `D-${d}`
}

export interface JobFilters {
  keyword: string
  regionIds: string[]
  categoryIds: string[]
  periods: PeriodId[]
  workTypes: WorkType[]
  payTypes: PayType[]
  minHourlyPay: number
  majorIds: string[]
  skillIds: string[]
  certificationIds: string[]
  includeClosed: boolean
}

export const EMPTY_FILTERS: JobFilters = {
  keyword: '',
  regionIds: [],
  categoryIds: [],
  periods: [],
  workTypes: [],
  payTypes: [],
  minHourlyPay: 0,
  majorIds: [],
  skillIds: [],
  certificationIds: [],
  includeClosed: false,
}

export function countActiveFilters(f: JobFilters): number {
  return (
    f.regionIds.length +
    f.categoryIds.length +
    f.periods.length +
    f.workTypes.length +
    f.payTypes.length +
    (f.minHourlyPay > 0 ? 1 : 0) +
    f.majorIds.length +
    f.skillIds.length +
    f.certificationIds.length +
    (f.includeClosed ? 1 : 0)
  )
}

export interface SearchLookup {
  companies: CompanyProfile[]
  categories: JobCategory[]
  regions: Region[]
  skills: Skill[]
}

const any = (want: string[], has: string[]) => want.length === 0 || want.some((w) => has.includes(w))

export function filterJobs(jobs: JobPost[], f: JobFilters, lk: SearchLookup, now: string = today()): JobPost[] {
  const words = f.keyword.trim().toLowerCase().split(/\s+/).filter(Boolean)
  return jobs.filter((job) => {
    if (!f.includeClosed && !isJobOpen(job, now)) return false
    if (!any(f.regionIds, [job.regionId])) return false
    if (!any(f.categoryIds, [job.categoryId])) return false
    if (f.periods.length > 0 && !f.periods.includes(periodOf(job))) return false
    if (f.workTypes.length > 0 && !f.workTypes.includes(job.workType)) return false
    if (f.payTypes.length > 0 && !f.payTypes.includes(job.payType)) return false
    if (f.minHourlyPay > 0 && hourlyEquivalent(job) < f.minHourlyPay) return false
    if (!any(f.majorIds, job.majorIds)) return false
    if (!any(f.skillIds, [...job.requiredSkillIds, ...job.preferredSkillIds])) return false
    if (!any(f.certificationIds, job.preferredCertificationIds)) return false
    if (words.length > 0) {
      const haystack = [
        job.title,
        job.position,
        job.description,
        job.locationDetail,
        lk.companies.find((c) => c.userId === job.companyId)?.companyName ?? '',
        lk.categories.find((c) => c.id === job.categoryId)?.name ?? '',
        lk.regions.find((r) => r.id === job.regionId)?.name ?? '',
        ...[...job.requiredSkillIds, ...job.preferredSkillIds].map((s) => nameById(lk.skills, s)),
        // 기업이 직접 입력한 전공·자격증도 검색되게 합니다.
        ...[...job.majorIds, ...job.preferredCertificationIds].filter(isCustomId).map(customName),
      ]
        .join(' ')
        .toLowerCase()
      if (!words.every((w) => haystack.includes(w))) return false
    }
    return true
  })
}

export type SortKey = 'latest' | 'pay' | 'deadline' | 'match'

export const SORT_OPTIONS: { id: SortKey; label: string }[] = [
  { id: 'latest', label: '최신순' },
  { id: 'pay', label: '급여순' },
  { id: 'deadline', label: '마감 임박순' },
  { id: 'match', label: '매칭률순' },
]

export function sortJobs(
  jobs: JobPost[],
  sort: SortKey,
  scoreOf: (job: JobPost) => number | null = () => null,
  now: string = today(),
): JobPost[] {
  const list = [...jobs]
  const openFirst = (a: JobPost, b: JobPost) => Number(isJobOpen(b, now)) - Number(isJobOpen(a, now))
  switch (sort) {
    case 'latest':
      return list.sort((a, b) => openFirst(a, b) || b.createdAt.localeCompare(a.createdAt))
    case 'pay':
      return list.sort((a, b) => openFirst(a, b) || hourlyEquivalent(b) - hourlyEquivalent(a))
    case 'deadline':
      return list.sort((a, b) => openFirst(a, b) || a.deadline.localeCompare(b.deadline))
    case 'match':
      return list.sort(
        (a, b) => openFirst(a, b) || (scoreOf(b) ?? -1) - (scoreOf(a) ?? -1) || a.deadline.localeCompare(b.deadline),
      )
  }
}
