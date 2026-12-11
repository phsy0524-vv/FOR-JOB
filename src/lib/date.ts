import type { DateString, Weekday } from '../types'

const pad = (n: number) => String(n).padStart(2, '0')

/** 로컬 시간 기준 YYYY-MM-DD */
export function toDateString(d: Date): DateString {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
}

export function parseDate(s: DateString): Date {
  const [y, m, d] = s.split('-').map(Number)
  return new Date(y, m - 1, d)
}

export function addDays(base: Date, days: number): DateString {
  const d = new Date(base.getFullYear(), base.getMonth(), base.getDate() + days)
  return toDateString(d)
}

export function today(): DateString {
  return toDateString(new Date())
}

/** a에서 b까지 일수 (b - a) */
export function diffDays(a: DateString, b: DateString): number {
  return Math.round((parseDate(b).getTime() - parseDate(a).getTime()) / 86_400_000)
}

/** 마감일까지 남은 일수. 오늘 마감이면 0, 지났으면 음수 */
export function daysUntil(date: DateString, from: DateString = today()): number {
  return diffDays(from, date)
}

export function formatDate(s: DateString): string {
  const d = parseDate(s)
  return `${d.getFullYear()}.${pad(d.getMonth() + 1)}.${pad(d.getDate())}`
}

export function formatShortDate(s: DateString): string {
  const d = parseDate(s)
  return `${d.getMonth() + 1}.${d.getDate()}`
}

export function formatDateTime(iso: string): string {
  const d = new Date(iso)
  return `${toDateString(d).replaceAll('-', '.')} ${pad(d.getHours())}:${pad(d.getMinutes())}`
}

export const WEEKDAYS: { id: Weekday; label: string; jsDay: number }[] = [
  { id: 'mon', label: '월', jsDay: 1 },
  { id: 'tue', label: '화', jsDay: 2 },
  { id: 'wed', label: '수', jsDay: 3 },
  { id: 'thu', label: '목', jsDay: 4 },
  { id: 'fri', label: '금', jsDay: 5 },
  { id: 'sat', label: '토', jsDay: 6 },
  { id: 'sun', label: '일', jsDay: 0 },
]

export function formatWeekdays(days: Weekday[]): string {
  if (days.length === 7) return '매일'
  const ordered = WEEKDAYS.filter((w) => days.includes(w.id))
  const ids = ordered.map((w) => w.id).join(',')
  if (ids === 'mon,tue,wed,thu,fri') return '월~금'
  if (ids === 'mon,tue,wed,thu,fri,sat') return '월~토'
  if (ids === 'sat,sun') return '주말(토·일)'
  return ordered.map((w) => w.label).join('·')
}

/** 기간 내 실제 근무일 수(요일 기준) */
export function countWorkDays(start: DateString, end: DateString, days: Weekday[]): number {
  const total = diffDays(start, end)
  if (total < 0 || days.length === 0) return 0
  const jsDays = new Set(WEEKDAYS.filter((w) => days.includes(w.id)).map((w) => w.jsDay))
  const s = parseDate(start)
  let count = 0
  for (let i = 0; i <= total; i++) {
    const d = new Date(s.getFullYear(), s.getMonth(), s.getDate() + i)
    if (jsDays.has(d.getDay())) count++
  }
  return count
}

/** "09:00"~"18:00" → 시간(휴게 1시간 차감: 8시간 초과 근무 시) */
export function hoursPerDay(startTime: string, endTime: string): number {
  const [sh, sm] = startTime.split(':').map(Number)
  const [eh, em] = endTime.split(':').map(Number)
  const minutes = eh * 60 + em - (sh * 60 + sm)
  if (!Number.isFinite(minutes) || minutes <= 0) return 0
  const hours = minutes / 60
  return hours > 8 ? hours - 1 : hours > 4 ? hours - 0.5 : hours
}
