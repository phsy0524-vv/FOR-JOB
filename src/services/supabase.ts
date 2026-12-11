import { createClient, type SupabaseClient } from '@supabase/supabase-js'
import type { Database } from '../types'
import { SCHEMA_VERSION } from './storage'
import { MASTER_TABLES, SYNCED_TABLES, computeChanges, fromRow } from './sync'

/**
 * Supabase 연결. VITE_SUPABASE_URL / VITE_SUPABASE_ANON_KEY가 있으면 Supabase 모드,
 * 없으면 LocalStorage 데모 모드로 동작합니다.
 * anon(publishable) 키는 브라우저에 노출되어도 되는 공개 키이며, 권한은 DB의 RLS가 보장합니다.
 */
const url = import.meta.env.VITE_SUPABASE_URL as string | undefined
const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined

export const supabase: SupabaseClient | null = url && anonKey ? createClient(url, anonKey) : null
export const isSupabaseMode = supabase !== null

function client(): SupabaseClient {
  if (!supabase) throw new Error('Supabase가 설정되지 않았습니다.')
  return supabase
}

async function selectAll(table: string): Promise<Record<string, unknown>[]> {
  // 시연 규모에서는 1000행 이내. 데이터가 커지면 페이지네이션/검색 API로 바꿔야 합니다.
  const { data, error } = await client().from(table).select('*').limit(1000)
  if (error) throw new Error(`${table} 조회 실패: ${error.message}`)
  return data ?? []
}

/** 현재 로그인 사용자 권한(RLS)으로 볼 수 있는 데이터만 불러옵니다. */
export async function loadRemoteDatabase(): Promise<Database> {
  const tables = [...MASTER_TABLES.map((t) => t.table), ...SYNCED_TABLES.map((t) => t.table)]
  const [rows, stats] = await Promise.all([
    Promise.all(tables.map(selectAll)),
    client().rpc('get_public_stats'),
  ])
  const db: Record<string, unknown> = { schemaVersion: SCHEMA_VERSION }
  ;[...MASTER_TABLES.map((t) => t.field), ...SYNCED_TABLES.map((t) => t.field)].forEach((field, i) => {
    db[field] = rows[i].map((r) => fromRow(r))
  })
  db.publicStats = { students: (stats.data as { students?: number } | null)?.students ?? 0 }
  return db as unknown as Database
}

/** 이전/다음 스냅샷의 차이를 서버에 반영합니다. 부모 테이블부터 순서대로 처리합니다. */
export async function persistRemoteChanges(prev: Database, next: Database): Promise<void> {
  const changes = computeChanges(prev, next)
  for (const c of changes) {
    if (c.inserts.length) {
      const { error } = await client().from(c.table).insert(c.inserts)
      if (error) throw new Error(error.message)
    }
    for (const u of c.updates) {
      const { error } = await client().from(c.table).update(u.patch).eq(c.keyColumn, u.key)
      if (error) throw new Error(error.message)
    }
    if (c.deletes.length) {
      const { error } = await client().from(c.table).delete().in(c.keyColumn, c.deletes)
      if (error) throw new Error(error.message)
    }
  }
}

/** Supabase 오류 메시지를 사용자용 한국어로 바꿉니다. */
export function friendlyAuthError(message: string): string {
  if (/Invalid login credentials/i.test(message)) return '이메일 또는 비밀번호가 올바르지 않습니다.'
  if (/already registered|already exists/i.test(message)) return '이미 가입된 이메일입니다. 로그인해 주세요.'
  if (/Password should be at least/i.test(message)) return '비밀번호는 6자 이상이어야 합니다.'
  if (/Email not confirmed/i.test(message)) return '이메일 인증이 필요합니다. 받은 메일의 링크를 눌러 주세요.'
  if (/valid email|invalid format/i.test(message)) return '올바른 이메일 형식이 아닙니다.'
  if (/rate limit/i.test(message)) return '요청이 너무 많습니다. 잠시 후 다시 시도해 주세요.'
  return message
}
