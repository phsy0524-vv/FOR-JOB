import { createContext, startTransition, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import type { CompanyProfile, Database, JobPost, StudentProfile, User } from '../types'
import {
  SCHEMA_VERSION,
  STORAGE_KEYS,
  loadDatabase,
  loadSessionUserId,
  resetDatabase,
  saveDatabase,
  saveSessionUserId,
} from '../services/storage'
import { friendlyAuthError, isSupabaseMode, loadRemoteDatabase, persistRemoteChanges, supabase } from '../services/supabase'
import { DomainError, deleteAccount as deleteAccountLocal } from '../services/operations'
import { certifications, industries, jobCategories, majors, regions, skills } from '../data/masterData'
import { computeMatch, type MatchResult } from '../lib/matching'
import { isValidBusinessNumber } from '../lib/validation'
import { toBusinessCheckResult, type BusinessCheckResult } from '../lib/businessCheck'

export interface Toast {
  id: number
  tone: 'success' | 'error' | 'info'
  message: string
}

export type SignUpResult = { ok: true; needsEmailConfirm: boolean } | { ok: false; error: string }

export interface SignUpInput {
  role: 'student' | 'company'
  email: string
  password: string
  /** 학생 이름 또는 기업명 */
  displayName: string
  /** 기업: 담당자명 */
  managerName?: string
  /** 기업: 사업자등록번호(숫자 10자리) */
  businessNumber?: string
  agreements: { terms: boolean; privacy: boolean; marketing: boolean }
}

/** 인증 메일 링크가 돌아올 주소 (Supabase URL Configuration의 Redirect URLs에 등록 필요) */
export const authRedirect = (path: string) => `${window.location.origin}${path}`

interface AppState {
  /** 'local' = LocalStorage 데모 모드, 'supabase' = 실제 DB·로그인 */
  mode: 'local' | 'supabase'
  /** Supabase 모드에서 첫 데이터 로딩이 끝났는지 */
  ready: boolean
  db: Database
  currentUser: User | null
  studentProfile: StudentProfile | null
  companyProfile: CompanyProfile | null
  /** [데모 모드] 시연용 계정 전환 (실제 인증 아님). Supabase 모드에서는 로그아웃(null)만 허용 */
  switchUser: (userId: string | null) => void
  /** [Supabase 모드] 이메일 로그인·가입 */
  signIn: (email: string, password: string) => Promise<string | null>
  signUp: (input: SignUpInput) => Promise<SignUpResult>
  /** [Supabase 모드] 사업자등록번호 국세청 상태조회 (계속사업자면 'active') */
  checkBusinessNumber: (businessNumber: string) => Promise<BusinessCheckResult>
  /** 인증 메일 재발송. 실패 시 오류 메시지 */
  resendConfirmation: (email: string) => Promise<string | null>
  /** 비밀번호 재설정 메일 발송 */
  sendPasswordReset: (email: string) => Promise<string | null>
  /** 재설정 링크로 들어온 상태에서 새 비밀번호 저장 */
  updatePassword: (password: string) => Promise<string | null>
  /**
   * 회원 탈퇴: 계정과 관련 데이터를 지우고 로그아웃합니다. 실패 시 오류 메시지.
   * onDeleted는 삭제가 끝난 뒤, 로그아웃 상태가 반영되기 전에 호출됩니다(로그인 화면으로 튕기지 않게 먼저 이동).
   */
  deleteAccount: (onDeleted?: () => void) => Promise<string | null>
  /**
   * 비즈니스 연산 실행. 화면에는 즉시 반영하고(낙관적 업데이트) 저장소에 기록합니다.
   * 실패 시 오류 토스트 후 null. Supabase 저장이 서버에서 거부되면 최신 데이터로 되돌립니다.
   */
  mutate: <T>(fn: (db: Database) => { db: Database; result: T }, successMessage?: string) => T | null
  resetDemo: () => void
  reload: () => Promise<void>
  toasts: Toast[]
  notify: (message: string, tone?: Toast['tone']) => void
  dismissToast: (id: number) => void
  /** 현재 학생 계정 기준 매칭 결과 (학생이 아니면 null) */
  matchFor: (job: JobPost) => MatchResult | null
}

const AppContext = createContext<AppState | null>(null)

function masterOnlyDatabase(): Database {
  return {
    schemaVersion: SCHEMA_VERSION,
    industries,
    jobCategories,
    majors,
    skills,
    certifications,
    regions,
    users: [],
    studentProfiles: [],
    companyProfiles: [],
    jobPosts: [],
    applications: [],
    bookmarks: [],
  }
}

export function AppProvider({ children }: { children: ReactNode }) {
  const initial = useMemo(
    () => (isSupabaseMode ? { db: masterOnlyDatabase(), recovered: false } : loadDatabase()),
    [],
  )
  const [db, setDb] = useState<Database>(initial.db)
  const dbRef = useRef(db)
  const [userId, setUserId] = useState<string | null>(() => (isSupabaseMode ? null : loadSessionUserId()))
  const [ready, setReady] = useState(!isSupabaseMode)
  const [toasts, setToasts] = useState<Toast[]>([])
  const toastSeq = useRef(0)

  const dismissToast = useCallback((id: number) => setToasts((t) => t.filter((x) => x.id !== id)), [])
  const notify = useCallback(
    (message: string, tone: Toast['tone'] = 'success') => {
      const id = ++toastSeq.current
      setToasts((t) => [...t.slice(-2), { id, tone, message }])
      window.setTimeout(() => dismissToast(id), tone === 'error' ? 4500 : 2800)
    },
    [dismissToast],
  )

  const setDatabase = useCallback((next: Database) => {
    dbRef.current = next
    setDb(next)
  }, [])

  // ───────────── Supabase 모드: 세션 구독 + 데이터 로딩 ─────────────

  const reload = useCallback(async () => {
    if (!isSupabaseMode) return
    try {
      setDatabase(await loadRemoteDatabase())
    } catch (err) {
      console.error(err)
      notify('데이터를 불러오지 못했습니다. 네트워크 상태를 확인해 주세요.', 'error')
    } finally {
      setReady(true)
    }
  }, [notify, setDatabase])

  useEffect(() => {
    if (!supabase) return
    const { data } = supabase.auth.onAuthStateChange((event, session) => {
      // 로그인 사용자가 바뀌면 RLS로 볼 수 있는 데이터도 달라지므로 다시 불러옵니다.
      if (
        event === 'INITIAL_SESSION' ||
        event === 'SIGNED_IN' ||
        event === 'SIGNED_OUT' ||
        event === 'USER_UPDATED' ||
        event === 'PASSWORD_RECOVERY'
      ) {
        setReady(false)
        setUserId(session?.user.id ?? null)
        // 콜백 안에서 Supabase를 바로 호출하면 교착될 수 있어 다음 틱으로 미룹니다.
        window.setTimeout(() => void reload(), 0)
      }
    })
    return () => data.subscription.unsubscribe()
  }, [reload])

  // ───────────── 데모 모드: 손상 복구 안내 + 다른 탭 동기화 ─────────────

  useEffect(() => {
    if (initial.recovered) notify('저장된 데이터를 읽을 수 없어 시연용 기본 데이터로 초기화했습니다.', 'info')
  }, [initial.recovered, notify])

  useEffect(() => {
    if (isSupabaseMode) return
    const onStorage = (e: StorageEvent) => {
      if (e.key === STORAGE_KEYS.DB_KEY) setDatabase(loadDatabase().db)
      if (e.key === STORAGE_KEYS.SESSION_KEY) setUserId(loadSessionUserId())
    }
    window.addEventListener('storage', onStorage)
    return () => window.removeEventListener('storage', onStorage)
  }, [setDatabase])

  // ───────────── 공통 연산 ─────────────

  const mutate = useCallback(
    <T,>(fn: (db: Database) => { db: Database; result: T }, successMessage?: string): T | null => {
      const prev = dbRef.current
      let next: Database
      let result: T
      try {
        ;({ db: next, result } = fn(prev))
      } catch (err) {
        if (err instanceof DomainError) notify(err.message, 'error')
        else {
          console.error(err)
          notify('처리 중 오류가 발생했습니다. 다시 시도해 주세요.', 'error')
        }
        return null
      }
      setDatabase(next)
      if (isSupabaseMode) {
        persistRemoteChanges(prev, next).catch((err: unknown) => {
          console.error(err)
          notify('서버에 저장하지 못해 변경을 취소했습니다. 권한이나 입력값을 확인해 주세요.', 'error')
          void reload()
        })
      } else if (!saveDatabase(next)) {
        notify('브라우저 저장 공간에 저장하지 못했습니다. 새로고침 시 변경 사항이 사라질 수 있습니다.', 'error')
      }
      if (successMessage) notify(successMessage, 'success')
      return result
    },
    [notify, reload, setDatabase],
  )

  const switchUser = useCallback((id: string | null) => {
    if (supabase) {
      if (id === null) void supabase.auth.signOut()
      return
    }
    saveSessionUserId(id)
    setUserId(id)
  }, [])

  const signIn = useCallback(async (email: string, password: string) => {
    if (!supabase) return '로그인 서버가 설정되지 않았습니다.'
    const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password })
    return error ? friendlyAuthError(error.message) : null
  }, [])

  const signUp = useCallback(async (input: SignUpInput): Promise<SignUpResult> => {
    if (!supabase) return { ok: false, error: '로그인 서버가 설정되지 않았습니다.' }
    const { data, error } = await supabase.auth.signUp({
      email: input.email.trim(),
      password: input.password,
      options: {
        emailRedirectTo: authRedirect('/auth/callback'),
        // 가입 트리거(handle_new_user)가 이 값으로 사용자·프로필·동의 기록을 만듭니다.
        data: {
          role: input.role,
          display_name: input.displayName.trim(),
          manager_name: input.managerName?.trim() ?? '',
          business_number: input.businessNumber ?? '',
          terms: input.agreements.terms,
          privacy: input.agreements.privacy,
          marketing: input.agreements.marketing,
        },
      },
    })
    if (error) return { ok: false, error: friendlyAuthError(error.message) }
    // 같은 이메일이 이미 있으면 Supabase는 오류 대신 identities가 빈 사용자를 돌려줍니다.
    if (data.user && data.user.identities?.length === 0) return { ok: false, error: '이미 가입된 이메일입니다. 로그인해 주세요.' }
    return { ok: true, needsEmailConfirm: !data.session }
  }, [])

  const checkBusinessNumber = useCallback(async (businessNumber: string): Promise<BusinessCheckResult> => {
    const digits = businessNumber.replace(/\D/g, '')
    if (!isValidBusinessNumber(digits)) return 'invalid_format'
    if (!supabase) return 'error'
    const { data, error } = await supabase.rpc('check_business_number', { p_business_number: digits })
    if (error) {
      console.error(error)
      return 'error'
    }
    return toBusinessCheckResult(data)
  }, [])

  const resendConfirmation = useCallback(async (email: string) => {
    if (!supabase) return '로그인 서버가 설정되지 않았습니다.'
    const { error } = await supabase.auth.resend({
      type: 'signup',
      email: email.trim(),
      options: { emailRedirectTo: authRedirect('/auth/callback') },
    })
    return error ? friendlyAuthError(error.message) : null
  }, [])

  const sendPasswordReset = useCallback(async (email: string) => {
    if (!supabase) return '로그인 서버가 설정되지 않았습니다.'
    const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), { redirectTo: authRedirect('/reset-password') })
    return error ? friendlyAuthError(error.message) : null
  }, [])

  const updatePassword = useCallback(async (password: string) => {
    if (!supabase) return '로그인 서버가 설정되지 않았습니다.'
    const { error } = await supabase.auth.updateUser({ password })
    return error ? friendlyAuthError(error.message) : null
  }, [])

  const deleteAccount = useCallback(async (onDeleted?: () => void) => {
    if (!userId) return '로그인 후 이용해 주세요.'
    if (supabase) {
      const { error } = await supabase.rpc('delete_my_account')
      if (error) {
        console.error(error)
        return error.code === 'PGRST202'
          ? '탈퇴 기능이 아직 서버에 준비되지 않았습니다. 관리자에게 문의해 주세요.'
          : '탈퇴 처리 중 오류가 발생했습니다. 잠시 후 다시 시도해 주세요.'
      }
      // 라우터 이동(트랜지션)과 같은 렌더에 로그아웃 상태를 반영해 로그인 화면으로 튕기지 않게 합니다.
      startTransition(() => {
        onDeleted?.()
        setUserId(null)
      })
      // 서버의 계정은 이미 지워졌으므로 이 브라우저의 세션만 정리합니다.
      await supabase.auth.signOut({ scope: 'local' })
      return null
    }
    let next: Database
    try {
      next = deleteAccountLocal(dbRef.current, userId)
    } catch (err) {
      return err instanceof DomainError ? err.message : '탈퇴 처리 중 오류가 발생했습니다.'
    }
    saveDatabase(next)
    saveSessionUserId(null)
    startTransition(() => {
      onDeleted?.()
      setDatabase(next)
      setUserId(null)
    })
    return null
  }, [userId, setDatabase])

  const resetDemo = useCallback(() => {
    if (isSupabaseMode) return
    setDatabase(resetDatabase())
    switchUser(null)
    notify('시연 데이터를 초기 상태로 되돌렸습니다.', 'info')
  }, [notify, setDatabase, switchUser])

  const currentUser = useMemo(() => db.users.find((u) => u.id === userId) ?? null, [db.users, userId])
  const studentProfile = useMemo(
    () => (currentUser?.role === 'student' ? (db.studentProfiles.find((p) => p.userId === currentUser.id) ?? null) : null),
    [currentUser, db.studentProfiles],
  )
  const companyProfile = useMemo(
    () => (currentUser?.role === 'company' ? (db.companyProfiles.find((p) => p.userId === currentUser.id) ?? null) : null),
    [currentUser, db.companyProfiles],
  )

  // 프로필·DB가 바뀔 때까지 공고별 매칭 결과를 캐시
  const matchCache = useRef<{ profile: StudentProfile | null; db: Database; map: Map<string, MatchResult> } | null>(null)
  const matchFor = useCallback(
    (job: JobPost) => {
      if (!studentProfile) return null
      let cache = matchCache.current
      if (!cache || cache.profile !== studentProfile || cache.db !== db) {
        cache = { profile: studentProfile, db, map: new Map() }
        matchCache.current = cache
      }
      const hit = cache.map.get(job.id)
      if (hit) return hit
      const result = computeMatch(studentProfile, job, db)
      cache.map.set(job.id, result)
      return result
    },
    [studentProfile, db],
  )

  const value: AppState = {
    mode: isSupabaseMode ? 'supabase' : 'local',
    ready,
    db,
    currentUser,
    studentProfile,
    companyProfile,
    switchUser,
    signIn,
    signUp,
    checkBusinessNumber,
    resendConfirmation,
    sendPasswordReset,
    updatePassword,
    deleteAccount,
    mutate,
    resetDemo,
    reload,
    toasts,
    notify,
    dismissToast,
    matchFor,
  }
  return <AppContext.Provider value={value}>{children}</AppContext.Provider>
}

// eslint-disable-next-line react-refresh/only-export-components
export function useApp(): AppState {
  const ctx = useContext(AppContext)
  if (!ctx) throw new Error('useApp must be used within AppProvider')
  return ctx
}
