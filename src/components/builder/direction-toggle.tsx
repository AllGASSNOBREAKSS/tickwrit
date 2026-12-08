import { motion, useReducedMotion } from 'motion/react'
import type { KeyboardEvent } from 'react'
import type { Direction } from '@/lib/calc'
import { cn } from '@/lib/utils'

/** LONG / SHORT switch. Long carries the profit accent, short the loss accent; arrows back up the color. */
export function DirectionToggle({ value, onChange }: { value: Direction; onChange: (d: Direction) => void }) {
  const reduce = useReducedMotion()
  const onKey = (e: KeyboardEvent) => {
    if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(e.key)) {
      e.preventDefault()
      onChange(value === 'long' ? 'short' : 'long')
    }
  }
  const opts: { v: Direction; label: string; glyph: string }[] = [
    { v: 'long', label: 'LONG', glyph: '▲' },
    { v: 'short', label: 'SHORT', glyph: '▼' },
  ]
  return (
    <div
      role="radiogroup"
      aria-label="Direction"
      className="relative grid grid-cols-2 rounded-xl border border-line bg-bg/60 p-1"
    >
      {opts.map((o) => {
        const active = value === o.v
        return (
          <button
            key={o.v}
            type="button"
            role="radio"
            aria-checked={active}
            tabIndex={active ? 0 : -1}
            onKeyDown={onKey}
            onClick={() => onChange(o.v)}
            className={cn(
              'relative z-0 flex items-center justify-center gap-2 rounded-lg py-2.5 font-display text-base tracking-[0.2em] transition-colors',
              active ? (o.v === 'long' ? 'text-profit' : 'text-loss') : 'text-cream-dim hover:text-cream',
            )}
          >
            {active && (
              <motion.span
                layoutId="direction-pill"
                aria-hidden
                className={cn(
                  'absolute inset-0 -z-10 rounded-lg border',
                  o.v === 'long' ? 'border-profit/50 bg-profit/10' : 'border-loss/50 bg-loss/10',
                )}
                transition={reduce ? { duration: 0 } : { type: 'spring', stiffness: 480, damping: 38 }}
              />
            )}
            <span aria-hidden className="text-xs">
              {o.glyph}
            </span>
            {o.label}
          </button>
        )
      })}
    </div>
  )
}
