import { Link } from 'react-router-dom'
import { Bookmark, CalendarDays, MapPin, Wallet } from 'lucide-react'
import type { JobPost } from '../../types'
import { useApp } from '../../store/AppContext'
import { useBookmark } from '../../store/hooks'
import { companyOf, nameById, namesByIds, regionShort } from '../../lib/lookup'
import { deadlineLabel, formatPay, isJobOpen, periodLabel } from '../../lib/jobs'
import { daysUntil, formatShortDate } from '../../lib/date'
import { Badge, SampleBadge, Tag, cn } from '../ui'
import { MatchBadge } from './Match'

/** "강원특별자치도 춘천시 일원" → "강원 춘천시" */
function districtLabel(region: string, detail: string): string {
  const district = detail
    .split(/[\s·,()]+/)
    .slice(1)
    .find((t) => /^[가-힣]+[시군구]$/.test(t))
  return district ? `${region} ${district}` : region
}

export function JobCard({
  job,
  showMatch = true,
  showReasons = false,
}: {
  job: JobPost
  showMatch?: boolean
  showReasons?: boolean
}) {
  const { db, studentProfile, matchFor } = useApp()
  const { isSaved, toggle, canBookmark } = useBookmark()
  const company = companyOf(db, job.companyId)
  const match = showMatch ? matchFor(job) : null
  const open = isJobOpen(job)
  const dday = daysUntil(job.deadline)
  const urgent = open && dday <= 3
  const saved = isSaved(job.id)
  const mySkills = new Set(studentProfile?.skillIds ?? [])
  const skills = [...job.requiredSkillIds, ...job.preferredSkillIds.filter((s) => !job.requiredSkillIds.includes(s))]

  return (
    <article
      className={cn(
        'card group relative flex h-full flex-col p-4 transition-[border-color,box-shadow] hover:border-brand-300 hover:shadow-card-hover sm:p-5',
        !open && 'opacity-70',
      )}
    >
      <div className="flex items-start justify-between gap-2">
        <div className="flex min-w-0 flex-wrap items-center gap-1.5">
          <span className="truncate text-sm text-slate-500">{company?.companyName ?? '알 수 없는 기업'}</span>
          {job.isSample && <SampleBadge />}
        </div>
        {canBookmark && (
          <button
            type="button"
            onClick={() => toggle(job.id)}
            className={cn(
              'relative z-10 -mt-1 -mr-1 rounded-md p-1.5 transition-colors hover:bg-brand-50 hover:text-brand-700',
              saved ? 'text-brand-700' : 'text-slate-400',
            )}
            aria-pressed={saved}
            aria-label={saved ? '관심 공고 해제' : '관심 공고 저장'}
          >
            <Bookmark className={cn('size-5', saved && 'fill-current')} />
          </button>
        )}
      </div>

      <h3 className="mt-1 line-clamp-2 leading-snug font-bold text-slate-900 group-hover:text-brand-700">
        <Link to={`/jobs/${job.id}`} className="after:absolute after:inset-0">
          {job.title}
        </Link>
      </h3>

      <div className="mt-2 flex flex-wrap items-center gap-1.5">
        <Badge tone="brand">{nameById(db.jobCategories, job.categoryId)}</Badge>
        <Badge>{job.workType}</Badge>
        {match && <MatchBadge score={match.score} size="sm" />}
      </div>

      <dl className="mt-3 space-y-1 text-sm text-slate-600">
        <div className="flex items-center gap-1.5">
          <MapPin className="size-4 shrink-0 text-brand-400" aria-hidden />
          <dt className="sr-only">근무 지역</dt>
          <dd className="truncate">
            {job.workType === '원격 근무' ? '원격(재택) 근무' : districtLabel(regionShort(db, job.regionId), job.locationDetail)}
          </dd>
        </div>
        <div className="flex items-center gap-1.5">
          <Wallet className="size-4 shrink-0 text-brand-400" aria-hidden />
          <dt className="sr-only">급여</dt>
          <dd className="font-semibold text-brand-800">{formatPay(job)}</dd>
        </div>
        <div className="flex items-center gap-1.5">
          <CalendarDays className="size-4 shrink-0 text-brand-400" aria-hidden />
          <dt className="sr-only">근무 기간</dt>
          <dd>
            {formatShortDate(job.startDate)}~{formatShortDate(job.endDate)} ({periodLabel(job)})
          </dd>
        </div>
      </dl>

      <p className="mt-3 truncate text-xs text-slate-500">
        관련 전공: {namesByIds(db.majors, job.majorIds).slice(0, 3).join(', ') || '전공 무관'}
      </p>

      {skills.length > 0 && (
        <div className="mt-2 flex flex-wrap gap-1">
          {skills.slice(0, 4).map((s) => (
            <Tag key={s} highlight={mySkills.has(s)}>
              {nameById(db.skills, s)}
            </Tag>
          ))}
          {skills.length > 4 && <Tag>+{skills.length - 4}</Tag>}
        </div>
      )}

      {showReasons && match && match.reasons.length > 0 && (
        <ul className="mt-3 space-y-0.5 rounded-lg border border-brand-100 bg-brand-50 px-3 py-2 text-xs text-brand-800">
          {match.reasons.slice(0, 3).map((r) => (
            <li key={r}>✓ {r}</li>
          ))}
        </ul>
      )}

      <div className="min-h-4 flex-1" aria-hidden />
      <div className="flex items-center justify-between border-t border-slate-100 pt-3 text-xs">
        <span className="text-slate-500">마감 {formatShortDate(job.deadline)}</span>
        <span className={cn('font-semibold', urgent ? 'text-error' : open ? 'text-brand-700' : 'text-slate-400')}>
          {deadlineLabel(job)}
        </span>
      </div>
    </article>
  )
}

export function JobGrid({ jobs, showMatch, showReasons }: { jobs: JobPost[]; showMatch?: boolean; showReasons?: boolean }) {
  return (
    <div className="grid gap-3 sm:grid-cols-2 sm:gap-4 lg:grid-cols-3">
      {jobs.map((job) => (
        <JobCard key={job.id} job={job} showMatch={showMatch} showReasons={showReasons} />
      ))}
    </div>
  )
}
