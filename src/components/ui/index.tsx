import { useEffect, useId, useMemo, useRef, useState, type ButtonHTMLAttributes, type KeyboardEvent as ReactKeyboardEvent, type ReactNode } from 'react'
import { Link, type LinkProps } from 'react-router-dom'
import { Check, ChevronDown, Search, X } from 'lucide-react'
import { CUSTOM_ENTRY_MAX, customName, hasEntry, isCustomId, resolveEntry } from '../../lib/customEntry'

export function cn(...classes: (string | false | null | undefined)[]) {
  return classes.filter(Boolean).join(' ')
}

// ───────────── Button ─────────────

type Variant = 'primary' | 'secondary' | 'outline' | 'ghost' | 'danger'
type Size = 'sm' | 'md' | 'lg'

const variantClass: Record<Variant, string> = {
  primary: 'bg-brand-700 text-white shadow-card hover:bg-brand-800 active:bg-brand-900 disabled:bg-slate-300 disabled:text-white disabled:shadow-none',
  secondary: 'bg-brand-50 text-brand-800 hover:bg-brand-100 active:bg-brand-200 disabled:bg-slate-100 disabled:text-slate-400',
  outline: 'border border-slate-300 bg-surface text-slate-700 hover:border-brand-300 hover:bg-brand-50 hover:text-brand-800 active:bg-brand-100 disabled:border-slate-200 disabled:bg-surface disabled:text-slate-400',
  ghost: 'text-slate-600 hover:bg-brand-50 hover:text-brand-800 active:bg-brand-100 disabled:bg-transparent disabled:text-slate-400',
  danger: 'border border-red-200 bg-surface text-error hover:border-red-300 hover:bg-red-50 active:bg-red-100 disabled:text-slate-400',
}
const sizeClass: Record<Size, string> = {
  sm: 'h-8 px-3 text-sm gap-1.5',
  md: 'h-10 px-4 text-sm gap-2',
  lg: 'h-12 px-6 text-base gap-2',
}

export function buttonClass(variant: Variant = 'primary', size: Size = 'md', extra?: string) {
  return cn(
    'inline-flex shrink-0 items-center justify-center rounded-lg font-semibold whitespace-nowrap transition-colors duration-150 disabled:cursor-not-allowed',
    variantClass[variant],
    sizeClass[size],
    extra,
  )
}

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant
  size?: Size
}

export function Button({ variant = 'primary', size = 'md', className, type = 'button', ...rest }: ButtonProps) {
  return <button type={type} className={buttonClass(variant, size, className)} {...rest} />
}

export function ButtonLink({
  variant = 'primary',
  size = 'md',
  className,
  ...rest
}: LinkProps & { variant?: Variant; size?: Size }) {
  return <Link className={buttonClass(variant, size, className)} {...rest} />
}

// ───────────── Badge / Tag ─────────────

type Tone = 'brand' | 'slate' | 'amber' | 'red' | 'blue' | 'violet'
const toneClass: Record<Tone, string> = {
  brand: 'bg-brand-50 text-brand-800 ring-brand-200',
  slate: 'bg-slate-100 text-slate-700 ring-slate-200',
  amber: 'bg-amber-50 text-amber-800 ring-amber-200',
  red: 'bg-red-50 text-red-700 ring-red-200',
  blue: 'bg-sky-50 text-sky-800 ring-sky-200',
  violet: 'bg-violet-50 text-violet-800 ring-violet-200',
}

export function Badge({ tone = 'slate', children, className }: { tone?: Tone; children: ReactNode; className?: string }) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-xs font-medium whitespace-nowrap ring-1 ring-inset',
        toneClass[tone],
        className,
      )}
    >
      {children}
    </span>
  )
}

export function Tag({ children, highlight }: { children: ReactNode; highlight?: boolean }) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs whitespace-nowrap',
        highlight ? 'bg-brand-100 font-medium text-brand-800 ring-1 ring-brand-200 ring-inset' : 'bg-slate-100 text-slate-600',
      )}
    >
      {highlight && <Check className="size-3" aria-hidden />}
      {children}
    </span>
  )
}

export function SampleBadge() {
  return (
    <Badge tone="amber" className="font-normal">
      가상 데이터
    </Badge>
  )
}

// ───────────── Form ─────────────

export function Field({
  label,
  required,
  error,
  hint,
  children,
  htmlFor,
}: {
  label: string
  required?: boolean
  error?: string
  hint?: string
  children: ReactNode
  htmlFor?: string
}) {
  return (
    <div>
      <label className="label" htmlFor={htmlFor}>
        {label}
        {required && <span className="ml-0.5 text-red-500">*</span>}
      </label>
      {children}
      {error ? (
        <p className="mt-1 text-xs text-red-600" role="alert">
          {error}
        </p>
      ) : hint ? (
        <p className="mt-1 text-xs text-slate-500">{hint}</p>
      ) : null}
    </div>
  )
}

export function Toggle({ checked, onChange, label }: { checked: boolean; onChange: (v: boolean) => void; label: string }) {
  return (
    <label className="flex cursor-pointer items-center justify-between gap-3 rounded-lg border border-slate-200 bg-surface px-3 py-2.5 text-sm transition-colors hover:border-brand-300 hover:bg-brand-50/50 has-[:checked]:border-brand-300 has-[:checked]:bg-brand-50/60">
      <span className="text-slate-700">{label}</span>
      <input type="checkbox" className="peer sr-only" checked={checked} onChange={(e) => onChange(e.target.checked)} />
      <span
        aria-hidden
        className="relative h-5 w-9 shrink-0 rounded-full bg-slate-300 transition-colors peer-checked:bg-brand-700 peer-focus-visible:ring-2 peer-focus-visible:ring-brand-600/40 after:absolute after:top-0.5 after:left-0.5 after:size-4 after:rounded-full after:bg-white after:transition-transform peer-checked:after:translate-x-4"
      />
    </label>
  )
}

/** 칩 형태의 다중 선택 (짧은 목록용) */
export function ChipGroup<T extends string>({
  options,
  value,
  onChange,
  single,
}: {
  options: { id: T; label: string }[]
  value: T[]
  onChange: (v: T[]) => void
  single?: boolean
}) {
  return (
    <div className="flex flex-wrap gap-2">
      {options.map((o) => {
        const active = value.includes(o.id)
        return (
          <button
            key={o.id}
            type="button"
            aria-pressed={active}
            onClick={() => onChange(single ? (active ? [] : [o.id]) : active ? value.filter((v) => v !== o.id) : [...value, o.id])}
            className={cn(
              'rounded-full border px-3 py-1.5 text-sm transition-colors',
              active
                ? 'border-brand-700 bg-brand-700 font-medium text-white hover:bg-brand-800'
                : 'border-slate-300 bg-surface text-slate-600 hover:border-brand-300 hover:bg-brand-50 hover:text-brand-800',
            )}
          >
            {o.label}
          </button>
        )
      })}
    </div>
  )
}

/** 검색 가능한 다중 선택 (긴 목록용: 전공·기술·자격증) */
export function MultiSelect({
  options,
  value,
  onChange,
  placeholder = '선택하세요',
  max,
  invalid,
  id,
  allowCustom,
  customPlaceholder = '목록에 없으면 직접 입력 후 Enter',
}: {
  options: { id: string; label: string; group?: string }[]
  value: string[]
  onChange: (v: string[]) => void
  placeholder?: string
  max?: number
  invalid?: boolean
  id?: string
  /** 목록에 없는 항목을 직접 입력(Enter)해 추가할 수 있게 합니다. 값은 custom:이름 으로 저장됩니다. */
  allowCustom?: boolean
  customPlaceholder?: string
}) {
  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState('')
  const [custom, setCustom] = useState('')
  const [customMsg, setCustomMsg] = useState('')
  const ref = useRef<HTMLDivElement>(null)
  const listId = useId()

  useEffect(() => {
    if (!open) return
    const onDown = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false)
    }
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false)
    document.addEventListener('mousedown', onDown)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('mousedown', onDown)
      document.removeEventListener('keydown', onKey)
    }
  }, [open])

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    return q ? options.filter((o) => `${o.label} ${o.group ?? ''}`.toLowerCase().includes(q)) : options
  }, [options, query])

  const toggle = (optId: string) => {
    if (value.includes(optId)) onChange(value.filter((v) => v !== optId))
    else if (!max || value.length < max) onChange([...value, optId])
  }
  const labelOf = (optId: string) => options.find((o) => o.id === optId)?.label ?? customName(optId)

  /** 직접 입력한 글자를 추가합니다. 목록에 같은 이름이 있으면 그 항목을 선택합니다. 추가했으면 true */
  const addText = (text: string): boolean => {
    const entry = resolveEntry(options, text)
    if (!entry) return false
    if (hasEntry(value, entry, labelOf)) {
      setCustomMsg(`‘${labelOf(entry)}’은(는) 이미 추가되어 있어요.`)
      return true
    }
    if (max && value.length >= max) {
      setCustomMsg(`최대 ${max}개까지 추가할 수 있어요.`)
      return false
    }
    onChange([...value, entry])
    setCustomMsg('')
    return true
  }
  /** 한글 입력 중(조합 중) Enter는 무시해야 글자가 두 번 들어가지 않습니다. */
  const isEnter = (e: ReactKeyboardEvent<HTMLInputElement>) => e.key === 'Enter' && !e.nativeEvent.isComposing && e.keyCode !== 229
  const submitCustom = () => {
    if (addText(custom)) setCustom('')
  }

  return (
    <div className="relative" ref={ref}>
      <button
        id={id}
        type="button"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={listId}
        onClick={() => setOpen((o) => !o)}
        className={cn('input flex min-h-10 items-center justify-between gap-2 text-left', invalid && 'input-error')}
      >
        <span className={cn('truncate', value.length === 0 && 'text-slate-400')}>
          {value.length === 0 ? placeholder : `${value.length}개 선택됨`}
        </span>
        <ChevronDown className="size-4 shrink-0 text-slate-400" aria-hidden />
      </button>
      {allowCustom && (
        <div className="mt-2">
          <div className="flex gap-2">
            <input
              value={custom}
              maxLength={CUSTOM_ENTRY_MAX}
              onChange={(e) => {
                setCustom(e.target.value)
                if (customMsg) setCustomMsg('')
              }}
              onKeyDown={(e) => {
                if (e.key === 'Enter') e.preventDefault()
                if (isEnter(e)) submitCustom()
              }}
              placeholder={customPlaceholder}
              aria-label={`${placeholder.replace(/ 선택$/, '')} 직접 입력`}
              className="input h-9 flex-1 text-sm"
            />
            <button
              type="button"
              onClick={submitCustom}
              disabled={!custom.trim()}
              className="h-9 shrink-0 rounded-lg border border-slate-300 px-3 text-sm font-medium text-slate-700 hover:bg-brand-50 disabled:text-slate-400"
            >
              추가
            </button>
          </div>
          {customMsg && <p className="mt-1 text-xs text-slate-500" role="status">{customMsg}</p>}
        </div>
      )}
      {value.length > 0 && (
        <div className="mt-2 flex flex-wrap gap-1.5">
          {value.map((v) => (
            <span
              key={v}
              title={isCustomId(v) ? '직접 입력한 항목' : undefined}
              className={cn(
                'inline-flex items-center gap-1 rounded-full py-0.5 pr-1 pl-2.5 text-xs font-medium text-brand-800',
                isCustomId(v) ? 'border border-dashed border-brand-400 bg-surface' : 'bg-brand-50 ring-1 ring-brand-200 ring-inset',
              )}
            >
              {labelOf(v)}
              <button
                type="button"
                onClick={() => toggle(v)}
                className="rounded-full p-0.5 hover:bg-brand-100"
                aria-label={`${labelOf(v)} 선택 해제`}
              >
                <X className="size-3" />
              </button>
            </span>
          ))}
        </div>
      )}
      {open && (
        <div className="absolute z-30 mt-1 w-full overflow-hidden rounded-lg border border-slate-200 bg-surface shadow-pop">
          <div className="flex items-center gap-2 border-b border-slate-100 px-3 py-2">
            <Search className="size-4 text-slate-400" aria-hidden />
            <input
              autoFocus
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              onKeyDown={(e) => {
                // 검색창의 Enter가 폼 제출로 이어지지 않게 막고, 직접 입력이 가능하면 그 글자를 추가합니다.
                if (e.key === 'Enter') e.preventDefault()
                if (allowCustom && isEnter(e) && addText(query)) setQuery('')
              }}
              placeholder={allowCustom ? '검색 또는 직접 입력 후 Enter' : '검색'}
              className="w-full text-sm outline-none"
            />
          </div>
          <ul id={listId} role="listbox" aria-multiselectable className="max-h-60 overflow-y-auto py-1">
            {filtered.length === 0 && (
              <li className="px-3 py-2 text-sm text-slate-400">
                {allowCustom && query.trim() ? `목록에 없어요. Enter를 누르면 ‘${query.trim()}’을(를) 직접 추가합니다.` : '검색 결과가 없습니다.'}
              </li>
            )}
            {filtered.map((o) => {
              const active = value.includes(o.id)
              const disabled = !active && !!max && value.length >= max
              return (
                <li key={o.id}>
                  <button
                    type="button"
                    role="option"
                    aria-selected={active}
                    disabled={disabled}
                    onClick={() => toggle(o.id)}
                    className="flex w-full items-center justify-between gap-2 px-3 py-2 text-left text-sm hover:bg-brand-50 aria-selected:font-medium aria-selected:text-brand-800 disabled:opacity-40"
                  >
                    <span>
                      {o.label}
                      {o.group && <span className="ml-1.5 text-xs text-slate-400">{o.group}</span>}
                    </span>
                    {active && <Check className="size-4 text-brand-700" aria-hidden />}
                  </button>
                </li>
              )
            })}
          </ul>
        </div>
      )}
    </div>
  )
}

// ───────────── Feedback ─────────────

export function EmptyState({
  icon,
  title,
  description,
  action,
}: {
  icon?: ReactNode
  title: string
  description?: string
  action?: ReactNode
}) {
  return (
    <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-slate-300 bg-surface px-6 py-12 text-center">
      {icon && <div className="mb-3 text-brand-300">{icon}</div>}
      <p className="font-semibold text-slate-700">{title}</p>
      {description && <p className="mt-1 text-sm text-slate-500">{description}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  )
}

export function Modal({
  open,
  onClose,
  title,
  children,
  footer,
}: {
  open: boolean
  onClose: () => void
  title: string
  children: ReactNode
  footer?: ReactNode
}) {
  const titleId = useId()
  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    document.addEventListener('keydown', onKey)
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.removeEventListener('keydown', onKey)
      document.body.style.overflow = prev
    }
  }, [open, onClose])
  if (!open) return null
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-slate-950/45 sm:items-center sm:p-4" onMouseDown={onClose}>
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        className="max-h-[90vh] w-full overflow-y-auto rounded-t-2xl bg-surface p-5 shadow-pop sm:max-w-lg sm:rounded-2xl sm:p-6"
        onMouseDown={(e) => e.stopPropagation()}
      >
        <div className="mb-4 flex items-start justify-between gap-4">
          <h2 id={titleId} className="text-lg font-bold text-slate-900">
            {title}
          </h2>
          <button onClick={onClose} className="rounded-md p-1 text-slate-400 hover:bg-brand-50 hover:text-brand-800" aria-label="닫기">
            <X className="size-5" />
          </button>
        </div>
        {children}
        {footer && <div className="mt-6 flex justify-end gap-2">{footer}</div>}
      </div>
    </div>
  )
}

export function StatCard({ label, value, icon, hint }: { label: string; value: ReactNode; icon: ReactNode; hint?: string }) {
  return (
    <div className="card p-4 sm:p-5">
      <div className="flex items-center justify-between">
        <p className="text-sm text-slate-500">{label}</p>
        <span className="grid size-9 place-items-center rounded-lg bg-brand-50 text-brand-700">{icon}</span>
      </div>
      <p className="mt-2 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">{value}</p>
      {hint && <p className="mt-1 text-xs text-slate-400">{hint}</p>}
    </div>
  )
}
