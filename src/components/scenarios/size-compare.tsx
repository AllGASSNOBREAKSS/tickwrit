import type { TradeModel } from '@/hooks/use-trade'
import { DEFAULT_FEES, computeTrade, type Direction } from '@/lib/calc'
import { formatLoss, formatMoney, formatPct } from '@/lib/format'

/** The same trade (same contracts, same distances) on every size of the family. */
export function SizeCompare({
  model,
  direction,
  fees,
}: {
  model: TradeModel
  direction: Direction
  fees: Record<string, number>
}) {
  if (model.family.length < 2) {
    return (
      <p className="py-8 text-center text-sm text-cream-dim">
        {model.contract.family} lists one size at CME, so there is nothing to compare.
      </p>
    )
  }
  const cols = model.family.map((c) => {
    const fee = fees[c.size] ?? DEFAULT_FEES[c.size]
    const r = computeTrade({
      contract: c,
      direction,
      entry: model.entry,
      contracts: model.n,
      targetPoints: model.target.wrongSide ? 0 : model.target.points,
      stopPoints: model.stop.wrongSide ? 0 : model.stop.points,
      feePerContract: fee,
      accountSize: model.account,
      riskPct: model.riskPct,
    })
    return { c, r, fee }
  })
  return (
    <div className="flex flex-col gap-2">
      <ul className="grid grid-cols-[repeat(auto-fit,minmax(220px,1fr))] gap-4">
        {cols.map(({ c, r, fee }) => (
          <li
            key={c.id}
            className="flex flex-col gap-2 rounded border p-[18px]"
            style={{ borderColor: c.id === model.contract.id ? 'rgba(239,230,210,.4)' : 'rgba(239,230,210,.14)' }}
          >
            <span className="font-display text-[28px] leading-tight">
              {model.n} × {c.id}
            </span>
            <span className="text-[13px] text-cream-dim">
              {formatMoney(c.multiplier, { sign: false })} per point per contract · fees{' '}
              {formatMoney(fee, { sign: false })}
            </span>
            <span
              className="num text-[26px] font-bold"
              style={{ color: r.netWin >= 0 ? 'var(--profit)' : 'var(--loss)' }}
            >
              {r.netWin >= 0 ? '▲' : '▼'} {formatMoney(r.netWin)}
            </span>
            <span className="num text-[26px] font-bold text-loss">
              ▼ {r.noStop ? 'unlimited' : formatLoss(r.netLoss)}
            </span>
            <span className="text-xs text-cream-dim">breakeven win rate {formatPct(r.breakevenWinRate)}</span>
          </li>
        ))}
      </ul>
      <p className="pt-2 text-[13px] text-cream-dim">Same trade, same points. Only the size changes the dollars.</p>
    </div>
  )
}
