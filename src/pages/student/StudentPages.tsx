import { useMemo, useState, type FormEvent, type ReactNode } from 'react'
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom'
import { Award, Bookmark, CalendarCheck, ClipboardList, MapPin, PartyPopper, Pencil, Sparkles, Wrench } from 'lucide-react'
import { useApp } from '../../store/AppContext'
import { OTHER_CERT_MAX, cancelApplication, splitOtherCertifications, updateStudentProfile, validateStudentProfile } from '../../services/operations'
import { APPLICATION_STATUS, GRADE_OPTIONS, companyOf, gradeLabel, namesByIds, toOptions } from '../../lib/lookup'
import { formatDateTime, formatWeekdays, WEEKDAYS } from '../../lib/date'
import { deadlineLabel, formatPay, isJobOpen } from '../../lib/jobs'
import type { ApplicationStatus, StudentProfile, Weekday } from '../../types'
import { JobGrid } from '../../components/jobs/JobCard'
import { MatchBadge, MatchDisclaimer } from '../../components/jobs/Match'
import { DeleteAccountSection } from '../../components/account/DeleteAccountSection'
import { Badge, Button, ButtonLink, ChipGroup, EmptyState, Field, MultiSelect, SampleBadge, StatCard, Tag, cn } from '../../components/ui'

type Tab = 'recommend' | 'bookmarks' | 'applications'

export function StudentMyPage() {
  const { db, currentUser, studentProfile, matchFor, mutate } = useApp()
  const [searchParams, setSearchParams] = useSearchParams()
  const tab = (['recommend', 'bookmarks', 'applications'] as Tab[]).find((t) => t === searchParams.get('tab')) ?? 'applications'
  const [statusFilter, setStatusFilter] = useState<ApplicationStatus | 'all'>('all')
  const userId = currentUser!.id
  const profile = studentProfile!

  const applications = useMemo(
    () => db.applications.filter((a) => a.studentId === userId).sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
    [db.applications, userId],
  )
  const bookmarkedJobs = useMemo(
    () =>
      db.bookmarks
        .filter((b) => b.studentId === userId)
        .map((b) => db.jobPosts.find((j) => j.id === b.jobId))
        .filter((j) => j !== undefined),
    [db.bookmarks, db.jobPosts, userId],
  )
  const recommended = useMemo(
    () =>
      db.jobPosts
        .filter((j) => isJobOpen(j) && !applications.some((a) => a.jobId === j.id))
        .map((job) => ({ job, score: matchFor(job)?.score ?? 0 }))
        .filter((x) => x.score > 0)
        .sort((a, b) => b.score - a.score)
        .slice(0, 6)
        .map((x) => x.job),
    [db.jobPosts, applications, matchFor],
  )

  const countBy = (s: ApplicationStatus) => applications.filter((a) => a.status === s).length
  const accepted = applications.filter((a) => a.status === 'accepted')
  const profileErrors = validateStudentProfile(profile)
  const profileIncomplete = Object.keys(profileErrors).length > 0
  const visibleApps = statusFilter === 'all' ? applications : applications.filter((a) => a.status === statusFilter)

  const setTab = (t: Tab) => setSearchParams({ tab: t }, { replace: true })

  return (
    <div className="container-page py-8">
      <h1 className="text-2xl font-bold text-slate-900">마이페이지</h1>

      {profileIncomplete && (
        <div className="mt-4 flex flex-col gap-3 rounded-xl border border-amber-200 bg-amber-50 p-4 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-sm text-amber-900">프로필을 완성해야 공고에 지원할 수 있고, 맞춤 추천 정확도가 높아집니다.</p>
          <ButtonLink to="/me/profile" size="sm">
            프로필 완성하기
          </ButtonLink>
        </div>
      )}

      {accepted.length > 0 && (
        <div className="mt-4 flex items-start gap-3 rounded-xl border border-brand-200 bg-brand-50 p-4 text-sm text-brand-900">
          <PartyPopper className="mt-0.5 size-5 shrink-0" aria-hidden />
          <p>
            <strong>축하합니다!</strong>{' '}
            {accepted
              .map((a) => db.jobPosts.find((j) => j.id === a.jobId)?.title)
              .filter(Boolean)
              .join(', ')}{' '}
            공고에 선발되었습니다. (시연용 결과이며 실제 채용이 아닙니다)
          </p>
        </div>
      )}

      <div className="mt-6 grid gap-6 lg:grid-cols-[320px_1fr]">
        {/* 프로필 */}
        <aside className="space-y-4">
          <div className="card p-5">
            <div className="flex items-start justify-between gap-2">
              <div>
                <p className="text-lg font-bold text-slate-900">{profile.name}</p>
                <p className="text-sm text-slate-500">
                  {profile.university || '대학교 미등록'} · {gradeLabel(profile.grade)}
                </p>
              </div>
              <ButtonLink to="/me/profile" variant="outline" size="sm" aria-label="프로필 수정">
                <Pencil className="size-3.5" /> 수정
              </ButtonLink>
            </div>
            {currentUser?.isSample && <SampleBadge />}
            <dl className="mt-4 space-y-3 text-sm">
              <ProfileRow icon={<Sparkles className="size-4" />} label="전공">
                {namesByIds(db.majors, profile.majorIds).join(', ') || '미등록'}
              </ProfileRow>
              <ProfileRow icon={<Wrench className="size-4" />} label="보유 기술">
                {profile.skillIds.length ? (
                  <span className="flex flex-wrap gap-1">
                    {namesByIds(db.skills, profile.skillIds).map((s) => (
                      <Tag key={s}>{s}</Tag>
                    ))}
                  </span>
                ) : (
                  '미등록'
                )}
              </ProfileRow>
              <ProfileRow icon={<Award className="size-4" />} label="자격증">
                {[...namesByIds(db.certifications, profile.certificationIds), ...splitOtherCertifications(profile.otherCertifications)].join(', ') || '없음'}
              </ProfileRow>
              <ProfileRow icon={<MapPin className="size-4" />} label="희망 지역">
                {profile.preferredRegionIds.map((r) => db.regions.find((x) => x.id === r)?.shortName).join(', ') || '미등록'}
              </ProfileRow>
              <ProfileRow icon={<CalendarCheck className="size-4" />} label="근무 가능">
                {profile.availableDays.length ? formatWeekdays(profile.availableDays) : '미등록'}
              </ProfileRow>
            </dl>
          </div>
        </aside>

        <div className="min-w-0">
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <StatCard label="지원 완료" value={countBy('applied')} icon={<ClipboardList className="size-5" />} />
            <StatCard label="검토 중" value={countBy('reviewing')} icon={<ClipboardList className="size-5" />} />
            <StatCard label="선발 완료" value={countBy('accepted')} icon={<PartyPopper className="size-5" />} />
            <StatCard label="관심 공고" value={bookmarkedJobs.length} icon={<Bookmark className="size-5" />} />
          </div>

          <div className="mt-6 flex gap-1 border-b border-slate-200" role="tablist">
            {(
              [
                ['applications', `지원 현황 (${applications.length})`],
                ['recommend', '추천 공고'],
                ['bookmarks', `관심 공고 (${bookmarkedJobs.length})`],
              ] as [Tab, string][]
            ).map(([t, label]) => (
              <button
                key={t}
                role="tab"
                aria-selected={tab === t}
                onClick={() => setTab(t)}
                className={cn(
                  '-mb-px border-b-2 px-3 py-2.5 text-sm font-semibold sm:px-4',
                  tab === t ? 'border-brand-700 text-brand-800' : 'border-transparent text-slate-500 hover:text-slate-800',
                )}
              >
                {label}
              </button>
            ))}
          </div>

          <div className="mt-5">
            {tab === 'applications' && (
              <>
                <ChipGroup
                  single
                  options={[
                    { id: 'all', label: `전체 ${applications.length}` },
                    ...(Object.keys(APPLICATION_STATUS) as ApplicationStatus[]).map((s) => ({ id: s, label: `${APPLICATION_STATUS[s].label} ${countBy(s)}` })),
                  ]}
                  value={[statusFilter]}
                  onChange={(v) => setStatusFilter((v[0] as ApplicationStatus | 'all') ?? 'all')}
                />
                <div className="mt-4 space-y-2">
                  {visibleApps.length === 0 ? (
                    <EmptyState
                      icon={<ClipboardList className="size-8" />}
                      title={applications.length === 0 ? '아직 지원한 공고가 없습니다' : '해당 상태의 지원 내역이 없습니다'}
                      action={applications.length === 0 ? <ButtonLink to="/recommend">맞춤 공고 보러 가기</ButtonLink> : undefined}
                    />
                  ) : (
                    visibleApps.map((a) => {
                      const job = db.jobPosts.find((j) => j.id === a.jobId)
                      const st = APPLICATION_STATUS[a.status]
                      return (
                        <div key={a.id} className="card flex flex-col gap-3 p-4 sm:flex-row sm:items-center">
                          <div className="min-w-0 flex-1">
                            <p className="text-xs text-slate-500">{job ? companyOf(db, job.companyId)?.companyName : '삭제된 공고'}</p>
                            {job ? (
                              <Link to={`/jobs/${job.id}`} className="font-semibold text-slate-900 hover:text-brand-800">
                                {job.title}
                              </Link>
                            ) : (
                              <p className="font-semibold text-slate-400">삭제된 공고</p>
                            )}
                            <p className="mt-1 text-xs text-slate-500">
                              지원일 {formatDateTime(a.createdAt)}
                              {job && ` · ${formatPay(job)} · ${deadlineLabel(job)}`}
                            </p>
                          </div>
                          <div className="flex items-center gap-2">
                            {a.matchScoreAtApply !== null && <MatchBadge score={a.matchScoreAtApply} size="sm" />}
                            <Badge tone={st.tone} className="px-2.5 py-1 text-sm">
                              {st.label}
                            </Badge>
                            {a.status === 'applied' && (
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => mutate((d) => ({ db: cancelApplication(d, userId, a.id), result: true }), '지원을 취소했습니다.')}
                              >
                                취소
                              </Button>
                            )}
                          </div>
                        </div>
                      )
                    })
                  )}
                </div>
                <p className="mt-3 text-xs text-slate-400">매칭률은 지원 시점의 조건 적합도입니다. 기업이 검토를 시작하면 지원을 취소할 수 없습니다.</p>
              </>
            )}

            {tab === 'recommend' &&
              (recommended.length > 0 ? (
                <>
                  <MatchDisclaimer className="mb-3" />
                  <JobGrid jobs={recommended} showReasons />
                </>
              ) : (
                <EmptyState
                  icon={<Sparkles className="size-8" />}
                  title="추천할 공고가 없습니다"
                  description="전공과 보유 기술을 등록하면 적합한 공고를 추천해 드립니다."
                  action={<ButtonLink to="/me/profile">프로필 수정</ButtonLink>}
                />
              ))}

            {tab === 'bookmarks' &&
              (bookmarkedJobs.length > 0 ? (
                <JobGrid jobs={bookmarkedJobs} />
              ) : (
                <EmptyState icon={<Bookmark className="size-8" />} title="저장한 관심 공고가 없습니다" description="공고 카드의 북마크 버튼으로 저장할 수 있어요." action={<ButtonLink to="/jobs">공고 둘러보기</ButtonLink>} />
              ))}
          </div>
        </div>
      </div>
    </div>
  )
}

function ProfileRow({ icon, label, children }: { icon: ReactNode; label: string; children: ReactNode }) {
  return (
    <div className="flex gap-2">
      <dt className="flex w-20 shrink-0 items-center gap-1.5 text-slate-500">
        {icon}
        {label}
      </dt>
      <dd className="min-w-0 flex-1 text-slate-800">{children}</dd>
    </div>
  )
}

// ───────────── 프로필 편집 ─────────────

export function StudentProfilePage() {
  const { db, mode, currentUser, studentProfile, mutate } = useApp()
  const navigate = useNavigate()
  const returnTo = (useLocation().state as { returnTo?: string } | null)?.returnTo
  const [form, setForm] = useState<StudentProfile>(studentProfile!)
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [otherCertOn, setOtherCertOn] = useState(!!studentProfile?.otherCertifications)
  const set = <K extends keyof StudentProfile>(k: K, v: StudentProfile[K]) => {
    setForm((f) => ({ ...f, [k]: v }))
    if (errors[k as string]) setErrors((e) => ({ ...e, [k]: '' }))
  }

  const submit = (e: FormEvent) => {
    e.preventDefault()
    const v = validateStudentProfile(form)
    setErrors(v)
    if (Object.keys(v).length > 0) {
      document.getElementById(`f-${Object.keys(v)[0]}`)?.focus()
      return
    }
    const ok = mutate((d) => ({ db: updateStudentProfile(d, currentUser!.id, form), result: true }), '프로필을 저장했습니다.')
    if (ok) navigate(returnTo ?? '/me')
  }

  const categories = [...db.jobCategories].sort((a, b) => a.order - b.order)

  return (
    <div className="container-page max-w-3xl py-8">
      <h1 className="text-2xl font-bold text-slate-900">프로필 관리</h1>
      <p className="mt-1 text-sm text-slate-500">전공과 보유 역량을 등록하면 공고별 매칭률과 추천 이유를 확인할 수 있습니다.{mode === 'local' && ' 실제 개인정보는 입력하지 마세요.'}</p>

      <form onSubmit={submit} className="mt-6 space-y-6" noValidate>
        <fieldset className="card space-y-5 p-5 sm:p-6">
          <legend className="sr-only">기본 정보</legend>
          <p className="font-bold text-slate-900">기본 정보</p>
          <div className="grid gap-5 sm:grid-cols-2">
            <Field label="이름" required error={errors.name} htmlFor="f-name">
              <input id="f-name" className={cn('input', errors.name && 'input-error')} value={form.name} maxLength={20} onChange={(e) => set('name', e.target.value)} />
            </Field>
            <Field label="대학교" required error={errors.university} htmlFor="f-university">
              <input
                id="f-university"
                className={cn('input', errors.university && 'input-error')}
                value={form.university}
                maxLength={40}
                placeholder="예: 한빛대학교"
                onChange={(e) => set('university', e.target.value)}
              />
            </Field>
            <Field label="학과 및 전공" required error={errors.majorIds} hint="첫 번째로 선택한 전공이 주전공입니다. (최대 3개)" htmlFor="f-majorIds">
              <MultiSelect id="f-majorIds" options={toOptions(db.majors)} value={form.majorIds} onChange={(v) => set('majorIds', v)} max={3} placeholder="전공 선택" invalid={!!errors.majorIds} />
            </Field>
            <Field label="학년" required error={errors.grade} htmlFor="f-grade">
              <select id="f-grade" className="input" value={form.grade} onChange={(e) => set('grade', Number(e.target.value))}>
                {GRADE_OPTIONS.map((g) => (
                  <option key={g.value} value={g.value}>
                    {g.label}
                  </option>
                ))}
              </select>
            </Field>
          </div>
        </fieldset>

        <fieldset className="card space-y-5 p-5 sm:p-6">
          <legend className="sr-only">역량</legend>
          <p className="font-bold text-slate-900">보유 역량</p>
          <Field label="보유 기술" hint="매칭 점수에서 30점 비중을 차지합니다." htmlFor="f-skillIds">
            <MultiSelect id="f-skillIds" options={toOptions(db.skills)} value={form.skillIds} onChange={(v) => set('skillIds', v)} placeholder="기술 선택" />
          </Field>
          <Field label="보유 자격증" htmlFor="f-certificationIds">
            <MultiSelect
              id="f-certificationIds"
              options={db.certifications.map((c) => ({ id: c.id, label: c.name, group: c.issuer }))}
              value={form.certificationIds}
              onChange={(v) => set('certificationIds', v)}
              placeholder="자격증 선택"
            />
            <label className="mt-2 flex w-fit cursor-pointer items-center gap-2 text-sm text-slate-600">
              <input
                type="checkbox"
                className="size-4 accent-brand-700"
                checked={otherCertOn}
                onChange={(e) => {
                  setOtherCertOn(e.target.checked)
                  if (!e.target.checked) set('otherCertifications', '')
                }}
              />
              기타 (목록에 없는 자격증 직접 입력)
            </label>
          </Field>
          {otherCertOn && (
            <Field
              label="기타 자격증"
              error={errors.otherCertifications}
              hint="여러 개는 쉼표(,)로 구분해 주세요. 기업에 그대로 표시되며, 매칭 점수에는 반영되지 않습니다."
              htmlFor="f-otherCertifications"
            >
              <input
                id="f-otherCertifications"
                className={cn('input', errors.otherCertifications && 'input-error')}
                placeholder="예: 산림치유지도사 2급, 수목치료기술자"
                maxLength={OTHER_CERT_MAX}
                value={form.otherCertifications ?? ''}
                onChange={(e) => set('otherCertifications', e.target.value)}
              />
            </Field>
          )}
          <Field label="관심 직무">
            <ChipGroup options={categories.map((c) => ({ id: c.id, label: c.name }))} value={form.interestCategoryIds} onChange={(v) => set('interestCategoryIds', v)} />
          </Field>
        </fieldset>

        <fieldset className="card space-y-5 p-5 sm:p-6">
          <legend className="sr-only">근무 조건</legend>
          <p className="font-bold text-slate-900">근무 조건</p>
          <Field label="희망 근무 지역" hint="원격 근무 공고는 지역과 무관하게 평가됩니다.">
            <ChipGroup options={db.regions.map((r) => ({ id: r.id, label: r.shortName }))} value={form.preferredRegionIds} onChange={(v) => set('preferredRegionIds', v)} />
          </Field>
          <Field label="근무 가능 요일">
            <div className="flex flex-wrap items-center gap-2">
              <ChipGroup<Weekday> options={WEEKDAYS.map((w) => ({ id: w.id, label: w.label }))} value={form.availableDays} onChange={(v) => set('availableDays', v)} />
              <span className="ml-1 flex gap-1 text-xs">
                <button type="button" className="rounded px-2 py-1 text-slate-500 hover:bg-slate-100" onClick={() => set('availableDays', ['mon', 'tue', 'wed', 'thu', 'fri'])}>
                  평일
                </button>
                <button type="button" className="rounded px-2 py-1 text-slate-500 hover:bg-slate-100" onClick={() => set('availableDays', ['sat', 'sun'])}>
                  주말
                </button>
                <button type="button" className="rounded px-2 py-1 text-slate-500 hover:bg-slate-100" onClick={() => set('availableDays', WEEKDAYS.map((w) => w.id))}>
                  매일
                </button>
              </span>
            </div>
          </Field>
          <div className="grid gap-5 sm:grid-cols-2">
            <Field label="근무 가능 시작일 (선택)" htmlFor="f-availableFrom" hint="비워두면 기간 제한 없음">
              <input id="f-availableFrom" type="date" className="input" value={form.availableFrom ?? ''} onChange={(e) => set('availableFrom', e.target.value || null)} />
            </Field>
            <Field label="근무 가능 종료일 (선택)" error={errors.availableUntil} htmlFor="f-availableUntil">
              <input
                id="f-availableUntil"
                type="date"
                className={cn('input', errors.availableUntil && 'input-error')}
                value={form.availableUntil ?? ''}
                onChange={(e) => set('availableUntil', e.target.value || null)}
              />
            </Field>
          </div>
        </fieldset>

        <fieldset className="card p-5 sm:p-6">
          <legend className="sr-only">자기소개</legend>
          <Field label="자기소개" error={errors.intro} htmlFor="f-intro">
            <textarea
              id="f-intro"
              rows={5}
              className={cn('input resize-y', errors.intro && 'input-error')}
              value={form.intro}
              maxLength={1000}
              onChange={(e) => set('intro', e.target.value)}
              placeholder="관련 수업, 실습, 프로젝트 경험 등을 소개해 주세요."
            />
          </Field>
          <p className="mt-1 text-right text-xs text-slate-400">{form.intro.length}/1000</p>
        </fieldset>

        <div className="sticky bottom-0 -mx-4 flex justify-end gap-2 border-t border-slate-200 bg-white/95 px-4 py-3 backdrop-blur sm:static sm:mx-0 sm:border-0 sm:bg-transparent sm:p-0">
          <Button variant="outline" size="lg" onClick={() => navigate(-1)}>
            취소
          </Button>
          <Button type="submit" size="lg">
            저장하기
          </Button>
        </div>
      </form>
      <DeleteAccountSection />
    </div>
  )
}
