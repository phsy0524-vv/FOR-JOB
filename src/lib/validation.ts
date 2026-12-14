/** 회원가입·인증 관련 공통 입력 규칙 (화면과 테스트에서 함께 사용) */

export const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/

export function isValidEmail(email: string): boolean {
  return EMAIL_RE.test(email.trim())
}

export const PASSWORD_MIN_LENGTH = 8

/** 비밀번호 규칙: 8자 이상, 영문과 숫자를 각각 1자 이상 포함. 통과하면 null */
export function passwordError(password: string): string | null {
  if (password.length < PASSWORD_MIN_LENGTH) return `비밀번호는 ${PASSWORD_MIN_LENGTH}자 이상이어야 합니다.`
  if (password.length > 72) return '비밀번호는 72자 이하로 입력해 주세요.'
  if (!/[A-Za-z]/.test(password) || !/\d/.test(password)) return '비밀번호에 영문과 숫자를 모두 포함해 주세요.'
  return null
}

/** 사업자등록번호에서 숫자만 추출 */
export const onlyDigits = (s: string) => s.replace(/\D/g, '')

/** 123-45-67890 형식으로 표시 */
export function formatBusinessNumber(value: string): string {
  const d = onlyDigits(value).slice(0, 10)
  if (d.length <= 3) return d
  if (d.length <= 5) return `${d.slice(0, 3)}-${d.slice(3)}`
  return `${d.slice(0, 3)}-${d.slice(3, 5)}-${d.slice(5)}`
}

/**
 * 사업자등록번호 형식·검증번호(체크섬) 확인.
 * 실제 등록·휴폐업 여부는 확인하지 않습니다(국세청 진위확인 API 연동은 다음 단계).
 */
export function isValidBusinessNumber(value: string): boolean {
  const d = onlyDigits(value)
  if (d.length !== 10) return false
  const n = d.split('').map(Number)
  const weights = [1, 3, 7, 1, 3, 7, 1, 3, 5]
  let sum = weights.reduce((acc, w, i) => acc + n[i] * w, 0)
  sum += Math.floor((n[8] * 5) / 10)
  return (10 - (sum % 10)) % 10 === n[9]
}
