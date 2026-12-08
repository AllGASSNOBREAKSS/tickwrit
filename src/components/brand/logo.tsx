import { cn } from '@/lib/utils'

/**
 * TICKWRIT monogram: a cream typewriter key (rounded square + inner ring) holding a "T"
 * whose crossbar is a three-step price-tick ladder.
 * Keep in sync with public/favicon.svg.
 */
export function LogoMark({ className, title = 'TICKWRIT' }: { className?: string; title?: string }) {
  return (
    <svg viewBox="0 0 64 64" className={cn('size-9', className)} role="img" aria-label={title}>
      <rect x="2.5" y="2.5" width="59" height="59" rx="15" fill="#111110" stroke="#EFE6D2" strokeWidth="2.5" />
      <circle cx="32" cy="32" r="22.5" fill="none" stroke="#EFE6D2" strokeOpacity="0.45" strokeWidth="1.5" />
      {/* crossbar: three rising ticks */}
      <rect x="17" y="21.5" width="8.5" height="4" rx="1" fill="#EFE6D2" />
      <rect x="27.75" y="19" width="8.5" height="4" rx="1" fill="#EFE6D2" />
      <rect x="38.5" y="16.5" width="8.5" height="4" rx="1" fill="#EFE6D2" />
      {/* stem */}
      <rect x="29.75" y="23" width="4.5" height="24" rx="1" fill="#EFE6D2" />
    </svg>
  )
}
