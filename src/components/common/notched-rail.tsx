import { motion } from 'motion/react'
import { useRef, type CSSProperties, type KeyboardEvent, type ReactNode } from 'react'
import { useGlide } from '@/hooks/use-prefs'
import { cn } from '@/lib/utils'
import { RAIL, type RailSize } from './rail-sizes'

export { RAIL }

export interface RailOption<T extends string> {
  value: T
  label: ReactNode
  /** Accessible name when the label is not plain text. */
  ariaLabel?: string
  /** Active colour: cream by default, green/red for long/short. */
  tone?: 'profit' | 'loss'
  /** For tabs: id of the panel this tab controls. */
  controls?: string
  id?: string
}

const TONE = {
  cream: { fg: 'var(--cream)', mark: 'var(--cream)', tint: 'rgba(239,230,210,.07)' },
  profit: { fg: 'var(--profit)', mark: 'var(--profit)', tint: 'rgba(61,220,132,.09)' },
  loss: { fg: 'var(--loss)', mark: 'var(--loss)', tint: 'rgba(255,77,77,.09)' },
} as const

/**
 * The one switch in TICKWRIT: equal-width options over a notched baseline, with a
 * glide pill behind the active option, a 3px marker under it and a slower trail.
 * Arrow keys / Home / End move the selection (roving tabindex).
 */
export function NotchedRail<T extends string>({
  options,
  value,
  onChange,
  label,
  size = RAIL.size,
  tabs = false,
  spread = false,
  glow = false,
  className,
  style,
}: {
  options: readonly RailOption<T>[]
  value: T | null
  onChange: (v: T) => void
  label: string
  size?: RailSize
  /** Render with tablist/tab semantics instead of pressed buttons. */
  tabs?: boolean
  /** Widen the active label's letter-spacing (.06em → .16em). */
  spread?: boolean
  /** Soft glow under the marker (direction rail). */
  glow?: boolean
  className?: string
  style?: CSSProperties
}) {
  const glide = useGlide()
  const refs = useRef<(HTMLButtonElement | null)[]>([])
  const idx = options.findIndex((o) => o.value === value)
  const has = idx >= 0
  const w = 100 / Math.max(1, options.length)
  const left = `${(has ? idx : 0) * w}%`
  const tone = TONE[(has ? options[idx]?.tone : undefined) ?? 'cream']
  const focusIdx = has ? idx : 0

  const move = (to: number) => {
    const n = options.length
    const i = ((to % n) + n) % n
    const opt = options[i]
    if (!opt) return
    onChange(opt.value)
    refs.current[i]?.focus()
  }
  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    const k = e.key
    if (k === 'ArrowRight' || k === 'ArrowDown') move(focusIdx + 1)
    else if (k === 'ArrowLeft' || k === 'ArrowUp') move(focusIdx - 1)
    else if (k === 'Home') move(0)
    else if (k === 'End') move(options.length - 1)
    else return
    e.preventDefault()
  }

  const [gap, notchH] = size.notch
  const bar = { position: 'absolute', bottom: -2, width: `${w}%`, pointerEvents: 'none' } as const

  return (
    <div
      role={tabs ? 'tablist' : 'group'}
      aria-label={label}
      onKeyDown={onKeyDown}
      className={cn('rail relative flex min-w-0 border-b border-rule', className)}
      style={{
        height: size.h,
        background: gap
          ? `repeating-linear-gradient(90deg, rgba(239,230,210,.2) 0 1px, transparent 1px ${gap}px) bottom / 100% ${notchH}px no-repeat`
          : undefined,
        ...style,
      }}
    >
      <motion.div
        aria-hidden
        className="rail-tint pointer-events-none absolute top-[5px] bottom-[6px] rounded-[5px]"
        style={{ width: `${w}%`, backgroundColor: tone.tint }}
        initial={false}
        animate={{ left, opacity: has ? 1 : 0 }}
        transition={glide(0.8)}
      />
      {options.map((o, i) => {
        const on = i === idx
        return (
          <button
            key={o.value}
            ref={(el) => {
              refs.current[i] = el
            }}
            type="button"
            id={o.id}
            role={tabs ? 'tab' : undefined}
            aria-selected={tabs ? on : undefined}
            aria-controls={tabs ? o.controls : undefined}
            aria-pressed={tabs ? undefined : on}
            aria-label={o.ariaLabel}
            tabIndex={i === focusIdx ? 0 : -1}
            onClick={() => onChange(o.value)}
            className="rail-btn relative z-[1] min-w-0 flex-1 truncate px-1 font-bold"
            style={{
              fontSize: size.vw ? `min(${size.font}px, ${size.vw}vw)` : size.font,
              color: on ? tone.fg : 'var(--cream-dim)',
              letterSpacing: spread ? (on ? '.16em' : '.06em') : '.1em',
            }}
          >
            {o.label}
          </button>
        )
      })}
      {size.trail > 0 && (
        <motion.div
          aria-hidden
          className="rail-tint rounded-[3px]"
          style={{ ...bar, height: size.trail, backgroundColor: tone.mark }}
          initial={false}
          animate={{ left, opacity: has ? 0.25 : 0 }}
          transition={glide(1.15)}
        />
      )}
      <motion.div
        aria-hidden
        className="rail-tint"
        style={{ ...bar, height: 3, backgroundColor: tone.mark, boxShadow: glow ? `0 0 14px ${tone.mark}` : undefined }}
        initial={false}
        animate={{ left, opacity: has ? 1 : 0 }}
        transition={glide(0.8)}
      />
    </div>
  )
}
