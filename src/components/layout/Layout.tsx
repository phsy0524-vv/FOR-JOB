import { useEffect, useState, type ReactNode } from 'react'
import { Link, NavLink, Navigate, Outlet, useLocation } from 'react-router-dom'
import { Building2, CheckCircle2, ChevronDown, Info, LogOut, Menu, RefreshCw, UserRound, X, XCircle } from 'lucide-react'
import { BRAND } from '../../config/brand'
import { useApp } from '../../store/AppContext'
import type { UserRole } from '../../types'
import { Button, ButtonLink, cn } from '../ui'

export function Logo({ className }: { className?: string }) {
  return (
    <Link to="/" className={cn('flex items-center gap-2', className)} aria-label={`${BRAND.name} 홈`}>
      <span className="grid size-8 place-items-center rounded-lg bg-brand-800">
        <svg viewBox="0 0 32 32" className="size-5" aria-hidden>
          <path d="M9 22 16 9l7 13H9Z" fill="none" stroke="#fff" strokeWidth="2.6" strokeLinejoin="round" />
          <circle cx="16" cy="18.5" r="2.2" fill="#86efac" />
        </svg>
      </span>
      <span className="leading-tight">
        <span className="block text-lg font-extrabold tracking-tight text-slate-900">{BRAND.name}</span>
        <span className="hidden text-[10px] font-medium text-slate-500 sm:block">{BRAND.subName}</span>
      </span>
    </Link>
  )
}

const NAV = [
  { to: '/jobs', label: '전체 공고' },
  { to: '/recommend', label: '맞춤 공고' },
  { to: '/business', label: '기업 서비스' },
]

function AccountMenu() {
  const { currentUser, switchUser, mode } = useApp()
  // 메뉴를 연 경로를 기억해 페이지가 바뀌면 자동으로 닫히게 합니다.
  const { pathname } = useLocation()
  const [openedAt, setOpenedAt] = useState<string | null>(null)
  const open = openedAt === pathname
  const setOpen = (v: boolean | ((o: boolean) => boolean)) =>
    setOpenedAt((typeof v === 'function' ? v(open) : v) ? pathname : null)
  if (!currentUser) return null
  const isStudent = currentUser.role === 'student'
  return (
    <div className="relative">
      <button
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        className="flex items-center gap-2 rounded-lg border border-slate-200 bg-surface py-1.5 pr-2 pl-1.5 text-sm transition-colors hover:border-brand-300 hover:bg-brand-50/50"
      >
        <span className={cn('grid size-7 place-items-center rounded-md', isStudent ? 'bg-brand-100 text-brand-800' : 'bg-sky-100 text-sky-800')}>
          {isStudent ? <UserRound className="size-4" /> : <Building2 className="size-4" />}
        </span>
        <span className="hidden max-w-32 truncate font-medium sm:block">{currentUser.displayName}</span>
        <ChevronDown className="size-4 text-slate-400" aria-hidden />
      </button>
      {open && (
        <>
          <div className="fixed inset-0 z-30" onClick={() => setOpen(false)} aria-hidden />
          <div className="absolute right-0 z-40 mt-2 w-56 rounded-xl border border-slate-200 bg-surface p-1.5 shadow-pop">
            <div className="px-3 py-2">
              <p className="truncate text-sm font-semibold">{currentUser.displayName}</p>
              <p className="text-xs text-slate-500">
                {isStudent ? '대학생' : '기업'} {mode === 'local' ? '데모 계정' : '회원'}
              </p>
            </div>
            <hr className="my-1 border-slate-100" />
            {isStudent ? (
              <>
                <MenuLink to="/me">마이페이지</MenuLink>
                <MenuLink to="/me/profile">프로필 관리</MenuLink>
              </>
            ) : (
              <>
                <MenuLink to="/company">기업 대시보드</MenuLink>
                <MenuLink to="/company/jobs/new">채용 공고 등록</MenuLink>
                <MenuLink to="/company/profile">기업 정보 관리</MenuLink>
              </>
            )}
            {mode === 'local' && (
              <MenuLink to="/login">
                <RefreshCw className="size-4" /> 데모 계정 전환
              </MenuLink>
            )}
            <button
              onClick={() => switchUser(null)}
              className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-sm text-slate-600 hover:bg-brand-50 hover:text-brand-800"
            >
              <LogOut className="size-4" /> 로그아웃
            </button>
          </div>
        </>
      )}
    </div>
  )
}

function MenuLink({ to, children }: { to: string; children: ReactNode }) {
  return (
    <Link to={to} className="flex items-center gap-2 rounded-lg px-3 py-2 text-sm text-slate-700 hover:bg-brand-50 hover:text-brand-800">
      {children}
    </Link>
  )
}

function Header() {
  const { currentUser } = useApp()
  const { pathname } = useLocation()
  const [mobileOpenedAt, setMobileOpenedAt] = useState<string | null>(null)
  const mobileOpen = mobileOpenedAt === pathname
  const setMobileOpen = (v: (o: boolean) => boolean) => setMobileOpenedAt(v(mobileOpen) ? pathname : null)
  const dashboard = currentUser?.role === 'company' ? '/company' : '/me'

  return (
    <header className="sticky top-0 z-40 border-b border-line bg-surface/95 backdrop-blur">
      <div className="container-page flex h-16 items-center justify-between gap-4">
        <div className="flex items-center gap-8">
          <Logo />
          <nav className="hidden items-center gap-1 md:flex" aria-label="주요 메뉴">
            {NAV.map((n) => (
              <NavLink
                key={n.to}
                to={n.to}
                className={({ isActive }) =>
                  cn(
                    'rounded-lg px-3 py-2 text-sm font-medium transition-colors',
                    isActive ? 'bg-brand-50 font-semibold text-brand-800' : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900',
                  )
                }
              >
                {n.label}
              </NavLink>
            ))}
          </nav>
        </div>
        <div className="flex items-center gap-2">
          {currentUser ? (
            <>
              <ButtonLink to={dashboard} variant="ghost" size="sm" className="max-sm:hidden">
                {currentUser.role === 'company' ? '대시보드' : '마이페이지'}
              </ButtonLink>
              {currentUser.role === 'company' && (
                <ButtonLink to="/company/jobs/new" size="sm" className="max-lg:hidden">
                  공고 등록
                </ButtonLink>
              )}
              <AccountMenu />
            </>
          ) : (
            <>
              <ButtonLink to="/login" variant="ghost" size="sm">
                로그인
              </ButtonLink>
              <ButtonLink to="/signup" size="sm" className="max-sm:hidden">
                회원가입
              </ButtonLink>
            </>
          )}
          <button
            className="rounded-lg p-2 text-slate-600 hover:bg-brand-50 hover:text-brand-800 md:hidden"
            onClick={() => setMobileOpen((o) => !o)}
            aria-label={mobileOpen ? '메뉴 닫기' : '메뉴 열기'}
            aria-expanded={mobileOpen}
          >
            {mobileOpen ? <X className="size-5" /> : <Menu className="size-5" />}
          </button>
        </div>
      </div>
      {mobileOpen && (
        <nav className="border-t border-slate-100 bg-surface md:hidden" aria-label="모바일 메뉴">
          <div className="container-page flex flex-col py-2">
            {NAV.map((n) => (
              <NavLink
                key={n.to}
                to={n.to}
                className={({ isActive }) =>
                  cn('rounded-lg px-2 py-3 text-sm font-medium', isActive ? 'bg-brand-50 px-3 text-brand-800' : 'text-slate-700')
                }
              >
                {n.label}
              </NavLink>
            ))}
            {currentUser ? (
              <NavLink to={dashboard} className="rounded-lg px-2 py-3 text-sm font-medium text-slate-700">
                {currentUser.role === 'company' ? '기업 대시보드' : '마이페이지'}
              </NavLink>
            ) : (
              <NavLink to="/signup" className="rounded-lg px-2 py-3 text-sm font-medium text-brand-700">
                회원가입
              </NavLink>
            )}
          </div>
        </nav>
      )}
    </header>
  )
}

function DemoStrip() {
  const { mode } = useApp()
  return (
    <div className="bg-brand-950 text-brand-100">
      <div className="container-page flex items-center justify-center gap-2 py-1.5 text-center text-xs">
        <Info className="size-3.5 shrink-0" aria-hidden />
        <span>{mode === 'supabase' ? BRAND.betaNotice : BRAND.contestNotice}</span>
      </div>
    </div>
  )
}

function Footer() {
  const { resetDemo, mode } = useApp()
  const [confirm, setConfirm] = useState(false)
  const isDemo = mode === 'local'
  return (
    <footer className="mt-16 border-t border-line bg-surface">
      <div className="container-page grid gap-8 py-10 text-sm text-slate-500 md:grid-cols-[1.5fr_1fr_1fr]">
        <div>
          <Logo />
          <p className="mt-3">{BRAND.tagline}</p>
          <p className="mt-3 text-xs leading-relaxed">
            {isDemo
              ? '본 사이트는 창업아이디어 공모전 시연용 시제품입니다. 표시되는 기업·공고·인물은 모두 가상 데이터이며 실제 모집 공고가 아닙니다. 데모 계정 전환은 시연용 기능으로 실제 인증·권한 보안 기능이 아닙니다. 입력한 데이터는 이 브라우저(LocalStorage)에만 저장됩니다.'
              : '본 사이트는 베타 서비스입니다. 공고 내용과 근무 조건은 각 기업이 등록한 정보이며, 지원 전 기업에 직접 확인해 주세요.'}
          </p>
        </div>
        <div>
          <p className="mb-3 font-semibold text-slate-700">서비스</p>
          <ul className="space-y-2">
            <li><Link to="/jobs" className="hover:text-slate-800">전체 공고</Link></li>
            <li><Link to="/recommend" className="hover:text-slate-800">맞춤 공고</Link></li>
            <li><Link to="/business" className="hover:text-slate-800">기업 서비스</Link></li>
          </ul>
        </div>
        {isDemo && <div>
          <p className="mb-3 font-semibold text-slate-700">시연 도구</p>
          <ul className="space-y-2">
            <li><Link to="/login" className="hover:text-slate-800">데모 계정 전환</Link></li>
            <li>
              {confirm ? (
                <span className="flex flex-wrap items-center gap-2">
                  <span className="text-slate-700">초기화할까요?</span>
                  <Button size="sm" variant="danger" onClick={() => { resetDemo(); setConfirm(false) }}>초기화</Button>
                  <Button size="sm" variant="ghost" onClick={() => setConfirm(false)}>취소</Button>
                </span>
              ) : (
                <button onClick={() => setConfirm(true)} className="hover:text-slate-800">시연 데이터 초기화</button>
              )}
            </li>
          </ul>
        </div>}
      </div>
    </footer>
  )
}

function Toaster() {
  const { toasts, dismissToast } = useApp()
  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-4 z-[60] flex flex-col items-center gap-2 px-4" aria-live="polite">
      {toasts.map((t) => (
        <div
          key={t.id}
          role={t.tone === 'error' ? 'alert' : 'status'}
          className={cn(
            'pointer-events-auto flex w-full max-w-md items-start gap-2 rounded-xl px-4 py-3 text-sm shadow-lg',
            t.tone === 'error' ? 'bg-red-600 text-white' : t.tone === 'info' ? 'bg-slate-800 text-white' : 'bg-brand-800 text-white',
          )}
        >
          {t.tone === 'error' ? <XCircle className="mt-px size-4 shrink-0" /> : t.tone === 'info' ? <Info className="mt-px size-4 shrink-0" /> : <CheckCircle2 className="mt-px size-4 shrink-0" />}
          <span className="flex-1">{t.message}</span>
          <button onClick={() => dismissToast(t.id)} aria-label="알림 닫기" className="opacity-70 hover:opacity-100">
            <X className="size-4" />
          </button>
        </div>
      ))}
    </div>
  )
}

function ScrollToTop() {
  const { pathname } = useLocation()
  useEffect(() => {
    window.scrollTo(0, 0)
  }, [pathname])
  return null
}

function LoadingScreen() {
  return (
    <div className="flex min-h-[50vh] items-center justify-center" role="status">
      <span className="size-8 animate-spin rounded-full border-4 border-brand-100 border-t-brand-700" aria-hidden />
      <span className="sr-only">불러오는 중</span>
    </div>
  )
}

export function Layout() {
  const { ready } = useApp()
  return (
    <div className="flex min-h-screen flex-col">
      <ScrollToTop />
      <DemoStrip />
      <Header />
      <main className="flex-1">
        {ready ? <Outlet /> : <LoadingScreen />}
      </main>
      <Footer />
      <Toaster />
    </div>
  )
}

/** 역할별 접근 제어 (시연용 — 실제 보안은 백엔드에서 처리해야 함) */
export function RequireRole({ role, children }: { role: Exclude<UserRole, 'admin'>; children: ReactNode }) {
  const { currentUser, mode } = useApp()
  const location = useLocation()
  if (!currentUser) return <Navigate to="/login" replace state={{ from: location.pathname, role }} />
  if (currentUser.role !== role) {
    return (
      <div className="container-page py-20 text-center">
        <p className="text-lg font-bold text-slate-800">{role === 'student' ? '대학생' : '기업'} 계정 전용 페이지입니다.</p>
        <p className="mt-2 text-sm text-slate-500">현재 {currentUser.role === 'student' ? '대학생' : '기업'} 계정으로 로그인되어 있습니다.</p>
        {mode === 'local' ? (
          <ButtonLink to="/login" className="mt-6">
            데모 계정 전환
          </ButtonLink>
        ) : (
          <ButtonLink to="/" className="mt-6">
            홈으로
          </ButtonLink>
        )}
      </div>
    )
  }
  return <>{children}</>
}
