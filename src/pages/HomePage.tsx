import { useMemo, useState, type FormEvent, type ReactNode } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import {
  ArrowRight,
  Building2,
  ClipboardCheck,
  FilePlus2,
  GraduationCap,
  MapPin,
  Search,
  Sparkles,
  Target,
  UserRoundCheck,
  Users,
} from 'lucide-react'
import { BRAND } from '../config/brand'
import { useApp } from '../store/AppContext'
import { isJobOpen } from '../lib/jobs'
import { daysUntil } from '../lib/date'
import { JobGrid } from '../components/jobs/JobCard'
import { MatchDisclaimer } from '../components/jobs/Match'
import { CategoryIcon } from '../components/ui/CategoryIcon'
import { Badge, ButtonLink, EmptyState } from '../components/ui'

const QUICK_KEYWORDS = ['GIS', 'LiDAR', '드론', '산림조합', '산림청']

function SectionHeader({ title, description, to, linkLabel = '전체 보기' }: { title: string; description?: string; to?: string; linkLabel?: string }) {
  return (
    <div className="mb-4 flex items-end justify-between gap-4 sm:mb-5">
      <div>
        <h2 className="section-title">{title}</h2>
        {description && <p className="mt-1 text-sm text-slate-500">{description}</p>}
      </div>
      {to && (
        <Link to={to} className="flex shrink-0 items-center gap-1 text-sm font-medium text-brand-700 hover:text-brand-900">
          {linkLabel} <ArrowRight className="size-4" />
        </Link>
      )}
    </div>
  )
}

function Section({ children, muted }: { children: ReactNode; muted?: boolean }) {
  return (
    <section className={muted ? 'bg-canvas py-12 sm:py-14' : 'bg-surface py-12 sm:py-14'}>
      <div className="container-page">{children}</div>
    </section>
  )
}

export function HomePage() {
  const { db, mode, currentUser, studentProfile, matchFor } = useApp()
  const navigate = useNavigate()
  const [keyword, setKeyword] = useState('')
  const [region, setRegion] = useState('')

  const openJobs = useMemo(() => db.jobPosts.filter((j) => isJobOpen(j)), [db.jobPosts])
  const latest = useMemo(() => [...openJobs].sort((a, b) => b.createdAt.localeCompare(a.createdAt)).slice(0, 6), [openJobs])
  const closingSoon = useMemo(
    () =>
      openJobs
        .filter((j) => daysUntil(j.deadline) <= 7)
        .sort((a, b) => a.deadline.localeCompare(b.deadline))
        .slice(0, 3),
    [openJobs],
  )
  const recommended = useMemo(() => {
    if (!studentProfile) return []
    return openJobs
      .map((job) => ({ job, score: matchFor(job)?.score ?? 0 }))
      .filter((x) => x.score > 0)
      .sort((a, b) => b.score - a.score)
      .slice(0, 3)
      .map((x) => x.job)
  }, [openJobs, studentProfile, matchFor])

  const categoryCounts = useMemo(() => {
    const m = new Map<string, number>()
    openJobs.forEach((j) => m.set(j.categoryId, (m.get(j.categoryId) ?? 0) + 1))
    return m
  }, [openJobs])
  const regionCounts = useMemo(() => {
    const m = new Map<string, number>()
    openJobs.filter((j) => j.workType !== '원격 근무').forEach((j) => m.set(j.regionId, (m.get(j.regionId) ?? 0) + 1))
    return db.regions.map((r) => ({ region: r, count: m.get(r.id) ?? 0 })).sort((a, b) => b.count - a.count)
  }, [openJobs, db.regions])
  const remoteCount = openJobs.filter((j) => j.workType === '원격 근무').length

  const categories = db.jobCategories
    .filter((c) => c.industryId === BRAND.betaIndustryId)
    .sort((a, b) => a.order - b.order)

  const onSearch = (e: FormEvent) => {
    e.preventDefault()
    const params = new URLSearchParams()
    if (keyword.trim()) params.set('q', keyword.trim())
    if (region) params.set('region', region)
    navigate(`/jobs?${params.toString()}`)
  }

  return (
    <>
      {/* 메인 배너 + 통합 검색 */}
      <section className="bg-contour bg-brand-800">
        <div className="container-page py-12 sm:py-16">
          <Badge tone="brand" className="mb-4 !bg-white/10 !text-brand-100 !ring-white/20">
            <Sparkles className="size-3" /> 산림 분야 베타 서비스
          </Badge>
          <h1 className="text-3xl leading-tight font-bold tracking-tight text-white sm:text-4xl lg:text-[2.75rem]">
            {BRAND.heroTitle}
          </h1>
          <p className="mt-4 max-w-2xl text-base text-brand-100 sm:text-lg">{BRAND.heroDescription}</p>

          <form onSubmit={onSearch} className="mt-8 flex max-w-3xl flex-col gap-2 rounded-2xl bg-surface p-2 shadow-pop ring-1 ring-black/5 sm:flex-row">
            <label className="flex flex-1 items-center gap-2 px-3">
              <Search className="size-5 shrink-0 text-brand-500" aria-hidden />
              <span className="sr-only">검색어</span>
              <input
                value={keyword}
                onChange={(e) => setKeyword(e.target.value)}
                placeholder="직무, 기술, 기업명으로 검색 (예: LiDAR, 식생조사)"
                className="h-11 w-full text-base outline-none placeholder:text-slate-400"
              />
            </label>
            <label className="flex items-center gap-2 border-t border-slate-100 px-3 sm:border-t-0 sm:border-l">
              <MapPin className="size-5 shrink-0 text-brand-500" aria-hidden />
              <span className="sr-only">근무 지역</span>
              <select value={region} onChange={(e) => setRegion(e.target.value)} className="h-11 w-full bg-transparent text-sm outline-none sm:w-32">
                <option value="">전국</option>
                {db.regions.map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.shortName}
                  </option>
                ))}
              </select>
            </label>
            <button type="submit" className="h-11 rounded-xl bg-brand-700 px-6 font-semibold text-white transition-colors hover:bg-brand-600 active:bg-brand-900">
              검색
            </button>
          </form>
          <div className="mt-4 flex flex-wrap items-center gap-2 text-sm">
            <span className="text-brand-200">인기 키워드</span>
            {QUICK_KEYWORDS.map((k) => (
              <Link
                key={k}
                to={`/jobs?q=${encodeURIComponent(k)}`}
                className="rounded-full border border-white/20 bg-white/5 px-3 py-1 text-brand-50 transition-colors hover:border-brand-300 hover:bg-white/10 hover:text-white"
              >
                #{k}
              </Link>
            ))}
          </div>

          <dl className="mt-10 grid max-w-xl grid-cols-3 gap-4 border-t border-white/10 pt-6">
            {[
              { label: '모집 중 공고', value: openJobs.length },
              { label: '참여 기업', value: db.companyProfiles.length },
              { label: '등록 대학생', value: db.publicStats?.students ?? db.studentProfiles.length },
            ].map((s) => (
              <div key={s.label}>
                <dt className="text-xs text-brand-200 sm:text-sm">{s.label}</dt>
                <dd className="text-2xl font-bold text-white">{s.value}</dd>
              </div>
            ))}
          </dl>
        </div>
      </section>

      {/* 직무 카테고리 */}
      <Section>
        <SectionHeader title="직무별 카테고리" description={`산림 분야 ${categories.length}개 직무로 시작해 다른 전공 분야로 확장합니다.`} to="/jobs" />
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 sm:gap-3 lg:grid-cols-4">
          {categories.map((c) => (
            <Link
              key={c.id}
              to={`/jobs?category=${c.id}`}
              className="card flex items-center gap-3 p-3 transition-[border-color,background-color,box-shadow] hover:border-brand-300 hover:bg-brand-50/40 hover:shadow-card-hover sm:p-4"
            >
              <span className="grid size-10 shrink-0 place-items-center rounded-lg bg-brand-50 text-brand-700">
                <CategoryIcon name={c.icon} className="size-5" />
              </span>
              <span className="min-w-0">
                <span className="block truncate text-sm font-semibold text-slate-800">{c.name}</span>
                <span className="text-xs text-slate-500">{categoryCounts.get(c.id) ?? 0}건 모집 중</span>
              </span>
            </Link>
          ))}
        </div>
      </Section>

      {/* 맞춤 추천 */}
      <Section muted>
        <SectionHeader
          title={studentProfile ? `${studentProfile.name}님을 위한 추천 아르바이트` : '전공 맞춤 추천 아르바이트'}
          description="전공·보유 기술·희망 지역·근무 가능 일정·자격증을 비교한 규칙 기반 추천입니다."
          to="/recommend"
          linkLabel="맞춤 공고 더 보기"
        />
        {currentUser?.role === 'student' ? (
          recommended.length > 0 ? (
            <>
              <JobGrid jobs={recommended} showReasons />
              <MatchDisclaimer className="mt-4" />
            </>
          ) : (
            <EmptyState
              icon={<Target className="size-8" />}
              title="추천할 공고를 찾으려면 프로필이 필요해요"
              description="전공과 보유 기술을 등록하면 적합한 공고를 추천해 드립니다."
              action={<ButtonLink to="/me/profile">프로필 등록하기</ButtonLink>}
            />
          )
        ) : (
          <div className="card flex flex-col items-start gap-4 p-6 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-start gap-4">
              <span className="grid size-12 shrink-0 place-items-center rounded-xl bg-brand-100 text-brand-800">
                <GraduationCap className="size-6" />
              </span>
              <div>
                <p className="font-bold text-slate-900">대학생 계정으로 전환하면 매칭률과 추천 이유를 확인할 수 있어요</p>
                <p className="mt-1 text-sm text-slate-500">예: "산림자원학 전공 일치 · 흉고직경 측정 역량 보유 · 강원특별자치도 근무 가능"</p>
              </div>
            </div>
            <ButtonLink to={mode === 'supabase' ? '/signup/student' : '/login'} className="w-full sm:w-auto">
              {mode === 'supabase' ? '대학생으로 가입하기' : '대학생 데모 계정 체험'}
            </ButtonLink>
          </div>
        )}
      </Section>

      {/* 신규 공고 */}
      <Section>
        <SectionHeader title="신규 등록 공고" to="/jobs?sort=latest" />
        {latest.length > 0 ? (
          <JobGrid jobs={latest} />
        ) : (
          <EmptyState
            title="아직 모집 중인 공고가 없습니다."
            description="첫 공고를 등록하는 기업이 되어 보세요. 새 공고가 올라오면 이곳에 표시됩니다."
            action={<ButtonLink to={currentUser?.role === 'company' ? '/company/jobs/new' : '/business'}>채용 공고 등록</ButtonLink>}
          />
        )}
      </Section>

      {/* 마감 임박 + 지역별 */}
      <Section muted>
        <div className="grid gap-10 lg:grid-cols-[2fr_1fr]">
          <div>
            <SectionHeader title="마감 임박 공고" description="7일 이내 모집이 마감됩니다." to="/jobs?sort=deadline" />
            {closingSoon.length > 0 ? (
              <JobGrid jobs={closingSoon} />
            ) : (
              <EmptyState title="7일 이내 마감되는 공고가 없습니다." />
            )}
          </div>
          <div>
            <SectionHeader title="지역별 공고" />
            <div className="card divide-y divide-slate-100">
              {regionCounts
                .filter((r) => r.count > 0)
                .map(({ region, count }) => (
                  <Link key={region.id} to={`/jobs?region=${region.id}`} className="flex items-center justify-between px-4 py-3 text-sm hover:bg-slate-50">
                    <span className="flex items-center gap-2 text-slate-700">
                      <MapPin className="size-4 text-slate-400" /> {region.name}
                    </span>
                    <span className="font-semibold text-brand-700">{count}건</span>
                  </Link>
                ))}
              {openJobs.length === 0 && <p className="px-4 py-6 text-center text-sm text-slate-400">모집 중인 공고가 없습니다.</p>}
              {remoteCount > 0 && (
                <Link to="/jobs?workType=원격 근무" className="flex items-center justify-between px-4 py-3 text-sm hover:bg-slate-50">
                  <span className="text-slate-700">원격(재택) 근무</span>
                  <span className="font-semibold text-brand-700">{remoteCount}건</span>
                </Link>
              )}
            </div>
          </div>
        </div>
      </Section>

      {/* 기업 안내 */}
      <Section>
        <div className="bg-contour overflow-hidden rounded-2xl bg-brand-700 px-6 py-10 text-white sm:px-10">
          <div className="flex flex-col gap-6 md:flex-row md:items-center md:justify-between">
            <div>
              <p className="text-sm font-medium text-brand-200">기업 담당자이신가요?</p>
              <h2 className="mt-2 text-2xl font-bold sm:text-3xl">전공 역량을 갖춘 대학생을 빠르게 만나보세요</h2>
              <p className="mt-3 max-w-xl text-sm text-brand-100">
                공고를 등록하면 지원자의 전공·보유 기술·자격증과 공고 조건의 적합도를 한눈에 비교할 수 있습니다.
              </p>
            </div>
            <div className="flex flex-col gap-2 sm:flex-row">
              <ButtonLink to={currentUser?.role === 'company' ? '/company/jobs/new' : '/business'} size="lg" className="bg-white !text-brand-900 hover:bg-brand-50">
                <FilePlus2 className="size-5" /> 채용 공고 등록
              </ButtonLink>
              <ButtonLink to="/business" variant="ghost" size="lg" className="!text-white hover:bg-white/10">
                기업 서비스 안내
              </ButtonLink>
            </div>
          </div>
        </div>
      </Section>

      {/* 이용 방법 */}
      <Section muted>
        <SectionHeader title="서비스 이용 방법" />
        <div className="grid gap-6 md:grid-cols-2">
          <HowTo
            title="대학생"
            icon={<GraduationCap className="size-5" />}
            steps={[
              { icon: <UserRoundCheck className="size-4" />, text: '전공·보유 기술·자격증·근무 가능 일정을 프로필에 등록합니다.' },
              { icon: <Target className="size-4" />, text: '매칭률과 추천 이유로 나에게 맞는 공고를 확인합니다.' },
              { icon: <ClipboardCheck className="size-4" />, text: '지원 후 마이페이지에서 검토·선발 결과를 확인합니다.' },
            ]}
          />
          <HowTo
            title="기업"
            icon={<Building2 className="size-5" />}
            steps={[
              { icon: <FilePlus2 className="size-4" />, text: '직무·관련 전공·필요 기술·자격증을 포함해 공고를 등록합니다.' },
              { icon: <Users className="size-4" />, text: '지원자의 전공과 역량, 조건 적합도를 비교합니다.' },
              { icon: <ClipboardCheck className="size-4" />, text: '지원자를 검토하고 선발·미선발을 처리합니다.' },
            ]}
          />
        </div>
      </Section>

      {/* 산업 확장 */}
      <Section>
        <SectionHeader title="전공 분야 확장 계획" description="산림 분야 베타를 시작으로 다양한 전공 분야로 확장합니다." />
        <div className="flex flex-wrap gap-2">
          {[...db.industries]
            .sort((a, b) => a.order - b.order)
            .map((ind) => (
              <span
                key={ind.id}
                className={
                  ind.active
                    ? 'rounded-full bg-brand-700 px-4 py-2 text-sm font-semibold text-white'
                    : 'rounded-full border border-slate-200 px-4 py-2 text-sm text-slate-500'
                }
              >
                {ind.name}
                <span className="ml-1.5 text-xs opacity-80">{ind.active ? '베타 운영 중' : '준비 중'}</span>
              </span>
            ))}
        </div>
      </Section>
    </>
  )
}

function HowTo({ title, icon, steps }: { title: string; icon: ReactNode; steps: { icon: ReactNode; text: string }[] }) {
  return (
    <div className="card p-6">
      <p className="flex items-center gap-2 font-bold text-slate-900">
        <span className="grid size-8 place-items-center rounded-lg bg-brand-50 text-brand-700">{icon}</span>
        {title}
      </p>
      <ol className="mt-5 space-y-4">
        {steps.map((s, i) => (
          <li key={i} className="flex items-start gap-3 text-sm text-slate-600">
            <span className="grid size-6 shrink-0 place-items-center rounded-full bg-slate-100 text-xs font-bold text-slate-700">{i + 1}</span>
            <span className="pt-0.5">{s.text}</span>
          </li>
        ))}
      </ol>
    </div>
  )
}
