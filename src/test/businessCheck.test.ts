import { describe, expect, it } from 'vitest'
import { businessCheckMessage, toBusinessCheckResult } from '../lib/businessCheck'

describe('사업자등록번호 국세청 조회 결과', () => {
  it('서버 결과 코드를 그대로 받고, 모르는 값은 error', () => {
    for (const r of ['active', 'suspended', 'closed', 'not_found', 'invalid_format', 'error'] as const) expect(toBusinessCheckResult(r)).toBe(r)
    expect(toBusinessCheckResult(null)).toBe('error')
    expect(toBusinessCheckResult('계속사업자')).toBe('error')
    expect(toBusinessCheckResult(undefined)).toBe('error')
  })

  it('결과별 안내 문구', () => {
    expect(businessCheckMessage('active')).toContain('계속사업자')
    expect(businessCheckMessage('suspended')).toContain('휴업')
    expect(businessCheckMessage('closed')).toContain('폐업')
    expect(businessCheckMessage('not_found')).toContain('등록되지 않은')
    expect(businessCheckMessage('error')).toContain('잠시 후')
  })
})
