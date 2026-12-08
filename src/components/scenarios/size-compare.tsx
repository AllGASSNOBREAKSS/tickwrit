import type { TradeModel } from '@/hooks/use-trade'
import { DEFAULT_FEES, computeTrade, type Direction } from '@/lib/calc'
import { formatLoss, formatMoney, formatPct, formatQty, formatTickValue } from '@/lib/format'
import { cn } from '@/lib/utils'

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
  const rows: {
    label: string
    get: (x: (typeof cols)[number]) => string
    tone?: (x: (typeof cols)[number]) => string
  }[] = [
    { label: 'Tick value', get: (x) => formatTickValue(x.c.tickValue) },
    { label: '$ per 1.00 (position)', get: (x) => formatMoney(x.r.dollarPerPointPosition, { sign: false }) },
    { label: 'Round-turn fees', get: (x) => formatMoney(x.r.fees, { sign: false }) },
    {
      label: '▲ If target hits',
      get: (x) => formatMoney(x.r.netWin),
      tone: (x) => (x.r.netWin >= 0 ? 'text-profit' : 'text-loss'),
    },
    {
      label: '▼ If stop hits',
      get: (x) => (x.r.noStop ? 'unlimited' : formatLoss(x.r.netLoss)),
      tone: () => 'text-loss',
    },
    { label: 'Breakeven win rate', get: (x) => formatPct(x.r.breakevenWinRate) },
    { label: 'Notional', get: (x) => formatMoney(x.r.notional, { sign: false }) },
    { label: 'Max contracts (risk %)', get: (x) => (x.r.maxContracts === null ? '—' : String(x.r.maxContracts)) },
  ]
  return (
    <div className="flex flex-col gap-3">
      <p className="text-xs text-cream-dim">
        {model.n} contract{model.n === 1 ? '' : 's'} of each size, same entry, target and stop. Fees use your saved
        value for each size class.
      </p>
      <div className="overflow-x-auto rounded-xl border border-line">
        <table className="w-full min-w-[420px] text-sm">
          <caption className="sr-only">Size comparison for {model.contract.family}</caption>
          <thead className="bg-surface-2">
            <tr>
              <th scope="col" className="eyebrow px-3 py-2 text-left font-normal">
                Same trade on
              </th>
              {cols.map((x) => (
                <th
                  key={x.c.id}
                  scope="col"
                  className={cn(
                    'px-3 py-2 text-right font-display text-base',
                    x.c.id === model.contract.id ? 'text-cream' : 'text-cream-dim',
                  )}
                >
                  {x.c.id}
                  <div className="font-mono text-[10px] tracking-normal text-cream-dim">
                    {x.c.sizeLabel} · ×{formatQty(x.c.ratioToStandard)}
                  </div>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row.label} className="border-t border-line">
                <th scope="row" className="px-3 py-2 text-left text-xs font-normal text-cream-dim">
                  {row.label}
                </th>
                {cols.map((x) => (
                  <td key={x.c.id} className={cn('num px-3 py-2 text-right', row.tone ? row.tone(x) : 'text-cream')}>
                    {row.get(x)}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}
