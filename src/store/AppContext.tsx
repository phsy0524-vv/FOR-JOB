import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import type { CompanyProfile, Database, JobPost, StudentProfile, User } from '../types'
import {
  STORAGE_KEYS,
  loadDatabase,
  loadSessionUserId,
  resetDatabase,
  saveDatabase,
  saveSessionUserId,
} from '../services/storage'
import { DomainError } from '../services/operations'
import { computeMatch, type MatchResult } from '../lib/matching'

export interface Toast {
  id: number
  tone: 'success' | 'error' | 'info'
  message: string
}

interface AppState {
  db: Database
  currentUser: User | null
  studentProfile: StudentProfile | null
  companyProfile: CompanyProfile | null
  /** 시연용 데모 계정 전환 (실제 인증 아님) */
  switchUser: (userId: string | null) => void
  /**
   * 비즈니스 연산 실행: 성공 시 저장 후 결과 반환, 실패 시 오류 토스트 후 null.
   * fn은 operations.ts의 순수 함수를 감싼 것이어야 합니다.
   */
  mutate: <T>(fn: (db: Database) => { db: Database; result: T }, successMessage?: string) => T | null
  resetDemo: () => void
  toasts: Toast[]
  notify: (message: string, tone?: Toast['tone']) => void
  dismissToast: (id: number) => void
  /** 현재 학생 계정 기준 매칭 결과 (학생이 아니면 null) */
  matchFor: (job: JobPost) => MatchResult | null
}

const AppContext = createContext<AppState | null>(null)

export function AppProvider({ children }: { children: ReactNode }) {
  const initial = useMemo(() => loadDatabase(), [])
  const [db, setDb] = useState<Database>(initial.db)
  const dbRef = useRef(db)
  const [userId, setUserId] = useState<string | null>(() => loadSessionUserId())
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

  useEffect(() => {
    if (initial.recovered) notify('저장된 데이터를 읽을 수 없어 시연용 기본 데이터로 초기화했습니다.', 'info')
  }, [initial.recovered, notify])

  // 다른 탭에서 데이터가 바뀌면 동기화
  useEffect(() => {
    const onStorage = (e: StorageEvent) => {
      if (e.key === STORAGE_KEYS.DB_KEY) {
        const next = loadDatabase().db
        dbRef.current = next
        setDb(next)
      }
      if (e.key === STORAGE_KEYS.SESSION_KEY) setUserId(loadSessionUserId())
    }
    window.addEventListener('storage', onStorage)
    return () => window.removeEventListener('storage', onStorage)
  }, [])

  const commit = useCallback(
    (next: Database) => {
      dbRef.current = next
      setDb(next)
      if (!saveDatabase(next)) notify('브라우저 저장 공간에 저장하지 못했습니다. 새로고침 시 변경 사항이 사라질 수 있습니다.', 'error')
    },
    [notify],
  )

  const mutate = useCallback(
    <T,>(fn: (db: Database) => { db: Database; result: T }, successMessage?: string): T | null => {
      try {
        const { db: next, result } = fn(dbRef.current)
        commit(next)
        if (successMessage) notify(successMessage, 'success')
        return result
      } catch (err) {
        if (err instanceof DomainError) notify(err.message, 'error')
        else {
          console.error(err)
          notify('처리 중 오류가 발생했습니다. 다시 시도해 주세요.', 'error')
        }
        return null
      }
    },
    [commit, notify],
  )

  const switchUser = useCallback((id: string | null) => {
    saveSessionUserId(id)
    setUserId(id)
  }, [])

  const resetDemo = useCallback(() => {
    const next = resetDatabase()
    dbRef.current = next
    setDb(next)
    switchUser(null)
    notify('시연 데이터를 초기 상태로 되돌렸습니다.', 'info')
  }, [notify, switchUser])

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
    db,
    currentUser,
    studentProfile,
    companyProfile,
    switchUser,
    mutate,
    resetDemo,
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
