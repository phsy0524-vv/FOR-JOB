import { Info } from 'lucide-react'
import { MATCH_DISCLAIMER, matchLevel, scaledPoints, type MatchResult } from '../../lib/matching'
import { cn } from '../ui'

const toneClass = {
  high: 'bg-brand-700 text-white',
  mid: 'bg-brand-100 text-brand-800',
  low: 'bg-slate-100 text-slate-600',
  none: 'bg-slate-100 text-slate-400',
}

export function MatchBadge({ score, size = 'md' }: { score: number | null; size?: 'sm' | 'md' }) {
  const level = matchLevel(score)
  return (
    <span
      title={MATCH_DISCLAIMER}
      className={cn(
        'inline-flex items-center gap-1 rounded-md font-semibold whitespace-nowrap',
        size === 'sm' ? 'px-1.5 py-0.5 text-xs' : 'px-2 py-1 text-xs',
        toneClass[level.tone],
      )}
    >
      매칭 {score === null ? '-' : `${score}%`}
    </span>
  )
}

export function MatchDisclaimer({ className }: { className?: string }) {
  return (
    <p className={cn('flex items-start gap-1.5 text-xs text-slate-500', className)}>
      <Info className="mt-px size-3.5 shrink-0" aria-hidden />
      {MATCH_DISCLAIMER}
    </p>
  )
}

/** 항목별 점수와 추천 이유를 보여주는 상세 패널 */
export function MatchDetail({ result, compact }: { result: MatchResult; compact?: boolean }) {
  const points = scaledPoints(result)
  const level = matchLevel(result.score)
  return (
    <div>
      <div className="flex items-end justify-between gap-3">
        <div>
          <p className="text-sm text-slate-500">전공·역량 매칭률</p>
          <p className="text-3xl font-bold text-brand-800">
            {result.score === null ? '-' : result.score}
            <span className="ml-0.5 text-base font-semibold">{result.score === null ? '' : '%'}</span>
          </p>
        </div>
        <span className={cn('rounded-md px-2 py-1 text-xs font-semibold', toneClass[level.tone])}>{level.label}</span>
      </div>

      <ul className="mt-4 space-y-2.5">
        {result.criteria.map((c) => {
          const p = points.find((x) => x.key === c.key)
          return (
            <li key={c.key}>
              <div className="mb-1 flex justify-between text-xs">
                <span className="font-medium text-slate-700">
                  {c.label}
                  <span className="ml-1 font-normal text-slate-400">(기본 {c.weight}점)</span>
                </span>
                <span className="text-slate-500">{p ? `${p.earned} / ${p.max}점` : '평가 제외'}</span>
              </div>
              <div className="h-1.5 overflow-hidden rounded-full bg-slate-100">
                {c.evaluated && <div className="h-full rounded-full bg-brand-600" style={{ width: `${c.ratio * 100}%` }} />}
              </div>
            </li>
          )
        })}
      </ul>

      {result.reasons.length > 0 && (
        <div className="mt-4">
          <p className="mb-1.5 text-xs font-semibold text-slate-700">추천 이유</p>
          <ul className="space-y-1">
            {(compact ? result.reasons.slice(0, 4) : result.reasons).map((r) => (
              <li key={r} className="flex items-start gap-1.5 text-sm text-brand-800">
                <span aria-hidden>✓</span>
                {r}
              </li>
            ))}
          </ul>
        </div>
      )}
      {result.gaps.length > 0 && (
        <div className="mt-3">
          <p className="mb-1.5 text-xs font-semibold text-slate-700">보완하면 좋은 점</p>
          <ul className="space-y-1">
            {result.gaps.map((g) => (
              <li key={g} className="flex items-start gap-1.5 text-sm text-slate-500">
                <span aria-hidden>·</span>
                {g}
              </li>
            ))}
          </ul>
        </div>
      )}
      <p className="mt-4 text-xs leading-relaxed text-slate-400">
        공고가 요구하지 않은 항목은 평가에서 제외하고 나머지 항목을 100점 기준으로 환산했습니다. {MATCH_DISCLAIMER}
      </p>
    </div>
  )
}
