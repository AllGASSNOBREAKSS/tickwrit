import { ExternalLink } from 'lucide-react'
import type { Contract } from '@/data/contracts.schema'
import { formatMoney, formatTickValue } from '@/lib/format'

export function SpecCard({ contract: c }: { contract: Contract }) {
  const rows: [string, string][] = [
    ['Exchange', c.exchange],
    [
      'Contract unit',
      c.assetClass === 'Equity Index' || c.assetClass === 'Rates'
        ? `${formatMoney(c.multiplier, { sign: false })} × ${c.assetClass === 'Rates' ? 'point' : 'index'}`
        : `${c.multiplier.toLocaleString('en-US')} ${c.unitLabel}`,
    ],
    ['Tick size', `${c.tickSize}${c.quote32nds ? ` (${c.tickSize === 0.015625 ? '½ of 1/32' : '1/32'})` : ''}`],
    ['Tick value', formatTickValue(c.tickValue)],
    ['$ per 1.00', formatMoney(c.multiplier, { sign: false })],
    ['Unit', c.unitLabel],
  ]
  return (
    <section aria-labelledby="spec-title" className="rounded-xl border border-line bg-bg/60 p-3">
      <div className="flex items-baseline justify-between gap-2">
        <h3 id="spec-title" className="font-display text-base text-cream">
          {c.id} <span className="text-cream-dim">· {c.name}</span>
        </h3>
      </div>
      <dl className="mt-2 grid grid-cols-2 gap-x-3 gap-y-1.5 text-xs">
        {rows.map(([k, v]) => (
          <div key={k} className="contents">
            <dt className="text-cream-dim">{k}</dt>
            <dd className="num text-right text-cream">{v}</dd>
          </div>
        ))}
      </dl>
      <p className="mt-2.5 text-[11px] leading-relaxed text-cream-dim">{c.sessionNote}</p>
      {c.verificationNote && (
        <p className="mt-1 text-[11px] leading-relaxed text-cream-dim">Note: {c.verificationNote}</p>
      )}
      <a
        href={c.sourceUrl}
        target="_blank"
        rel="noreferrer"
        className="mt-2 inline-flex items-center gap-1 text-[11px] text-cream underline decoration-cream/30 underline-offset-2 hover:decoration-cream"
      >
        Verified {c.lastVerified} · CME specs <ExternalLink className="size-3" aria-hidden />
        <span className="sr-only">(opens in a new tab)</span>
      </a>
    </section>
  )
}
