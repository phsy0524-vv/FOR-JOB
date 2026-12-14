import type { Database } from '../types'
import { RETIRED_CATEGORY_MAP, certifications, industries, jobCategories, majors, regions, skills } from '../data/masterData'

/** 없어진 직무 id를 합쳐진 직무로 바꾸고, 중복은 처음 순서를 유지하며 제거합니다 */
export function remapCategoryIds(ids: string[]): string[] {
  return [...new Set(ids.map((id) => RETIRED_CATEGORY_MAP[id] ?? id))]
}

/**
 * 브라우저에 저장된 데모 데이터를 현재 기준 정보로 맞춥니다.
 * 직무·전공·기술 같은 기준 정보는 코드가 원본이므로 항상 최신으로 교체하고,
 * 공고·프로필이 가리키는 없어진 직무는 합쳐진 직무로 옮깁니다. (Supabase는 0004 마이그레이션이 같은 일을 합니다)
 */
export function withCurrentMasterData(db: Database): Database {
  return {
    ...db,
    industries,
    jobCategories,
    majors,
    skills,
    certifications,
    regions,
    jobPosts: db.jobPosts.map((j) => (RETIRED_CATEGORY_MAP[j.categoryId] ? { ...j, categoryId: RETIRED_CATEGORY_MAP[j.categoryId] } : j)),
    studentProfiles: db.studentProfiles.map((p) => ({ ...p, interestCategoryIds: remapCategoryIds(p.interestCategoryIds) })),
    companyProfiles: db.companyProfiles.map((p) => ({ ...p, businessCategoryIds: remapCategoryIds(p.businessCategoryIds) })),
  }
}
