/**
 * 목록에 없는 항목(관련 전공·기술·자격증)을 기업이 직접 입력한 값.
 * 별도 컬럼 없이 기존 id 배열에 `custom:이름` 형태로 함께 저장합니다. (마스터 id에는 ':'가 없음)
 */
export const CUSTOM_PREFIX = 'custom:'
export const CUSTOM_ENTRY_MAX = 30

export const isCustomId = (id: string) => id.startsWith(CUSTOM_PREFIX)

/** 앞뒤 공백 제거, 연속 공백은 하나로 */
export const cleanCustomName = (text: string) => text.trim().replace(/\s+/g, ' ')

export const toCustomId = (text: string) => `${CUSTOM_PREFIX}${cleanCustomName(text)}`

export const customName = (id: string) => (isCustomId(id) ? id.slice(CUSTOM_PREFIX.length) : id)

/** 이름 비교용: 대소문자·공백·구분 기호 무시 */
export const normalizeName = (text: string) => text.toLowerCase().replace(/[\s·‧.\-_/()]/g, '')

/**
 * 직접 입력한 글자를 id로 바꿉니다. 목록에 같은 이름이 있으면 그 항목의 id를 씁니다.
 * 빈 값이면 null.
 */
export function resolveEntry(options: { id: string; label: string }[], text: string): string | null {
  const name = cleanCustomName(text)
  if (!name) return null
  const key = normalizeName(name)
  return options.find((o) => normalizeName(o.label) === key)?.id ?? toCustomId(name)
}

/** 이미 같은 값(이름 기준)이 들어 있는지 */
export function hasEntry(values: string[], id: string, labelOf: (id: string) => string): boolean {
  const key = normalizeName(labelOf(id))
  return values.some((v) => v === id || normalizeName(labelOf(v)) === key)
}

/** 학생이 직접 적은 기타 자격증(쉼표·줄바꿈 구분)을 목록으로 */
export function splitOtherCertifications(text: string | undefined): string[] {
  return (text ?? '')
    .split(/[,，\n]/)
    .map((s) => s.trim())
    .filter(Boolean)
}
