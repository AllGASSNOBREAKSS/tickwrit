import { Minus, Plus } from 'lucide-react'
import { useId, type ReactNode } from 'react'
import { cn } from '@/lib/utils'

/**
 * Text input tuned for numbers. Keeps the raw string so users can type freely
 * ("21500.", "", "0.0") without the field fighting them.
 */
export function NumberField({
  label,
  value,
  onChange,
  step,
  min = 0,
  suffix,
  prefix,
  hint,
  warning,
  placeholder,
  decimals,
  className,
  inputClassName,
  id: idProp,
}: {
  label: ReactNode
  value: string
  onChange: (v: string) => void
  /** Stepper increment. Omit to hide the stepper buttons. */
  step?: number
  min?: number
  suffix?: ReactNode
  prefix?: ReactNode
  hint?: ReactNode
  warning?: ReactNode
  placeholder?: string
  /** Decimals to keep when stepping (avoids 0.1+0.2 artifacts). */
  decimals?: number
  className?: string
  inputClassName?: string
  id?: string
}) {
  const autoId = useId()
  const id = idProp ?? autoId
  const hintId = `${id}-hint`
  const warnId = `${id}-warn`

  const bump = (dir: 1 | -1) => {
    if (!step) return
    const cur = Number(value)
    const base = Number.isFinite(cur) ? cur : 0
    let next = base + dir * step
    if (next < min) next = min
    const d = decimals ?? Math.max(0, (String(step).split('.')[1] ?? '').length)
    onChange(String(Number(next.toFixed(d))))
  }

  return (
    <div className={cn('flex min-w-0 flex-col gap-1.5', className)}>
      <label htmlFor={id} className="eyebrow">
        {label}
      </label>
      <div
        className={cn(
          'glow flex items-stretch overflow-hidden rounded-xl border bg-bg/70 transition-colors focus-within:border-cream/50',
          warning ? 'border-cream/40' : 'border-line',
        )}
      >
        {step !== undefined && (
          <button
            type="button"
            onClick={() => bump(-1)}
            aria-label="Decrease by one step"
            className="grid w-9 shrink-0 place-items-center text-cream-dim transition-colors hover:bg-surface-2 hover:text-cream"
          >
            <Minus className="size-3.5" aria-hidden />
          </button>
        )}
        {prefix && <span className="flex items-center pl-3 text-sm text-cream-dim">{prefix}</span>}
        <input
          id={id}
          inputMode="decimal"
          autoComplete="off"
          spellCheck={false}
          value={value}
          placeholder={placeholder}
          aria-describedby={[hint ? hintId : '', warning ? warnId : ''].filter(Boolean).join(' ') || undefined}
          aria-invalid={warning ? true : undefined}
          onChange={(e) => onChange(e.target.value.replace(/[^\d.\-]/g, ''))}
          onKeyDown={(e) => {
            if (e.key === 'ArrowUp') {
              e.preventDefault()
              bump(1)
            } else if (e.key === 'ArrowDown') {
              e.preventDefault()
              bump(-1)
            }
          }}
          className={cn(
            'num w-full min-w-0 flex-1 bg-transparent px-3 py-2 text-base text-cream outline-none placeholder:text-cream-dim/50 focus-visible:outline-none',
            step !== undefined && 'text-center',
            inputClassName,
          )}
        />
        {suffix && <span className="flex items-center pr-3 text-xs text-cream-dim">{suffix}</span>}
        {step !== undefined && (
          <button
            type="button"
            onClick={() => bump(1)}
            aria-label="Increase by one step"
            className="grid w-9 shrink-0 place-items-center text-cream-dim transition-colors hover:bg-surface-2 hover:text-cream"
          >
            <Plus className="size-3.5" aria-hidden />
          </button>
        )}
      </div>
      {hint && (
        <p id={hintId} className="text-xs text-cream-dim">
          {hint}
        </p>
      )}
      {warning && (
        <p id={warnId} role="status" className="text-xs text-cream">
          ⚠ {warning}
        </p>
      )}
    </div>
  )
}
