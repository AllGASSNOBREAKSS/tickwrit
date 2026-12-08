import { CONTRACTS } from '@/data/contracts'
import { formatTickValue } from '@/lib/format'

const ITEMS = CONTRACTS.map((c) => ({
  id: c.id,
  pt: `$${c.multiplier.toLocaleString('en-US', { maximumFractionDigits: 4 })}`,
  tick: formatTickValue(c.tickValue),
}))

/** Every contract's $/pt and $/tick, scrolling on a 60s loop. Decorative: the same data is in the tree. */
export function TickerTape() {
  return (
    <div
      aria-hidden
      className="flex h-[34px] items-center overflow-hidden border-y border-cream/14"
      style={{
        WebkitMaskImage: 'linear-gradient(90deg, transparent, #000 8%, #000 92%, transparent)',
        maskImage: 'linear-gradient(90deg, transparent, #000 8%, #000 92%, transparent)',
      }}
    >
      <div className="tape flex gap-10 pl-10 text-[13px] whitespace-nowrap text-cream-dim">
        {[0, 1].map((copy) =>
          ITEMS.map((t) => (
            <span key={`${copy}-${t.id}`}>
              <span className="text-cream">{t.id}</span> · {t.pt}/pt · {t.tick}/tick
            </span>
          )),
        )}
      </div>
    </div>
  )
}
