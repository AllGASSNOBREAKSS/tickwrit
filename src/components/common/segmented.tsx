import { motion, useReducedMotion } from 'motion/react'
import { useId, useRef, type KeyboardEvent, type ReactNode } from 'react'
import { cn } from '@/lib/utils'

export interface SegmentOption<T extends string | number> {
  value: T
  label: ReactNode
  /** Accessible name when the label is not plain text. */
  ariaLabel?: string
}

/**
 * Segmented control with a sliding pill indicator (Motion layoutId).
 * Keyboard: arrow keys move the selection (radiogroup pattern).
 */
export function Segmented<T extends string | number>({
  options,
  value,
  onChange,
  label,
  size = 'md',
  className,
  pillClassName,
}: {
  options: readonly SegmentOption<T>[]
  value: T | null
  onChange: (v: T) => void
  label: string
  size?: 'sm' | 'md'
  className?: string
  pillClassName?: string
}) {
  const layoutId = useId()
  const reduce = useReducedMotion()
  const refs = useRef<(HTMLButtonElement | null)[]>([])

  const onKey = (e: KeyboardEvent, i: number) => {
    const dir =
      e.key === 'ArrowRight' || e.key === 'ArrowDown' ? 1 : e.key === 'ArrowLeft' || e.key === 'ArrowUp' ? -1 : 0
    if (!dir) return
    e.preventDefault()
    const next = (i + dir + options.length) % options.length
    const opt = options[next]
    if (opt) {
      onChange(opt.value)
      refs.current[next]?.focus()
    }
  }

  const activeIndex = options.findIndex((o) => o.value === value)

  return (
    <div
      role="radiogroup"
      aria-label={label}
      className={cn('relative flex rounded-xl border border-line bg-bg/60 p-1', className)}
    >
      {options.map((o, i) => {
        const active = o.value === value
        return (
          <button
            key={String(o.value)}
            ref={(el) => {
              refs.current[i] = el
            }}
            type="button"
            role="radio"
            aria-checked={active}
            aria-label={o.ariaLabel}
            tabIndex={active || (activeIndex === -1 && i === 0) ? 0 : -1}
            onClick={() => onChange(o.value)}
            onKeyDown={(e) => onKey(e, i)}
            className={cn(
              'relative z-0 flex-1 rounded-lg px-2 font-mono whitespace-nowrap transition-colors',
              size === 'sm' ? 'py-1 text-xs' : 'py-1.5 text-sm',
              active ? 'text-bg' : 'text-cream-dim hover:text-cream',
            )}
          >
            {active && (
              <motion.span
                layoutId={layoutId}
                aria-hidden
                className={cn('absolute inset-0 -z-10 rounded-lg bg-cream', pillClassName)}
                transition={reduce ? { duration: 0 } : { type: 'spring', stiffness: 520, damping: 40 }}
              />
            )}
            {o.label}
          </button>
        )
      })}
    </div>
  )
}
