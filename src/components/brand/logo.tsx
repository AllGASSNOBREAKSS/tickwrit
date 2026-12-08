import { cn } from '@/lib/utils'

/**
 * TICKWRIT mark: a typewriter key (rounded square + inner ring) with three tick lines
 * and a "T" stem. Hairline strokes; `draw` makes it draw itself in on load.
 * Keep in sync with public/favicon.svg.
 */
export function LogoMark({
  className,
  title = 'TICKWRIT logo',
  draw = false,
}: {
  className?: string
  title?: string
  draw?: boolean
}) {
  return (
    <svg
      viewBox="0 0 46 46"
      fill="none"
      stroke="#EFE6D2"
      strokeWidth="1.4"
      className={cn('size-[46px] shrink-0', draw && 'logo-draw', className)}
      role="img"
      aria-label={title}
    >
      <rect x="1.5" y="1.5" width="43" height="43" rx="11" />
      <rect x="6.5" y="6.5" width="33" height="33" rx="7" strokeOpacity=".35" />
      <path d="M14 15h18M14 19.5h18M14 24h18" strokeLinecap="round" />
      <path d="M23 15v18" strokeWidth="2.2" strokeLinecap="round" />
    </svg>
  )
}
