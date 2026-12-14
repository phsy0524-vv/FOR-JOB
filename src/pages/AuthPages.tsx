import { useState, type FormEvent, type ReactNode } from 'react'
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom'
import { Building2, ChevronRight, GraduationCap, ShieldAlert } from 'lucide-react'
import { useApp } from '../store/AppContext'
import { createDemoUser } from '../services/operations'
import { gradeLabel, nameById, namesByIds } from '../lib/lookup'
import type { User } from '../types'
import { Badge, Button, Field, cn } from '../components/ui'
import { LoginChoicePage, SignupChoicePage } from './EmailAuthPages'

interface FromState {
  from?: string
  role?: 'student' | 'company'
}

function DemoNotice() {
  return (
    <div className="flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
      <ShieldAlert className="mt-0.5 size-4 shrink-0" aria-hidden />
      <p>
        <strong>시연용 데모 계정 전환 기능입니다.</strong> 실제 인증 및 권한 보안 기능이 아니며, 비밀번호·이메일·문자 인증 없이 누구나
        계정을 전환할 수 있습니다. 실제 개인정보를 입력하지 마세요.
      </p>
    </div>
  )
}

function DemoLoginPage() {
  const { db, currentUser, switchUser, notify } = useApp()
  const navigate = useNavigate()
  const state = (useLocation().state ?? {}) as FromState
  const [tab, setTab] = useState<'student' | 'company'>(state.role ?? (currentUser?.role === 'company' ? 'company' : 'student'))

  const choose = (user: User) => {
    switchUser(user.id)
    notify(`${user.displayName} (${user.role === 'student' ? '대학생' : '기업'}) 계정으로 전환했습니다.`)
    const fallback = user.role === 'student' ? '/me' : '/company'
    const target = state.from && (!state.role || state.role === user.role) ? state.from : fallback
    navigate(target, { replace: true })
  }

  const users = db.users.filter((u) => u.role === tab).sort((a, b) => Number(a.isSample) - Number(b.isSample))

  return (
    <div className="container-page max-w-3xl py-10">
      <h1 className="text-2xl font-bold text-slate-900">데모 계정 전환</h1>
      <p className="mt-1 text-sm text-slate-500">시연할 계정을 선택하세요. 대학생과 기업 화면을 자유롭게 오갈 수 있습니다.</p>
      <div className="mt-5">
        <DemoNotice />
      </div>

      <div className="mt-6 grid grid-cols-2 gap-2 rounded-xl bg-slate-100 p-1" role="tablist">
        {(['student', 'company'] as const).map((r) => (
          <button
            key={r}
            role="tab"
            aria-selected={tab === r}
            onClick={() => setTab(r)}
            className={cn('flex items-center justify-center gap-2 rounded-lg py-2.5 text-sm font-semibold', tab === r ? 'bg-white text-brand-800 shadow-sm' : 'text-slate-500')}
          >
            {r === 'student' ? <GraduationCap className="size-4" /> : <Building2 className="size-4" />}
            {r === 'student' ? '대학생 계정' : '기업 계정'}
          </button>
        ))}
      </div>

      <ul className="mt-4 grid grid-cols-1 gap-2 sm:grid-cols-2">
        {users.map((u) => {
          const sp = db.studentProfiles.find((p) => p.userId === u.id)
          const cp = db.companyProfiles.find((p) => p.userId === u.id)
          const active = currentUser?.id === u.id
          return (
            <li key={u.id}>
              <button
                onClick={() => choose(u)}
                className={cn(
                  'card flex w-full items-center gap-3 p-4 text-left transition-colors hover:border-brand-300 hover:bg-brand-50/40',
                  active && 'border-brand-500 ring-1 ring-brand-500',
                )}
              >
                <span className={cn('grid size-10 shrink-0 place-items-center rounded-lg', tab === 'student' ? 'bg-brand-100 text-brand-800' : 'bg-sky-100 text-sky-800')}>
                  {tab === 'student' ? <GraduationCap className="size-5" /> : <Building2 className="size-5" />}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="flex items-center gap-1.5">
                    <span className="truncate font-semibold text-slate-900">{u.displayName}</span>
                    {active && <Badge tone="brand">사용 중</Badge>}
                    {!u.isSample && <Badge tone="violet">직접 생성</Badge>}
                  </span>
                  <span className="block truncate text-xs text-slate-500">
                    {tab === 'student'
                      ? sp && sp.university
                        ? `${sp.university} · ${namesByIds(db.majors, sp.majorIds).join('/') || '전공 미등록'} · ${gradeLabel(sp.grade)}`
                        : '프로필 미등록'
                      : cp
                        ? `${cp.companyType} · ${nameById(db.regions, cp.regionId) || '소재지 미등록'}`
                        : ''}
                  </span>
                </span>
                <ChevronRight className="size-4 text-slate-400" aria-hidden />
              </button>
            </li>
          )
        })}
      </ul>

      <p className="mt-6 text-center text-sm text-slate-500">
        새 계정으로 시연하고 싶다면{' '}
        <Link to="/signup" className="font-semibold text-brand-700 hover:underline">
          데모 회원가입
        </Link>
      </p>
    </div>
  )
}

function DemoSignupPage() {
  const { mutate, switchUser } = useApp()
  const navigate = useNavigate()
  const [role, setRole] = useState<'student' | 'company'>('student')
  const [name, setName] = useState('')
  const [error, setError] = useState('')

  const submit = (e: FormEvent) => {
    e.preventDefault()
    if (name.trim().length < 2) {
      setError(role === 'student' ? '이름을 2자 이상 입력해 주세요.' : '기업명을 2자 이상 입력해 주세요.')
      return
    }
    const user = mutate((db) => {
      const r = createDemoUser(db, role, name)
      return { db: r.db, result: r.user }
    }, '데모 계정이 생성되었습니다. 프로필을 등록해 주세요.')
    if (user) {
      switchUser(user.id)
      navigate(role === 'student' ? '/me/profile' : '/company/profile', { replace: true })
    }
  }

  return (
    <div className="container-page max-w-md py-10">
      <h1 className="text-2xl font-bold text-slate-900">데모 회원가입</h1>
      <p className="mt-1 text-sm text-slate-500">회원 유형을 선택하고 이름을 입력하면 바로 시작할 수 있습니다.</p>
      <div className="mt-5">
        <DemoNotice />
      </div>
      <form onSubmit={submit} className="card mt-6 space-y-5 p-6">
        <div className="grid grid-cols-2 gap-2">
          {(['student', 'company'] as const).map((r) => (
            <button
              key={r}
              type="button"
              aria-pressed={role === r}
              onClick={() => {
                setRole(r)
                setError('')
              }}
              className={cn(
                'flex flex-col items-center gap-2 rounded-xl border p-4 text-sm font-semibold',
                role === r ? 'border-brand-600 bg-brand-50 text-brand-800' : 'border-slate-200 text-slate-500 hover:bg-slate-50',
              )}
            >
              {r === 'student' ? <GraduationCap className="size-6" /> : <Building2 className="size-6" />}
              {r === 'student' ? '대학생 회원' : '기업 회원'}
            </button>
          ))}
        </div>
        <Field label={role === 'student' ? '이름' : '기업명'} required error={error} htmlFor="signup-name" hint="시연용 가상 이름을 입력하세요.">
          <input
            id="signup-name"
            value={name}
            onChange={(e) => {
              setName(e.target.value)
              setError('')
            }}
            className={cn('input', error && 'input-error')}
            placeholder={role === 'student' ? '예: 홍길동' : '예: 푸른숲산림기술(가상)'}
            maxLength={40}
          />
        </Field>
        <Button type="submit" size="lg" className="w-full">
          가입하고 프로필 등록하기
        </Button>
      </form>
      <p className="mt-6 text-center text-sm text-slate-500">
        준비된 샘플 계정을 사용하려면{' '}
        <Link to="/login" className="font-semibold text-brand-700 hover:underline">
          데모 계정 전환
        </Link>
      </p>
    </div>
  )
}

export function LoginPage() {
  const { mode } = useApp()
  return mode === 'supabase' ? <LoginChoicePage /> : <DemoLoginPage />
}

export function SignupPage() {
  const { mode } = useApp()
  return mode === 'supabase' ? <SignupChoicePage /> : <DemoSignupPage />
}

/** 실제 계정(Supabase) 모드에서만 의미 있는 화면. 데모 모드에서는 데모 가입 화면으로 보냅니다. */
export function SupabaseOnly({ children, fallback = '/signup' }: { children: ReactNode; fallback?: string }) {
  const { mode } = useApp()
  const state = useLocation().state as unknown
  return mode === 'supabase' ? <>{children}</> : <Navigate to={fallback} replace state={state} />
}
