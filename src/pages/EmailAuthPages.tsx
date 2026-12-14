import { useEffect, useState, type FormEvent, type ReactNode } from 'react'
import { Link, Navigate, useLocation, useNavigate, useSearchParams } from 'react-router-dom'
import { Building2, CheckCircle2, ChevronRight, GraduationCap, KeyRound, MailCheck, XCircle } from 'lucide-react'
import { useApp } from '../store/AppContext'
import { authLinkError, initialAuthUrl } from '../services/supabase'
import { formatBusinessNumber, isValidBusinessNumber, isValidEmail, onlyDigits, passwordError } from '../lib/validation'
import { Button, ButtonLink, Field, cn } from '../components/ui'
import { BUSINESS_SIGNUP_REJECTED, businessCheckMessage, type BusinessCheckResult } from '../lib/businessCheck'

/** Supabase 모드 회원가입·로그인·인증 화면 모음 */

function AuthCard({ title, description, children }: { title: string; description?: ReactNode; children: ReactNode }) {
  return (
    <div className="container-page max-w-md py-10 sm:py-12">
      <h1 className="text-2xl font-bold text-slate-900">{title}</h1>
      {description && <p className="mt-1 text-sm text-slate-500">{description}</p>}
      <div className="mt-6">{children}</div>
    </div>
  )
}

function FormError({ message }: { message?: string }) {
  if (!message) return null
  return (
    <p className="rounded-lg bg-red-50 p-3 text-sm text-red-700" role="alert">
      {message}
    </p>
  )
}

/** 이 화면이 메일 링크로 처음 열렸을 때만, 링크에 담긴 오류(만료 등)를 돌려줍니다 */
function useLinkError() {
  const { pathname } = useLocation()
  if (!initialAuthUrl) return null
  return new URL(initialAuthUrl).pathname === pathname ? authLinkError(initialAuthUrl) : null
}

/** 재발송 버튼 쿨다운 (Supabase도 같은 주소로 60초 안에 재요청하면 거부합니다) */
function useCooldown(seconds = 60) {
  const [left, setLeft] = useState(0)
  useEffect(() => {
    if (left <= 0) return
    const t = window.setTimeout(() => setLeft((l) => l - 1), 1000)
    return () => window.clearTimeout(t)
  }, [left])
  return { left, start: () => setLeft(seconds) }
}

function ResendButton({ email, className }: { email: string; className?: string }) {
  const { resendConfirmation, notify } = useApp()
  const { left, start } = useCooldown()
  const [busy, setBusy] = useState(false)
  const resend = async () => {
    if (!isValidEmail(email)) return notify('올바른 이메일을 입력해 주세요.', 'error')
    setBusy(true)
    const err = await resendConfirmation(email)
    setBusy(false)
    if (err) return notify(err, 'error')
    start()
    notify('인증 메일을 다시 보냈습니다. 메일함(스팸함 포함)을 확인해 주세요.')
  }
  return (
    <Button variant="outline" className={className} onClick={resend} disabled={busy || left > 0}>
      {left > 0 ? `${left}초 후 다시 보낼 수 있어요` : busy ? '보내는 중…' : '인증 메일 다시 보내기'}
    </Button>
  )
}

// ───────────── 로그인 ─────────────

const ROLE_LABEL = { student: '대학생 회원', company: '기업 회원' } as const

type LoginState = { from?: string; role?: 'student' | 'company' } | null

/** 회원 유형 선택 카드 (로그인·회원가입 공용) */
function RoleChoiceList({ basePath, state }: { basePath: '/login' | '/signup'; state?: LoginState }) {
  const options = [
    { role: 'student', icon: <GraduationCap className="size-6" />, desc: '전공을 살린 아르바이트를 찾고 지원해요', tone: 'bg-brand-100 text-brand-800' },
    { role: 'company', icon: <Building2 className="size-6" />, desc: '전공 역량을 갖춘 대학생을 채용해요', tone: 'bg-sky-100 text-sky-800' },
  ] as const
  return (
    <div className="space-y-3">
      {options.map((o) => (
        <Link
          key={o.role}
          to={`${basePath}/${o.role}`}
          state={state ?? undefined}
          className="card flex items-center gap-4 p-5 transition-colors hover:border-brand-300 hover:bg-brand-50/40"
        >
          <span className={cn('grid size-12 shrink-0 place-items-center rounded-xl', o.tone)}>{o.icon}</span>
          <span className="flex-1">
            <span className="block font-bold text-slate-900">{ROLE_LABEL[o.role]}</span>
            <span className="text-sm text-slate-500">{o.desc}</span>
          </span>
          <ChevronRight className="size-5 text-slate-400" aria-hidden />
        </Link>
      ))}
    </div>
  )
}

// ───────────── 로그인: 유형 선택 ─────────────

export function LoginChoicePage() {
  const { currentUser } = useApp()
  const state = useLocation().state as LoginState
  if (currentUser) return <Navigate to={state?.from ?? '/start'} replace />
  // 지원하기·공고 등록처럼 유형이 정해진 곳에서 왔으면 바로 해당 로그인 화면으로
  if (state?.role) return <Navigate to={`/login/${state.role}`} replace state={state} />
  return (
    <AuthCard title="로그인" description="회원 유형을 선택해 주세요.">
      <RoleChoiceList basePath="/login" />
      <p className="mt-6 text-center text-sm text-slate-500">
        아직 회원이 아니신가요?{' '}
        <Link to="/signup" className="font-semibold text-brand-700 hover:underline">
          회원가입
        </Link>
      </p>
    </AuthCard>
  )
}

// ───────────── 로그인: 입력 폼 ─────────────

/**
 * 방금 로그인 버튼을 누른 화면의 회원 유형.
 * 로그인 직후 데이터를 다시 불러오는 동안 화면이 새로 그려져도 유지되도록 컴포넌트 밖에 둡니다.
 */
let pendingLoginRole: 'student' | 'company' | null = null
let loginNoticeShown = false

export function EmailLoginPage({ role }: { role: 'student' | 'company' }) {
  const { signIn, currentUser, notify } = useApp()
  const navigate = useNavigate()
  const from = (useLocation().state as LoginState)?.from
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [unconfirmed, setUnconfirmed] = useState(false)
  const [busy, setBusy] = useState(false)
  // 로그인되어 있으면 이동합니다. 이 화면에서 방금 로그인했는데 고른 유형과 계정 유형이 다르면(A안)
  // 로그인은 그대로 하고, 원래 가려던 곳 대신 그 계정의 첫 화면으로 보내며 안내합니다.
  useEffect(() => {
    if (!currentUser) return
    const wrongRole = pendingLoginRole !== null && currentUser.role !== pendingLoginRole
    if (wrongRole && !loginNoticeShown) {
      loginNoticeShown = true
      notify(currentUser.role === 'company' ? '기업 회원 계정이라 기업 화면으로 이동했어요.' : '대학생 회원 계정이라 대학생 화면으로 이동했어요.', 'info')
    }
    navigate(wrongRole ? '/start' : (from ?? '/start'), { replace: true })
    // 개발 모드에서 effect가 두 번 실행돼도 같은 곳으로 가도록 정리는 다음 틱에 합니다.
    window.setTimeout(() => {
      pendingLoginRole = null
      loginNoticeShown = false
    }, 0)
  }, [currentUser, from, navigate, notify])

  if (currentUser) return null

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    if (!email.trim() || !password) return setError('이메일과 비밀번호를 입력해 주세요.')
    setBusy(true)
    pendingLoginRole = role
    const err = await signIn(email, password)
    if (err) {
      pendingLoginRole = null
      setBusy(false)
      setError(err)
      setUnconfirmed(err.includes('이메일 인증'))
      return
    }
  }

  const clear = () => {
    setError('')
    setUnconfirmed(false)
  }

  return (
    <AuthCard
      title={`${ROLE_LABEL[role]} 로그인`}
      description={role === 'student' ? '대학생 회원으로 가입한 이메일로 로그인해 주세요.' : '기업 회원으로 가입한 담당자 이메일로 로그인해 주세요.'}
    >
      <form onSubmit={submit} className="card space-y-4 p-6" noValidate>
        <Field label="이메일" htmlFor="login-email">
          <input id="login-email" type="email" autoComplete="email" className="input" value={email} onChange={(e) => { setEmail(e.target.value); clear() }} />
        </Field>
        <Field label="비밀번호" htmlFor="login-password">
          <input id="login-password" type="password" autoComplete="current-password" className="input" value={password} onChange={(e) => { setPassword(e.target.value); clear() }} />
        </Field>
        <FormError message={error} />
        {unconfirmed && <ResendButton email={email} className="w-full" />}
        <Button type="submit" size="lg" className="w-full" disabled={busy}>
          {busy ? '로그인 중…' : '로그인'}
        </Button>
        <div className="flex justify-between text-sm">
          <Link to="/forgot-password" className="text-slate-500 hover:text-slate-800">
            비밀번호 찾기
          </Link>
          <Link to={`/signup/${role}`} className="font-semibold text-brand-700 hover:underline">
            {ROLE_LABEL[role]}가입
          </Link>
        </div>
      </form>
      <p className="mt-6 text-center text-sm text-slate-500">
        {role === 'student' ? '기업 담당자이신가요?' : '대학생이신가요?'}{' '}
        <Link to={`/login/${role === 'student' ? 'company' : 'student'}`} state={from ? { from } : undefined} className="font-semibold text-brand-700 hover:underline">
          {ROLE_LABEL[role === 'student' ? 'company' : 'student']} 로그인
        </Link>
      </p>
    </AuthCard>
  )
}

// ───────────── 회원가입: 유형 선택 ─────────────

export function SignupChoicePage() {
  const { currentUser } = useApp()
  if (currentUser) return <Navigate to="/start" replace />
  return (
    <AuthCard title="회원가입" description="회원 유형을 선택해 주세요. 가입 후에는 유형을 바꿀 수 없습니다.">
      <RoleChoiceList basePath="/signup" />
      <p className="mt-6 text-center text-sm text-slate-500">
        이미 회원이신가요?{' '}
        <Link to="/login" className="font-semibold text-brand-700 hover:underline">
          로그인
        </Link>
      </p>
    </AuthCard>
  )
}

// ───────────── 회원가입: 입력 폼 ─────────────

interface Agreements {
  terms: boolean
  privacy: boolean
  marketing: boolean
}

function AgreementBox({ value, onChange, error }: { value: Agreements; onChange: (v: Agreements) => void; error?: string }) {
  const all = value.terms && value.privacy && value.marketing
  const items: { key: keyof Agreements; label: string; required: boolean; to?: string }[] = [
    { key: 'terms', label: '이용약관 동의', required: true, to: '/terms' },
    { key: 'privacy', label: '개인정보 수집·이용 동의', required: true, to: '/privacy' },
    { key: 'marketing', label: '채용 소식·이벤트 메일 수신', required: false },
  ]
  return (
    <div className="rounded-xl border border-slate-200">
      <label className="flex cursor-pointer items-center gap-2.5 border-b border-slate-100 px-4 py-3 text-sm font-semibold text-slate-800">
        <input type="checkbox" className="size-4 accent-brand-700" checked={all} onChange={(e) => onChange({ terms: e.target.checked, privacy: e.target.checked, marketing: e.target.checked })} />
        전체 동의
      </label>
      <ul className="space-y-2 px-4 py-3">
        {items.map((it) => (
          <li key={it.key} className="flex items-center justify-between gap-2 text-sm">
            <label className="flex cursor-pointer items-center gap-2.5 text-slate-600">
              <input type="checkbox" className="size-4 accent-brand-700" checked={value[it.key]} onChange={(e) => onChange({ ...value, [it.key]: e.target.checked })} />
              <span>
                <span className={it.required ? 'text-brand-700' : 'text-slate-400'}>[{it.required ? '필수' : '선택'}]</span> {it.label}
              </span>
            </label>
            {it.to && (
              <Link to={it.to} target="_blank" className="shrink-0 text-xs text-slate-400 underline hover:text-slate-600">
                보기
              </Link>
            )}
          </li>
        ))}
      </ul>
      {error && <p className="px-4 pb-3 text-xs text-red-600">{error}</p>}
    </div>
  )
}

export function SignupFormPage({ role }: { role: 'student' | 'company' }) {
  const { signUp, checkBusinessNumber, currentUser } = useApp()
  const navigate = useNavigate()
  const isCompany = role === 'company'
  const [f, setF] = useState({ name: '', managerName: '', businessNumber: '', email: '', password: '', confirm: '' })
  const [agree, setAgree] = useState<Agreements>({ terms: false, privacy: false, marketing: false })
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [busy, setBusy] = useState(false)
  // 마지막 국세청 조회 결과 (번호를 바꾸면 자동으로 무효)
  const [bizCheck, setBizCheck] = useState<{ number: string; result: BusinessCheckResult } | null>(null)
  const [checking, setChecking] = useState(false)
  const bizDigits = onlyDigits(f.businessNumber)
  const currentCheck = bizCheck && bizCheck.number === bizDigits ? bizCheck.result : null

  /** 국세청 조회. 이미 같은 번호로 조회했으면 다시 부르지 않습니다(오류였던 경우는 재시도). */
  const runBusinessCheck = async (): Promise<BusinessCheckResult> => {
    if (currentCheck && currentCheck !== 'error') return currentCheck
    if (!isValidBusinessNumber(f.businessNumber)) {
      setErrors((e) => ({ ...e, businessNumber: businessCheckMessage('invalid_format') }))
      return 'invalid_format'
    }
    setChecking(true)
    const result = await checkBusinessNumber(bizDigits)
    setChecking(false)
    setBizCheck({ number: bizDigits, result })
    setErrors((e) => ({ ...e, businessNumber: result === 'active' ? '' : businessCheckMessage(result) }))
    return result
  }

  if (currentUser) return <Navigate to="/start" replace />

  const set = (k: keyof typeof f, v: string) => {
    setF((x) => ({ ...x, [k]: v }))
    if (errors[k]) setErrors((e) => ({ ...e, [k]: '' }))
  }

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    const v: Record<string, string> = {}
    if (f.name.trim().length < 2) v.name = isCompany ? '기업명을 2자 이상 입력해 주세요.' : '이름을 2자 이상 입력해 주세요.'
    if (isCompany) {
      if (f.managerName.trim().length < 2) v.managerName = '담당자 이름을 입력해 주세요.'
      if (!isValidBusinessNumber(f.businessNumber)) v.businessNumber = '올바른 사업자등록번호 10자리를 입력해 주세요.'
    }
    if (!isValidEmail(f.email)) v.email = '올바른 이메일을 입력해 주세요.'
    const pwErr = passwordError(f.password)
    if (pwErr) v.password = pwErr
    else if (f.password !== f.confirm) v.confirm = '비밀번호가 일치하지 않습니다.'
    if (!agree.terms || !agree.privacy) v.agree = '필수 항목에 동의해 주세요.'
    setErrors(v)
    if (Object.keys(v).length) {
      document.getElementById(`su-${Object.keys(v)[0]}`)?.focus()
      return
    }
    if (isCompany && (await runBusinessCheck()) !== 'active') {
      document.getElementById('su-businessNumber')?.focus()
      return
    }
    setBusy(true)
    const r = await signUp({
      role,
      email: f.email,
      password: f.password,
      displayName: f.name,
      managerName: isCompany ? f.managerName : undefined,
      businessNumber: isCompany ? onlyDigits(f.businessNumber) : undefined,
      agreements: agree,
    })
    setBusy(false)
    // 가입 트리거가 국세청 확인에서 거부하면 Supabase는 원인 없이 "Database error ..."만 돌려줍니다.
    if (!r.ok) return setErrors({ form: isCompany && /database error/i.test(r.error) ? BUSINESS_SIGNUP_REJECTED : r.error })
    if (r.needsEmailConfirm) navigate('/signup/check-email', { replace: true, state: { email: f.email.trim() } })
    else navigate('/start?new=1', { replace: true })
  }

  const input = (k: keyof typeof f) => cn('input', errors[k] && 'input-error')

  return (
    <AuthCard
      title={isCompany ? '기업 회원가입' : '대학생 회원가입'}
      description={
        <>
          가입 후 이메일 인증을 완료하면 이용할 수 있습니다.{' '}
          <Link to="/signup" className="text-brand-700 hover:underline">
            회원 유형 다시 선택
          </Link>
        </>
      }
    >
      <form onSubmit={submit} className="card space-y-4 p-6" noValidate>
        <Field label={isCompany ? '기업명' : '이름'} required error={errors.name} htmlFor="su-name">
          <input id="su-name" className={input('name')} value={f.name} maxLength={isCompany ? 40 : 20} autoComplete={isCompany ? 'organization' : 'name'} onChange={(e) => set('name', e.target.value)} />
        </Field>
        {isCompany && (
          <>
            <Field
              label="사업자등록번호"
              required
              error={errors.businessNumber}
              hint={currentCheck === 'active' ? undefined : '국세청에서 사업자 상태를 조회합니다. 계속사업자만 가입할 수 있습니다.'}
              htmlFor="su-businessNumber"
            >
              <div className="flex gap-2">
                <input
                  id="su-businessNumber"
                  inputMode="numeric"
                  placeholder="000-00-00000"
                  className={cn(input('businessNumber'), 'flex-1')}
                  value={f.businessNumber}
                  onChange={(e) => set('businessNumber', formatBusinessNumber(e.target.value))}
                />
                <Button variant="outline" onClick={() => void runBusinessCheck()} disabled={checking || busy}>
                  {checking ? '조회 중…' : '사업자 조회'}
                </Button>
              </div>
              {currentCheck === 'active' && !errors.businessNumber && (
                <p className="mt-1 flex items-center gap-1 text-xs font-medium text-success" role="status">
                  <CheckCircle2 className="size-3.5" aria-hidden /> {businessCheckMessage('active')}
                </p>
              )}
            </Field>
            <Field label="담당자 이름" required error={errors.managerName} htmlFor="su-managerName">
              <input id="su-managerName" className={input('managerName')} value={f.managerName} maxLength={20} autoComplete="name" onChange={(e) => set('managerName', e.target.value)} />
            </Field>
          </>
        )}
        <Field label={isCompany ? '담당자 이메일' : '이메일'} required error={errors.email} hint="인증 메일을 받을 수 있는 주소를 입력해 주세요." htmlFor="su-email">
          <input id="su-email" type="email" autoComplete="email" className={input('email')} value={f.email} onChange={(e) => set('email', e.target.value)} />
        </Field>
        <Field label="비밀번호" required error={errors.password} hint="8자 이상, 영문과 숫자를 모두 포함" htmlFor="su-password">
          <input id="su-password" type="password" autoComplete="new-password" className={input('password')} value={f.password} onChange={(e) => set('password', e.target.value)} />
        </Field>
        <Field label="비밀번호 확인" required error={errors.confirm} htmlFor="su-confirm">
          <input id="su-confirm" type="password" autoComplete="new-password" className={input('confirm')} value={f.confirm} onChange={(e) => set('confirm', e.target.value)} />
        </Field>
        <div id="su-agree" tabIndex={-1}>
          <AgreementBox
            value={agree}
            onChange={(v) => {
              setAgree(v)
              if (errors.agree) setErrors((e) => ({ ...e, agree: '' }))
            }}
            error={errors.agree}
          />
        </div>
        <FormError message={errors.form} />
        <Button type="submit" size="lg" className="w-full" disabled={busy || checking}>
          {busy ? '가입 중…' : checking ? '사업자 확인 중…' : '가입하고 인증 메일 받기'}
        </Button>
      </form>
    </AuthCard>
  )
}

// ───────────── 인증 메일 안내 ─────────────

export function CheckEmailPage() {
  const email = (useLocation().state as { email?: string } | null)?.email ?? ''
  const [typed, setTyped] = useState(email)
  return (
    <AuthCard title="이메일을 확인해 주세요">
      <div className="card p-6 text-center">
        <MailCheck className="mx-auto size-12 text-brand-700" />
        {email ? (
          <p className="mt-4 text-sm text-slate-600">
            <strong className="text-slate-900">{email}</strong> 주소로 인증 메일을 보냈습니다.
            <br />
            메일의 <strong>[이메일 인증하기]</strong> 버튼을 누르면 가입이 완료됩니다.
          </p>
        ) : (
          <p className="mt-4 text-sm text-slate-600">가입할 때 입력한 주소로 인증 메일을 보냈습니다.</p>
        )}
        <ul className="mt-5 space-y-1 rounded-lg bg-slate-50 p-4 text-left text-xs text-slate-500">
          <li>· 메일이 보이지 않으면 스팸함·프로모션함을 확인해 주세요.</li>
          <li>· 인증 링크는 일정 시간이 지나면 만료됩니다. 만료되면 아래에서 다시 받을 수 있어요.</li>
          <li>· 휴대폰에서 메일을 열어도 인증됩니다.</li>
        </ul>
        {!email && (
          <input type="email" className="input mt-4" placeholder="가입한 이메일" value={typed} onChange={(e) => setTyped(e.target.value)} aria-label="가입한 이메일" />
        )}
        <ResendButton email={typed} className="mt-4 w-full" />
        <Link to="/login" className="mt-4 inline-block text-sm font-semibold text-brand-700 hover:underline">
          인증을 마쳤다면 로그인하기
        </Link>
      </div>
    </AuthCard>
  )
}

// ───────────── 인증 링크 도착 ─────────────

export function AuthCallbackPage() {
  const { currentUser } = useApp()
  const navigate = useNavigate()
  const linkError = useLinkError()
  const [email, setEmail] = useState('')

  useEffect(() => {
    if (!currentUser || linkError) return
    const t = window.setTimeout(() => navigate('/start?new=1', { replace: true }), 2500)
    return () => window.clearTimeout(t)
  }, [currentUser, linkError, navigate])

  if (linkError || !currentUser) {
    const expired = linkError?.code === 'otp_expired' || /expired|invalid/i.test(linkError?.description ?? '')
    return (
      <AuthCard title="인증을 완료하지 못했습니다">
        <div className="card p-6 text-center">
          <XCircle className="mx-auto size-12 text-red-500" />
          <p className="mt-4 text-sm text-slate-600">
            {expired || !linkError
              ? '인증 링크가 만료되었거나 이미 사용되었습니다. 이미 인증을 마쳤다면 로그인해 주세요.'
              : `인증 중 문제가 발생했습니다. (${linkError.description || linkError.code})`}
          </p>
          <input type="email" className="input mt-5" placeholder="가입한 이메일" value={email} onChange={(e) => setEmail(e.target.value)} aria-label="가입한 이메일" />
          <ResendButton email={email} className="mt-3 w-full" />
          <ButtonLink to="/login" variant="ghost" className="mt-2 w-full">
            로그인하기
          </ButtonLink>
        </div>
      </AuthCard>
    )
  }

  return (
    <AuthCard title="이메일 인증 완료">
      <div className="card p-6 text-center">
        <CheckCircle2 className="mx-auto size-12 text-brand-700" />
        <p className="mt-4 text-sm text-slate-600">
          <strong className="text-slate-900">{currentUser.displayName}</strong>님, 가입을 환영합니다!
          <br />
          잠시 후 프로필 작성 화면으로 이동합니다.
        </p>
        <ButtonLink to="/start?new=1" className="mt-6 w-full">
          지금 바로 시작하기
        </ButtonLink>
      </div>
    </AuthCard>
  )
}

// ───────────── 비밀번호 찾기·재설정 ─────────────

export function ForgotPasswordPage() {
  const { sendPasswordReset } = useApp()
  const [email, setEmail] = useState('')
  const [error, setError] = useState('')
  const [sent, setSent] = useState(false)
  const [busy, setBusy] = useState(false)
  const { left, start } = useCooldown()

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    if (!isValidEmail(email)) return setError('올바른 이메일을 입력해 주세요.')
    setBusy(true)
    const err = await sendPasswordReset(email)
    setBusy(false)
    if (err) return setError(err)
    setSent(true)
    start()
  }

  return (
    <AuthCard title="비밀번호 찾기" description="가입한 이메일로 비밀번호 재설정 링크를 보내 드립니다.">
      <form onSubmit={submit} className="card space-y-4 p-6" noValidate>
        <Field label="이메일" htmlFor="fp-email">
          <input id="fp-email" type="email" autoComplete="email" className="input" value={email} onChange={(e) => { setEmail(e.target.value); setError('') }} />
        </Field>
        <FormError message={error} />
        {sent && (
          <p className="rounded-lg bg-brand-50 p-3 text-sm text-brand-800" role="status">
            가입된 이메일이라면 재설정 메일이 발송됩니다. 메일함(스팸함 포함)을 확인해 주세요.
          </p>
        )}
        <Button type="submit" size="lg" className="w-full" disabled={busy || left > 0}>
          <KeyRound className="size-4" />
          {left > 0 ? `${left}초 후 다시 보낼 수 있어요` : busy ? '보내는 중…' : sent ? '재설정 메일 다시 보내기' : '재설정 메일 보내기'}
        </Button>
        <Link to="/login" className="block text-center text-sm text-slate-500 hover:text-slate-800">
          로그인으로 돌아가기
        </Link>
      </form>
    </AuthCard>
  )
}

export function ResetPasswordPage() {
  const { currentUser, updatePassword, notify } = useApp()
  const navigate = useNavigate()
  const linkError = useLinkError()
  const [pw, setPw] = useState('')
  const [confirm, setConfirm] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  if (linkError || !currentUser) {
    return (
      <AuthCard title="링크가 유효하지 않습니다">
        <div className="card p-6 text-center">
          <XCircle className="mx-auto size-12 text-red-500" />
          <p className="mt-4 text-sm text-slate-600">재설정 링크가 만료되었거나 이미 사용되었습니다. 다시 요청해 주세요.</p>
          <ButtonLink to="/forgot-password" className="mt-6 w-full">
            재설정 메일 다시 받기
          </ButtonLink>
        </div>
      </AuthCard>
    )
  }

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    const pwErr = passwordError(pw)
    if (pwErr) return setError(pwErr)
    if (pw !== confirm) return setError('비밀번호가 일치하지 않습니다.')
    setBusy(true)
    const err = await updatePassword(pw)
    setBusy(false)
    if (err) return setError(err)
    notify('비밀번호를 변경했습니다.')
    navigate('/start', { replace: true })
  }

  return (
    <AuthCard title="새 비밀번호 설정" description={`${currentUser.email || currentUser.displayName} 계정의 비밀번호를 변경합니다.`}>
      <form onSubmit={submit} className="card space-y-4 p-6" noValidate>
        <Field label="새 비밀번호" hint="8자 이상, 영문과 숫자를 모두 포함" htmlFor="rp-password">
          <input id="rp-password" type="password" autoComplete="new-password" className="input" value={pw} onChange={(e) => { setPw(e.target.value); setError('') }} />
        </Field>
        <Field label="새 비밀번호 확인" htmlFor="rp-confirm">
          <input id="rp-confirm" type="password" autoComplete="new-password" className="input" value={confirm} onChange={(e) => { setConfirm(e.target.value); setError('') }} />
        </Field>
        <FormError message={error} />
        <Button type="submit" size="lg" className="w-full" disabled={busy}>
          {busy ? '저장 중…' : '비밀번호 변경'}
        </Button>
      </form>
    </AuthCard>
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
