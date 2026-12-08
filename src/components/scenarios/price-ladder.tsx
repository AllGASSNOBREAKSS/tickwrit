import { useMemo, useState } from 'react'
import { Bar, BarChart, Cell, ReferenceLine, XAxis, YAxis } from 'recharts'
import { Segmented } from '@/components/common/segmented'
import { ChartContainer, ChartTooltip, type ChartConfig } from '@/components/ui/chart'
import type { TradeModel } from '@/hooks/use-trade'
import { priceLadder, type Direction } from '@/lib/calc'
import { MINUS, arrowFor, formatMoney, formatPrice, formatQty } from '@/lib/format'
import { cn } from '@/lib/utils'

const chartConfig = { pnl: { label: 'Net P&L', color: 'var(--cream)' } } satisfies ChartConfig

export function PriceLadder({ model, direction }: { model: TradeModel; direction: Direction }) {
  const [step, setStep] = useState('0.5')
  const c = model.contract
  const rows = useMemo(
    () =>
      priceLadder({
        contract: c,
        direction,
        entry: model.entry,
        contracts: model.n,
        stopPoints: model.result.noStop ? 0 : model.stop.points,
        targetPoints: model.target.points,
        feePerContract: model.fee,
        step: Number(step),
        maxR: 3,
      }),
    [c, direction, model.entry, model.n, model.stop.points, model.target.points, model.result.noStop, model.fee, step],
  )

  if (rows.length === 0) {
    return (
      <p className="py-8 text-center text-sm text-cream-dim">
        Set an entry, contracts and a stop (or target) to see the ladder.
      </p>
    )
  }

  const unitLabel = model.result.noStop
    ? '1R = target distance (no stop set)'
    : `1R = ${formatQty(model.stop.points, c.priceDecimals)} pts`
  const chartRows = [...rows]
    .reverse()
    .map((r) => ({ ...r, label: `${r.r > 0 ? '+' : r.r < 0 ? MINUS : ''}${Math.abs(r.r)}R` }))

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-xs text-cream-dim">
          Net P&L after fees if price moves {MINUS}3R to +3R. {unitLabel}.
        </p>
        <div className="w-56">
          <Segmented
            label="Ladder step"
            size="sm"
            value={step}
            onChange={setStep}
            options={[
              { value: '0.25', label: '0.25R' },
              { value: '0.5', label: '0.5R' },
              { value: '1', label: '1R' },
            ]}
          />
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)]">
        <div className="max-h-[420px] overflow-auto rounded-xl border border-line">
          <table className="w-full text-sm">
            <caption className="sr-only">Price ladder: net profit and loss at each R multiple</caption>
            <thead className="sticky top-0 bg-surface-2 text-left">
              <tr className="eyebrow">
                <th scope="col" className="px-3 py-2 font-normal">
                  R
                </th>
                <th scope="col" className="px-3 py-2 font-normal">
                  Price
                </th>
                <th scope="col" className="px-3 py-2 text-right font-normal">
                  Net P&L
                </th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr
                  key={r.r}
                  className={cn(
                    'num border-t border-line',
                    r.isEntry && 'bg-cream/5',
                    r.isBreakeven && 'outline outline-1 -outline-offset-1 outline-cream/40',
                  )}
                >
                  <td className="px-3 py-1.5 text-cream-dim">
                    {r.r > 0 ? '+' : r.r < 0 ? MINUS : ''}
                    {Math.abs(r.r)}R{r.isEntry && <span className="ml-1 text-[10px]">entry</span>}
                    {r.isBreakeven && <span className="ml-1 text-[10px] text-cream">≈ breakeven</span>}
                  </td>
                  <td className="px-3 py-1.5 text-cream">{formatPrice(c, r.price)}</td>
                  <td
                    className={cn(
                      'px-3 py-1.5 text-right',
                      r.pnl > 0 ? 'text-profit' : r.pnl < 0 ? 'text-loss' : 'text-cream',
                    )}
                  >
                    <span aria-hidden className="mr-1 text-[10px]">
                      {arrowFor(r.pnl)}
                    </span>
                    {formatMoney(r.pnl)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <ChartContainer config={chartConfig} className="aspect-auto h-[300px] w-full lg:h-[420px]">
          <BarChart data={chartRows} margin={{ top: 8, right: 8, bottom: 0, left: 8 }} accessibilityLayer>
            <XAxis
              dataKey="label"
              tickLine={false}
              axisLine={false}
              tick={{ fill: 'var(--cream-dim)', fontSize: 11 }}
              interval="preserveStartEnd"
            />
            <YAxis
              tickLine={false}
              axisLine={false}
              width={72}
              tick={{ fill: 'var(--cream-dim)', fontSize: 11 }}
              tickFormatter={(v: number) => formatMoney(v, { sign: false }).replace('.00', '')}
            />
            <ReferenceLine y={0} stroke="var(--cream)" strokeOpacity={0.3} />
            <ChartTooltip
              cursor={{ fill: 'var(--cream)', fillOpacity: 0.05 }}
              content={({ active, payload }) => {
                const p = payload?.[0]?.payload as (typeof chartRows)[number] | undefined
                if (!active || !p) return null
                return (
                  <div className="num rounded-lg border border-line bg-surface-2 px-2.5 py-1.5 text-xs">
                    <div className="text-cream-dim">
                      {p.label} @ {formatPrice(c, p.price)}
                    </div>
                    <div className={p.pnl >= 0 ? 'text-profit' : 'text-loss'}>
                      {arrowFor(p.pnl)} {formatMoney(p.pnl)}
                    </div>
                  </div>
                )
              }}
            />
            <Bar dataKey="pnl" radius={3} isAnimationActive={false}>
              {chartRows.map((r) => (
                <Cell
                  key={r.r}
                  fill={r.pnl >= 0 ? 'var(--profit)' : 'var(--loss)'}
                  fillOpacity={r.isBreakeven ? 1 : 0.75}
                />
              ))}
            </Bar>
          </BarChart>
        </ChartContainer>
      </div>
    </div>
  )
}
