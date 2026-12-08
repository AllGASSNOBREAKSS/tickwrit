import { useReducedMotion } from 'motion/react'
import type { ReactNode } from 'react'
import { FormulaPopover } from '@/components/common/formula-popover'
import { BorderBeam } from '@/components/ui/border-beam'
import { NumberTicker } from '@/components/ui/number-ticker'
import type { TradeModel } from '@/hooks/use-trade'
import type { Direction } from '@/lib/calc'
import { explain, type ExplainKey } from '@/lib/explain'
import {
  MINUS,
  formatInt,
  formatLoss,
  formatMoney,
  formatPct,
  formatPrice,
  formatQty,
  formatRR,
  formatTickValue,
  to32nds,
} from '@/lib/format'
import { cn } from '@/lib/utils'

function Hero({
  label,
  value,
  tone,
  formulaKey,
  model,
  direction,
  sub,
}: {
  label: string
  value: number
  tone: 'profit' | 'loss'
  formulaKey: ExplainKey
  model: TradeModel
  direction: Direction
  sub: ReactNode
}) {
  // A "loss" hero shows −$; a negative net win (fees eat target) shows −$ in the profit slot.
  const signed = tone === 'loss' ? -Math.abs(value) : value
  const negative = signed < 0
  const color = negative ? 'text-loss' : signed > 0 ? 'text-profit' : 'text-cream'
  return (
    <div className="flex min-w-0 flex-col gap-1 rounded-xl border border-line bg-bg/70 p-3 sm:p-4">
      <span className="eyebrow flex items-center justify-between gap-1">
        {label}
        <FormulaPopover title={label} formula={explain(formulaKey, model, direction)} />
      </span>
      <span
        className={cn(
          'flex items-baseline gap-1.5 font-mono text-[clamp(1.35rem,4.6vw,2.1rem)] leading-tight font-bold',
          color,
        )}
      >
        <span aria-hidden className="text-[0.55em]">
          {negative ? '▼' : signed > 0 ? '▲' : '•'}
        </span>
        <NumberTicker
          value={signed}
          format={(v) => (tone === 'loss' && Math.abs(v) < 0.005 ? '$0.00' : formatMoney(v))}
          className="min-w-0 truncate"
        />
      </span>
      <span className="text-xs text-cream-dim">{sub}</span>
    </div>
  )
}

function Row({
  label,
  value,
  k,
  model,
  direction,
  tone,
}: {
  label: string
  value: ReactNode
  k: ExplainKey
  model: TradeModel
  direction: Direction
  tone?: 'profit' | 'loss' | 'muted'
}) {
  return (
    <div className="flex items-center justify-between gap-3 border-b border-line py-2 last:border-b-0">
      <dt className="text-xs text-cream-dim">
        <FormulaPopover title={label} formula={explain(k, model, direction)}>
          <span>{label}</span>
        </FormulaPopover>
      </dt>
      <dd
        className={cn(
          'num text-right text-sm',
          tone === 'profit' && 'text-profit',
          tone === 'loss' && 'text-loss',
          tone === 'muted' ? 'text-cream-dim' : !tone && 'text-cream',
        )}
      >
        {value}
      </dd>
    </div>
  )
}

export function ResultsPanel({ model, direction }: { model: TradeModel; direction: Direction }) {
  const reduce = useReducedMotion()
  const { result: r, contract: c } = model
  const price = (p: number | null) =>
    p === null ? '—' : c.quote32nds ? `${formatPrice(c, p)} · ${to32nds(p)}` : formatPrice(c, p)
  const common = { model, direction }

  const warnings: string[] = []
  if (r.feesEatTarget) warnings.push('Fees eat this target: you lose money even if it hits.')
  if (r.noStop) warnings.push('No stop: risk is unlimited. Futures losses can exceed your deposit.')
  if (r.warnings.includes('risk-exceeds-account')) warnings.push('A stop-out would lose more than your whole account.')
  if (r.warnings.includes('risk-over-budget') && r.maxContracts !== null)
    warnings.push(
      `Over your risk budget: max ${r.maxContracts} contract${r.maxContracts === 1 ? '' : 's'} at this stop.`,
    )
  if (model.target.wrongSide) warnings.push('Target is on the wrong side of entry. It is ignored.')
  if (model.stop.wrongSide) warnings.push('Stop is on the wrong side of entry. It is ignored.')

  const eqText = model.equivalents.length
    ? `${model.n} ${c.id} = ${model.equivalents.map((e) => `${formatQty(e.contracts)} ${e.id}`).join(' = ')}`
    : '—'

  return (
    <section aria-labelledby="results-title" className="panel relative flex flex-col gap-4 overflow-hidden p-4">
      {!reduce && <BorderBeam size={120} duration={9} colorFrom="#EFE6D2" colorTo="#A89F8A" borderWidth={1} />}
      <div className="flex items-center justify-between">
        <h2 id="results-title" className="eyebrow">
          03 · Results
        </h2>
        <span className="num text-[11px] text-cream-dim">
          {model.n} × {c.id} · {direction === 'long' ? '▲ long' : '▼ short'}
        </span>
      </div>

      <div className="grid grid-cols-1 gap-3 min-[420px]:grid-cols-2" aria-live="polite">
        <Hero
          label="If target hits"
          value={r.netWin}
          tone="profit"
          formulaKey="win"
          sub={`${formatInt(r.targetTicks)} ticks @ ${price(r.targetPrice)}`}
          {...common}
        />
        <Hero
          label="If stop hits"
          value={r.noStop ? 0 : r.netLoss}
          tone="loss"
          formulaKey="loss"
          sub={r.noStop ? 'No stop: unlimited' : `${formatInt(r.stopTicks)} ticks @ ${price(r.stopPrice)}`}
          {...common}
        />
      </div>

      {warnings.length > 0 && (
        <ul
          className="flex flex-col gap-1 rounded-xl border border-cream/25 bg-bg/70 px-3 py-2 text-xs text-cream"
          role="status"
        >
          {warnings.map((w) => (
            <li key={w}>⚠ {w}</li>
          ))}
        </ul>
      )}

      <dl className="flex flex-col">
        <Row label="Target price" value={price(r.targetPrice)} k="targetPrice" {...common} />
        <Row label="Stop price" value={r.noStop ? 'none' : price(r.stopPrice)} k="stopPrice" {...common} />
        <Row
          label="Ticks to target / stop"
          value={
            <>
              <span className="text-profit">+{formatInt(r.targetTicks)}</span> /{' '}
              <span className="text-loss">
                {MINUS}
                {formatInt(r.stopTicks)}
              </span>
              <span className="ml-1 text-cream-dim">@ {formatTickValue(r.tickValue)}</span>
            </>
          }
          k="ticks"
          {...common}
        />
        <Row label="R:R planned / net" value={`${formatRR(r.plannedRR)}  /  ${formatRR(r.netRR)}`} k="rr" {...common} />
        <Row label="Breakeven win rate" value={formatPct(r.breakevenWinRate, 1)} k="breakeven" {...common} />
        {model.winRate !== null && (
          <Row
            label={`Expectancy @ ${Math.round(model.winRate * 100)}%`}
            value={r.expectancy === null ? '—' : `${r.expectancy >= 0 ? '▲' : '▼'} ${formatMoney(r.expectancy)}`}
            tone={r.expectancy === null ? undefined : r.expectancy >= 0 ? 'profit' : 'loss'}
            k="expectancy"
            {...common}
          />
        )}
        <Row label="Breakeven exit (fees)" value={price(r.breakevenPrice)} k="breakevenPrice" {...common} />
        <Row label="Notional" value={formatMoney(r.notional, { sign: false })} k="notional" {...common} />
        <Row
          label="$ per 1.00 move"
          value={formatMoney(r.dollarPerPointPosition, { sign: false })}
          k="perPoint"
          {...common}
        />
        <Row
          label="Account at risk"
          value={
            r.noStop
              ? 'unlimited'
              : model.account
                ? `${formatPct(r.riskPctOfAccount, 2)} (${formatLoss(r.netLoss)})`
                : 'set account'
          }
          tone={model.account ? undefined : 'muted'}
          k="riskPct"
          {...common}
        />
        <Row
          label="Max contracts for risk %"
          value={
            r.maxContracts === null ? (r.noStop ? 'needs a stop' : 'set account + risk') : formatInt(r.maxContracts)
          }
          tone={r.maxContracts === null ? 'muted' : undefined}
          k="maxContracts"
          {...common}
        />
        <Row label="Size equivalent" value={eqText} k="equivalent" {...common} />
      </dl>
    </section>
  )
}
