import { Info } from 'lucide-react'
import { useRef, useState, type ReactNode } from 'react'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'

import type { Formula } from '@/lib/explain'

/**
 * An ⓘ button that opens a small popover showing how a number was computed.
 * Opens on click/tap or keyboard, and on hover for pointer devices.
 */
export function FormulaPopover({
  title,
  formula,
  children,
  tone = 'cream',
}: {
  title: string
  formula: Formula
  children?: ReactNode
  /** `ink` for triggers that sit on the cream receipt. */
  tone?: 'cream' | 'ink'
}) {
  const [open, setOpen] = useState(false)
  const hoverTimer = useRef<number | undefined>(undefined)
  const pinned = useRef(false)

  const enter = () => {
    window.clearTimeout(hoverTimer.current)
    hoverTimer.current = window.setTimeout(() => setOpen(true), 120)
  }
  const leave = () => {
    window.clearTimeout(hoverTimer.current)
    if (!pinned.current) hoverTimer.current = window.setTimeout(() => setOpen(false), 140)
  }

  return (
    <Popover
      open={open}
      onOpenChange={(o) => {
        setOpen(o)
        if (!o) pinned.current = false
      }}
    >
      <span
        className="inline-flex items-center gap-1"
        onPointerEnter={(e) => e.pointerType === 'mouse' && enter()}
        onPointerLeave={(e) => e.pointerType === 'mouse' && leave()}
      >
        {children}
        <PopoverTrigger
          aria-label={`How ${title} is calculated`}
          onClick={() => {
            pinned.current = true
          }}
          className={
            tone === 'ink'
              ? 'inline-grid size-5 shrink-0 place-items-center rounded-full text-ink-dim hover:text-ink'
              : 'inline-grid size-5 shrink-0 place-items-center rounded-full text-cream-dim hover:text-cream'
          }
        >
          <Info className="size-3.5" strokeWidth={1.25} aria-hidden />
        </PopoverTrigger>
      </span>
      <PopoverContent
        side="top"
        align="center"
        sideOffset={6}
        onPointerEnter={(e) => e.pointerType === 'mouse' && enter()}
        onPointerLeave={(e) => e.pointerType === 'mouse' && leave()}
        className="pop-in w-auto max-w-[min(92vw,380px)] rounded-md border border-line bg-surface-2 p-3 text-cream shadow-[0_24px_40px_rgba(0,0,0,.6)] ring-0"
      >
        <p className="font-display text-sm tracking-wide">{title}</p>
        <p className="mt-1 text-xs leading-relaxed text-cream-dim">{formula.what}</p>
        <div className="mt-2 space-y-1 rounded-[3px] border border-line bg-bg/80 px-2.5 py-2">
          {formula.lines.map((l, i) => (
            <p key={i} className="num text-xs break-words text-cream">
              {l}
            </p>
          ))}
        </div>
        {formula.note && <p className="mt-2 text-[11px] leading-relaxed text-cream-dim">{formula.note}</p>}
      </PopoverContent>
    </Popover>
  )
}
