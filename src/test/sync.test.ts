import { describe, expect, it } from 'vitest'
import { camelToSnake, computeChanges, fromRow, snakeToCamel, toRow } from '../services/sync'
import { createSeedDatabase } from '../services/storage'
import { applyToJob, toggleBookmark, updateApplicationStatus, cancelApplication } from '../services/operations'

describe('행 변환', () => {
  it('camelCase ↔ snake_case', () => {
    expect(camelToSnake('matchScoreAtApply')).toBe('match_score_at_apply')
    expect(snakeToCamel('preferred_certification_ids')).toBe('preferredCertificationIds')
    expect(toRow({ userId: 'a', shortName: 'b' })).toEqual({ user_id: 'a', short_name: 'b' })
  })
  it('타임스탬프는 ISO(Z) 형식으로 통일한다', () => {
    const r = fromRow<{ createdAt: string; startDate: string }>({ created_at: '2026-12-11T05:00:00+00:00', start_date: '2026-12-20' })
    expect(r.createdAt).toBe('2026-12-11T05:00:00.000Z')
    expect(r.startDate).toBe('2026-12-20')
  })
})

describe('computeChanges', () => {
  it('변경이 없으면 빈 목록', () => {
    const db = createSeedDatabase()
    expect(computeChanges(db, db)).toEqual([])
  })

  it('지원은 applications insert 하나로 반영된다', () => {
    const db = createSeedDatabase()
    const next = applyToJob(db, 's2', 'j1', '안녕하세요').db
    const changes = computeChanges(db, next)
    expect(changes).toHaveLength(1)
    expect(changes[0].table).toBe('applications')
    expect(changes[0].inserts[0]).toMatchObject({ job_id: 'j1', student_id: 's2', status: 'applied' })
  })

  it('선발은 바뀐 컬럼(status, updated_at)만 update한다', () => {
    const db = createSeedDatabase()
    const app = db.applications.find((a) => a.jobId === 'j1' && a.status === 'applied')!
    const next = updateApplicationStatus(db, 'c1', app.id, 'accepted')
    const [c] = computeChanges(db, next)
    expect(c.updates).toHaveLength(1)
    expect(Object.keys(c.updates[0].patch).sort()).toEqual(['status', 'updated_at'])
    expect(c.keyColumn).toBe('id')
  })

  it('관심 공고 해제·지원 취소는 delete로 반영된다', () => {
    const db = createSeedDatabase()
    const bm = toggleBookmark(db, 's1', 'j3').db // 기존 북마크 해제
    expect(computeChanges(db, bm)[0]).toMatchObject({ table: 'bookmarks', deletes: ['b1'] })
    const app = db.applications.find((a) => a.studentId === 's2' && a.status === 'applied')!
    const cancelled = cancelApplication(db, 's2', app.id)
    expect(computeChanges(db, cancelled)[0].deletes).toEqual([app.id])
  })
})
