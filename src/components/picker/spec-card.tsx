import type { Contract } from '@/data/contracts.schema'
import { formatMoney, formatTickValue } from '@/lib/format'

/** Cream index card: three punched holes, ruled lines, the contract's verified specs. */
export function SpecCard({ contract: c }: { contract: Contract }) {
  const unit =
    c.assetClass === 'Equity Index' || c.assetClass === 'Rates'
      ? `${formatMoney(c.multiplier, { sign: false })} × ${c.assetClass === 'Rates' ? 'point' : 'index'}`
      : `${c.multiplier.toLocaleString('en-US')} ${c.unitLabel}`
  const rows: [string, string][] = [
    ['Contract unit', unit],
    ['Tick size', `${c.tickSize}${c.quote32nds ? ` (${c.tickSize === 0.015625 ? '½ of 1/32' : '1/32'})` : ''}`],
    ['Tick value', formatTickValue(c.tickValue)],
    ['Per 1.00 move', formatMoney(c.multiplier, { sign: false })],
  ]
  return (
    <section
      aria-labelledby="spec-title"
      className="relative flex flex-col gap-[7px] rounded bg-cream py-[18px] pr-5 pl-[38px] text-[13px] text-ink"
      style={{ backgroundImage: 'repeating-linear-gradient(180deg, transparent 0 25px, rgba(20,20,19,.08) 25px 26px)' }}
    >
      <div aria-hidden className="absolute top-[18px] left-3 flex flex-col gap-[26px]">
        {[0, 1, 2].map((i) => (
          <span key={i} className="size-2.5 rounded-full bg-bg" />
        ))}
      </div>
      <h3 id="spec-title" className="font-display text-[17px] font-normal">
        SPEC CARD · {c.id}
      </h3>
      <span>
        {c.exchange} · {c.name}
      </span>
      <dl className="flex flex-col gap-[7px]">
        {rows.map(([k, v]) => (
          <div key={k} className="flex justify-between gap-3">
            <dt>{k}</dt>
            <dd className="num text-right font-bold">{v}</dd>
          </div>
        ))}
      </dl>
      <p className="text-[11px] leading-snug text-ink-dim">{c.sessionNote}</p>
      {c.verificationNote && <p className="text-[11px] leading-snug text-ink-dim">Note: {c.verificationNote}</p>}
      <a
        href={c.sourceUrl}
        target="_blank"
        rel="noreferrer"
        className="text-[11px] text-ink-dim underline decoration-ink/30 underline-offset-2 hover:text-ink hover:decoration-ink"
      >
        Source: cmegroup.com contract specs · verified {c.lastVerified}
        <span className="sr-only"> (opens in a new tab)</span>
      </a>
    </section>
  )
}
