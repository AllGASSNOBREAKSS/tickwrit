import { formatPct } from '@/lib/format'

const ARC = 235.6 // length of the semicircle path below

/** Semicircle filled to the breakeven win rate. */
export function BreakevenGauge({ value }: { value: number | null }) {
  const v = value === null || !Number.isFinite(value) ? 0 : Math.min(1, Math.max(0, value))
  return (
    <div className="flex min-w-0 flex-[1_1_260px] flex-col items-center gap-2.5 rounded border border-line p-5">
      <span className="field-label self-start">Breakeven win rate</span>
      <svg width="220" height="124" viewBox="0 0 180 100" fill="none" aria-hidden className="max-w-full">
        <path d="M15 90 A75 75 0 0 1 165 90" stroke="rgba(239,230,210,.14)" strokeWidth="10" />
        <path
          className="arc"
          d="M15 90 A75 75 0 0 1 165 90"
          stroke="var(--cream)"
          strokeWidth="10"
          strokeDasharray={`${(v * ARC).toFixed(1)} 999`}
        />
        <path d="M15 90 A75 75 0 0 1 165 90" stroke="var(--bg)" strokeWidth="12" strokeDasharray="1 10.78" />
      </svg>
      <span
        className="-mt-10 font-display text-[44px] leading-none"
        role="img"
        aria-label={`Breakeven win rate ${formatPct(value)}`}
      >
        {formatPct(value)}
      </span>
      <span className="text-center text-[13px] leading-normal text-cream-dim">
        Win more than this share of trades like this one and you&apos;re profitable after fees.
      </span>
    </div>
  )
}
