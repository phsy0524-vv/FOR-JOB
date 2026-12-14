import { useMemo, useState, type FormEvent } from 'react'
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import {
  Briefcase,
  CalendarCheck,
  ChevronDown,
  ChevronUp,
  FilePlus2,
  Megaphone,
  Pencil,
  UserCheck,
  Users,
} from 'lucide-react'
import { useApp } from '../../store/AppContext'
import { setJobStatus, splitOtherCertifications, updateApplicationStatus, updateCompanyProfile, validateCompanyProfile } from '../../services/operations'
import { APPLICATION_STATUS, gradeLabel, nameById, namesByIds } from '../../lib/lookup'
import { deadlineLabel, formatPay, isJobOpen } from '../../lib/jobs'
import { computeMatch } from '../../lib/matching'
import { formatDate, formatDateTime, formatWeekdays } from '../../lib/date'
import { formatBusinessNumber } from '../../lib/validation'
import { COMPANY_TYPES, type ApplicationStatus, type CompanyProfile, type CompanyVerification, type JobPost } from '../../types'
import { MatchBadge, MatchDetail } from '../../components/jobs/Match'
import { DeleteAccountSection } from '../../components/account/DeleteAccountSection'
import { Badge, Button, ButtonLink, ChipGroup, EmptyState, Field, Modal, SampleBadge, StatCard, Tag, cn } from '../../components/ui'

// ───────────── 대시보드 ─────────────

export function CompanyDashboardPage() {
  const { db, currentUser, companyProfile, mutate } = useApp()
  const companyId = currentUser!.id
  const [closing, setClosing] = useState<JobPost | null>(null)

  const jobs = useMemo(
    () => db.jobPosts.filter((j) => j.companyId === companyId).sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
    [db.jobPosts, companyId],
  )
  const jobIds = new Set(jobs.map((j) => j.id))
  const apps = db.applications.filter((a) => jobIds.has(a.jobId))
  const openCount = jobs.filter((j) => isJobOpen(j)).length
  const acceptedCount = apps.filter((a) => a.status === 'accepted').length
  const pendingCount = apps.filter((a) => a.status === 'applied').length
  const recentApps = [...apps].sort((a, b) => b.createdAt.localeCompare(a.createdAt)).slice(0, 5)
  const profileIncomplete = companyProfile ? Object.keys(validateCompanyProfile(companyProfile)).length > 0 : true

  const toggleStatus = (job: JobPost) => {
    if (job.status === 'open') setClosing(job)
    else mutate((d) => ({ db: setJobStatus(d, companyId, job.id, 'open'), result: true }), '공고 모집을 다시 시작했습니다.')
  }

  return (
    <div className="container-page py-8">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-sm text-slate-500">기업 대시보드</p>
          <h1 className="flex flex-wrap items-center gap-2 text-2xl font-bold text-slate-900">
            {companyProfile?.companyName}
            {currentUser?.isSample && <SampleBadge />}
          </h1>
        </div>
        <div className="flex gap-2">
          <ButtonLink to="/company/profile" variant="outline">
            기업 정보 관리
          </ButtonLink>
          <ButtonLink to="/company/jobs/new">
            <FilePlus2 className="size-4" /> 채용 공고 등록
          </ButtonLink>
        </div>
      </div>

      {profileIncomplete && (
        <div className="mt-4 flex flex-col gap-3 rounded-xl border border-amber-200 bg-amber-50 p-4 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-sm text-amber-900">기업 정보(소재지·담당자)를 등록하면 공고에 기업 소개가 함께 표시됩니다.</p>
          <ButtonLink to="/company/profile" size="sm">
            기업 정보 등록
          </ButtonLink>
        </div>
      )}

      <div className="mt-6 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard label="등록 공고" value={jobs.length} icon={<Briefcase className="size-5" />} />
        <StatCard label="모집 중 공고" value={openCount} icon={<Megaphone className="size-5" />} />
        <StatCard label="전체 지원자" value={apps.length} icon={<Users className="size-5" />} hint={pendingCount ? `미검토 ${pendingCount}명` : undefined} />
        <StatCard label="선발 인원" value={acceptedCount} icon={<UserCheck className="size-5" />} />
      </div>

      <div className="mt-8 grid gap-6 xl:grid-cols-[1fr_360px]">
        <section>
          <div className="mb-3 flex items-center justify-between">
            <h2 className="section-title">등록 공고 관리</h2>
            <Link to="/company/applicants" className="text-sm font-medium text-brand-700 hover:underline">
              전체 지원자 관리
            </Link>
          </div>
          {jobs.length === 0 ? (
            <EmptyState
              icon={<Briefcase className="size-8" />}
              title="등록한 공고가 없습니다"
              description="첫 채용 공고를 등록하고 전공 역량을 갖춘 대학생을 만나 보세요."
              action={<ButtonLink to="/company/jobs/new">채용 공고 등록</ButtonLink>}
            />
          ) : (
            <div className="space-y-2">
              {jobs.map((job) => {
                const jobApps = apps.filter((a) => a.jobId === job.id)
                const open = isJobOpen(job)
                const newCount = jobApps.filter((a) => a.status === 'applied').length
                return (
                  <div key={job.id} className="card p-4">
                    <div className="flex flex-col gap-3 md:flex-row md:items-center">
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <Badge tone={open ? 'brand' : 'slate'}>{open ? '모집 중' : '마감'}</Badge>
                          <Badge>{nameById(db.jobCategories, job.categoryId)}</Badge>
                          {open && <span className="text-xs font-semibold text-brand-700">{deadlineLabel(job)}</span>}
                        </div>
                        <Link to={`/jobs/${job.id}`} className="mt-1 block truncate font-semibold text-slate-900 hover:text-brand-800">
                          {job.title}
                        </Link>
                        <p className="mt-0.5 text-xs text-slate-500">
                          {formatPay(job)} · 모집 {job.headcount}명 · 마감 {formatDate(job.deadline)}
                        </p>
                      </div>
                      <div className="flex flex-wrap items-center gap-2">
                        <ButtonLink to={`/company/jobs/${job.id}/applicants`} variant="secondary" size="sm">
                          <Users className="size-4" /> 지원자 {jobApps.length}
                          {newCount > 0 && <span className="ml-0.5 rounded-full bg-red-500 px-1.5 text-[10px] text-white">N {newCount}</span>}
                        </ButtonLink>
                        <ButtonLink to={`/company/jobs/${job.id}/edit`} variant="outline" size="sm" aria-label="공고 수정">
                          <Pencil className="size-3.5" /> 수정
                        </ButtonLink>
                        <Button variant={job.status === 'open' ? 'danger' : 'outline'} size="sm" onClick={() => toggleStatus(job)}>
                          {job.status === 'open' ? '마감' : '재모집'}
                        </Button>
                      </div>
                    </div>
                  </div>
                )
              })}
            </div>
          )}
        </section>

        <section>
          <h2 className="section-title mb-3">최근 지원자</h2>
          <div className="card divide-y divide-slate-100">
            {recentApps.length === 0 && <p className="p-5 text-sm text-slate-500">아직 지원자가 없습니다.</p>}
            {recentApps.map((a) => {
              const sp = db.studentProfiles.find((p) => p.userId === a.studentId)
              const job = jobs.find((j) => j.id === a.jobId)
              return (
                <Link key={a.id} to={`/company/jobs/${a.jobId}/applicants`} className="flex items-center gap-3 p-4 hover:bg-slate-50">
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-semibold text-slate-900">
                      {sp?.name ?? '알 수 없음'}
                      <span className="ml-1.5 font-normal text-slate-500">{namesByIds(db.majors, sp?.majorIds ?? []).slice(0, 1).join('')}</span>
                    </p>
                    <p className="truncate text-xs text-slate-500">{job?.title}</p>
                  </div>
                  <Badge tone={APPLICATION_STATUS[a.status].tone}>{APPLICATION_STATUS[a.status].label}</Badge>
                </Link>
              )
            })}
          </div>
        </section>
      </div>

      <Modal
        open={!!closing}
        onClose={() => setClosing(null)}
        title="공고를 마감할까요?"
        footer={
          <>
            <Button variant="outline" onClick={() => setClosing(null)}>
              취소
            </Button>
            <Button
              variant="primary"
              onClick={() => {
                if (closing) mutate((d) => ({ db: setJobStatus(d, companyId, closing.id, 'closed'), result: true }), '공고를 마감했습니다.')
                setClosing(null)
              }}
            >
              마감하기
            </Button>
          </>
        }
      >
        <p className="text-sm text-slate-600">
          <strong>{closing?.title}</strong> 공고를 마감하면 공고 목록에서 숨겨지고 더 이상 지원을 받지 않습니다. 기존 지원자는 계속 관리할 수 있습니다.
        </p>
      </Modal>
    </div>
  )
}

// ───────────── 지원자 관리 ─────────────

export function ApplicantsPage() {
  const { id: routeJobId } = useParams()
  const [searchParams, setSearchParams] = useSearchParams()
  const { db, currentUser, mutate } = useApp()
  const companyId = currentUser!.id
  const jobs = db.jobPosts.filter((j) => j.companyId === companyId).sort((a, b) => b.createdAt.localeCompare(a.createdAt))
  const jobId = routeJobId ?? searchParams.get('job') ?? ''
  const selectedJob = jobs.find((j) => j.id === jobId)
  const [statusFilter, setStatusFilter] = useState<ApplicationStatus | 'all'>('all')
  const [expanded, setExpanded] = useState<string | null>(null)
  const navigate = useNavigate()

  if (jobId && !selectedJob) {
    return (
      <div className="container-page py-20 text-center">
        <p className="text-lg font-bold text-slate-800">관리할 수 없는 공고입니다</p>
        <p className="mt-2 text-sm text-slate-500">본인 기업의 공고만 지원자를 확인할 수 있습니다.</p>
        <ButtonLink to="/company" className="mt-6">
          대시보드로
        </ButtonLink>
      </div>
    )
  }

  const scopeJobIds = new Set(selectedJob ? [selectedJob.id] : jobs.map((j) => j.id))
  const rows = db.applications
    .filter((a) => scopeJobIds.has(a.jobId))
    .map((a) => {
      const job = jobs.find((j) => j.id === a.jobId)!
      const student = db.studentProfiles.find((p) => p.userId === a.studentId)
      const match = student ? computeMatch(student, job, db) : null
      return { app: a, job, student, match }
    })
    .sort((x, y) => (y.match?.score ?? -1) - (x.match?.score ?? -1) || y.app.createdAt.localeCompare(x.app.createdAt))

  const visible = statusFilter === 'all' ? rows : rows.filter((r) => r.app.status === statusFilter)
  const countBy = (s: ApplicationStatus) => rows.filter((r) => r.app.status === s).length
  const acceptedForJob = selectedJob ? countBy('accepted') : 0

  const changeStatus = (appId: string, status: ApplicationStatus, name: string) => {
    const msg =
      status === 'accepted'
        ? `${name}님을 선발했습니다. 학생 마이페이지에 결과가 반영됩니다.`
        : status === 'rejected'
          ? `${name}님을 미선발 처리했습니다.`
          : `${name}님의 지원서를 검토 중으로 변경했습니다.`
    mutate((d) => ({ db: updateApplicationStatus(d, companyId, appId, status), result: true }), msg)
  }

  return (
    <div className="container-page py-8">
      <Link to="/company" className="text-sm text-slate-500 hover:text-slate-800">
        ← 기업 대시보드
      </Link>
      <h1 className="mt-2 text-2xl font-bold text-slate-900">지원자 관리</h1>

      <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-center">
        <label className="sr-only" htmlFor="job-select">
          공고 선택
        </label>
        <select
          id="job-select"
          className="input sm:max-w-md"
          value={selectedJob?.id ?? ''}
          onChange={(e) => {
            const v = e.target.value
            if (routeJobId) navigate(v ? `/company/jobs/${v}/applicants` : '/company/applicants', { replace: true })
            else setSearchParams(v ? { job: v } : {}, { replace: true })
          }}
        >
          <option value="">전체 공고</option>
          {jobs.map((j) => (
            <option key={j.id} value={j.id}>
              {isJobOpen(j) ? '' : '[마감] '}
              {j.title}
            </option>
          ))}
        </select>
        {selectedJob && (
          <p className="text-sm text-slate-500">
            모집 {selectedJob.headcount}명 · 선발 <strong className={cn(acceptedForJob >= selectedJob.headcount ? 'text-brand-700' : 'text-slate-800')}>{acceptedForJob}명</strong> · {deadlineLabel(selectedJob)}
          </p>
        )}
      </div>

      <div className="mt-4">
        <ChipGroup
          single
          options={[
            { id: 'all', label: `전체 ${rows.length}` },
            ...(Object.keys(APPLICATION_STATUS) as ApplicationStatus[]).map((s) => ({ id: s, label: `${APPLICATION_STATUS[s].label} ${countBy(s)}` })),
          ]}
          value={[statusFilter]}
          onChange={(v) => setStatusFilter((v[0] as ApplicationStatus | 'all') ?? 'all')}
        />
      </div>
      <p className="mt-3 text-xs text-slate-500">매칭률(조건 적합도) 높은 순으로 정렬됩니다. 매칭률은 채용 성공 확률이 아니며, 최종 판단은 담당자가 합니다.</p>

      <div className="mt-4 space-y-3">
        {visible.length === 0 && (
          <EmptyState icon={<Users className="size-8" />} title="해당하는 지원자가 없습니다" description={rows.length === 0 ? '공고에 지원자가 생기면 이곳에 표시됩니다.' : undefined} />
        )}
        {visible.map(({ app, job, student, match }) => {
          const st = APPLICATION_STATUS[app.status]
          const jobSkills = new Set([...job.requiredSkillIds, ...job.preferredSkillIds])
          const name = student?.name ?? '알 수 없음'
          const isOpen = expanded === app.id
          return (
            <article key={app.id} className="card overflow-hidden">
              <div className="flex flex-col gap-4 p-4 sm:p-5 lg:flex-row">
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="text-lg font-bold text-slate-900">{name}</p>
                    <Badge tone={st.tone}>{st.label}</Badge>
                    {match && <MatchBadge score={match.score} />}
                  </div>
                  {student ? (
                    <>
                      <p className="mt-0.5 text-sm text-slate-600">
                        {student.university} · {namesByIds(db.majors, student.majorIds).join(' / ')} · {gradeLabel(student.grade)}
                      </p>
                      {!selectedJob && <p className="mt-1 text-xs text-brand-700">지원 공고: {job.title}</p>}
                      <dl className="mt-3 grid gap-2 text-sm sm:grid-cols-2">
                        <div>
                          <dt className="text-xs text-slate-500">보유 기술</dt>
                          <dd className="mt-1 flex flex-wrap gap-1">
                            {student.skillIds.length
                              ? student.skillIds.map((s) => (
                                  <Tag key={s} highlight={jobSkills.has(s)}>
                                    {nameById(db.skills, s)}
                                  </Tag>
                                ))
                              : <span className="text-slate-400">미등록</span>}
                          </dd>
                        </div>
                        <div>
                          <dt className="text-xs text-slate-500">자격증</dt>
                          <dd className="mt-1 flex flex-wrap gap-1">
                            {student.certificationIds.length || student.otherCertifications
                              ? [
                                  ...student.certificationIds.map((c) => (
                                    <Tag key={c} highlight={job.preferredCertificationIds.includes(c)}>
                                      {nameById(db.certifications, c)}
                                    </Tag>
                                  )),
                                  ...splitOtherCertifications(student.otherCertifications).map((c) => <Tag key={`etc-${c}`}>{c}</Tag>),
                                ]
                              : <span className="text-slate-400">없음</span>}
                          </dd>
                        </div>
                        <div>
                          <dt className="text-xs text-slate-500">근무 가능</dt>
                          <dd className="mt-1 text-slate-700">
                            <CalendarCheck className="mr-1 inline size-3.5 text-slate-400" />
                            {student.availableDays.length ? formatWeekdays(student.availableDays) : '미등록'}
                            {' · '}
                            {student.preferredRegionIds.map((r) => db.regions.find((x) => x.id === r)?.shortName).join(', ') || '지역 미등록'}
                          </dd>
                        </div>
                        <div>
                          <dt className="text-xs text-slate-500">지원일</dt>
                          <dd className="mt-1 text-slate-700">{formatDateTime(app.createdAt)}</dd>
                        </div>
                      </dl>
                      {app.message && (
                        <p className="mt-3 rounded-lg bg-slate-50 p-3 text-sm text-slate-700">
                          <span className="mr-1 text-xs font-semibold text-slate-500">지원 메시지</span>
                          {app.message}
                        </p>
                      )}
                    </>
                  ) : (
                    <p className="mt-1 text-sm text-slate-400">탈퇴했거나 프로필이 없는 지원자입니다.</p>
                  )}
                </div>

                <div className="flex shrink-0 flex-row flex-wrap gap-2 lg:w-40 lg:flex-col">
                  <Button size="sm" onClick={() => changeStatus(app.id, 'accepted', name)} disabled={app.status === 'accepted'} className="flex-1 lg:flex-none">
                    선발
                  </Button>
                  <Button size="sm" variant="outline" onClick={() => changeStatus(app.id, 'reviewing', name)} disabled={app.status === 'reviewing'} className="flex-1 lg:flex-none">
                    검토 중
                  </Button>
                  <Button size="sm" variant="danger" onClick={() => changeStatus(app.id, 'rejected', name)} disabled={app.status === 'rejected'} className="flex-1 lg:flex-none">
                    미선발
                  </Button>
                </div>
              </div>

              {student && match && (
                <>
                  <button
                    onClick={() => setExpanded(isOpen ? null : app.id)}
                    aria-expanded={isOpen}
                    className="flex w-full items-center justify-center gap-1 border-t border-slate-100 bg-slate-50/60 py-2 text-xs font-medium text-slate-600 hover:bg-slate-100"
                  >
                    {isOpen ? <ChevronUp className="size-4" /> : <ChevronDown className="size-4" />}
                    {isOpen ? '접기' : '매칭 상세 · 자기소개 보기'}
                  </button>
                  {isOpen && (
                    <div className="grid gap-6 border-t border-slate-100 p-5 md:grid-cols-2">
                      <MatchDetail result={match} />
                      <div>
                        <p className="mb-2 text-sm font-semibold text-slate-800">자기소개</p>
                        <p className="text-sm leading-relaxed whitespace-pre-line text-slate-600">{student.intro || '작성된 자기소개가 없습니다.'}</p>
                        {app.matchScoreAtApply !== null && (
                          <p className="mt-4 text-xs text-slate-400">지원 시점 매칭률: {app.matchScoreAtApply}% (현재 프로필 기준: {match.score ?? '-'}%)</p>
                        )}
                      </div>
                    </div>
                  )}
                </>
              )}
            </article>
          )
        })}
      </div>
    </div>
  )
}

// ───────────── 기업 정보 관리 ─────────────

const VERIFICATION_LABEL: Record<CompanyVerification['status'], { text: string; tone: string }> = {
  unverified: { text: '미확인', tone: 'bg-slate-100 text-slate-600' },
  format_ok: { text: '형식 확인됨', tone: 'bg-sky-100 text-sky-800' },
  verified: { text: '국세청 확인 완료', tone: 'bg-brand-100 text-brand-800' },
  rejected: { text: '확인 불가', tone: 'bg-red-100 text-red-700' },
}

/** 사업자등록번호 확인 상태 (실제 계정 모드에서 가입한 기업만 존재) */
function VerificationNotice({ verification }: { verification?: CompanyVerification }) {
  if (!verification) return null
  const label = VERIFICATION_LABEL[verification.status]
  return (
    <div className="mt-4 flex flex-wrap items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm">
      <span className="text-slate-500">사업자등록번호</span>
      <strong className="text-slate-900">{verification.businessNumber ? formatBusinessNumber(verification.businessNumber) : '미입력'}</strong>
      <span className={cn('rounded-full px-2 py-0.5 text-xs font-semibold', label.tone)}>{label.text}</span>
      {verification.status === 'format_ok' && <span className="text-xs text-slate-400">국세청 조회 연동 전에 가입해 번호 형식만 확인된 계정입니다.</span>}
    </div>
  )
}

export function CompanyProfilePage() {
  const { db, mode, currentUser, companyProfile, mutate } = useApp()
  const navigate = useNavigate()
  const [form, setForm] = useState<CompanyProfile>(companyProfile!)
  const [errors, setErrors] = useState<Record<string, string>>({})
  const set = <K extends keyof CompanyProfile>(k: K, v: CompanyProfile[K]) => {
    setForm((f) => ({ ...f, [k]: v }))
    if (errors[k as string]) setErrors((e) => ({ ...e, [k]: '' }))
  }

  const submit = (e: FormEvent) => {
    e.preventDefault()
    const v = validateCompanyProfile(form)
    setErrors(v)
    if (Object.keys(v).length > 0) {
      document.getElementById(`c-${Object.keys(v)[0]}`)?.focus()
      return
    }
    const ok = mutate((d) => ({ db: updateCompanyProfile(d, currentUser!.id, form), result: true }), '기업 정보를 저장했습니다.')
    if (ok) navigate('/company')
  }

  const categories = db.jobCategories.filter((c) => c.industryId === form.industryId).sort((a, b) => a.order - b.order)

  return (
    <div className="container-page max-w-3xl py-8">
      <h1 className="text-2xl font-bold text-slate-900">기업 정보 관리</h1>
      <p className="mt-1 text-sm text-slate-500">공고 상세 페이지에 표시되는 기업 정보입니다.{mode === 'local' && ' 시연용 가상 정보를 입력하세요.'}</p>
      <VerificationNotice verification={db.companyVerifications?.find((v) => v.userId === currentUser!.id)} />
      <form onSubmit={submit} className="card mt-6 space-y-5 p-5 sm:p-6" noValidate>
        <div className="grid gap-5 sm:grid-cols-2">
          <Field label="기업명" required error={errors.companyName} htmlFor="c-companyName">
            <input id="c-companyName" className={cn('input', errors.companyName && 'input-error')} value={form.companyName} maxLength={40} onChange={(e) => set('companyName', e.target.value)} />
          </Field>
          <Field label="기업 유형" required htmlFor="c-companyType">
            <select id="c-companyType" className="input" value={form.companyType} onChange={(e) => set('companyType', e.target.value as CompanyProfile['companyType'])}>
              {COMPANY_TYPES.map((t) => (
                <option key={t}>{t}</option>
              ))}
            </select>
          </Field>
          <Field label="산업 분야" htmlFor="c-industryId" hint="베타 기간에는 산림·환경 분야만 운영합니다.">
            <select id="c-industryId" className="input" value={form.industryId} onChange={(e) => set('industryId', e.target.value)}>
              {db.industries.map((i) => (
                <option key={i.id} value={i.id} disabled={!i.active}>
                  {i.name}
                  {i.active ? '' : ' (준비 중)'}
                </option>
              ))}
            </select>
          </Field>
          <Field label="소재지 (시·도)" required error={errors.regionId} htmlFor="c-regionId">
            <select id="c-regionId" className={cn('input', errors.regionId && 'input-error')} value={form.regionId} onChange={(e) => set('regionId', e.target.value)}>
              <option value="">선택하세요</option>
              {db.regions.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.name}
                </option>
              ))}
            </select>
          </Field>
          <Field label="상세 주소" htmlFor="c-address" hint="시·군·구 수준까지만 입력해도 충분합니다.">
            <input id="c-address" className="input" value={form.address} maxLength={60} onChange={(e) => set('address', e.target.value)} placeholder="예: 강원특별자치도 춘천시" />
          </Field>
          <Field label="담당자명" required error={errors.managerName} htmlFor="c-managerName">
            <input id="c-managerName" className={cn('input', errors.managerName && 'input-error')} value={form.managerName} maxLength={20} onChange={(e) => set('managerName', e.target.value)} />
          </Field>
        </div>
        <Field label="주요 업무 분야">
          <ChipGroup options={categories.map((c) => ({ id: c.id, label: c.name }))} value={form.businessCategoryIds} onChange={(v) => set('businessCategoryIds', v)} />
        </Field>
        <Field label="기업 소개" error={errors.intro} htmlFor="c-intro">
          <textarea id="c-intro" rows={5} className="input resize-y" value={form.intro} maxLength={1000} onChange={(e) => set('intro', e.target.value)} />
        </Field>
        <div className="flex justify-end gap-2 pt-2">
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
