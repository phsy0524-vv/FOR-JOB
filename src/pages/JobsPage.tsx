import { useMemo, useState, type ReactNode } from 'react'
import { useSearchParams } from 'react-router-dom'
import { RotateCcw, Search, SearchX, SlidersHorizontal, X } from 'lucide-react'
import { useApp } from '../store/AppContext'
import {
  EMPTY_FILTERS,
  MIN_PAY_OPTIONS,
  PAY_TYPE_LABEL,
  PERIOD_OPTIONS,
  SORT_OPTIONS,
  countActiveFilters,
  filterJobs,
  sortJobs,
  type JobFilters,
  type PeriodId,
  type SortKey,
} from '../lib/jobs'
import { nameById, toOptions } from '../lib/lookup'
import { WORK_TYPES, type PayType, type WorkType } from '../types'
import { JobGrid } from '../components/jobs/JobCard'
import { MatchDisclaimer } from '../components/jobs/Match'
import { Button, ChipGroup, EmptyState, Modal, MultiSelect, Toggle, cn } from '../components/ui'

// ───────────── URL ↔ 필터 ─────────────

const list = (v: string | null) => (v ? v.split(',').filter(Boolean) : [])

function parseFilters(sp: URLSearchParams): JobFilters {
  return {
    keyword: sp.get('q') ?? '',
    regionIds: list(sp.get('region')),
    categoryIds: list(sp.get('category')),
    periods: list(sp.get('period')) as PeriodId[],
    workTypes: list(sp.get('workType')).filter((w): w is WorkType => (WORK_TYPES as readonly string[]).includes(w)),
    payTypes: list(sp.get('payType')) as PayType[],
    minHourlyPay: Number(sp.get('minPay')) || 0,
    majorIds: list(sp.get('major')),
    skillIds: list(sp.get('skill')),
    certificationIds: list(sp.get('cert')),
    includeClosed: sp.get('closed') === '1',
  }
}

function toParams(f: JobFilters, sort: SortKey): URLSearchParams {
  const sp = new URLSearchParams()
  const set = (k: string, v: string[] | string) => {
    const s = Array.isArray(v) ? v.join(',') : v
    if (s) sp.set(k, s)
  }
  set('q', f.keyword.trim())
  set('region', f.regionIds)
  set('category', f.categoryIds)
  set('period', f.periods)
  set('workType', f.workTypes)
  set('payType', f.payTypes)
  if (f.minHourlyPay) sp.set('minPay', String(f.minHourlyPay))
  set('major', f.majorIds)
  set('skill', f.skillIds)
  set('cert', f.certificationIds)
  if (f.includeClosed) sp.set('closed', '1')
  if (sort !== 'latest') sp.set('sort', sort)
  return sp
}

// ───────────── 필터 패널 ─────────────

function FilterGroup({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="border-b border-slate-100 py-4 last:border-b-0">
      <p className="mb-2.5 text-sm font-semibold text-slate-800">{title}</p>
      {children}
    </div>
  )
}

function FilterPanel({ filters, onChange }: { filters: JobFilters; onChange: (f: JobFilters) => void }) {
  const { db } = useApp()
  const set = <K extends keyof JobFilters>(key: K, value: JobFilters[K]) => onChange({ ...filters, [key]: value })
  const categories = [...db.jobCategories].sort((a, b) => a.order - b.order)
  return (
    <div>
      <FilterGroup title="근무 지역">
        <ChipGroup
          options={db.regions.map((r) => ({ id: r.id, label: r.shortName }))}
          value={filters.regionIds}
          onChange={(v) => set('regionIds', v)}
        />
      </FilterGroup>
      <FilterGroup title="직무 분야">
        <ChipGroup options={categories.map((c) => ({ id: c.id, label: c.name }))} value={filters.categoryIds} onChange={(v) => set('categoryIds', v)} />
      </FilterGroup>
      <FilterGroup title="근무 기간">
        <ChipGroup options={PERIOD_OPTIONS.map((p) => ({ id: p.id, label: p.label }))} value={filters.periods} onChange={(v) => set('periods', v)} />
      </FilterGroup>
      <FilterGroup title="근무 형태">
        <ChipGroup options={WORK_TYPES.map((w) => ({ id: w, label: w }))} value={filters.workTypes} onChange={(v) => set('workTypes', v)} />
      </FilterGroup>
      <FilterGroup title="급여 조건">
        <ChipGroup
          options={(Object.keys(PAY_TYPE_LABEL) as PayType[]).map((p) => ({ id: p, label: PAY_TYPE_LABEL[p] }))}
          value={filters.payTypes}
          onChange={(v) => set('payTypes', v)}
        />
        <select
          aria-label="최소 급여(시급 환산)"
          className="input mt-2.5"
          value={filters.minHourlyPay}
          onChange={(e) => set('minHourlyPay', Number(e.target.value))}
        >
          {MIN_PAY_OPTIONS.map((o) => (
            <option key={o.value} value={o.value}>
              {o.label}
            </option>
          ))}
        </select>
        <p className="mt-1.5 text-xs text-slate-400">일급·월급·건별 급여는 근무 시간 기준으로 시급 환산해 비교합니다.</p>
      </FilterGroup>
      <FilterGroup title="관련 전공">
        <MultiSelect options={toOptions(db.majors)} value={filters.majorIds} onChange={(v) => set('majorIds', v)} placeholder="전공 선택" />
      </FilterGroup>
      <FilterGroup title="필요 기술">
        <MultiSelect options={toOptions(db.skills)} value={filters.skillIds} onChange={(v) => set('skillIds', v)} placeholder="기술 선택" />
      </FilterGroup>
      <FilterGroup title="필요 자격증">
        <MultiSelect
          options={db.certifications.map((c) => ({ id: c.id, label: c.name }))}
          value={filters.certificationIds}
          onChange={(v) => set('certificationIds', v)}
          placeholder="자격증 선택"
        />
      </FilterGroup>
      <FilterGroup title="기타">
        <Toggle label="마감된 공고 포함" checked={filters.includeClosed} onChange={(v) => set('includeClosed', v)} />
      </FilterGroup>
    </div>
  )
}

function KeywordSearch({ initial, onSearch }: { initial: string; onSearch: (keyword: string) => void }) {
  const [draft, setDraft] = useState(initial)
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault()
        onSearch(draft)
      }}
      className="mb-4 flex gap-2"
      role="search"
    >
      <label className="relative flex-1">
        <span className="sr-only">공고 검색</span>
        <Search className="absolute top-1/2 left-3 size-4 -translate-y-1/2 text-slate-400" aria-hidden />
        <input value={draft} onChange={(e) => setDraft(e.target.value)} placeholder="공고명, 기업명, 기술, 지역 검색" className="input h-11 pl-9" />
      </label>
      <Button type="submit" size="lg" className="h-11">
        검색
      </Button>
    </form>
  )
}

// ───────────── 페이지 ─────────────

export function JobsPage() {
  const { db, mode, currentUser, matchFor } = useApp()
  const [searchParams, setSearchParams] = useSearchParams()
  const filters = useMemo(() => parseFilters(searchParams), [searchParams])
  const isStudent = currentUser?.role === 'student'
  const requestedSort = (searchParams.get('sort') as SortKey) || 'latest'
  const sort: SortKey = SORT_OPTIONS.some((o) => o.id === requestedSort) ? requestedSort : 'latest'
  const [mobileFilterOpen, setMobileFilterOpen] = useState(false)

  const update = (f: JobFilters, s: SortKey = sort) => setSearchParams(toParams(f, s), { replace: true })

  const results = useMemo(() => {
    const filtered = filterJobs(db.jobPosts, filters, {
      companies: db.companyProfiles,
      categories: db.jobCategories,
      regions: db.regions,
      skills: db.skills,
    })
    return sortJobs(filtered, sort, (job) => matchFor(job)?.score ?? null)
  }, [db, filters, sort, matchFor])

  const activeCount = countActiveFilters(filters)

  const chips: { key: string; label: string; remove: () => void }[] = [
    ...filters.regionIds.map((id) => ({ key: `r-${id}`, label: db.regions.find((r) => r.id === id)?.shortName ?? id, remove: () => update({ ...filters, regionIds: filters.regionIds.filter((x) => x !== id) }) })),
    ...filters.categoryIds.map((id) => ({ key: `c-${id}`, label: nameById(db.jobCategories, id), remove: () => update({ ...filters, categoryIds: filters.categoryIds.filter((x) => x !== id) }) })),
    ...filters.periods.map((id) => ({ key: `p-${id}`, label: PERIOD_OPTIONS.find((p) => p.id === id)?.label ?? id, remove: () => update({ ...filters, periods: filters.periods.filter((x) => x !== id) }) })),
    ...filters.workTypes.map((id) => ({ key: `w-${id}`, label: id, remove: () => update({ ...filters, workTypes: filters.workTypes.filter((x) => x !== id) }) })),
    ...filters.payTypes.map((id) => ({ key: `pt-${id}`, label: PAY_TYPE_LABEL[id], remove: () => update({ ...filters, payTypes: filters.payTypes.filter((x) => x !== id) }) })),
    ...(filters.minHourlyPay ? [{ key: 'minPay', label: `시급 환산 ${filters.minHourlyPay.toLocaleString()}원↑`, remove: () => update({ ...filters, minHourlyPay: 0 }) }] : []),
    ...filters.majorIds.map((id) => ({ key: `m-${id}`, label: nameById(db.majors, id), remove: () => update({ ...filters, majorIds: filters.majorIds.filter((x) => x !== id) }) })),
    ...filters.skillIds.map((id) => ({ key: `s-${id}`, label: nameById(db.skills, id), remove: () => update({ ...filters, skillIds: filters.skillIds.filter((x) => x !== id) }) })),
    ...filters.certificationIds.map((id) => ({ key: `ce-${id}`, label: nameById(db.certifications, id), remove: () => update({ ...filters, certificationIds: filters.certificationIds.filter((x) => x !== id) }) })),
    ...(filters.includeClosed ? [{ key: 'closed', label: '마감 포함', remove: () => update({ ...filters, includeClosed: false }) }] : []),
  ]

  return (
    <div className="container-page py-8">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-slate-900">아르바이트 공고</h1>
        <p className="mt-1 text-sm text-slate-500">전공과 역량을 살릴 수 있는 산림 분야 아르바이트를 찾아보세요.{mode === 'local' && ' (모든 공고는 시연용 가상 데이터)'}</p>
      </div>

      {/* key로 URL 검색어가 바뀔 때 입력값을 다시 맞춥니다 */}
      <KeywordSearch key={filters.keyword} initial={filters.keyword} onSearch={(keyword) => update({ ...filters, keyword })} />

      <div className="grid gap-6 lg:grid-cols-[280px_1fr]">
        <aside className="hidden lg:block">
          <div className="card sticky top-20 max-h-[calc(100vh-6rem)] overflow-y-auto px-4">
            <div className="flex items-center justify-between border-b border-slate-100 py-3">
              <p className="font-bold text-slate-900">상세 필터</p>
              {activeCount > 0 && (
                <button onClick={() => update({ ...EMPTY_FILTERS, keyword: filters.keyword })} className="flex items-center gap-1 text-xs text-slate-500 hover:text-slate-800">
                  <RotateCcw className="size-3" /> 초기화
                </button>
              )}
            </div>
            <FilterPanel filters={filters} onChange={(f) => update(f)} />
          </div>
        </aside>

        <div className="min-w-0">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
            <p className="text-sm text-slate-600">
              총 <strong className="text-slate-900">{results.length}</strong>건
            </p>
            <div className="flex items-center gap-2">
              <Button variant="outline" size="sm" className="lg:hidden" onClick={() => setMobileFilterOpen(true)}>
                <SlidersHorizontal className="size-4" /> 필터{activeCount > 0 && ` ${activeCount}`}
              </Button>
              <div className="flex rounded-lg border border-slate-200 p-0.5" role="radiogroup" aria-label="정렬">
                {SORT_OPTIONS.map((o) => {
                  const disabled = o.id === 'match' && !isStudent
                  return (
                    <button
                      key={o.id}
                      role="radio"
                      aria-checked={sort === o.id}
                      disabled={disabled}
                      title={disabled ? '대학생 계정에서 사용할 수 있습니다' : undefined}
                      onClick={() => update(filters, o.id)}
                      className={cn(
                        'rounded-md px-2.5 py-1 text-xs font-medium sm:text-sm',
                        sort === o.id ? 'bg-brand-700 text-white' : 'text-slate-600 hover:bg-slate-100 disabled:text-slate-300 disabled:hover:bg-transparent',
                      )}
                    >
                      {o.label}
                    </button>
                  )
                })}
              </div>
            </div>
          </div>

          {chips.length > 0 && (
            <div className="mb-4 flex flex-wrap gap-1.5">
              {chips.map((c) => (
                <button key={c.key} onClick={c.remove} className="inline-flex items-center gap-1 rounded-full bg-brand-50 px-2.5 py-1 text-xs text-brand-800 hover:bg-brand-100">
                  {c.label} <X className="size-3" aria-label="제거" />
                </button>
              ))}
            </div>
          )}

          {isStudent && <MatchDisclaimer className="mb-3" />}

          {results.length > 0 ? (
            <JobGrid jobs={results} />
          ) : (
            <EmptyState
              icon={<SearchX className="size-8" />}
              title="조건에 맞는 공고가 없습니다"
              description="검색어를 바꾸거나 필터를 줄여 보세요."
              action={
                <Button variant="outline" onClick={() => update(EMPTY_FILTERS)}>
                  <RotateCcw className="size-4" /> 검색 조건 초기화
                </Button>
              }
            />
          )}
        </div>
      </div>

      <Modal
        open={mobileFilterOpen}
        onClose={() => setMobileFilterOpen(false)}
        title="상세 필터"
        footer={
          <>
            <Button variant="outline" onClick={() => update({ ...EMPTY_FILTERS, keyword: filters.keyword })}>
              초기화
            </Button>
            <Button onClick={() => setMobileFilterOpen(false)}>{results.length}건 보기</Button>
          </>
        }
      >
        <FilterPanel filters={filters} onChange={(f) => update(f)} />
      </Modal>
    </div>
  )
}
