/**
 * 앱의 가상 샘플 데이터(src/data)를 Supabase용 seed.sql로 변환합니다.
 * 실행: npm run seed:sql  →  supabase/seed.sql
 * 날짜는 실행 시점 기준 상대값(current_date + N, now() - interval)으로 기록해
 * 언제 DB에 넣어도 공고 마감일이 유효합니다.
 */
import { writeFileSync } from 'node:fs'
import { createSeedDatabase } from '../src/services/storage'
import { camelToSnake } from '../src/services/sync'
import { diffDays, toDateString } from '../src/lib/date'

const now = new Date()
const today = toDateString(now)
const db = createSeedDatabase(now)

const DATE_KEYS = new Set(['startDate', 'endDate', 'deadline', 'availableFrom', 'availableUntil'])
const TS_KEYS = new Set(['createdAt', 'updatedAt'])

const quote = (s: string) => `'${s.replaceAll("'", "''")}'`

function literal(key: string, v: unknown): string {
  if (v === null || v === undefined) return 'null'
  if (DATE_KEYS.has(key) && typeof v === 'string') {
    const n = diffDays(today, v)
    return n === 0 ? 'current_date' : `current_date ${n > 0 ? '+' : '-'} ${Math.abs(n)}`
  }
  if (TS_KEYS.has(key) && typeof v === 'string') {
    const minutes = Math.round((now.getTime() - new Date(v).getTime()) / 60000)
    return minutes <= 0 ? 'now()' : `now() - interval '${minutes} minutes'`
  }
  if (Array.isArray(v)) return v.length ? `array[${v.map((x) => quote(String(x))).join(', ')}]::text[]` : `'{}'::text[]`
  if (typeof v === 'boolean' || typeof v === 'number') return String(v)
  return quote(String(v))
}

function insert(table: string, rows: object[]): string {
  if (rows.length === 0) return ''
  const keys = Object.keys(rows[0])
  const cols = keys.map((k) => `"${camelToSnake(k)}"`).join(', ')
  const values = rows.map((r) => `  (${keys.map((k) => literal(k, (r as Record<string, unknown>)[k])).join(', ')})`).join(',\n')
  return `insert into public.${table} (${cols}) values\n${values};\n`
}

const sql = [
  '-- 자동 생성 파일입니다. 직접 수정하지 말고 `npm run seed:sql`로 다시 만드세요.',
  '-- FOR:JOB 시연용 가상 데이터 (실제 기업·인물·공고 아님). 0001_init.sql 실행 후 실행합니다.',
  '-- 다시 넣으려면 먼저: truncate public.industries, public.users cascade;  (실제 회원도 삭제되니 주의)',
  'begin;',
  insert('industries', db.industries),
  insert('job_categories', db.jobCategories),
  insert('majors', db.majors),
  insert('skills', db.skills),
  insert('certifications', db.certifications),
  insert('regions', db.regions),
  insert('users', db.users),
  insert('student_profiles', db.studentProfiles),
  insert('company_profiles', db.companyProfiles),
  insert('job_posts', db.jobPosts),
  insert('applications', db.applications),
  insert('bookmarks', db.bookmarks),
  'commit;',
  '',
].join('\n')

writeFileSync(new URL('../supabase/seed.sql', import.meta.url), sql)
console.log(`supabase/seed.sql 생성: 공고 ${db.jobPosts.length}, 기업 ${db.companyProfiles.length}, 학생 ${db.studentProfiles.length}, 지원 ${db.applications.length}`)
