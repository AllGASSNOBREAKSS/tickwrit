import { Scan } from 'loading-dev'
import { useEffect, useRef, useState } from 'react'
import { Area, ComposedChart, Line, ReferenceLine, XAxis, YAxis } from 'recharts'
import { NumberField } from '@/components/common/number-field'
import { ChartContainer, ChartTooltip, type ChartConfig } from '@/components/ui/chart'
import type { TradeModel } from '@/hooks/use-trade'
import type { SimResult } from '@/lib/montecarlo'
import type { WorkerRequest, WorkerResponse } from '@/lib/montecarlo.worker'
import { formatLoss, formatMoney, formatPct } from '@/lib/format'
import { cn } from '@/lib/utils'

const chartConfig = {
  band: { label: '5th–95th percentile', color: 'var(--cream-dim)' },
  p50: { label: 'Median', color: 'var(--cream)' },
} satisfies ChartConfig

const RUNS = 1000

function Stat({ label, value, tone }: { label: string; value: string; tone?: 'profit' | 'loss' }) {
  return (
    <div className="rounded-xl border border-line bg-bg/60 px-3 py-2.5">
      <div className="eyebrow">{label}</div>
      <div
        className={cn(
          'num mt-0.5 text-lg',
          tone === 'profit' ? 'text-profit' : tone === 'loss' ? 'text-loss' : 'text-cream',
        )}
      >
        {value}
      </div>
    </div>
  )
}

export function SessionSim({ model }: { model: TradeModel }) {
  const [tpd, setTpd] = useState('3')
  const [days, setDays] = useState('20')
  const [wr, setWr] = useState(String(model.winRate !== null ? Math.round(model.winRate * 100) : 50))
  const [seed, setSeed] = useState(42)
  const [result, setResult] = useState<SimResult | null>(null)
  const [running, setRunning] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const workerRef = useRef<Worker | null>(null)
  const reqId = useRef(0)

  const r = model.result
  const ready = !r.noStop && r.netLoss > 0 && model.n > 0 && model.target.points > 0

  useEffect(() => () => workerRef.current?.terminate(), [])

  const run = () => {
    if (!ready) return
    if (!workerRef.current) {
      workerRef.current = new Worker(new URL('../../lib/montecarlo.worker.ts', import.meta.url), { type: 'module' })
    }
    const w = workerRef.current
    const id = ++reqId.current
    setRunning(true)
    setError(null)
    w.onmessage = (e: MessageEvent<WorkerResponse>) => {
      if (e.data.id !== reqId.current) return
      setRunning(false)
      if ('error' in e.data) setError(e.data.error)
      else setResult(e.data.result)
    }
    const msg: WorkerRequest = {
      id,
      input: {
        tradesPerDay: Math.max(1, Math.min(100, Number(tpd) || 1)),
        days: Math.max(1, Math.min(500, Number(days) || 1)),
        winRate: Math.max(0, Math.min(100, Number(wr) || 0)) / 100,
        netWin: r.netWin,
        netLoss: r.netLoss,
        runs: RUNS,
        seed,
      },
    }
    w.postMessage(msg)
  }

  const chartData = result?.curve.map((d) => ({ ...d, band: [d.p5, d.p95] as [number, number] })) ?? []

  return (
    <div className="flex flex-col gap-4">
      <p className="text-xs text-cream-dim">
        {RUNS.toLocaleString()} seeded Monte Carlo runs using this trade's net win ({formatMoney(r.netWin)}) and net
        loss ({formatLoss(r.netLoss)}). Every trade hits target or stop; no partials, no slippage.
      </p>
      <div className="grid grid-cols-2 items-end gap-3 sm:grid-cols-5">
        <NumberField label="Trades / day" value={tpd} onChange={setTpd} step={1} min={1} decimals={0} />
        <NumberField label="Days" value={days} onChange={setDays} step={1} min={1} decimals={0} />
        <NumberField label="Win rate" value={wr} onChange={setWr} step={1} min={0} decimals={0} suffix="%" />
        <NumberField
          label="Seed"
          value={String(seed)}
          onChange={(v) => setSeed(Number(v) || 0)}
          step={1}
          decimals={0}
        />
        <button
          type="button"
          onClick={run}
          disabled={!ready || running}
          className="col-span-2 flex h-[42px] items-center justify-center gap-2 rounded-xl border border-cream bg-cream px-4 font-display text-sm tracking-widest text-bg transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-40 sm:col-span-1"
        >
          {running ? <Scan size={18} color="var(--bg)" /> : null}
          {running ? 'RUNNING' : 'RUN'}
        </button>
      </div>
      {!ready && <p className="text-xs text-cream">⚠ Needs a target, a stop and at least 1 contract.</p>}
      {error && <p className="text-xs text-loss">Simulation failed: {error}</p>}

      <div className="relative min-h-[300px]" aria-busy={running}>
        {running && (
          <div className="absolute inset-0 z-10 grid place-items-center rounded-xl bg-bg/60" role="status">
            <span className="flex flex-col items-center gap-2 text-xs text-cream-dim">
              <Scan size={36} color="var(--cream)" />
              Simulating {RUNS.toLocaleString()} sessions…
            </span>
          </div>
        )}
        {result ? (
          <div className="flex flex-col gap-4">
            <div className="grid grid-cols-2 gap-3 md:grid-cols-5">
              <Stat
                label="Chance green"
                value={formatPct(result.chanceGreen)}
                tone={result.chanceGreen >= 0.5 ? 'profit' : 'loss'}
              />
              <Stat
                label="Median end"
                value={formatMoney(result.medianFinal)}
                tone={result.medianFinal >= 0 ? 'profit' : 'loss'}
              />
              <Stat label="Max DD (median)" value={formatLoss(result.drawdownMedian)} tone="loss" />
              <Stat label="Max DD (95th)" value={formatLoss(result.drawdown95)} tone="loss" />
              <Stat
                label="Losing streak"
                value={`${result.losingStreakMedian} med · ${result.losingStreakWorst} worst`}
              />
            </div>
            <ChartContainer config={chartConfig} className="aspect-auto h-[300px] w-full">
              <ComposedChart data={chartData} margin={{ top: 8, right: 8, bottom: 0, left: 8 }} accessibilityLayer>
                <XAxis
                  dataKey="day"
                  tickLine={false}
                  axisLine={false}
                  tick={{ fill: 'var(--cream-dim)', fontSize: 11 }}
                  label={{ value: 'day', position: 'insideBottomRight', fill: 'var(--cream-dim)', fontSize: 11 }}
                />
                <YAxis
                  tickLine={false}
                  axisLine={false}
                  width={80}
                  tick={{ fill: 'var(--cream-dim)', fontSize: 11 }}
                  tickFormatter={(v: number) => formatMoney(v).replace('.00', '')}
                />
                <ReferenceLine y={0} stroke="var(--cream)" strokeOpacity={0.3} />
                <ChartTooltip
                  content={({ active, payload }) => {
                    const p = payload?.[0]?.payload as (typeof chartData)[number] | undefined
                    if (!active || !p) return null
                    return (
                      <div className="num rounded-lg border border-line bg-surface-2 px-2.5 py-1.5 text-xs">
                        <div className="text-cream-dim">Day {p.day}</div>
                        <div>95th {formatMoney(p.p95)}</div>
                        <div>median {formatMoney(p.p50)}</div>
                        <div>5th {formatMoney(p.p5)}</div>
                      </div>
                    )
                  }}
                />
                <Area dataKey="band" stroke="none" fill="var(--cream)" fillOpacity={0.12} isAnimationActive={false} />
                <Line dataKey="p50" stroke="var(--cream)" strokeWidth={2} dot={false} isAnimationActive={false} />
              </ComposedChart>
            </ChartContainer>
            <p className="text-[11px] text-cream-dim">
              Shaded band: 5th–95th percentile of cumulative P&L across runs. Line: median.{' '}
              {result.trades.toLocaleString()} trades per run.
            </p>
          </div>
        ) : (
          !running && <p className="py-16 text-center text-sm text-cream-dim">Set your session and press RUN.</p>
        )}
      </div>
    </div>
  )
}
