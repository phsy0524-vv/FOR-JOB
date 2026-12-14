import { describe, expect, it } from 'vitest'
import { createSeedDatabase } from '../services/storage'
import { DomainError, deleteAccount } from '../services/operations'

describe('회원 탈퇴(데모 모드)', () => {
  it('학생: 계정·프로필·지원·찜만 지우고 다른 데이터는 그대로', () => {
    const db = createSeedDatabase()
    const student = db.studentProfiles.find((p) => db.applications.some((a) => a.studentId === p.userId))!
    const id = student.userId
    const next = deleteAccount(db, id)
    expect(next.users.some((u) => u.id === id)).toBe(false)
    expect(next.studentProfiles.some((p) => p.userId === id)).toBe(false)
    expect(next.applications.some((a) => a.studentId === id)).toBe(false)
    expect(next.bookmarks.some((b) => b.studentId === id)).toBe(false)
    expect(next.jobPosts).toEqual(db.jobPosts)
    expect(next.applications.length).toBe(db.applications.filter((a) => a.studentId !== id).length)
  })

  it('기업: 공고와 그 공고의 지원·찜까지 삭제', () => {
    const db = createSeedDatabase()
    const companyId = db.jobPosts.find((j) => db.applications.some((a) => a.jobId === j.id))!.companyId
    const jobIds = new Set(db.jobPosts.filter((j) => j.companyId === companyId).map((j) => j.id))
    const next = deleteAccount(db, companyId)
    expect(next.users.some((u) => u.id === companyId)).toBe(false)
    expect(next.companyProfiles.some((p) => p.userId === companyId)).toBe(false)
    expect(next.jobPosts.some((j) => jobIds.has(j.id))).toBe(false)
    expect(next.applications.some((a) => jobIds.has(a.jobId))).toBe(false)
    expect(next.bookmarks.some((b) => jobIds.has(b.jobId))).toBe(false)
    expect(next.jobPosts.length).toBe(db.jobPosts.length - jobIds.size)
  })

  it('없는 계정이면 오류', () => {
    expect(() => deleteAccount(createSeedDatabase(), 'nope')).toThrow(DomainError)
  })
})
