import { describe, expect, it } from 'vitest'
import { familyOf, getContract } from '@/data/contracts'
import type { Contract } from '@/data/contracts.schema'
import {
  applyRatio,
  computeTrade,
  fromPoints,
  isOnTick,
  levelPrice,
  priceLadder,
  sizeEquivalents,
  snapPrice,
  tickValueOf,
  toDistance,
  type TradeInput,
} from '@/lib/calc'
import { mulberry32, percentile, simulate } from '@/lib/montecarlo'

function C(id: string): Contract {
  const c = getContract(id)
  if (!c) throw new Error(`missing contract ${id}`)
  return c
}

function trade(partial: Partial<TradeInput> & { contract: Contract }): ReturnType<typeof computeTrade> {
  return computeTrade({
    direction: 'long',
    entry: partial.contract.referencePrice,
    contracts: 1,
    targetPoints: 0,
    stopPoints: 0,
    feePerContract: 0,
    ...partial,
  })
}

describe('brief hand-checked cases', () => {
  it('1 NQ, 20-pt target → +$400.00', () => {
    expect(trade({ contract: C('NQ'), targetPoints: 20, stopPoints: 10 }).netWin).toBe(400)
  })

  it('3 MNQ, 40-pt target, 20-pt stop, $1.24 fee → netWin $236.28, netLoss $123.72', () => {
    const r = trade({ contract: C('MNQ'), contracts: 3, targetPoints: 40, stopPoints: 20, feePerContract: 1.24 })
    expect(r.grossWin).toBe(240)
    expect(r.grossLoss).toBe(120)
    expect(r.fees).toBe(3.72)
    expect(r.netWin).toBe(236.28)
    expect(r.netLoss).toBe(123.72)
  })

  it('1 MGC, $5.00 target → +$50.00', () => {
    expect(trade({ contract: C('MGC'), targetPoints: 5, stopPoints: 1 }).netWin).toBe(50)
  })

  it('1 SIL, $0.10 move → $100.00', () => {
    expect(trade({ contract: C('SIL'), targetPoints: 0.1, stopPoints: 0.1 }).netWin).toBe(100)
  })

  it('1 CL, $0.50 move → $500.00', () => {
    expect(trade({ contract: C('CL'), targetPoints: 0.5, stopPoints: 0.25 }).netWin).toBe(500)
  })
})

describe('core formulas', () => {
  const r = trade({
    contract: C('MNQ'),
    direction: 'long',
    entry: 21500,
    contracts: 3,
    targetPoints: 40,
    stopPoints: 20,
    feePerContract: 1.24,
    accountSize: 10_000,
    riskPct: 0.01,
    winRate: 0.5,
  })

  it('point and tick values', () => {
    expect(r.pointValue).toBe(2)
    expect(r.tickValue).toBe(0.5)
    expect(tickValueOf(C('ZN'))).toBe(15.625)
    expect(tickValueOf(C('MET'))).toBe(0.05)
    expect(tickValueOf(C('SI'))).toBe(25)
  })

  it('ticks to target and stop', () => {
    expect(r.targetTicks).toBe(160)
    expect(r.stopTicks).toBe(80)
  })

  it('target and stop prices (long)', () => {
    expect(r.targetPrice).toBe(21540)
    expect(r.stopPrice).toBe(21480)
  })

  it('notional = entry × multiplier × n', () => {
    expect(r.notional).toBe(129_000)
  })

  it('planned R:R and net R:R', () => {
    expect(r.plannedRR).toBe(2)
    expect(r.netRR).toBeCloseTo(236.28 / 123.72, 12)
  })

  it('breakeven win rate = netLoss / (netWin + netLoss)', () => {
    expect(r.breakevenWinRate).toBeCloseTo(123.72 / 360, 12)
  })

  it('expectancy = p × netWin − (1 − p) × netLoss', () => {
    expect(r.expectancy).toBe(56.28) // 0.5×236.28 − 0.5×123.72
  })

  it('risk % of account = netLoss / A', () => {
    expect(r.riskPctOfAccount).toBeCloseTo(0.012372, 12)
  })

  it('max contracts = floor((A × r) / (stop × mult + f))', () => {
    // 100 / (40 + 1.24) = 2.42 → 2
    expect(r.maxContracts).toBe(2)
    expect(r.warnings).toContain('risk-over-budget')
  })

  it('$ per point for the position', () => {
    expect(r.dollarPerPointPosition).toBe(6)
  })

  it('breakeven price covers fees', () => {
    // fees 3.72 / ($2 × 3) = 0.62 pts
    expect(r.breakevenPrice).toBeCloseTo(21500.62, 9)
  })
})

describe('short positions', () => {
  it('flips target and stop prices', () => {
    const r = trade({ contract: C('ES'), direction: 'short', entry: 6000, targetPoints: 10, stopPoints: 5 })
    expect(r.targetPrice).toBe(5990)
    expect(r.stopPrice).toBe(6005)
    expect(r.netWin).toBe(500)
    expect(r.netLoss).toBe(250)
  })

  it('breakeven price is below entry', () => {
    const r = trade({
      contract: C('ES'),
      direction: 'short',
      entry: 6000,
      targetPoints: 10,
      stopPoints: 5,
      feePerContract: 12.5,
    })
    expect(r.breakevenPrice).toBe(5999.75)
  })

  it('price-mode distances respect direction', () => {
    const c = C('CL')
    const t = toDistance({ mode: 'price', value: 64.5, contract: c, entry: 65, direction: 'short', side: 'target' })
    expect(t.points).toBe(0.5)
    expect(t.wrongSide).toBe(false)
    const bad = toDistance({ mode: 'price', value: 65.5, contract: c, entry: 65, direction: 'short', side: 'target' })
    expect(bad.wrongSide).toBe(true)
  })
})

describe('edge cases', () => {
  it('zero / empty inputs never throw and produce zeros', () => {
    const r = trade({ contract: C('NQ'), entry: 0, contracts: 0, targetPoints: 0, stopPoints: 0 })
    expect(r.netWin).toBe(0)
    expect(r.netLoss).toBe(0)
    expect(r.notional).toBe(0)
    expect(r.targetPrice).toBeNull()
    expect(r.breakevenWinRate).toBeNull()
    expect(r.warnings).toEqual(expect.arrayContaining(['no-contracts', 'no-entry', 'no-target', 'no-stop']))
  })

  it('NaN inputs are treated as empty', () => {
    const r = trade({
      contract: C('NQ'),
      entry: Number.NaN,
      contracts: Number.NaN,
      targetPoints: Number.NaN,
      stopPoints: Number.NaN,
    })
    expect(r.netWin).toBe(0)
    expect(Number.isNaN(r.notional)).toBe(false)
  })

  it('stop = 0 → no-stop warning, R:R = ∞, risk unlimited', () => {
    const r = trade({
      contract: C('MES'),
      targetPoints: 10,
      stopPoints: 0,
      accountSize: 5000,
      riskPct: 0.01,
      winRate: 0.6,
    })
    expect(r.noStop).toBe(true)
    expect(r.warnings).toContain('no-stop')
    expect(r.plannedRR).toBe(Infinity)
    expect(r.netRR).toBe(Infinity)
    expect(r.riskPctOfAccount).toBeNull()
    expect(r.maxContracts).toBeNull()
    expect(r.expectancy).toBeNull()
    expect(r.breakevenWinRate).toBeNull()
    expect(r.stopPrice).toBeNull()
  })

  it('fees eat the target → flagged, net R:R and breakeven undefined', () => {
    const r = trade({ contract: C('MNQ'), targetPoints: 0.25, stopPoints: 5, feePerContract: 1.24 })
    expect(r.netWin).toBe(-0.74)
    expect(r.feesEatTarget).toBe(true)
    expect(r.warnings).toContain('fees-eat-target')
    expect(r.netRR).toBeNull()
    expect(r.breakevenWinRate).toBeNull()
  })

  it('fees exactly equal to gross win also count as eaten', () => {
    const r = trade({ contract: C('MNQ'), targetPoints: 0.5, stopPoints: 5, feePerContract: 1 })
    expect(r.netWin).toBe(0)
    expect(r.feesEatTarget).toBe(true)
  })

  it('huge contract counts stay exact', () => {
    const r = trade({
      contract: C('MNQ'),
      contracts: 1_000_000,
      targetPoints: 40,
      stopPoints: 20,
      feePerContract: 1.24,
    })
    expect(r.netWin).toBe(78_760_000)
    expect(r.netLoss).toBe(41_240_000)
  })

  it('fractional contracts are floored', () => {
    expect(trade({ contract: C('NQ'), contracts: 2.9, targetPoints: 1, stopPoints: 1 }).netWin).toBe(40)
  })

  it('floating-point: 0.1-style values do not drift', () => {
    // 0.1 + 0.2 class issues: 3 × SI × 0.015 = 3 × 5000 × 0.015 = 225 exactly
    expect(trade({ contract: C('SI'), contracts: 3, targetPoints: 0.015, stopPoints: 0.005 }).netWin).toBe(225)
    // 6E 7 ticks × $6.25 = $43.75
    expect(trade({ contract: C('6E'), targetPoints: 0.00035, stopPoints: 0.0001 }).netWin).toBe(43.75)
    // 3 × MNQ fees of 1.24: 3.72 exactly, not 3.7199999
    expect(trade({ contract: C('MNQ'), contracts: 3, targetPoints: 1, stopPoints: 1, feePerContract: 1.24 }).fees).toBe(
      3.72,
    )
    // ZN half-32nd ticks
    expect(trade({ contract: C('ZN'), targetPoints: 0.5, stopPoints: 0.25 }).netWin).toBe(500)
    expect(trade({ contract: C('ZN'), targetPoints: 0.015625, stopPoints: 0.015625 }).netWin).toBe(15.63)
  })

  it('risk over 100% of account is flagged', () => {
    const r = trade({ contract: C('NQ'), contracts: 10, targetPoints: 100, stopPoints: 100, accountSize: 1000 })
    expect(r.warnings).toContain('risk-exceeds-account')
  })

  it('max contracts is 0 when one contract already exceeds the budget', () => {
    const r = trade({ contract: C('NQ'), targetPoints: 100, stopPoints: 50, accountSize: 1000, riskPct: 0.01 })
    expect(r.maxContracts).toBe(0)
  })
})

describe('tick snapping and distance modes', () => {
  it('snaps non-tick-aligned entries', () => {
    expect(snapPrice(21500.1, 0.25)).toBe(21500)
    expect(snapPrice(21500.13, 0.25)).toBe(21500.25)
    expect(snapPrice(65.004, 0.01)).toBe(65)
    expect(snapPrice(112.51, 0.015625)).toBe(112.515625)
    expect(isOnTick(21500.25, 0.25)).toBe(true)
    expect(isOnTick(21500.1, 0.25)).toBe(false)
    expect(isOnTick(1.15005, 0.00005)).toBe(true)
  })

  it('points mode snaps to nearest tick and reports it', () => {
    const d = toDistance({
      mode: 'points',
      value: 10.1,
      contract: C('NQ'),
      entry: 21500,
      direction: 'long',
      side: 'target',
    })
    expect(d.points).toBe(10)
    expect(d.ticks).toBe(40)
    expect(d.snapped).toBe(true)
    const ok = toDistance({
      mode: 'points',
      value: 10.25,
      contract: C('NQ'),
      entry: 21500,
      direction: 'long',
      side: 'target',
    })
    expect(ok.snapped).toBe(false)
  })

  it('ticks mode converts to points', () => {
    const d = toDistance({ mode: 'ticks', value: 7, contract: C('6E'), entry: 1.15, direction: 'long', side: 'stop' })
    expect(d.points).toBe(0.00035)
    expect(d.snapped).toBe(false)
    const frac = toDistance({ mode: 'ticks', value: 7.4, contract: C('NQ'), entry: 1, direction: 'long', side: 'stop' })
    expect(frac.ticks).toBe(7)
    expect(frac.snapped).toBe(true)
  })

  it('price mode (long): target above, stop below', () => {
    const c = C('MNQ')
    const t = toDistance({ mode: 'price', value: 21540, contract: c, entry: 21500, direction: 'long', side: 'target' })
    expect(t.points).toBe(40)
    expect(t.wrongSide).toBe(false)
    const s = toDistance({ mode: 'price', value: 21480, contract: c, entry: 21500, direction: 'long', side: 'stop' })
    expect(s.points).toBe(20)
    const bad = toDistance({ mode: 'price', value: 21520, contract: c, entry: 21500, direction: 'long', side: 'stop' })
    expect(bad.wrongSide).toBe(true)
  })

  it('empty value → zero distance', () => {
    const d = toDistance({
      mode: 'points',
      value: Number.NaN,
      contract: C('NQ'),
      entry: 1,
      direction: 'long',
      side: 'stop',
    })
    expect(d.points).toBe(0)
  })

  it('fromPoints round-trips each mode', () => {
    const c = C('MNQ')
    const base = { points: 40, contract: c, entry: 21500, direction: 'short' as const, side: 'target' as const }
    expect(fromPoints({ ...base, mode: 'points' })).toBe(40)
    expect(fromPoints({ ...base, mode: 'ticks' })).toBe(160)
    expect(fromPoints({ ...base, mode: 'price' })).toBe(21460)
    expect(levelPrice(21500, 20, 'short', 'stop')).toBe(21520)
  })
})

describe('R:R presets', () => {
  it('fixed stop → target = stop × ratio', () => {
    expect(applyRatio({ ratio: 2, fixed: 'stop', fixedPoints: 20, tickSize: 0.25 })).toBe(40)
    expect(applyRatio({ ratio: 1.5, fixed: 'stop', fixedPoints: 10, tickSize: 0.25 })).toBe(15)
  })
  it('fixed target → stop = target ÷ ratio, snapped to tick', () => {
    expect(applyRatio({ ratio: 3, fixed: 'target', fixedPoints: 10, tickSize: 0.25 })).toBe(3.25) // 3.333 → 3.25
    expect(applyRatio({ ratio: 5, fixed: 'target', fixedPoints: 0.25, tickSize: 0.25 })).toBe(0.25) // never below 1 tick
  })
  it('invalid inputs return 0', () => {
    expect(applyRatio({ ratio: 2, fixed: 'stop', fixedPoints: 0, tickSize: 0.25 })).toBe(0)
  })
})

describe('size equivalents', () => {
  it('3 NQ = 30 MNQ', () => {
    const nq = C('NQ')
    expect(sizeEquivalents(nq, 3, familyOf(nq))).toEqual([{ id: 'MNQ', contracts: 30, exact: true }])
  })
  it('1 MNQ = 0.1 NQ (not exact)', () => {
    const m = C('MNQ')
    expect(sizeEquivalents(m, 1, familyOf(m))).toEqual([{ id: 'NQ', contracts: 0.1, exact: false }])
  })
  it('gold: 1 GC = 10 MGC = 100 1OZ', () => {
    const gc = C('GC')
    expect(sizeEquivalents(gc, 1, familyOf(gc))).toEqual([
      { id: 'MGC', contracts: 10, exact: true },
      { id: '1OZ', contracts: 100, exact: true },
    ])
  })
  it('silver: 1 SI = 5 SIL = 50 SIC', () => {
    const si = C('SI')
    expect(sizeEquivalents(si, 1, familyOf(si)).map((e) => e.contracts)).toEqual([5, 50])
  })
  it('single-size family has no equivalents', () => {
    const zn = C('ZN')
    expect(sizeEquivalents(zn, 2, familyOf(zn))).toEqual([])
  })
  it('zero contracts → none', () => {
    const nq = C('NQ')
    expect(sizeEquivalents(nq, 0, familyOf(nq))).toEqual([])
  })
})

describe('price ladder', () => {
  const base = {
    contract: C('MNQ'),
    direction: 'long' as const,
    entry: 21500,
    contracts: 3,
    stopPoints: 20,
    targetPoints: 40,
    feePerContract: 1.24,
  }
  it('runs −3R..+3R in 0.5R steps (13 rows), top row first', () => {
    const rows = priceLadder(base)
    expect(rows).toHaveLength(13)
    expect(rows[0]?.r).toBe(3)
    expect(rows[12]?.r).toBe(-3)
  })
  it('P&L is net of fees', () => {
    const rows = priceLadder(base)
    const plus1 = rows.find((r) => r.r === 1)
    expect(plus1?.pnl).toBe(116.28) // 20 × 2 × 3 − 3.72
    expect(plus1?.price).toBe(21520)
    const entry = rows.find((r) => r.isEntry)
    expect(entry?.pnl).toBe(-3.72)
  })
  it('marks one breakeven row', () => {
    const rows = priceLadder(base)
    expect(rows.filter((r) => r.isBreakeven)).toHaveLength(1)
  })
  it('short ladder prices go down for profit', () => {
    const rows = priceLadder({ ...base, direction: 'short' })
    expect(rows.find((r) => r.r === 1)?.price).toBe(21480)
  })
  it('custom step', () => {
    expect(priceLadder({ ...base, step: 1 })).toHaveLength(7)
  })
  it('falls back to target distance as 1R without a stop', () => {
    const rows = priceLadder({ ...base, stopPoints: 0 })
    expect(rows.find((r) => r.r === 1)?.points).toBe(40)
  })
  it('empty when inputs are missing', () => {
    expect(priceLadder({ ...base, entry: 0 })).toEqual([])
    expect(priceLadder({ ...base, stopPoints: 0, targetPoints: 0 })).toEqual([])
  })
  it('snaps fractional R prices to ticks', () => {
    // 1R = 0.75 pts (3 ticks) → 0.5R = 0.375 → snaps to 0.5 (2 ticks, half-up)
    const rows = priceLadder({ ...base, stopPoints: 0.75 })
    const half = rows.find((r) => r.r === 0.5)
    expect(half?.points).toBe(0.5)
  })
})

describe('Monte Carlo', () => {
  it('PRNG is deterministic per seed', () => {
    const a = mulberry32(7)
    const b = mulberry32(7)
    expect([a(), a(), a()]).toEqual([b(), b(), b()])
  })
  it('percentile interpolates', () => {
    expect(percentile([0, 10], 0.5)).toBe(5)
    expect(percentile([1, 2, 3, 4, 5], 0.95)).toBeCloseTo(4.8, 9)
    expect(percentile([], 0.5)).toBe(0)
  })
  it('same seed → same result', () => {
    const input = { tradesPerDay: 3, days: 20, winRate: 0.5, netWin: 236.28, netLoss: 123.72, runs: 200, seed: 1 }
    expect(simulate(input)).toEqual(simulate(input))
  })
  it('100% win rate is always green with no drawdown', () => {
    const r = simulate({ tradesPerDay: 2, days: 5, winRate: 1, netWin: 100, netLoss: 50, runs: 50 })
    expect(r.chanceGreen).toBe(1)
    expect(r.drawdown95).toBe(0)
    expect(r.losingStreakWorst).toBe(0)
    expect(r.medianFinal).toBe(1000)
    expect(r.curve).toHaveLength(6)
    expect(r.curve[5]?.p50).toBe(1000)
  })
  it('0% win rate loses every trade', () => {
    const r = simulate({ tradesPerDay: 4, days: 5, winRate: 0, netWin: 100, netLoss: 50, runs: 10 })
    expect(r.chanceGreen).toBe(0)
    expect(r.medianFinal).toBe(-1000)
    expect(r.drawdownMedian).toBe(1000)
    expect(r.losingStreakWorst).toBe(20)
  })
  it('percentile band is ordered', () => {
    const r = simulate({ tradesPerDay: 5, days: 30, winRate: 0.45, netWin: 200, netLoss: 100, runs: 500, seed: 3 })
    for (const d of r.curve) {
      expect(d.p5).toBeLessThanOrEqual(d.p50)
      expect(d.p50).toBeLessThanOrEqual(d.p95)
    }
    expect(r.drawdownMedian).toBeLessThanOrEqual(r.drawdown95)
    expect(r.runs).toBe(500)
    expect(r.trades).toBe(150)
  })
  it('positive expectancy edge is usually green over many trades', () => {
    const r = simulate({ tradesPerDay: 5, days: 60, winRate: 0.55, netWin: 200, netLoss: 100, runs: 1000, seed: 9 })
    expect(r.chanceGreen).toBeGreaterThan(0.95)
  })
})

describe('misc helpers', () => {
  it('pointValue is the multiplier', async () => {
    const { pointValue } = await import('@/lib/calc')
    expect(pointValue(C('ES'))).toBe(50)
  })
  it('snapPrice handles NaN', () => expect(snapPrice(Number.NaN, 0.25)).toBe(0))
  it('price mode with no entry is empty', () => {
    expect(
      toDistance({ mode: 'price', value: 10, contract: C('NQ'), entry: Number.NaN, direction: 'long', side: 'target' })
        .points,
    ).toBe(0)
  })
  it('ladder refuses absurd step counts', () => {
    expect(
      priceLadder({
        contract: C('NQ'),
        direction: 'long',
        entry: 1,
        contracts: 1,
        stopPoints: 1,
        targetPoints: 1,
        feePerContract: 0,
        step: 0.001,
        maxR: 3,
      }),
    ).toEqual([])
  })
})

describe('instrument search', () => {
  it('finds by ticker, name and multi-word queries', async () => {
    const { searchContracts } = await import('@/lib/search')
    expect(searchContracts('mnq')[0]?.id).toBe('MNQ')
    expect(searchContracts('gold').map((c) => c.id)).toEqual(['GC', 'MGC', '1OZ'])
    expect(searchContracts('silver micro').map((c) => c.id)).toEqual(['SIL'])
    expect(searchContracts('').length).toBe(30)
    expect(searchContracts('zzz')).toEqual([])
  })
})
