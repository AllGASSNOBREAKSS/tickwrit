import { useId, type ReactNode } from 'react'
import { cn } from '@/lib/utils'

/**
 * Typewriter-style number field: label, an underlined value with optional − / + keys,
 * and a hint line. Keeps the raw string so users can type freely ("21500.", "").
 * ↑/↓ step by one, Shift+↑/↓ by ten.
 */
export function LineField({
  label,
  value,
  onChange,
  step,
  min = 0,
  decimals,
  prefix,
  suffix,
  hint,
  warning,
  placeholder,
  big = false,
  tone,
  keyLabels,
  className,
  id: idProp,
}: {
  label: ReactNode
  value: string
  onChange: (v: string) => void
  /** Key/arrow increment. Omit for a plain field without keys. */
  step?: number
  min?: number
  decimals?: number
  prefix?: ReactNode
  suffix?: ReactNode
  hint?: ReactNode
  warning?: ReactNode
  placeholder?: string
  /** 26px centred value (the builder's main fields). */
  big?: boolean
  /** Coloured baseline + value: red stop, green target. */
  tone?: 'profit' | 'loss'
  keyLabels?: [down: string, up: string]
  className?: string
  id?: string
}) {
  const autoId = useId()
  const id = idProp ?? autoId
  const hintId = `${id}-hint`

  const bump = (dir: 1 | -1, times = 1) => {
    if (!step) return
    const cur = Number(value)
    const base = Number.isFinite(cur) ? cur : 0
    let next = base + dir * step * times
    if (next < min) next = min
    const d = decimals ?? Math.max(0, (String(step).split('.')[1] ?? '').length)
    onChange(String(Number(next.toFixed(d))))
  }

  const toneColor = tone === 'profit' ? 'var(--profit)' : tone === 'loss' ? 'var(--loss)' : undefined
  const keys = step !== undefined

  return (
    <div className={cn('flex min-w-0 flex-col gap-2', className)}>
      <label htmlFor={id} className="field-label">
        {label}
      </label>
      <div
        className={cn('flex items-center gap-2.5 border-b pb-1.5 transition-colors', !big && 'gap-1.5 pb-1')}
        style={{
          borderColor:
            tone === 'profit' ? 'rgba(61,220,132,.45)' : tone === 'loss' ? 'rgba(255,77,77,.45)' : 'var(--rule)',
        }}
      >
        {keys && (
          <button
            type="button"
            onClick={(e) => bump(-1, e.shiftKey ? 10 : 1)}
            aria-label={keyLabels?.[0] ?? 'Decrease'}
            className={cn('key shrink-0 text-cream', big ? 'size-[34px] text-lg' : 'size-7 text-base')}
          >
            −
          </button>
        )}
        <span
          className={cn(
            'flex min-w-0 flex-1 items-baseline justify-center gap-1.5 font-bold',
            big ? 'text-[26px]' : 'justify-start text-base',
          )}
          style={{ color: toneColor }}
        >
          {prefix && <span className={cn('text-cream-dim', big ? 'text-lg' : 'text-sm')}>{prefix}</span>}
          <input
            id={id}
            inputMode="decimal"
            autoComplete="off"
            spellCheck={false}
            value={value}
            placeholder={placeholder}
            aria-describedby={hint || warning ? hintId : undefined}
            aria-invalid={warning ? true : undefined}
            onChange={(e) => onChange(e.target.value.replace(/[^\d.-]/g, ''))}
            onKeyDown={(e) => {
              if (!keys) return
              if (e.key === 'ArrowUp') {
                e.preventDefault()
                bump(1, e.shiftKey ? 10 : 1)
              } else if (e.key === 'ArrowDown') {
                e.preventDefault()
                bump(-1, e.shiftKey ? 10 : 1)
              }
            }}
            size={1}
            className={cn(
              'num min-w-0 bg-transparent font-bold text-inherit outline-none placeholder:font-normal placeholder:text-cream-dim/50 focus-visible:outline-none',
              big ? 'text-center' : 'w-full text-left',
            )}
            // Monospace, so 1ch per character sizes the value to its text and keeps the unit beside it.
            style={{
              color: toneColor ?? 'var(--cream)',
              width: big ? `${Math.max(2, (value || placeholder || '').length) + 0.4}ch` : undefined,
              maxWidth: '100%',
            }}
          />
          {suffix && <span className={cn('shrink-0', big ? 'text-[26px]' : 'text-sm text-cream-dim')}>{suffix}</span>}
        </span>
        {keys && (
          <button
            type="button"
            onClick={(e) => bump(1, e.shiftKey ? 10 : 1)}
            aria-label={keyLabels?.[1] ?? 'Increase'}
            className={cn('key shrink-0 text-cream', big ? 'size-[34px] text-lg' : 'size-7 text-base')}
          >
            +
          </button>
        )}
      </div>
      {(hint || warning) && (
        <p
          id={hintId}
          className={cn('text-xs', warning ? 'text-cream' : 'text-cream-dim')}
          role={warning ? 'status' : undefined}
        >
          {warning ? <>⚠ {warning}</> : hint}
        </p>
      )}
    </div>
  )
}
