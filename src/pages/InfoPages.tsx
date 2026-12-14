import { useMemo } from 'react'
import { BarChart3, ClipboardCheck, FilePlus2, Filter, Target, Users } from 'lucide-react'
import { useApp } from '../store/AppContext'
import { isJobOpen } from '../lib/jobs'
import { MATCH_WEIGHTS } from '../lib/matching'
import { namesByIds } from '../lib/lookup'
import { JobGrid } from '../components/jobs/JobCard'
import { MatchDisclaimer } from '../components/jobs/Match'
import { ButtonLink, EmptyState, Tag } from '../components/ui'

export function RecommendPage() {
  const { db, mode, currentUser, studentProfile, matchFor } = useApp()

  const ranked = useMemo(() => {
    if (!studentProfile) return []
    return db.jobPosts
      .filter((j) => isJobOpen(j))
      .map((job) => ({ job, score: matchFor(job)?.score ?? 0 }))
      .filter((x) => x.score > 0)
      .sort((a, b) => b.score - a.score || a.job.deadline.localeCompare(b.job.deadline))
  }, [db.jobPosts, studentProfile, matchFor])

  if (currentUser?.role !== 'student' || !studentProfile) {
    return (
      <div className="container-page max-w-3xl py-12">
        <h1 className="text-2xl font-bold text-slate-900">맞춤 공고</h1>
        <p className="mt-2 text-slate-600">대학생 프로필과 공고 조건을 비교해 0~100점의 매칭률과 추천 이유를 보여 드립니다.</p>
        <MatchCriteria />
        <div className="mt-8">
          {mode === 'supabase' ? (
            <div className="flex flex-col gap-2 sm:flex-row">
              <ButtonLink to="/signup/student" size="lg">
                대학생 회원 가입
              </ButtonLink>
              <ButtonLink to="/login" state={{ from: '/recommend', role: 'student' }} variant="outline" size="lg">
                로그인
              </ButtonLink>
            </div>
          ) : (
            <ButtonLink to="/login" state={{ from: '/recommend', role: 'student' }} size="lg">
              대학생 데모 계정으로 체험하기
            </ButtonLink>
          )}
        </div>
      </div>
    )
  }

  const top = ranked.filter((x) => x.score >= 60)
  const rest = ranked.filter((x) => x.score < 60)

  return (
    <div className="container-page py-8">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">{studentProfile.name}님을 위한 맞춤 공고</h1>
          <p className="mt-1 text-sm text-slate-500">
            {namesByIds(db.majors, studentProfile.majorIds).join('·') || '전공 미등록'} · 보유 기술 {studentProfile.skillIds.length}개 · 자격증{' '}
            {studentProfile.certificationIds.length}개 기준
          </p>
        </div>
        <ButtonLink to="/me/profile" variant="outline" size="sm">
          프로필 수정
        </ButtonLink>
      </div>
      <MatchDisclaimer className="mt-3" />

      {studentProfile.skillIds.length === 0 && (
        <p className="mt-4 rounded-lg bg-amber-50 p-3 text-sm text-amber-900">보유 기술을 등록하면 추천 정확도가 높아집니다.</p>
      )}

      <h2 className="mt-8 mb-4 font-bold text-slate-900">
        적합도 높은 공고 <span className="text-brand-700">{top.length}</span>
      </h2>
      {top.length > 0 ? (
        <JobGrid jobs={top.map((x) => x.job)} showReasons />
      ) : (
        <EmptyState
          icon={<Target className="size-8" />}
          title="매칭률 60% 이상인 공고가 아직 없어요"
          description="전공·기술·희망 지역·근무 가능 요일을 보완해 보세요."
          action={<ButtonLink to="/me/profile">프로필 보완하기</ButtonLink>}
        />
      )}

      {rest.length > 0 && (
        <>
          <h2 className="mt-10 mb-4 font-bold text-slate-900">
            함께 살펴볼 공고 <span className="text-slate-500">{rest.length}</span>
          </h2>
          <JobGrid jobs={rest.map((x) => x.job)} showReasons />
        </>
      )}
    </div>
  )
}

function MatchCriteria() {
  const items = [
    { label: '관련 전공 적합도', w: MATCH_WEIGHTS.major, desc: '전공 일치 100%, 같은 계열 50%' },
    { label: '보유 기술 적합도', w: MATCH_WEIGHTS.skill, desc: '필수 기술 2배 가중, 우대 기술 일치 비율' },
    { label: '근무 가능 지역', w: MATCH_WEIGHTS.region, desc: '희망 근무 지역 포함 여부 (원격 근무는 제외)' },
    { label: '근무 가능 일정', w: MATCH_WEIGHTS.schedule, desc: '근무 요일·기간 중 가능한 비율' },
    { label: '보유 자격증 적합도', w: MATCH_WEIGHTS.certification, desc: '우대 자격증 중 하나 이상 보유 여부' },
  ]
  return (
    <div className="card mt-6 overflow-hidden">
      <ul className="divide-y divide-slate-100">
        {items.map((i) => (
          <li key={i.label} className="flex items-center gap-4 px-5 py-3.5">
            <span className="w-12 text-xl font-bold text-brand-700">{i.w}</span>
            <span>
              <span className="block text-sm font-semibold text-slate-800">{i.label}</span>
              <span className="text-xs text-slate-500">{i.desc}</span>
            </span>
          </li>
        ))}
      </ul>
      <p className="bg-slate-50 px-5 py-3 text-xs text-slate-500">
        공고가 요구하지 않는 항목은 평가에서 제외하고 나머지 항목을 100점 기준으로 환산합니다. AI 모델이 아닌 규칙 기반 알고리즘이며, 매칭률은 채용 성공
        확률이 아닌 조건 적합도 점수입니다.
      </p>
    </div>
  )
}

export function BusinessPage() {
  const { mode, currentUser, db } = useApp()
  const isCompany = currentUser?.role === 'company'
  const features = [
    { icon: <FilePlus2 className="size-5" />, title: '전공·역량 기반 공고 등록', desc: '관련 전공, 필수·우대 기술, 우대 자격증, 안전교육·보호구 제공 여부까지 구조화해 등록합니다.' },
    { icon: <Target className="size-5" />, title: '조건 적합도 자동 산출', desc: '지원자 프로필과 공고 조건을 비교해 0~100점 매칭률과 근거를 함께 보여 줍니다.' },
    { icon: <Users className="size-5" />, title: '지원자 역량 비교', desc: '지원자의 전공, 보유 기술, 자격증, 근무 가능 일정을 한 화면에서 확인합니다.' },
    { icon: <ClipboardCheck className="size-5" />, title: '간편한 선발 처리', desc: '검토 중·선발·미선발 상태를 처리하면 학생 마이페이지에 바로 반영됩니다.' },
    { icon: <BarChart3 className="size-5" />, title: '채용 현황 대시보드', desc: '등록 공고, 모집 중 공고, 지원자 수, 선발 인원을 한눈에 확인합니다.' },
    { icon: <Filter className="size-5" />, title: '분야 확장형 구조', desc: '산림 분야를 시작으로 농업·환경·토목·IT 등 다양한 전공 분야로 확장됩니다.' },
  ]
  return (
    <div>
      <section className="border-b border-line bg-surface">
        <div className="container-page py-14">
          <Tag>기업 서비스</Tag>
          <h1 className="mt-4 text-3xl font-extrabold tracking-tight text-slate-900 sm:text-4xl">
            전공 지식을 갖춘 단기 인력,
            <br className="hidden sm:block" /> 이제 조건 적합도로 찾으세요.
          </h1>
          <p className="mt-4 max-w-2xl text-slate-600">
            현장조사, GIS, 드론, LiDAR, 생태조사처럼 전공 지식이 필요한 업무에 맞는 대학생을 연결합니다.
          </p>
          <div className="mt-8 flex flex-col gap-2 sm:flex-row">
            <ButtonLink to={isCompany ? '/company/jobs/new' : '/login'} state={isCompany ? undefined : { role: 'company', from: '/company/jobs/new' }} size="lg">
              <FilePlus2 className="size-5" /> 채용 공고 등록하기
            </ButtonLink>
            {isCompany ? (
              <ButtonLink to="/company" variant="outline" size="lg">
                기업 대시보드
              </ButtonLink>
            ) : mode === 'supabase' ? (
              <ButtonLink to="/signup/company" variant="outline" size="lg">
                기업 회원 가입
              </ButtonLink>
            ) : (
              <ButtonLink to="/signup" variant="outline" size="lg">
                기업 회원 데모 가입
              </ButtonLink>
            )}
          </div>
          {(mode === 'local' || db.companyProfiles.length > 0) && (
            <p className="mt-4 text-xs text-slate-400">
              {mode === 'supabase' ? `현재 참여 기업 ${db.companyProfiles.length}곳` : `현재 참여 중인 가상 기업 ${db.companyProfiles.length}곳 · 시연용 데이터`}
            </p>
          )}
        </div>
      </section>
      <section className="container-page py-14">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {features.map((f) => (
            <div key={f.title} className="card p-6">
              <span className="grid size-10 place-items-center rounded-lg bg-brand-50 text-brand-700">{f.icon}</span>
              <p className="mt-4 font-bold text-slate-900">{f.title}</p>
              <p className="mt-1.5 text-sm leading-relaxed text-slate-500">{f.desc}</p>
            </div>
          ))}
        </div>
      </section>
    </div>
  )
}

export function NotFoundPage() {
  return (
    <div className="container-page py-24 text-center">
      <p className="text-5xl font-extrabold text-brand-700">404</p>
      <p className="mt-4 text-lg font-bold text-slate-800">페이지를 찾을 수 없습니다</p>
      <p className="mt-2 text-sm text-slate-500">주소가 바뀌었거나 삭제된 페이지입니다.</p>
      <ButtonLink to="/" className="mt-8">
        홈으로
      </ButtonLink>
    </div>
  )
}
