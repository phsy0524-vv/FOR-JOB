import { useState, type ReactNode } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import {
  ArrowLeft,
  Bookmark,
  Building2,
  Bus,
  CheckCircle2,
  HardHat,
  Home,
  MapPin,
  ShieldCheck,
  Users,
} from 'lucide-react'
import { useApp } from '../store/AppContext'
import { useBookmark } from '../store/hooks'
import { applyToJob, cancelApplication, validateStudentProfile } from '../services/operations'
import { customName, isCustomId, normalizeName, splitOtherCertifications } from '../lib/customEntry'
import { APPLICATION_STATUS, companyOf, gradeLabel, nameById, namesByIds } from '../lib/lookup'
import { deadlineLabel, formatPay, hourlyEquivalent, isJobOpen, periodLabel } from '../lib/jobs'
import { daysUntil, formatDate, formatWeekdays } from '../lib/date'
import { MatchDetail } from '../components/jobs/Match'
import { Badge, Button, ButtonLink, Modal, SampleBadge, Tag, cn } from '../components/ui'

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="border-t border-slate-100 py-6 first:border-t-0 first:pt-0">
      <h2 className="mb-3 text-base font-bold text-slate-900">{title}</h2>
      {children}
    </section>
  )
}

function InfoRow({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="grid grid-cols-[96px_1fr] gap-3 py-2 text-sm sm:grid-cols-[120px_1fr]">
      <dt className="text-slate-500">{label}</dt>
      <dd className="text-slate-800">{children}</dd>
    </div>
  )
}

export function JobDetailPage() {
  const { id } = useParams()
  const navigate = useNavigate()
  const { db, mode, currentUser, studentProfile, matchFor, mutate } = useApp()
  const { isSaved, toggle, canBookmark } = useBookmark()
  const [applyOpen, setApplyOpen] = useState(false)
  const [message, setMessage] = useState('')

  const job = db.jobPosts.find((j) => j.id === id)
  if (!job) {
    return (
      <div className="container-page py-20 text-center">
        <p className="text-lg font-bold text-slate-800">공고를 찾을 수 없습니다</p>
        <p className="mt-2 text-sm text-slate-500">삭제되었거나 잘못된 주소입니다.</p>
        <ButtonLink to="/jobs" className="mt-6">
          공고 목록으로
        </ButtonLink>
      </div>
    )
  }

  const company = companyOf(db, job.companyId)
  const open = isJobOpen(job)
  const match = matchFor(job)
  const myApplication =
    currentUser?.role === 'student' ? db.applications.find((a) => a.jobId === job.id && a.studentId === currentUser.id) : undefined
  const isOwner = currentUser?.role === 'company' && currentUser.id === job.companyId
  const applicantCount = db.applications.filter((a) => a.jobId === job.id).length
  // 내 프로필 항목: id와 이름(정규화) 모두 담아 기업이 직접 입력한 항목도 이름이 같으면 표시합니다.
  const keysOf = (list: { id: string; name: string }[], ids: string[], extra: string[] = []) =>
    new Set([...ids, ...[...ids.map((id) => nameById(list, id)), ...extra].map((n) => `name:${normalizeName(n)}`)])
  const has = {
    majors: keysOf(db.majors, studentProfile?.majorIds ?? []),
    skills: new Set(studentProfile?.skillIds ?? []),
    certs: keysOf(db.certifications, studentProfile?.certificationIds ?? [], splitOtherCertifications(studentProfile?.otherCertifications)),
  }
  const mine = (set: Set<string>, id: string) => (isCustomId(id) ? set.has(`name:${normalizeName(customName(id))}`) : set.has(id))
  const profileReady = studentProfile ? Object.keys(validateStudentProfile(studentProfile)).length === 0 : false
  const saved = isSaved(job.id)
  const dday = daysUntil(job.deadline)

  const startApply = () => {
    if (!currentUser) return navigate('/login', { state: { from: `/jobs/${job.id}`, role: 'student' } })
    setApplyOpen(true)
  }

  const submitApply = () => {
    const result = mutate((d) => {
      const r = applyToJob(d, currentUser!.id, job.id, message)
      return { db: r.db, result: r.application }
    }, '지원이 완료되었습니다. 마이페이지에서 진행 상황을 확인할 수 있어요.')
    if (result) {
      setApplyOpen(false)
      setMessage('')
    }
  }

  const cancel = () => {
    if (!myApplication) return
    mutate((d) => ({ db: cancelApplication(d, currentUser!.id, myApplication.id), result: true }), '지원을 취소했습니다.')
  }

  const actionArea = (
    <div className="flex gap-2">
      {canBookmark && (
        <Button variant="outline" size="lg" onClick={() => toggle(job.id)} aria-pressed={saved} aria-label={saved ? '관심 공고 해제' : '관심 공고 저장'} className="px-3.5">
          <Bookmark className={cn('size-5', saved && 'fill-brand-700 text-brand-700')} />
        </Button>
      )}
      {isOwner ? (
        <ButtonLink to={`/company/jobs/${job.id}/applicants`} size="lg" className="flex-1">
          <Users className="size-5" /> 지원자 관리 ({applicantCount})
        </ButtonLink>
      ) : currentUser?.role === 'company' ? (
        <Button size="lg" className="flex-1" disabled>
          기업 계정은 지원할 수 없습니다
        </Button>
      ) : myApplication ? (
        <Button size="lg" className="flex-1" variant="secondary" disabled>
          <CheckCircle2 className="size-5" /> {APPLICATION_STATUS[myApplication.status].label}
        </Button>
      ) : (
        <Button size="lg" className="flex-1" onClick={startApply} disabled={!open}>
          {open ? '지원하기' : '모집 마감'}
        </Button>
      )}
    </div>
  )

  return (
    <div className="container-page py-6 pb-28 lg:pb-10">
      <button onClick={() => navigate(-1)} className="mb-4 flex items-center gap-1 text-sm text-slate-500 hover:text-slate-800">
        <ArrowLeft className="size-4" /> 뒤로
      </button>

      <div className="grid gap-6 lg:grid-cols-[1fr_340px]">
        <div className="min-w-0">
          {/* 헤더 */}
          <div className="card p-5 sm:p-7">
            <div className="flex flex-wrap items-center gap-2 text-sm text-slate-500">
              <Building2 className="size-4" aria-hidden />
              <span>{company?.companyName}</span>
              {job.isSample && <SampleBadge />}
            </div>
            <h1 className="mt-2 text-xl font-bold text-slate-900 sm:text-2xl">{job.title}</h1>
            <div className="mt-3 flex flex-wrap gap-1.5">
              <Badge tone="brand">{nameById(db.jobCategories, job.categoryId)}</Badge>
              <Badge>{job.workType}</Badge>
              <Badge tone={open ? (dday <= 3 ? 'red' : 'blue') : 'slate'}>{deadlineLabel(job)}</Badge>
              {job.isSample && <Badge tone="amber">실제 모집 공고 아님</Badge>}
            </div>
            <div className="mt-5 grid grid-cols-2 gap-3 rounded-xl border border-brand-100 bg-brand-50/70 p-4 text-sm sm:grid-cols-4">
              <div>
                <p className="text-xs text-slate-500">급여</p>
                <p className="mt-0.5 font-bold text-brand-800">{formatPay(job)}</p>
              </div>
              <div>
                <p className="text-xs text-slate-500">근무 지역</p>
                <p className="mt-0.5 font-bold text-slate-900">{job.workType === '원격 근무' ? '원격(재택)' : nameById(db.regions, job.regionId)}</p>
              </div>
              <div>
                <p className="text-xs text-slate-500">근무 기간</p>
                <p className="mt-0.5 font-bold text-slate-900">{periodLabel(job)}</p>
              </div>
              <div>
                <p className="text-xs text-slate-500">모집 마감</p>
                <p className="mt-0.5 font-bold text-slate-900">{formatDate(job.deadline)}</p>
              </div>
            </div>
          </div>

          {/* 본문 */}
          <div className="card mt-4 p-5 sm:p-7">
            <Section title="모집 요강">
              <dl className="divide-y divide-slate-50">
                <InfoRow label="모집 직무">{job.position}</InfoRow>
                <InfoRow label="모집 인원">{job.headcount}명</InfoRow>
                <InfoRow label="근무 기간">
                  {formatDate(job.startDate)} ~ {formatDate(job.endDate)} ({periodLabel(job)})
                </InfoRow>
                <InfoRow label="근무 요일·시간">
                  {formatWeekdays(job.workDays)} · {job.workStartTime}~{job.workEndTime}
                </InfoRow>
                <InfoRow label="급여 조건">
                  {formatPay(job)}
                  {job.payType !== 'hourly' && (
                    <span className="ml-1.5 text-xs text-slate-400">(시급 환산 약 {Math.round(hourlyEquivalent(job)).toLocaleString()}원)</span>
                  )}
                </InfoRow>
                <InfoRow label="근무 장소">
                  <span className="inline-flex items-start gap-1">
                    <MapPin className="mt-0.5 size-4 shrink-0 text-slate-400" aria-hidden />
                    {job.locationDetail}
                  </span>
                </InfoRow>
                <InfoRow label="모집 마감일">{formatDate(job.deadline)}</InfoRow>
              </dl>
            </Section>

            <Section title="상세 업무 내용">
              <p className="text-sm leading-relaxed whitespace-pre-line text-slate-700">{job.description}</p>
            </Section>

            <Section title="지원 자격">
              <p className="text-sm leading-relaxed whitespace-pre-line text-slate-700">{job.qualifications || '별도 자격 요건 없음'}</p>
            </Section>

            <Section title="우대 사항">
              <div className="space-y-4 text-sm">
                <div>
                  <p className="mb-1.5 text-xs font-semibold text-slate-500">우대 전공</p>
                  <div className="flex flex-wrap gap-1.5">
                    {job.majorIds.length ? job.majorIds.map((m) => <Tag key={m} highlight={mine(has.majors, m)}>{nameById(db.majors, m)}</Tag>) : <span className="text-slate-500">전공 무관</span>}
                  </div>
                </div>
                <div>
                  <p className="mb-1.5 text-xs font-semibold text-slate-500">필수 기술</p>
                  <div className="flex flex-wrap gap-1.5">
                    {job.requiredSkillIds.length ? job.requiredSkillIds.map((s) => <Tag key={s} highlight={has.skills.has(s)}>{nameById(db.skills, s)}</Tag>) : <span className="text-slate-500">없음</span>}
                  </div>
                </div>
                <div>
                  <p className="mb-1.5 text-xs font-semibold text-slate-500">우대 기술</p>
                  <div className="flex flex-wrap gap-1.5">
                    {job.preferredSkillIds.length ? job.preferredSkillIds.map((s) => <Tag key={s} highlight={has.skills.has(s)}>{nameById(db.skills, s)}</Tag>) : <span className="text-slate-500">없음</span>}
                  </div>
                </div>
                <div>
                  <p className="mb-1.5 text-xs font-semibold text-slate-500">우대 자격증 (하나 이상 보유 시 우대)</p>
                  <div className="flex flex-wrap gap-1.5">
                    {job.preferredCertificationIds.length ? job.preferredCertificationIds.map((c) => <Tag key={c} highlight={mine(has.certs, c)}>{nameById(db.certifications, c)}</Tag>) : <span className="text-slate-500">없음</span>}
                  </div>
                </div>
                {studentProfile && <p className="text-xs text-slate-400">✓ 표시는 내 프로필에 등록된 항목입니다.</p>}
              </div>
            </Section>

            <Section title="안전 관련 유의사항">
              <div className="mb-3 grid gap-2 sm:grid-cols-2">
                <Benefit on={job.safetyTraining} icon={<ShieldCheck className="size-4" />} label="안전교육 실시" />
                <Benefit on={job.safetyGear} icon={<HardHat className="size-4" />} label="보호구 제공" />
              </div>
              <p className="rounded-lg bg-amber-50 p-3 text-sm leading-relaxed text-amber-900">{job.safetyNotes || '별도 안내 사항이 없습니다.'}</p>
            </Section>

            <Section title="근무 지원">
              <div className="grid gap-2 sm:grid-cols-2">
                <Benefit on={job.transportSupport} icon={<Bus className="size-4" />} label="교통편 지원" />
                <Benefit on={job.lodgingSupport} icon={<Home className="size-4" />} label="숙소 지원" />
              </div>
            </Section>

            {company && (
              <Section title="기업 정보">
                <div className="rounded-xl border border-slate-200 p-4">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="font-bold text-slate-900">{company.companyName}</p>
                    <Badge>{company.companyType}</Badge>
                    {job.isSample && <SampleBadge />}
                  </div>
                  <p className="mt-1 text-sm text-slate-500">{company.address || nameById(db.regions, company.regionId)}</p>
                  <p className="mt-3 text-sm leading-relaxed text-slate-700">{company.intro || '등록된 기업 소개가 없습니다.'}</p>
                  {company.businessCategoryIds.length > 0 && (
                    <div className="mt-3 flex flex-wrap gap-1.5">
                      {namesByIds(db.jobCategories, company.businessCategoryIds).map((n) => (
                        <Tag key={n}>{n}</Tag>
                      ))}
                    </div>
                  )}
                </div>
              </Section>
            )}
          </div>
        </div>

        {/* 사이드 */}
        <aside className="space-y-4 lg:sticky lg:top-20 lg:self-start">
          <div className="card hidden p-5 lg:block">
            {actionArea}
            {myApplication?.status === 'applied' && (
              <button onClick={cancel} className="mt-3 w-full text-center text-xs text-slate-500 underline hover:text-slate-700">
                지원 취소하기
              </button>
            )}
            {isOwner && (
              <ButtonLink to={`/company/jobs/${job.id}/edit`} variant="outline" className="mt-2 w-full">
                공고 수정
              </ButtonLink>
            )}
            <p className="mt-3 text-center text-xs text-slate-400">현재 지원자 {applicantCount}명 · 모집 {job.headcount}명</p>
          </div>

          {match ? (
            <div className="card p-5">
              <MatchDetail result={match} />
              {!profileReady && (
                <ButtonLink to="/me/profile" variant="secondary" size="sm" className="mt-4 w-full">
                  프로필을 보완하면 매칭이 정확해져요
                </ButtonLink>
              )}
            </div>
          ) : (
            !currentUser && (
              <div className="card p-5 text-sm">
                <p className="font-semibold text-slate-800">나와 이 공고의 매칭률은?</p>
                <p className="mt-1 text-slate-500">대학생 계정으로 전환하면 전공·역량 매칭률과 추천 이유를 확인할 수 있습니다.</p>
                <ButtonLink to={mode === 'supabase' ? '/signup/student' : '/login'} variant="secondary" size="sm" className="mt-3 w-full">
                  {mode === 'supabase' ? '대학생으로 가입하기' : '대학생 데모 계정 체험'}
                </ButtonLink>
              </div>
            )
          )}
        </aside>
      </div>

      {/* 모바일 하단 고정 바 */}
      <div className="fixed inset-x-0 bottom-0 z-30 border-t border-slate-200 bg-white p-3 lg:hidden">
        <div className="container-page !px-0">{actionArea}</div>
        {myApplication?.status === 'applied' && (
          <button onClick={cancel} className="mt-1.5 w-full text-center text-xs text-slate-500 underline">
            지원 취소하기
          </button>
        )}
      </div>

      <Modal
        open={applyOpen}
        onClose={() => setApplyOpen(false)}
        title="공고 지원"
        footer={
          profileReady ? (
            <>
              <Button variant="outline" onClick={() => setApplyOpen(false)}>
                취소
              </Button>
              <Button onClick={submitApply}>지원하기</Button>
            </>
          ) : (
            <ButtonLink to="/me/profile" state={{ returnTo: `/jobs/${job.id}` }}>
              프로필 등록하러 가기
            </ButtonLink>
          )
        }
      >
        <p className="text-sm font-semibold text-slate-800">{job.title}</p>
        <p className="text-xs text-slate-500">{company?.companyName}</p>
        {profileReady && studentProfile ? (
          <>
            <div className="mt-4 rounded-lg bg-slate-50 p-3 text-sm">
              <p className="mb-1 text-xs font-semibold text-slate-500">기업에 전달되는 프로필</p>
              <p className="text-slate-800">
                {studentProfile.name} · {studentProfile.university} {namesByIds(db.majors, studentProfile.majorIds).join('/')} {gradeLabel(studentProfile.grade)}
              </p>
              <p className="mt-1 text-xs text-slate-500">보유 기술 {studentProfile.skillIds.length}개 · 자격증 {studentProfile.certificationIds.length}개 · 매칭률 {match?.score ?? '-'}%</p>
            </div>
            <label className="label mt-4" htmlFor="apply-message">
              지원 메시지 (선택)
            </label>
            <textarea
              id="apply-message"
              value={message}
              onChange={(e) => setMessage(e.target.value.slice(0, 500))}
              rows={4}
              className="input resize-none"
              placeholder="관련 경험이나 근무 가능 일정 등을 간단히 적어 주세요."
            />
            <p className="mt-1 text-right text-xs text-slate-400">{message.length}/500</p>
            <p className="mt-2 text-xs text-slate-400">시연용 기능으로 실제 기업에 지원서가 전송되지 않습니다.</p>
          </>
        ) : (
          <p className="mt-4 rounded-lg bg-amber-50 p-3 text-sm text-amber-900">
            지원하려면 먼저 프로필(이름·대학교·전공)을 등록해야 합니다. 전공과 보유 기술을 등록하면 매칭률도 함께 확인할 수 있어요.
          </p>
        )}
      </Modal>
    </div>
  )
}

function Benefit({ on, icon, label }: { on: boolean; icon: ReactNode; label: string }) {
  return (
    <div className={cn('flex items-center gap-2 rounded-lg border px-3 py-2.5 text-sm', on ? 'border-brand-200 bg-brand-50/60 text-brand-800' : 'border-slate-200 text-slate-400')}>
      {icon}
      <span>{label}</span>
      <span className="ml-auto text-xs font-semibold">{on ? '제공' : '미제공'}</span>
    </div>
  )
}

