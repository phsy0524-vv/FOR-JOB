import { useState, type FormEvent } from 'react'
import { Link, Navigate, useLocation, useNavigate, useSearchParams } from 'react-router-dom'
import { Building2, GraduationCap, MailCheck } from 'lucide-react'
import { useApp } from '../store/AppContext'
import { Button, Field, cn } from '../components/ui'

/** Supabase 모드 로그인 */
export function EmailLoginPage() {
  const { signIn, currentUser } = useApp()
  const navigate = useNavigate()
  const from = (useLocation().state as { from?: string } | null)?.from
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  if (currentUser) return <Navigate to={from ?? '/start'} replace />

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    if (!email.trim() || !password) return setError('이메일과 비밀번호를 입력해 주세요.')
    setBusy(true)
    const err = await signIn(email, password)
    setBusy(false)
    if (err) return setError(err)
    navigate(from ?? '/start', { replace: true })
  }

  return (
    <div className="container-page max-w-md py-12">
      <h1 className="text-2xl font-bold text-slate-900">로그인</h1>
      <p className="mt-1 text-sm text-slate-500">대학생·기업 회원 모두 이메일로 로그인합니다.</p>
      <form onSubmit={submit} className="card mt-6 space-y-4 p-6" noValidate>
        <Field label="이메일" htmlFor="login-email">
          <input id="login-email" type="email" autoComplete="email" className="input" value={email} onChange={(e) => { setEmail(e.target.value); setError('') }} />
        </Field>
        <Field label="비밀번호" htmlFor="login-password">
          <input id="login-password" type="password" autoComplete="current-password" className="input" value={password} onChange={(e) => { setPassword(e.target.value); setError('') }} />
        </Field>
        {error && (
          <p className="rounded-lg bg-red-50 p-3 text-sm text-red-700" role="alert">
            {error}
          </p>
        )}
        <Button type="submit" size="lg" className="w-full" disabled={busy}>
          {busy ? '로그인 중…' : '로그인'}
        </Button>
      </form>
      <p className="mt-6 text-center text-sm text-slate-500">
        아직 회원이 아니신가요?{' '}
        <Link to="/signup" className="font-semibold text-brand-700 hover:underline">
          회원가입
        </Link>
      </p>
    </div>
  )
}

/** Supabase 모드 회원가입 */
export function EmailSignupPage() {
  const { signUp, currentUser } = useApp()
  const navigate = useNavigate()
  const [role, setRole] = useState<'student' | 'company'>('student')
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [agree, setAgree] = useState(false)
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [busy, setBusy] = useState(false)
  const [sentTo, setSentTo] = useState<string | null>(null)

  if (currentUser && !sentTo) return <Navigate to="/start" replace />

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    const v: Record<string, string> = {}
    if (name.trim().length < 2) v.name = role === 'student' ? '이름을 2자 이상 입력해 주세요.' : '기업명을 2자 이상 입력해 주세요.'
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) v.email = '올바른 이메일을 입력해 주세요.'
    if (password.length < 8) v.password = '비밀번호는 8자 이상으로 입력해 주세요.'
    if (!agree) v.agree = '이용약관 및 개인정보 수집·이용에 동의해 주세요.'
    setErrors(v)
    if (Object.keys(v).length) return
    setBusy(true)
    const r = await signUp(email, password, role, name)
    setBusy(false)
    if (!r.ok) return setErrors({ form: r.error })
    if (r.needsEmailConfirm) setSentTo(email.trim())
    else navigate('/start?new=1', { replace: true })
  }

  if (sentTo) {
    return (
      <div className="container-page max-w-md py-16 text-center">
        <MailCheck className="mx-auto size-12 text-brand-700" />
        <h1 className="mt-4 text-xl font-bold text-slate-900">인증 메일을 보냈습니다</h1>
        <p className="mt-2 text-sm text-slate-600">
          <strong>{sentTo}</strong>로 받은 메일의 링크를 누르면 가입이 완료됩니다. 메일이 보이지 않으면 스팸함을 확인해 주세요.
        </p>
        <Link to="/login" className="mt-6 inline-block text-sm font-semibold text-brand-700 hover:underline">
          로그인 화면으로
        </Link>
      </div>
    )
  }

  return (
    <div className="container-page max-w-md py-10">
      <h1 className="text-2xl font-bold text-slate-900">회원가입</h1>
      <form onSubmit={submit} className="card mt-6 space-y-4 p-6" noValidate>
        <div className="grid grid-cols-2 gap-2">
          {(['student', 'company'] as const).map((r) => (
            <button
              key={r}
              type="button"
              aria-pressed={role === r}
              onClick={() => setRole(r)}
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
        <p className="text-xs text-slate-500">회원 유형은 가입 후 변경할 수 없습니다.</p>
        <Field label={role === 'student' ? '이름' : '기업명'} required error={errors.name} htmlFor="su-name">
          <input id="su-name" className={cn('input', errors.name && 'input-error')} value={name} maxLength={40} onChange={(e) => setName(e.target.value)} />
        </Field>
        <Field label="이메일" required error={errors.email} htmlFor="su-email">
          <input id="su-email" type="email" autoComplete="email" className={cn('input', errors.email && 'input-error')} value={email} onChange={(e) => setEmail(e.target.value)} />
        </Field>
        <Field label="비밀번호" required error={errors.password} hint="8자 이상" htmlFor="su-password">
          <input id="su-password" type="password" autoComplete="new-password" className={cn('input', errors.password && 'input-error')} value={password} onChange={(e) => setPassword(e.target.value)} />
        </Field>
        <label className="flex items-start gap-2 text-sm text-slate-600">
          <input type="checkbox" className="mt-0.5 size-4 accent-brand-700" checked={agree} onChange={(e) => setAgree(e.target.checked)} />
          <span>
            이용약관 및 개인정보 수집·이용에 동의합니다. (베타: 이메일, 이름, 프로필 정보를 매칭 서비스 제공 목적으로만 사용하며 탈퇴 시 삭제)
          </span>
        </label>
        {errors.agree && <p className="text-xs text-red-600">{errors.agree}</p>}
        {errors.form && (
          <p className="rounded-lg bg-red-50 p-3 text-sm text-red-700" role="alert">
            {errors.form}
          </p>
        )}
        <Button type="submit" size="lg" className="w-full" disabled={busy}>
          {busy ? '가입 중…' : '가입하기'}
        </Button>
      </form>
      <p className="mt-6 text-center text-sm text-slate-500">
        이미 회원이신가요?{' '}
        <Link to="/login" className="font-semibold text-brand-700 hover:underline">
          로그인
        </Link>
      </p>
    </div>
  )
}

/** 로그인 직후 역할에 맞는 화면으로 이동 */
export function StartRedirect() {
  const { currentUser } = useApp()
  const isNew = useSearchParams()[0].get('new') === '1'
  if (!currentUser) return <Navigate to="/login" replace />
  if (currentUser.role === 'company') return <Navigate to={isNew ? '/company/profile' : '/company'} replace />
  return <Navigate to={isNew ? '/me/profile' : '/me'} replace />
}
