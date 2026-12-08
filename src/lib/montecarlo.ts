/**
 * Seeded Monte Carlo session simulator. Pure, deterministic for a given seed.
 * Runs in a Web Worker (montecarlo.worker.ts) so the UI never blocks.
 */

export interface SimInput {
  tradesPerDay: number
  days: number
  /** Fraction 0..1 */
  winRate: number
  /** Net $ on a winning trade (after fees). */
  netWin: number
  /** Net $ lost on a losing trade (positive number, after fees). */
  netLoss: number
  runs?: number
  seed?: number
}

export interface SimResult {
  /** Per day (index 0 = start, 0 P&L): percentiles of cumulative P&L across runs. */
  curve: { day: number; p5: number; p50: number; p95: number }[]
  chanceGreen: number
  medianFinal: number
  /** Max peak-to-trough drawdown in $, as a positive number. */
  drawdownMedian: number
  drawdown95: number
  /** Longest run of consecutive losing trades. */
  losingStreakMedian: number
  losingStreakWorst: number
  runs: number
  trades: number
}

/** mulberry32: small, fast, good-enough PRNG for simulation. */
export function mulberry32(seed: number): () => number {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

/** Linear-interpolated percentile of a sorted array (q in 0..1). */
export function percentile(sorted: readonly number[], q: number): number {
  if (sorted.length === 0) return 0
  const pos = (sorted.length - 1) * q
  const lo = Math.floor(pos)
  const hi = Math.ceil(pos)
  const a = sorted[lo] ?? 0
  const b = sorted[hi] ?? a
  return a + (b - a) * (pos - lo)
}

const MAX_TRADES = 100_000

export function simulate(input: SimInput): SimResult {
  const runs = Math.max(1, Math.min(10_000, Math.floor(input.runs ?? 1000)))
  const tpd = Math.max(1, Math.floor(input.tradesPerDay))
  const days = Math.max(1, Math.floor(input.days))
  const trades = Math.min(MAX_TRADES, tpd * days)
  const p = Math.min(1, Math.max(0, input.winRate))
  // Work in integer cents so sums never drift.
  const win = Math.round(input.netWin * 100)
  const loss = Math.round(Math.abs(input.netLoss) * 100)
  const rand = mulberry32(input.seed ?? 42)

  const dayCount = Math.ceil(trades / tpd)
  const byDay: number[][] = Array.from({ length: dayCount + 1 }, () => new Array<number>(runs))
  const finals = new Array<number>(runs)
  const dds = new Array<number>(runs)
  const streaks = new Array<number>(runs)

  for (let r = 0; r < runs; r++) {
    let eq = 0
    let peak = 0
    let maxDD = 0
    let streak = 0
    let worst = 0
    const day0 = byDay[0]
    if (day0) day0[r] = 0
    for (let t = 1; t <= trades; t++) {
      if (rand() < p) {
        eq += win
        streak = 0
      } else {
        eq -= loss
        streak++
        if (streak > worst) worst = streak
      }
      if (eq > peak) peak = eq
      if (peak - eq > maxDD) maxDD = peak - eq
      if (t % tpd === 0 || t === trades) {
        const row = byDay[Math.ceil(t / tpd)]
        if (row) row[r] = eq
      }
    }
    finals[r] = eq
    dds[r] = maxDD
    streaks[r] = worst
  }

  const asc = (a: number, b: number) => a - b
  const curve = byDay.map((vals, day) => {
    const s = [...vals].sort(asc)
    return {
      day,
      p5: Math.round(percentile(s, 0.05)) / 100,
      p50: Math.round(percentile(s, 0.5)) / 100,
      p95: Math.round(percentile(s, 0.95)) / 100,
    }
  })
  const fs = [...finals].sort(asc)
  const ds = [...dds].sort(asc)
  const ss = [...streaks].sort(asc)

  return {
    curve,
    chanceGreen: finals.filter((f) => f > 0).length / runs,
    medianFinal: Math.round(percentile(fs, 0.5)) / 100,
    drawdownMedian: Math.round(percentile(ds, 0.5)) / 100,
    drawdown95: Math.round(percentile(ds, 0.95)) / 100,
    losingStreakMedian: Math.round(percentile(ss, 0.5)),
    losingStreakWorst: ss[ss.length - 1] ?? 0,
    runs,
    trades,
  }
}
