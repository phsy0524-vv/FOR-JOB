import type { Database } from '../types'
import { certifications, industries, jobCategories, majors, regions, skills } from '../data/masterData'
import { buildSampleData } from '../data/sampleData'
import { computeMatch } from '../lib/matching'
import { withCurrentMasterData } from '../lib/categories'

/**
 * 영속 계층 (LocalStorage).
 * 백엔드(Supabase 등) 연동 시 이 파일의 load/save를 API 호출로 교체하면 됩니다.
 */

export const SCHEMA_VERSION = 1
const DB_KEY = 'forjob:db'
const SESSION_KEY = 'forjob:session'

export function createSeedDatabase(now: Date = new Date()): Database {
  const sample = buildSampleData(now)
  const lookup = { majors, skills, certifications, regions }
  const applications = sample.applications.map((a) => {
    const student = sample.studentProfiles.find((s) => s.userId === a.studentId)
    const job = sample.jobPosts.find((j) => j.id === a.jobId)
    return { ...a, matchScoreAtApply: student && job ? computeMatch(student, job, lookup).score : null }
  })
  return {
    schemaVersion: SCHEMA_VERSION,
    industries,
    jobCategories,
    majors,
    skills,
    certifications,
    regions,
    users: sample.users,
    studentProfiles: sample.studentProfiles,
    companyProfiles: sample.companyProfiles,
    jobPosts: sample.jobPosts,
    applications,
    bookmarks: sample.bookmarks,
  }
}

function isDatabase(value: unknown): value is Database {
  if (!value || typeof value !== 'object') return false
  const v = value as Record<string, unknown>
  return (
    v.schemaVersion === SCHEMA_VERSION &&
    ['users', 'studentProfiles', 'companyProfiles', 'jobPosts', 'applications', 'bookmarks', 'jobCategories'].every((k) =>
      Array.isArray(v[k]),
    )
  )
}

export interface LoadResult {
  db: Database
  /** 저장된 데이터가 손상되어 초기화했는지 여부 */
  recovered: boolean
}

export function loadDatabase(): LoadResult {
  try {
    const raw = localStorage.getItem(DB_KEY)
    if (raw) {
      const parsed: unknown = JSON.parse(raw)
      if (isDatabase(parsed)) return { db: withCurrentMasterData(parsed), recovered: false }
    }
    const db = createSeedDatabase()
    saveDatabase(db)
    return { db, recovered: raw !== null }
  } catch {
    const db = createSeedDatabase()
    saveDatabase(db)
    return { db, recovered: true }
  }
}

export function saveDatabase(db: Database): boolean {
  try {
    localStorage.setItem(DB_KEY, JSON.stringify(db))
    return true
  } catch {
    // 저장 공간 초과 또는 사생활 보호 모드
    return false
  }
}

export function resetDatabase(): Database {
  const db = createSeedDatabase()
  saveDatabase(db)
  return db
}

export function loadSessionUserId(): string | null {
  try {
    return localStorage.getItem(SESSION_KEY)
  } catch {
    return null
  }
}

export function saveSessionUserId(userId: string | null) {
  try {
    if (userId) localStorage.setItem(SESSION_KEY, userId)
    else localStorage.removeItem(SESSION_KEY)
  } catch {
    /* noop */
  }
}

export const STORAGE_KEYS = { DB_KEY, SESSION_KEY }
