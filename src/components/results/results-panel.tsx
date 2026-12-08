import { ReceiptText } from 'lucide-react'
import type { ReactNode } from 'react'
import { FormulaPopover } from '@/components/common/formula-popover'
import { NumberTicker } from '@/components/ui/number-ticker'
import type { TradeModel } from '@/hooks/use-trade'
import type { Direction } from '@/lib/calc'
import { explain, type ExplainKey } from '@/lib/explain'
import { MINUS, formatInt, formatLoss, formatMoney, formatPct, formatPrice, formatQty, to32nds } from '@/lib/format'

const BARCODE = [
  3, 1, 2, 1, 4, 1, 1, 3, 2, 1, 1, 2, 4, 1, 2, 1, 3, 1, 1, 2, 1, 4, 2, 1, 1, 3, 1, 2, 2, 1, 4, 1, 1, 2, 3, 1, 2, 1, 1,
  3,
]
const INK = { profit: 'var(--profit-ink)', loss: 'var(--loss-ink)', none: 'var(--ink)' } as const

/** Stable, decorative ticket number for a setup. */
function ticketNo(s: string): string {
  let h = 7
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) % 99991
  return String(h).padStart(5, '0')
}

function Line({
  k,
  v,
  tone = 'none',
  formula,
}: {
  k: ReactNode
  v: ReactNode
  tone?: keyof typeof INK
  formula?: { key: ExplainKey; title: string; model: TradeModel; direction: Direction }
}) {
  return (
    <div className="flex items-baseline gap-2">
      <dt className="flex min-w-0 items-baseline">
        {formula ? (
          <FormulaPopover
            title={formula.title}
            formula={explain(formula.key, formula.model, formula.direction)}
            tone="ink"
          >
            <span>{k}</span>
          </FormulaPopover>
        ) : (
          k
        )}
      </dt>
      <span aria-hidden className="leader" />
      <dd className="num shrink-0 text-right font-bold whitespace-nowrap" style={{ color: INK[tone] }}>
        {v}
      </dd>
    </div>
  )
}

function Total({
  label,
  value,
  kind,
  formula,
}: {
  label: string
  value: number
  kind: 'win' | 'loss'
  formula: ReactNode
}) {
  // The loss total always reads −$; a negative "win" (fees eat the target) reads ▼ in red.
  const signed = kind === 'loss' ? -Math.abs(value) : value
  const tone = signed < 0 ? 'loss' : signed > 0 ? 'profit' : 'none'
  return (
    <div className="flex flex-col gap-0.5">
      <span className="flex items-center gap-1 text-[11px] tracking-[.2em]">
        {label}
        {formula}
      </span>
      <span
        className="flex items-baseline gap-2 text-[clamp(30px,8vw,40px)] leading-[1.05] font-bold"
        style={{ color: INK[tone] }}
      >
        <span aria-hidden>{signed < 0 ? '▼' : signed > 0 ? '▲' : '•'}</span>
        <NumberTicker
          value={signed}
          format={(v) => (kind === 'loss' && Math.abs(v) < 0.005 ? '$0.00' : formatMoney(v))}
          className="min-w-0 truncate"
        />
      </span>
    </div>
  )
}

/** 03 · TRADE RECEIPT. Values update in place; nothing here re-plays an enter animation. */
export function ResultsPanel({ model, direction }: { model: TradeModel; direction: Direction }) {
  const { result: r, contract: c } = model
  const common = { model, direction }
  const price = (p: number | null) =>
    p === null ? '—' : c.quote32nds ? `${formatPrice(c, p)} · ${to32nds(p)}` : formatPrice(c, p)
  const pts = (p: number) => formatQty(p, c.priceDecimals)
  const side = direction === 'long' ? 'LONG' : 'SHORT'

  const notes: string[] = []
  if (r.feesEatTarget) notes.push('Fees eat this target: you lose money even if it hits.')
  if (r.noStop) notes.push('No stop: risk is unlimited. Futures losses can exceed your deposit.')
  if (r.warnings.includes('risk-exceeds-account')) notes.push('A stop-out would lose more than your whole account.')
  if (r.warnings.includes('risk-over-budget') && r.maxContracts !== null)
    notes.push(`Over your risk budget: max ${r.maxContracts} contract${r.maxContracts === 1 ? '' : 's'} at this stop.`)
  if (model.target.wrongSide) notes.push('Target is on the wrong side of entry and is ignored.')
  if (model.stop.wrongSide) notes.push('Stop is on the wrong side of entry and is ignored.')

  const equiv = model.equivalents.map((e) => `${formatQty(e.contracts)} ${e.id}`).join(' = ')
  const stamp = r.netRR === null ? '— R' : Number.isFinite(r.netRR) ? `${r.netRR.toFixed(2)} R` : '∞ R'

  return (
    <section aria-labelledby="receipt-title" className="flex min-w-0 flex-col gap-2.5">
      <div className="flex items-center justify-between">
        <h2 id="receipt-title" className="tab-label">
          03 · Trade receipt
        </h2>
        <ReceiptText className="size-[18px] text-cream-dim" strokeWidth={1.25} aria-hidden />
      </div>

      <div style={{ filter: 'drop-shadow(0 24px 40px rgba(0,0,0,.6))' }}>
        <div className="perf" aria-hidden />
        <div className="flex flex-col gap-[9px] bg-cream px-5 pt-[18px] pb-[22px] text-[15px] text-ink sm:px-6">
          <div className="flex items-baseline justify-between">
            <span className="font-display text-2xl">TICKWRIT</span>
            <span className="num text-xs">
              TKT #{ticketNo(`${c.id}${direction}${model.entry}${model.n}${model.target.points}${model.stop.points}`)}
            </span>
          </div>
          <span className="text-xs text-ink-dim">
            {c.exchange} · {c.name}
          </span>
          <div className="border-t border-dashed border-ink" />

          <dl className="flex flex-col gap-[9px]">
            <Line k={`${model.n} × ${c.id} ${side}`} v={`@ ${price(model.entry)}`} />
            <Line
              k={`Target +${pts(model.target.points)} pts`}
              v={formatMoney(r.grossWin)}
              tone="profit"
              formula={{ key: 'targetPrice', title: 'Target price', ...common }}
            />
            <Line
              k={r.noStop ? 'Stop: none' : `Stop ${MINUS}${pts(model.stop.points)} pts`}
              v={r.noStop ? 'unlimited' : formatLoss(r.grossLoss)}
              tone="loss"
              formula={{ key: 'stopPrice', title: 'Stop price', ...common }}
            />
            <Line k={`Fees ${model.n} × ${formatMoney(model.fee, { sign: false })}`} v={formatLoss(r.fees)} />
            <Line
              k="Notional"
              v={formatMoney(r.notional, { sign: false })}
              formula={{ key: 'notional', title: 'Notional', ...common }}
            />
            <Line k="Target / stop price" v={`${price(r.targetPrice)} / ${r.noStop ? '—' : price(r.stopPrice)}`} />
            <Line
              k="Ticks"
              v={`+${formatInt(r.targetTicks)} / ${MINUS}${formatInt(r.stopTicks)}`}
              formula={{ key: 'ticks', title: 'Ticks to target / stop', ...common }}
            />
          </dl>

          <div className="border-t border-dashed border-ink" />
          <div aria-live="polite" className="flex flex-col gap-[9px]">
            <Total
              label="IF TARGET HITS"
              value={r.netWin}
              kind="win"
              formula={<FormulaPopover title="If target hits" formula={explain('win', model, direction)} tone="ink" />}
            />
            <Total
              label="IF STOP HITS"
              value={r.noStop ? 0 : r.netLoss}
              kind="loss"
              formula={<FormulaPopover title="If stop hits" formula={explain('loss', model, direction)} tone="ink" />}
            />
          </div>
          <div className="border-t border-dashed border-ink" />

          <div className="flex items-center justify-between gap-3">
            <div className="flex min-w-0 flex-col gap-1 text-[13px]">
              <span className="flex items-center gap-1">
                Breakeven win rate <b className="num">{formatPct(r.breakevenWinRate, 1)}</b>
                <FormulaPopover
                  title="Breakeven win rate"
                  formula={explain('breakeven', model, direction)}
                  tone="ink"
                />
              </span>
              <span>
                Moves <b className="num">{formatMoney(r.dollarPerPointPosition, { sign: false })}</b> per point
              </span>
              {equiv && (
                <span className="flex items-center gap-1">
                  Same as <b className="num">{equiv}</b>
                  <FormulaPopover
                    title="Size equivalent"
                    formula={explain('equivalent', model, direction)}
                    tone="ink"
                  />
                </span>
              )}
            </div>
            <span
              className="shrink-0 border-[2.5px] border-ink px-3 py-1.5 font-display text-2xl whitespace-nowrap"
              style={{ transform: 'rotate(-6deg)' }}
              aria-label={`Net reward to risk ${stamp}`}
            >
              {stamp}
            </span>
          </div>

          <div className="border-t border-dashed border-ink" />
          <dl className="flex flex-col gap-[7px] text-[13px]">
            <Line
              k="Breakeven exit"
              v={price(r.breakevenPrice)}
              formula={{ key: 'breakevenPrice', title: 'Breakeven exit (fees)', ...common }}
            />
            <Line
              k="Account at risk"
              v={r.noStop ? 'unlimited' : model.account ? `${formatPct(r.riskPctOfAccount, 2)}` : 'set account ⚙'}
              formula={{ key: 'riskPct', title: 'Account at risk', ...common }}
            />
            <Line
              k={`Max contracts @ ${model.riskPct === null ? '—' : formatPct(model.riskPct, 1)}`}
              v={r.maxContracts === null ? (r.noStop ? 'needs a stop' : 'set account ⚙') : formatInt(r.maxContracts)}
              formula={{ key: 'maxContracts', title: 'Max contracts for risk %', ...common }}
            />
            {model.winRate !== null && (
              <Line
                k={`Expectancy @ ${Math.round(model.winRate * 100)}%`}
                v={r.expectancy === null ? '—' : formatMoney(r.expectancy)}
                tone={r.expectancy === null ? 'none' : r.expectancy >= 0 ? 'profit' : 'loss'}
                formula={{ key: 'expectancy', title: 'Expectancy per trade', ...common }}
              />
            )}
          </dl>

          {notes.length > 0 && (
            <ul className="flex flex-col gap-1 border border-dashed border-ink px-3 py-2 text-xs" role="status">
              {notes.map((n) => (
                <li key={n}>※ {n}</li>
              ))}
            </ul>
          )}

          <div aria-hidden className="mt-1.5 flex h-[34px] gap-0.5 overflow-hidden">
            {BARCODE.map((b, i) => (
              <span key={i} className="shrink-0 bg-ink" style={{ width: b }} />
            ))}
          </div>
        </div>
        <div className="perfb" aria-hidden />
      </div>
    </section>
  )
}
