import { describe, expect, it } from 'vitest'
import { formatBusinessNumber, isValidBusinessNumber, isValidEmail, passwordError } from '../lib/validation'

/** 검증번호를 계산해 유효한 사업자등록번호를 만든다 (테스트용) */
function withCheckDigit(nine: string): string {
  const n = nine.split('').map(Number)
  const w = [1, 3, 7, 1, 3, 7, 1, 3, 5]
  const sum = w.reduce((a, x, i) => a + n[i] * x, 0) + Math.floor((n[8] * 5) / 10)
  return nine + ((10 - (sum % 10)) % 10)
}

describe('사업자등록번호', () => {
  it('검증번호가 맞으면 통과한다 (하이픈 포함 여부 무관)', () => {
    const valid = withCheckDigit('123456789')
    expect(isValidBusinessNumber(valid)).toBe(true)
    expect(isValidBusinessNumber(formatBusinessNumber(valid))).toBe(true)
  })
  it('검증번호가 틀리거나 자릿수가 다르면 거부한다', () => {
    const valid = withCheckDigit('220811234')
    const wrong = valid.slice(0, 9) + ((Number(valid[9]) + 1) % 10)
    expect(isValidBusinessNumber(wrong)).toBe(false)
    expect(isValidBusinessNumber('12345')).toBe(false)
    expect(isValidBusinessNumber('')).toBe(false)
  })
  it('입력 중 자동으로 000-00-00000 형식이 된다', () => {
    expect(formatBusinessNumber('1234567890')).toBe('123-45-67890')
    expect(formatBusinessNumber('12345')).toBe('123-45')
    expect(formatBusinessNumber('123-45-678901234')).toBe('123-45-67890')
  })
})

describe('이메일·비밀번호', () => {
  it('이메일 형식', () => {
    expect(isValidEmail('user@example.com')).toBe(true)
    expect(isValidEmail(' user@school.ac.kr ')).toBe(true)
    expect(isValidEmail('user@example')).toBe(false)
    expect(isValidEmail('user example.com')).toBe(false)
  })
  it('비밀번호: 8자 이상 + 영문·숫자 포함', () => {
    expect(passwordError('abc12345')).toBeNull()
    expect(passwordError('abc123')).toMatch('8자 이상')
    expect(passwordError('abcdefgh')).toMatch('영문과 숫자')
    expect(passwordError('12345678')).toMatch('영문과 숫자')
  })
})
