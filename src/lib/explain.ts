/**
 * Builds the "how was this calculated" text for each result, with the user's
 * real numbers plugged in. Pure, so it is easy to test and reuse.
 */
import type { TradeModel } from '@/hooks/use-trade'
import type { Direction } from './calc'
import { MINUS, formatInt, formatLoss, formatMoney, formatPct, formatPrice, formatQty, formatTickValue } from './format'

export interface Formula {
  /** Plain-language definition. */
  what: string
  /** Lines of the formula with the user's numbers plugged in. */
  lines: string[]
  note?: string
}

const $ = (v: number) => formatMoney(v, { sign: false })
const n = (v: number, d = 6) => formatQty(v, d)

export type ExplainKey =
  | 'win'
  | 'loss'
  | 'targetPrice'
  | 'stopPrice'
  | 'ticks'
  | 'rr'
  | 'breakeven'
  | 'expectancy'
  | 'notional'
  | 'perPoint'
  | 'riskPct'
  | 'maxContracts'
  | 'equivalent'
  | 'breakevenPrice'

export function explain(key: ExplainKey, m: TradeModel, direction: Direction): Formula {
  const c = m.contract
  const r = m.result
  const t = m.target.points
  const s = m.stop.points
  const sign = (side: 'target' | 'stop') => ((direction === 'long') === (side === 'target') ? '+' : MINUS)
  const px = (p: number | null) => formatPrice(c, p)

  switch (key) {
    case 'win':
      return {
        what: 'Net profit if price reaches your target: gross move value minus round-turn costs.',
        lines: [
          `gross = ${n(t)} pts × ${$(c.multiplier)} × ${m.n} = ${$(r.grossWin)}`,
          `fees  = ${$(m.fee)} × ${m.n} = ${$(r.fees)}`,
          `net   = ${$(r.grossWin)} ${MINUS} ${$(r.fees)} = ${formatMoney(r.netWin)}`,
        ],
        note: r.feesEatTarget ? 'Fees are larger than this target. You lose money even when it hits.' : undefined,
      }
    case 'loss':
      return {
        what: 'Net loss if price reaches your stop: gross move value plus round-turn costs.',
        lines: r.noStop
          ? ['No stop set: the loss is not capped.']
          : [
              `gross = ${n(s)} pts × ${$(c.multiplier)} × ${m.n} = ${$(r.grossLoss)}`,
              `fees  = ${$(m.fee)} × ${m.n} = ${$(r.fees)}`,
              `net   = ${$(r.grossLoss)} + ${$(r.fees)} = ${formatLoss(r.netLoss)}`,
            ],
        note: 'Assumes your stop fills at its price. Fast markets can slip past it.',
      }
    case 'targetPrice':
      return {
        what: `Entry ${direction === 'long' ? 'plus' : 'minus'} the target distance.`,
        lines: [`${px(m.entry)} ${sign('target')} ${n(t)} = ${px(r.targetPrice)}`],
      }
    case 'stopPrice':
      return {
        what: `Entry ${direction === 'long' ? 'minus' : 'plus'} the stop distance.`,
        lines: r.noStop ? ['No stop set.'] : [`${px(m.entry)} ${sign('stop')} ${n(s)} = ${px(r.stopPrice)}`],
      }
    case 'ticks':
      return {
        what: 'Distance divided by the minimum price increment.',
        lines: [
          `target: ${n(t)} ÷ ${c.tickSize} = ${formatInt(r.targetTicks)} ticks`,
          `stop:   ${n(s)} ÷ ${c.tickSize} = ${formatInt(r.stopTicks)} ticks`,
          `1 tick = ${c.tickSize} × ${$(c.multiplier)} = ${formatTickValue(r.tickValue)}`,
        ],
      }
    case 'rr':
      return {
        what: 'Planned R:R compares distances. Net R:R compares dollars after fees, which is what you actually get.',
        lines: [
          `planned = ${n(t)} ÷ ${n(s)} = ${r.plannedRR === null ? '—' : Number.isFinite(r.plannedRR) ? r.plannedRR.toFixed(2) : '∞'}`,
          `net     = ${$(r.netWin)} ÷ ${$(r.netLoss)} = ${r.netRR === null ? '—' : Number.isFinite(r.netRR) ? r.netRR.toFixed(2) : '∞'}`,
        ],
      }
    case 'breakeven':
      return {
        what: 'The win rate where winners exactly pay for losers, after fees.',
        lines: [
          `netLoss ÷ (netWin + netLoss)`,
          `${$(r.netLoss)} ÷ (${$(r.netWin)} + ${$(r.netLoss)}) = ${formatPct(r.breakevenWinRate, 2)}`,
        ],
      }
    case 'expectancy': {
      const p = m.winRate ?? 0
      return {
        what: 'Average net result per trade at your win rate.',
        lines: [
          `p × netWin ${MINUS} (1 ${MINUS} p) × netLoss`,
          `${p.toFixed(2)} × ${$(r.netWin)} ${MINUS} ${(1 - p).toFixed(2)} × ${$(r.netLoss)} = ${r.expectancy === null ? '—' : formatMoney(r.expectancy)}`,
        ],
      }
    }
    case 'notional':
      return {
        what: 'Total market value you control. This is why futures are leveraged.',
        lines: [`${px(m.entry)} × ${$(c.multiplier)} × ${m.n} = ${$(r.notional)}`],
      }
    case 'perPoint':
      return {
        what: 'How many dollars the whole position gains or loses per 1.00 of price.',
        lines: [`${$(c.multiplier)} × ${m.n} = ${$(r.dollarPerPointPosition)} per 1.00`],
      }
    case 'riskPct':
      return {
        what: 'Net loss at your stop as a share of your account.',
        lines: m.account
          ? [`${$(r.netLoss)} ÷ ${$(m.account)} = ${formatPct(r.riskPctOfAccount, 2)}`]
          : ['Set an account size.'],
      }
    case 'maxContracts':
      return {
        what: 'Most contracts you can trade while keeping the stop-out loss within your risk budget.',
        lines:
          m.account && m.riskPct
            ? [
                `floor((A × r) ÷ (stop × mult + fee))`,
                `floor((${$(m.account)} × ${formatPct(m.riskPct, 2)}) ÷ (${n(s)} × ${$(c.multiplier)} + ${$(m.fee)}))`,
                `= floor(${$(m.account * m.riskPct)} ÷ ${$(s * c.multiplier + m.fee)}) = ${r.maxContracts ?? '—'}`,
              ]
            : ['Set an account size and risk %.'],
      }
    case 'equivalent':
      return {
        what: 'The same exposure expressed in the other sizes of this family.',
        lines: m.equivalents.length
          ? m.equivalents.map((e) => {
              const other = m.family.find((f) => f.id === e.id)
              return `${m.n} ${c.id} × ${c.ratioToStandard} ÷ ${other?.ratioToStandard ?? '?'} = ${formatQty(e.contracts)} ${e.id}`
            })
          : ['This market lists one size.'],
      }
    case 'breakevenPrice':
      return {
        what: 'Where you must exit to cover round-turn fees exactly.',
        lines: [
          `${px(m.entry)} ${direction === 'long' ? '+' : MINUS} ${$(r.fees)} ÷ ${$(r.dollarPerPointPosition)} = ${px(r.breakevenPrice)}`,
        ],
      }
  }
}
