import { motion } from 'motion/react'
import type { TradeModel } from '@/hooks/use-trade'
import { useGlide, type Theme } from '@/hooks/use-prefs'
import type { Direction } from '@/lib/calc'
import { formatMoney, formatPrice, formatRR } from '@/lib/format'

/** Reference canvas the background is drawn on; it stretches to the page. */
const W = 1440
const H = 1560
const pctY = (y: number) => `${(y / H) * 100}%`

/** ~72 faint candles from a seeded random walk (cream only, never green/red). */
const CHART = (() => {
  let seed = 11
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647
  let y = 1150
  const candles: { x: number; top: number; h: number; wickTop: number; wickH: number; down: boolean }[] = []
  const closes: number[] = []
  for (let i = 0; i < 72; i++) {
    const o = y
    const c = Math.min(1380, Math.max(220, o + (rnd() - 0.56) * 70))
    y = c
    const hi = Math.min(o, c) - rnd() * 34
    const lo = Math.max(o, c) + rnd() * 34
    candles.push({
      x: (i / 72) * 100 + 0.6,
      top: Math.min(o, c),
      h: Math.max(3, Math.abs(o - c)),
      wickTop: hi,
      wickH: lo - hi,
      down: c < o,
    })
    closes.push(c)
  }
  let acc = 0
  const vwap = closes
    .map((c, i) => {
      acc += c
      const avg = (acc / (i + 1)) * 0.5 + c * 0.5
      return `${i ? 'L' : 'M'}${((i / 72) * W + 12).toFixed(1)} ${avg.toFixed(1)}`
    })
    .join(' ')
  return { candles, vwap }
})()

const GRID_Y = [200, 360, 520, 680, 840, 1000, 1160, 1320]
const STRIPS: [left: string, top: number, rot: number][] = [
  ['4%', 150, -8],
  ['80%', 70, 6],
  ['10%', 930, 5],
  ['84%', 820, -5],
  ['44%', 1180, -3],
  ['58%', 380, 8],
]

function ChartBg({ model }: { model: TradeModel }) {
  const c = model.contract
  const unit = model.stop.points > 0 ? model.stop.points : c.tickSize * 20
  return (
    <>
      {GRID_Y.map((gy) => (
        <div key={gy} className="absolute inset-x-0 border-t border-dashed border-cream/6" style={{ top: pctY(gy) }}>
          <span className="num absolute -top-[9px] right-3 bg-bg px-1.5 text-[11px] text-cream/22">
            {model.entry > 0 ? formatPrice(c, model.entry + ((760 - gy) / 160) * unit) : ''}
          </span>
        </div>
      ))}
      {CHART.candles.map((cd, i) => (
        <div key={i}>
          <div
            className="absolute w-px bg-cream/13"
            style={{ left: `calc(${cd.x}% + 3px)`, top: pctY(cd.wickTop), height: pctY(cd.wickH) }}
          />
          <div
            className="absolute box-border w-[7px] border border-cream/17"
            style={{
              left: `${cd.x}%`,
              top: pctY(cd.top),
              height: pctY(cd.h),
              background: cd.down ? 'rgba(239,230,210,.12)' : 'transparent',
            }}
          />
        </div>
      ))}
      <svg
        width="100%"
        height="100%"
        viewBox={`0 0 ${W} ${H}`}
        preserveAspectRatio="none"
        className="absolute inset-0"
        fill="none"
      >
        <path
          d={CHART.vwap}
          stroke="rgba(239,230,210,.22)"
          strokeWidth="1.2"
          strokeDasharray="6 6"
          vectorEffect="non-scaling-stroke"
        />
      </svg>
    </>
  )
}

function ReceiptBg({ model, direction }: { model: TradeModel; direction: Direction }) {
  const c = model.contract
  const r = model.result
  return (
    <>
      {STRIPS.map(([l, t, rot]) => (
        <div
          key={`${l}${t}`}
          className="absolute box-border flex w-[210px] flex-col gap-4 border-y-2 border-dashed border-cream/12 bg-cream/[.035] px-5 py-[26px] text-sm text-cream/13"
          style={{ left: l, top: pctY(t), height: 470, transform: `rotate(${rot}deg)` }}
        >
          <span className="font-display text-xl">TICKWRIT</span>
          <span>
            {model.n} × {c.id} {direction === 'long' ? 'LONG' : 'SHORT'}
          </span>
          <span>@ {formatPrice(c, model.entry)}</span>
          <span className="border-t border-dashed border-cream/12" />
          <span>NET {formatMoney(r.netWin)}</span>
          <span>{formatRR(r.netRR)} R</span>
          <span
            className="mt-auto h-[30px]"
            style={{
              background:
                'repeating-linear-gradient(90deg, rgba(239,230,210,.13) 0 2px, transparent 2px 4px, rgba(239,230,210,.13) 4px 5px, transparent 5px 9px)',
            }}
          />
        </div>
      ))}
    </>
  )
}

function LedgerBg() {
  return (
    <div
      className="absolute inset-0"
      style={{
        backgroundImage:
          'repeating-linear-gradient(180deg, transparent 0 35px, rgba(239,230,210,.05) 35px 36px), linear-gradient(90deg, transparent 56px, rgba(239,230,210,.12) 56px 57px, transparent 57px 61px, rgba(239,230,210,.12) 61px 62px, transparent 62px)',
      }}
    >
      <div className="absolute inset-y-0 right-[180px] w-px bg-cream/7" />
      <div className="absolute inset-y-0 right-[330px] w-px bg-cream/7" />
      <div className="absolute top-10 right-16 origin-top-right -rotate-90 font-display text-[120px] whitespace-nowrap text-cream/[.035]">
        GENERAL LEDGER
      </div>
    </div>
  )
}

/** The page background for the active theme. Fades + rises in when the theme changes, never on input changes. */
export function ThemeBackground({
  theme,
  model,
  direction,
}: {
  theme: Theme
  model: TradeModel
  direction: Direction
}) {
  const glide = useGlide()
  return (
    <motion.div
      key={theme}
      aria-hidden
      className="pointer-events-none absolute inset-0"
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={glide(1)}
    >
      {theme === 'chart' && <ChartBg model={model} />}
      {theme === 'receipt' && <ReceiptBg model={model} direction={direction} />}
      {theme === 'ledger' && <LedgerBg />}
    </motion.div>
  )
}
