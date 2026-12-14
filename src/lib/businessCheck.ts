/**
 * 사업자등록번호 국세청 상태조회 결과 (supabase/migrations/0006_nts_business_check.sql의 check_business_number와 같은 코드)
 * - active: 계속사업자 → 가입 가능
 * - 그 외: 가입 불가
 */
export type BusinessCheckResult = 'active' | 'suspended' | 'closed' | 'not_found' | 'invalid_format' | 'error'

const RESULTS: readonly BusinessCheckResult[] = ['active', 'suspended', 'closed', 'not_found', 'invalid_format', 'error']

/** 서버 응답을 결과 코드로 정리합니다. 알 수 없는 값은 'error' */
export function toBusinessCheckResult(value: unknown): BusinessCheckResult {
  return RESULTS.includes(value as BusinessCheckResult) ? (value as BusinessCheckResult) : 'error'
}

export function businessCheckMessage(result: BusinessCheckResult): string {
  switch (result) {
    case 'active':
      return '국세청에 등록된 계속사업자로 확인되었습니다.'
    case 'suspended':
      return '휴업 중인 사업자로 조회되어 가입할 수 없습니다.'
    case 'closed':
      return '폐업한 사업자로 조회되어 가입할 수 없습니다.'
    case 'not_found':
      return '국세청에 등록되지 않은 사업자등록번호입니다. 번호를 다시 확인해 주세요.'
    case 'invalid_format':
      return '올바른 사업자등록번호 10자리를 입력해 주세요.'
    case 'error':
      return '국세청 조회가 원활하지 않습니다. 잠시 후 다시 시도해 주세요.'
  }
}

/** 가입 트리거가 거부했을 때(Supabase는 "Database error saving new user"로만 알려줌) 기업 가입 화면에 보여줄 문구 */
export const BUSINESS_SIGNUP_REJECTED =
  '사업자등록번호 확인을 통과하지 못해 가입되지 않았습니다. 번호를 확인한 뒤 잠시 후 다시 시도해 주세요.'
