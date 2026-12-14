import { customName, isCustomId } from './customEntry'
import type { ApplicationStatus, Database } from '../types'

type Named = { id: string; name: string }

/** id → 이름. 기업이 직접 입력한 항목(custom:이름)은 이름을 그대로 돌려줍니다. */
export const nameById = <T extends Named>(list: T[], id: string | null | undefined): string =>
  (id && (isCustomId(id) ? customName(id) : list.find((x) => x.id === id)?.name)) || ''

export const namesByIds = <T extends Named>(list: T[], ids: string[]): string[] =>
  ids.map((id) => nameById(list, id)).filter(Boolean)

export const regionShort = (db: Database, id: string) => db.regions.find((r) => r.id === id)?.shortName ?? ''

export const companyOf = (db: Database, companyId: string) => db.companyProfiles.find((c) => c.userId === companyId)

export const toOptions = <T extends Named & { group?: string }>(list: T[]) =>
  list.map((x) => ({ id: x.id, label: x.name, group: x.group }))

export const APPLICATION_STATUS: Record<
  ApplicationStatus,
  { label: string; tone: 'blue' | 'amber' | 'brand' | 'slate' }
> = {
  applied: { label: '지원 완료', tone: 'blue' },
  reviewing: { label: '검토 중', tone: 'amber' },
  accepted: { label: '선발 완료', tone: 'brand' },
  rejected: { label: '미선발', tone: 'slate' },
}

export const GRADE_OPTIONS = [
  { value: 1, label: '1학년' },
  { value: 2, label: '2학년' },
  { value: 3, label: '3학년' },
  { value: 4, label: '4학년' },
  { value: 5, label: '졸업예정·초과학기' },
]

export const gradeLabel = (g: number) => GRADE_OPTIONS.find((o) => o.value === g)?.label ?? ''
