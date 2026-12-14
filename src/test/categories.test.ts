import { describe, expect, it } from 'vitest'
import { jobCategories } from '../data/masterData'
import { remapCategoryIds, withCurrentMasterData } from '../lib/categories'
import { createSeedDatabase } from '../services/storage'

describe('직무 카테고리 개편', () => {
  it('10개 직무, 지정한 순서', () => {
    expect(jobCategories.map((c) => c.name)).toEqual([
      '산림 현장조사', '산림 자원조사', '산림 연구보조', '산림 GIS‧공간정보', '드론‧항공영상',
      '임도 측량‧조사', '산림 생태‧식생조사', '산림데이터 분석', '행정‧사무보조', '산림교육‧체험',
    ])
  })
  it('없어진 직무는 합쳐진 직무로, 중복 제거', () => {
    expect(remapCategoryIds(['management-plan', 'resource-survey', 'restoration', 'lidar'])).toEqual(['resource-survey', 'field-survey', 'gis'])
  })
  it('샘플 데이터는 현재 직무만 가리킨다', () => {
    const db = createSeedDatabase()
    const ids = new Set(jobCategories.map((c) => c.id))
    expect(db.jobPosts.every((j) => ids.has(j.categoryId))).toBe(true)
    expect(db.studentProfiles.every((p) => p.interestCategoryIds.every((c) => ids.has(c)))).toBe(true)
    expect(db.companyProfiles.every((p) => p.businessCategoryIds.every((c) => ids.has(c)))).toBe(true)
  })
  it('예전에 저장된 데모 데이터도 새 직무로 옮긴다', () => {
    const db = createSeedDatabase()
    const old = {
      ...db,
      jobCategories: [{ id: 'lidar', industryId: 'forest', name: 'LiDAR 데이터', description: '', icon: 'ScanLine', order: 6 }],
      jobPosts: db.jobPosts.map((j, i) => (i === 0 ? { ...j, categoryId: 'lidar' } : j)),
      studentProfiles: db.studentProfiles.map((p, i) => (i === 0 ? { ...p, interestCategoryIds: ['restoration', 'field-survey'] } : p)),
    }
    const next = withCurrentMasterData(old)
    expect(next.jobCategories).toHaveLength(10)
    expect(next.jobPosts[0].categoryId).toBe('gis')
    expect(next.studentProfiles[0].interestCategoryIds).toEqual(['field-survey'])
  })
})
