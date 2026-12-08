import { useEffect, useRef, type ComponentPropsWithoutRef } from "react"
import { useMotionValue, useSpring } from "motion/react"

import { usePrefs } from "@/hooks/use-prefs"

import { cn } from "@/lib/utils"

/**
 * Magic UI NumberTicker, adapted for TICKWRIT:
 * - rolls from the previous value to the new one (not from 0 each time)
 * - takes a `format` function so currency keeps its sign and real minus
 * - jumps straight to the value when Settings › Motion is off
 * - never fades or blurs: the number is always visible while it counts
 * - the visible text is aria-hidden; the final value is exposed via aria-label
 */
interface NumberTickerProps extends Omit<ComponentPropsWithoutRef<"span">, "children"> {
  value: number
  format: (n: number) => string
}

export function NumberTicker({ value, format, className, ...props }: NumberTickerProps) {
  const ref = useRef<HTMLSpanElement>(null)
  const reduce = !usePrefs().motion
  const motionValue = useMotionValue(value)
  const springValue = useSpring(motionValue, { damping: 40, stiffness: 260, restDelta: 0.001 })
  const formatRef = useRef(format)
  formatRef.current = format

  useEffect(() => {
    if (reduce) {
      springValue.jump(value)
      if (ref.current) ref.current.textContent = formatRef.current(value)
    } else {
      motionValue.set(value)
    }
  }, [value, reduce, motionValue, springValue])

  useEffect(
    () =>
      springValue.on("change", (latest) => {
        if (ref.current) ref.current.textContent = formatRef.current(latest)
      }),
    [springValue]
  )

  // Snap to the exact final text when the spring settles (avoids rounding drift).
  useEffect(
    () =>
      springValue.on("animationComplete", () => {
        if (ref.current) ref.current.textContent = formatRef.current(value)
      }),
    [springValue, value]
  )

  return (
    <span className={cn("inline-block tabular-nums", className)} {...props}>
      <span ref={ref} aria-hidden>
        {format(value)}
      </span>
      <span className="sr-only">{format(value)}</span>
    </span>
  )
}
