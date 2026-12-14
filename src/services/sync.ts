import type { Database } from '../types'

/**
 * 앱 데이터(camelCase) ↔ Supabase 행(snake_case) 변환과 변경분 계산.
 * operations.ts의 순수 함수가 만든 "다음 DB"와 "이전 DB"를 비교해
 * 추가/수정/삭제된 행만 서버로 보냅니다. 수정은 바뀐 컬럼만 보내므로
 * 컬럼 단위 권한(예: 기업은 지원 상태만 변경)과 충돌하지 않습니다.
 */

export type SyncedField =
  | 'users'
  | 'studentProfiles'
  | 'companyProfiles'
  | 'companyVerifications'
  | 'jobPosts'
  | 'applications'
  | 'bookmarks'

export const SYNCED_TABLES: { field: SyncedField; table: string; key: string }[] = [
  { field: 'users', table: 'users', key: 'id' },
  { field: 'studentProfiles', table: 'student_profiles', key: 'userId' },
  { field: 'companyProfiles', table: 'company_profiles', key: 'userId' },
  // 조회 전용(앱에서 수정하지 않음). 0002 마이그레이션 이후 존재
  { field: 'companyVerifications', table: 'company_verifications', key: 'userId' },
  { field: 'jobPosts', table: 'job_posts', key: 'id' },
  { field: 'applications', table: 'applications', key: 'id' },
  { field: 'bookmarks', table: 'bookmarks', key: 'id' },
]

export const MASTER_TABLES: { field: keyof Database; table: string }[] = [
  { field: 'industries', table: 'industries' },
  { field: 'jobCategories', table: 'job_categories' },
  { field: 'majors', table: 'majors' },
  { field: 'skills', table: 'skills' },
  { field: 'certifications', table: 'certifications' },
  { field: 'regions', table: 'regions' },
]

const TIMESTAMP_KEYS = new Set(['createdAt', 'updatedAt'])

export const camelToSnake = (s: string) => s.replace(/[A-Z]/g, (c) => `_${c.toLowerCase()}`)
export const snakeToCamel = (s: string) => s.replace(/_([a-z])/g, (_, c: string) => c.toUpperCase())

type Row = Record<string, unknown>

export function toRow(obj: object): Row {
  return Object.fromEntries(Object.entries(obj).map(([k, v]) => [camelToSnake(k), v]))
}

/** DB 행 → 앱 객체. 타임스탬프는 정렬 일관성을 위해 ISO(Z) 형식으로 통일합니다. */
export function fromRow<T>(row: Row): T {
  return Object.fromEntries(
    Object.entries(row).map(([k, v]) => {
      const key = snakeToCamel(k)
      if (TIMESTAMP_KEYS.has(key) && typeof v === 'string') return [key, new Date(v).toISOString()]
      return [key, v]
    }),
  ) as T
}

const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b)

export interface TableChanges {
  table: string
  keyColumn: string
  inserts: Row[]
  updates: { key: string; patch: Row }[]
  deletes: string[]
}

export function computeChanges(prev: Database, next: Database): TableChanges[] {
  const result: TableChanges[] = []
  for (const { field, table, key } of SYNCED_TABLES) {
    const before = (prev[field] ?? []) as unknown as Row[]
    const after = (next[field] ?? []) as unknown as Row[]
    if (prev[field] === next[field]) continue
    const beforeMap = new Map(before.map((r) => [String(r[key]), r]))
    const afterMap = new Map(after.map((r) => [String(r[key]), r]))
    const change: TableChanges = { table, keyColumn: camelToSnake(key), inserts: [], updates: [], deletes: [] }
    for (const [id, row] of afterMap) {
      const old = beforeMap.get(id)
      if (!old) {
        change.inserts.push(toRow(row))
        continue
      }
      if (old === row) continue
      const patch: Row = {}
      for (const [k, v] of Object.entries(row)) {
        if (k !== key && !same(old[k], v)) patch[camelToSnake(k)] = v
      }
      if (Object.keys(patch).length > 0) change.updates.push({ key: id, patch })
    }
    for (const id of beforeMap.keys()) if (!afterMap.has(id)) change.deletes.push(id)
    if (change.inserts.length || change.updates.length || change.deletes.length) result.push(change)
  }
  return result
}
