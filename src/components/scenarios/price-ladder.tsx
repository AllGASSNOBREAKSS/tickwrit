import { useMemo } from 'react'
import type { TradeModel } from '@/hooks/use-trade'
import { priceLadder, type Direction } from '@/lib/calc'
import { MINUS, formatMoney, formatPrice } from '@/lib/format'

/** The R multiples the ladder shows, from −1R up to the trade's R. */
const MULTIPLES = [-1, -0.5, 0, 0.5, 1, 1.5, 2, 3, 5]

const rLabel = (r: number) => `${r > 0 ? '+' : r < 0 ? MINUS : ''}${Math.abs(r)}R`

/** Price ladder: net P&L after fees from −1R to the selected R, with bars on a notched track. */
export function PriceLadder({ model, direction }: { model: TradeModel; direction: Direction }) {
  const c = model.contract
  const planned = model.result.plannedRR
  const top = planned === null || !Number.isFinite(planned) ? 3 : Math.max(1, planned)
  const rows = useMemo(() => {
    const all = priceLadder({
      contract: c,
      direction,
      entry: model.entry,
      contracts: model.n,
      stopPoints: model.result.noStop ? 0 : model.stop.points,
      targetPoints: model.target.points,
      feePerContract: model.fee,
      step: 0.5,
      maxR: 5,
    })
    return all.filter((r) => MULTIPLES.includes(r.r) && r.r <= top + 1e-9).reverse()
  }, [c, direction, model.entry, model.n, model.stop.points, model.target.points, model.result.noStop, model.fee, top])

  if (rows.length === 0) {
    return (
      <p className="py-8 text-center text-sm text-cream-dim">
        Set an entry, contracts and a stop (or target) to see the ladder.
      </p>
    )
  }
  const max = Math.max(...rows.map((r) => Math.abs(r.pnl))) || 1

  return (
    <table className="w-full border-collapse text-[15px]">
      <caption className="sr-only">Price ladder: net profit and loss after fees at each R multiple</caption>
      <thead>
        <tr className="text-left text-[11px] tracking-[.16em] text-cream-dim">
          <th scope="col" className="w-[96px] pb-2 font-normal">
            MOVE
          </th>
          <th scope="col" className="w-[120px] pb-2 font-normal">
            PRICE
          </th>
          <th scope="col" className="ladder-bar pb-2 font-normal">
            <span className="sr-only">Bar</span>
          </th>
          <th scope="col" className="w-[140px] pb-2 text-right font-normal">
            NET P&amp;L
          </th>
        </tr>
      </thead>
      <tbody>
        {rows.map((r) => {
          const col = r.pnl >= 0 ? 'var(--profit)' : 'var(--loss)'
          return (
            <tr key={r.r} className="ladder-row border-t border-cream/7">
              <td className="py-[7px] text-cream-dim">
                {rLabel(r.r)}
                {r.isEntry && <span className="ml-1.5 text-[10px] tracking-wider">ENTRY</span>}
                {r.isBreakeven && <span className="ml-1.5 text-[10px] tracking-wider text-cream">≈ BE</span>}
              </td>
              <td className="num py-[7px]">{formatPrice(c, r.price)}</td>
              <td className="ladder-bar py-[7px] pr-3">
                <div
                  className="h-2.5"
                  style={{
                    background: 'repeating-linear-gradient(90deg, rgba(239,230,210,.12) 0 1px, transparent 1px 6px)',
                  }}
                >
                  <div
                    className="bar h-2.5 opacity-85"
                    style={{ width: `${Math.max(2, (Math.abs(r.pnl) / max) * 100)}%`, backgroundColor: col }}
                  />
                </div>
              </td>
              <td className="num py-[7px] text-right font-bold" style={{ color: col }}>
                <span aria-hidden className="mr-1 text-[11px]">
                  {r.pnl >= 0 ? '▲' : '▼'}
                </span>
                {formatMoney(r.pnl)}
              </td>
            </tr>
          )
        })}
      </tbody>
    </table>
  )
}
