import { Lock, Unlock } from 'lucide-react'
import type { Dispatch } from 'react'
import { NumberField } from '@/components/common/number-field'
import { Segmented } from '@/components/common/segmented'
import { Slider } from '@/components/ui/slider'
import type { TradeAction, TradeModel, TradeState } from '@/hooks/use-trade'
import { RR_PRESETS, levelPrice, type DistanceMode, type DistanceResult, type Side } from '@/lib/calc'
import { formatInt, formatPrice, formatQty, to32nds } from '@/lib/format'
import { cn } from '@/lib/utils'
import { DirectionToggle } from './direction-toggle'

const QUICK_CONTRACTS = [1, 2, 3, 5, 10] as const
const MODE_SUFFIX: Record<DistanceMode, string> = { points: 'pts', ticks: 'ticks', price: 'price' }

export function TradeBuilder({
  state,
  model,
  dispatch,
}: {
  state: TradeState
  model: TradeModel
  dispatch: Dispatch<TradeAction>
}) {
  const c = model.contract
  const price = (p: number | null) =>
    p === null ? '—' : c.quote32nds ? `${formatPrice(c, p)} (${to32nds(p)})` : formatPrice(c, p)

  const distanceStep = state.mode === 'ticks' ? 1 : c.tickSize
  const distanceDecimals = state.mode === 'ticks' ? 0 : c.priceDecimals

  const describe = (side: Side, d: DistanceResult) => {
    if (d.points === 0) return null
    const level = model.entry > 0 ? levelPrice(model.entry, d.points, state.direction, side) : null
    const parts = [
      state.mode !== 'points' ? `${formatQty(d.points, c.priceDecimals)} pts` : null,
      state.mode !== 'ticks' ? `${formatInt(d.ticks)} ticks` : null,
      state.mode !== 'price' ? `@ ${price(level)}` : null,
    ].filter(Boolean)
    return `= ${parts.join(' · ')}`
  }

  const warn = (side: Side, d: DistanceResult, raw: string) => {
    const above = (state.direction === 'long') === (side === 'target')
    if (d.wrongSide)
      return `${side === 'target' ? 'Target' : 'Stop'} must be ${above ? 'above' : 'below'} entry for a ${state.direction}.`
    if (d.snapped)
      return `Snapped to the nearest tick: ${formatQty(d.points, c.priceDecimals)} pts (${formatInt(d.ticks)} ticks).`
    if (side === 'stop' && d.points === 0)
      return raw.trim() === '' || Number(raw) === 0 ? 'No stop: risk is unlimited.' : null
    return null
  }

  const fixedSide = state.lock
  const fee = model.fee

  return (
    <section aria-labelledby="builder-title" className="panel flex flex-col gap-5 p-4">
      <h2 id="builder-title" className="eyebrow">
        02 · Trade
      </h2>

      <DirectionToggle value={state.direction} onChange={(v) => dispatch({ type: 'direction', value: v })} />

      <div className="grid gap-4 sm:grid-cols-2">
        <NumberField
          label="Entry price"
          value={state.entry}
          onChange={(v) => dispatch({ type: 'entry', value: v })}
          step={c.tickSize}
          decimals={c.priceDecimals}
          hint={
            <>
              Reference price, not live. Edit me.
              {c.quote32nds && model.entry > 0 && <span className="num ml-1 text-cream">= {to32nds(model.entry)}</span>}
            </>
          }
          warning={model.entrySnapped ? `Not on a ${c.tickSize} tick. Using ${price(model.entry)}.` : undefined}
        />
        <div className="flex flex-col gap-1.5">
          <NumberField
            label="Contracts"
            value={state.contracts}
            onChange={(v) => dispatch({ type: 'contracts', value: v.replace(/[^\d]/g, '') })}
            step={1}
            min={1}
            decimals={0}
            warning={model.n === 0 ? 'Enter at least 1 contract.' : undefined}
          />
          <div className="flex flex-wrap gap-1.5" role="group" aria-label="Quick contract counts">
            {QUICK_CONTRACTS.map((q) => (
              <button
                key={q}
                type="button"
                onClick={() => dispatch({ type: 'contracts', value: String(q) })}
                aria-pressed={model.n === q}
                className={cn(
                  'num min-w-9 rounded-lg border px-2 py-0.5 text-xs transition-colors',
                  model.n === q
                    ? 'border-cream bg-cream text-bg'
                    : 'border-line text-cream-dim hover:border-cream/40 hover:text-cream',
                )}
              >
                {q}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="flex flex-col gap-1.5">
        <span className="eyebrow">Distance in</span>
        <Segmented
          label="Distance mode"
          value={state.mode}
          onChange={(v) => dispatch({ type: 'mode', value: v })}
          options={[
            { value: 'points', label: 'Points' },
            { value: 'ticks', label: 'Ticks' },
            { value: 'price', label: 'Price' },
          ]}
        />
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <NumberField
          label={
            <span className="inline-flex items-center gap-1.5">
              <span aria-hidden className="text-profit">
                ▲
              </span>{' '}
              Target
              {state.preset !== null && fixedSide === 'target' && <Lock className="size-3" aria-label="fixed" />}
            </span>
          }
          value={state.target}
          onChange={(v) => dispatch({ type: 'target', value: v })}
          step={distanceStep}
          decimals={distanceDecimals}
          suffix={MODE_SUFFIX[state.mode]}
          hint={describe('target', model.target)}
          warning={warn('target', model.target, state.target) ?? undefined}
        />
        <NumberField
          label={
            <span className="inline-flex items-center gap-1.5">
              <span aria-hidden className="text-loss">
                ▼
              </span>{' '}
              Stop
              {state.preset !== null && fixedSide === 'stop' && <Lock className="size-3" aria-label="fixed" />}
            </span>
          }
          value={state.stop}
          onChange={(v) => dispatch({ type: 'stop', value: v })}
          step={distanceStep}
          decimals={distanceDecimals}
          suffix={MODE_SUFFIX[state.mode]}
          hint={describe('stop', model.stop)}
          warning={warn('stop', model.stop, state.stop) ?? undefined}
        />
      </div>

      <div className="flex flex-col gap-1.5">
        <div className="flex items-center justify-between gap-2">
          <span className="eyebrow">Reward : risk</span>
          <button
            type="button"
            onClick={() => dispatch({ type: 'lock', value: fixedSide === 'stop' ? 'target' : 'stop' })}
            className="inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 text-[11px] text-cream-dim transition-colors hover:text-cream"
            aria-label={`Fixed: ${fixedSide === 'stop' ? 'Stop' : 'Target'}. Click to fix the ${fixedSide === 'stop' ? 'target' : 'stop'} instead.`}
          >
            {state.preset === null ? (
              <Unlock className="size-3" aria-hidden />
            ) : (
              <Lock className="size-3" aria-hidden />
            )}
            Fixed: <span className="text-cream">{fixedSide === 'stop' ? 'Stop' : 'Target'}</span>
          </button>
        </div>
        <Segmented
          label="Reward to risk preset"
          size="sm"
          value={state.preset === null ? 'custom' : String(state.preset)}
          onChange={(v) => dispatch({ type: 'preset', value: v === 'custom' ? null : Number(v) })}
          options={[
            ...RR_PRESETS.map((r) => ({ value: String(r), label: `1:${r}` })),
            { value: 'custom', label: 'Custom' },
          ]}
        />
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <NumberField
          label="Round-turn / contract"
          value={String(fee)}
          onChange={(v) => dispatch({ type: 'fee', value: v })}
          prefix="$"
          hint={`Varies by broker, set yours. Saved for ${c.size} contracts.`}
        />
        <NumberField
          label="Account size"
          value={state.account}
          onChange={(v) => dispatch({ type: 'account', value: v })}
          prefix="$"
          placeholder="optional"
        />
        <NumberField
          label="Risk per trade"
          value={state.riskPct}
          onChange={(v) => dispatch({ type: 'riskPct', value: v })}
          suffix="%"
          placeholder="optional"
        />
      </div>

      <div className="flex flex-col gap-2">
        <div className="flex items-center justify-between">
          <span className="eyebrow" id="winrate-label">
            Win rate
          </span>
          <span className="flex items-center gap-2">
            <span className="num text-sm text-cream">{state.winRate === null ? '— not set' : `${state.winRate}%`}</span>
            {state.winRate !== null && (
              <button
                type="button"
                className="text-[11px] text-cream-dim underline underline-offset-2 hover:text-cream"
                onClick={() => dispatch({ type: 'winRate', value: null })}
              >
                clear
              </button>
            )}
          </span>
        </div>
        <Slider
          aria-labelledby="winrate-label"
          thumbLabel="Win rate percent"
          min={1}
          max={99}
          step={1}
          value={[state.winRate ?? 50]}
          onValueChange={([v]) => dispatch({ type: 'winRate', value: v ?? null })}
          className={cn(state.winRate === null && 'opacity-50')}
        />
      </div>
    </section>
  )
}
