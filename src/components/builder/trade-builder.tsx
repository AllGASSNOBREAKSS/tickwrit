import type { Dispatch } from 'react'
import { LineField } from '@/components/common/line-field'
import { NotchedRail, RAIL } from '@/components/common/notched-rail'
import type { TradeAction, TradeModel, TradeState } from '@/hooks/use-trade'
import { RR_PRESETS, levelPrice, type Direction, type DistanceResult, type Side } from '@/lib/calc'
import { formatInt, formatMoney, formatPrice, formatQty, formatRR, to32nds } from '@/lib/format'
import { sizeName } from '@/lib/labels'
import { cn } from '@/lib/utils'

const QUICK_CONTRACTS = [1, 2, 3, 5, 10] as const
const UNIT = { points: ' pts', ticks: ' ticks', price: '' } as const

/** 02 · BUILD THE TRADE */
export function TradeBuilder({
  state,
  model,
  dispatch,
  skin,
  onEditFees,
}: {
  state: TradeState
  model: TradeModel
  dispatch: Dispatch<TradeAction>
  skin: string
  onEditFees: () => void
}) {
  const c = model.contract
  const r = model.result
  const price = (p: number | null) =>
    p === null ? '—' : c.quote32nds ? `${formatPrice(c, p)} (${to32nds(p)})` : formatPrice(c, p)

  const distStep = state.mode === 'ticks' ? 1 : c.tickSize
  const distDecimals = state.mode === 'ticks' ? 0 : c.priceDecimals
  /** A side is "derived" when an R:R preset computes it from the fixed side. */
  const derived = (side: Side) => state.preset !== null && state.lock !== side

  const sideHint = (side: Side, d: DistanceResult) => {
    if (d.points === 0) return side === 'stop' ? 'no stop · risk is unlimited' : 'no target set'
    const level = model.entry > 0 ? levelPrice(model.entry, d.points, state.direction, side) : null
    const parts = [
      state.mode !== 'points' ? `${formatQty(d.points, c.priceDecimals)} pts` : null,
      state.mode !== 'ticks' ? `${formatInt(d.ticks)} ticks` : null,
      state.mode !== 'price' ? `${side} at ${price(level)}` : null,
    ].filter(Boolean)
    return parts.join(' · ')
  }
  const sideWarning = (side: Side, d: DistanceResult) => {
    const above = (state.direction === 'long') === (side === 'target')
    if (d.wrongSide)
      return `${side === 'target' ? 'Target' : 'Stop'} must be ${above ? 'above' : 'below'} entry for a ${state.direction}.`
    if (d.snapped) return `Snapped to ${formatQty(d.points, c.priceDecimals)} pts (${formatInt(d.ticks)} ticks).`
    return undefined
  }
  const distLabel = (side: Side) => {
    const base = side === 'stop' ? 'Stop' : 'Target'
    const kind = state.mode === 'price' ? 'price' : 'distance'
    return derived(side) ? `${base} (from R:R)` : `${base} ${kind}`
  }

  return (
    <section aria-labelledby="build-title" className={`card ${skin} flex flex-col gap-6 px-5 py-6 sm:px-[26px]`}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 id="build-title" className="tab-label">
          02 · Build the trade
        </h2>
        <span className="text-xs text-cream-dim">every field updates the receipt live</span>
      </div>

      <div className="flex flex-wrap items-end justify-between gap-[18px]">
        <div className="flex min-w-0 flex-col gap-1">
          <span className="font-display text-[clamp(52px,9vw,72px)] leading-[.9] tracking-[.02em]">{c.id}</span>
          <span className="text-sm text-cream-dim">
            {c.name} · {formatMoney(c.multiplier, { sign: false })} per point
          </span>
        </div>
        {model.family.length > 1 && (
          <NotchedRail
            label={`${c.family} contract size`}
            size={RAIL.size}
            value={c.id}
            onChange={(id) => dispatch({ type: 'contract', id })}
            className="w-full sm:w-auto"
            style={{ minWidth: Math.min(130 * model.family.length, 390) }}
            options={model.family.map((f) => ({
              value: f.id,
              label: `${sizeName(f)} · ${f.id}`,
            }))}
          />
        )}
      </div>

      <div className="flex flex-col gap-2">
        <span className="field-label" id="dir-label">
          Direction
        </span>
        <NotchedRail<Direction>
          label="Direction"
          size={RAIL.direction}
          value={state.direction}
          onChange={(v) => dispatch({ type: 'direction', value: v })}
          spread
          glow
          options={[
            { value: 'long', label: '▲ LONG', ariaLabel: 'Long', tone: 'profit' },
            { value: 'short', label: '▼ SHORT', ariaLabel: 'Short', tone: 'loss' },
          ]}
        />
      </div>

      <div className="grid grid-cols-[repeat(auto-fit,minmax(220px,1fr))] gap-[22px]">
        <LineField
          big
          label="Entry · ref price"
          value={state.entry}
          onChange={(v) => dispatch({ type: 'entry', value: v })}
          step={c.tickSize}
          decimals={c.priceDecimals}
          keyLabels={['Entry down one tick', 'Entry up one tick']}
          hint={
            <>
              ± one tick ({c.tickSize}) per press · not live, edit me
              {c.quote32nds && model.entry > 0 && <span className="ml-1 text-cream">= {to32nds(model.entry)}</span>}
            </>
          }
          warning={model.entrySnapped ? `Not on a ${c.tickSize} tick. Using ${price(model.entry)}.` : undefined}
        />

        <div className="flex min-w-0 flex-col gap-2">
          <LineField
            big
            label="Contracts"
            value={state.contracts}
            onChange={(v) => dispatch({ type: 'contracts', value: v.replace(/[^\d]/g, '') })}
            step={1}
            min={1}
            decimals={0}
            keyLabels={['One fewer contract', 'One more contract']}
            warning={model.n === 0 ? 'Enter at least 1 contract.' : undefined}
          />
          <div className="flex gap-1.5" role="group" aria-label="Quick contract counts">
            {QUICK_CONTRACTS.map((q) => (
              <button
                key={q}
                type="button"
                onClick={() => dispatch({ type: 'contracts', value: String(q) })}
                aria-pressed={model.n === q}
                className={cn(
                  'key h-[26px] flex-1 rounded-[3px] text-xs',
                  model.n === q ? 'text-cream' : 'text-cream-dim',
                )}
                style={{ borderColor: model.n === q ? 'var(--cream)' : undefined }}
              >
                {q}
              </button>
            ))}
          </div>
        </div>

        <LineField
          big
          tone="loss"
          label={distLabel('stop')}
          value={state.stop}
          onChange={(v) => dispatch({ type: 'stop', value: v })}
          step={derived('stop') ? undefined : distStep}
          decimals={distDecimals}
          suffix={UNIT[state.mode]}
          keyLabels={['Tighter stop', 'Wider stop']}
          hint={sideHint('stop', model.stop)}
          warning={sideWarning('stop', model.stop)}
        />

        <LineField
          big
          tone="profit"
          label={distLabel('target')}
          value={state.target}
          onChange={(v) => dispatch({ type: 'target', value: v })}
          step={derived('target') ? undefined : distStep}
          decimals={distDecimals}
          suffix={UNIT[state.mode]}
          keyLabels={['Closer target', 'Further target']}
          hint={sideHint('target', model.target)}
          warning={sideWarning('target', model.target)}
        />
      </div>

      <div className="flex flex-col gap-2">
        <div className="flex flex-wrap justify-between gap-x-3 gap-y-1">
          <span className="field-label">Risk : reward</span>
          <button
            type="button"
            onClick={onEditFees}
            className="text-[11px] text-cream-dim underline decoration-cream/25 underline-offset-2 hover:text-cream"
          >
            fees {formatMoney(model.fee, { sign: false })} round turn / contract · edit
          </button>
        </div>
        <NotchedRail
          label="Risk to reward preset"
          size={RAIL.rr}
          value={state.preset === null ? null : String(state.preset)}
          onChange={(v) => dispatch({ type: 'preset', value: Number(v) })}
          options={RR_PRESETS.map((p) => ({ value: String(p), label: `1:${p}`, ariaLabel: `1 to ${p}` }))}
        />
        <span className="text-xs text-cream-dim">
          {state.preset === null ? 'custom' : `preset keeps the ${state.lock} fixed`} · planned {formatRR(r.plannedRR)}{' '}
          · after fees {formatRR(r.netRR)}
        </span>
      </div>
    </section>
  )
}
