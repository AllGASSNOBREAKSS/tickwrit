/**
 * TICKWRIT math. Pure functions only. No React, no DOM.
 *
 * Money and price arithmetic runs through decimal.js so that values like
 * 0.1 + 0.2 or 5000 × 0.005 never pick up binary floating-point error.
 * Every exported money value is rounded to whole cents (half away from zero).
 */
import Decimal from 'decimal.js'
import type { Contract } from '@/data/contracts.schema'

export type Direction = 'long' | 'short'
export type DistanceMode = 'points' | 'ticks' | 'price'
export type Side = 'target' | 'stop'

const D = (v: Decimal.Value) => new Decimal(v)
const cents = (v: Decimal) => v.toDecimalPlaces(2, Decimal.ROUND_HALF_UP).toNumber()
const isNum = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v)

// ── Basic contract facts ─────────────────────────────────────────────────────

export const pointValue = (c: Contract) => c.multiplier
export const tickValueOf = (c: Contract) => D(c.tickSize).times(c.multiplier).toNumber()

/** Snap a price to the nearest valid tick. */
export function snapPrice(price: number, tickSize: number): number {
  if (!isNum(price)) return 0
  return D(price).dividedBy(tickSize).toDecimalPlaces(0, Decimal.ROUND_HALF_UP).times(tickSize).toNumber()
}

export function isOnTick(price: number, tickSize: number): boolean {
  return D(price).modulo(tickSize).isZero()
}

// ── Distance conversion ──────────────────────────────────────────────────────

export interface DistanceResult {
  /** Distance in price points (always ≥ 0), snapped to whole ticks. */
  points: number
  ticks: number
  /** The un-snapped distance in points, as the user typed it. */
  rawPoints: number
  /** True when snapping changed the user's number. */
  snapped: boolean
  /** Price mode only: the level is on the wrong side of entry for this direction. */
  wrongSide: boolean
}

/**
 * Convert a target or stop the user typed (in points, ticks or an absolute price)
 * into a tick-aligned distance in points.
 */
export function toDistance(args: {
  mode: DistanceMode
  value: number
  contract: Contract
  entry: number
  direction: Direction
  side: Side
}): DistanceResult {
  const { mode, value, contract, entry, direction, side } = args
  const empty: DistanceResult = { points: 0, ticks: 0, rawPoints: 0, snapped: false, wrongSide: false }
  if (!isNum(value) || value === 0) return empty

  let raw: Decimal
  let wrongSide = false
  if (mode === 'points') {
    raw = D(value).abs()
  } else if (mode === 'ticks') {
    raw = D(value).abs().times(contract.tickSize)
  } else {
    if (!isNum(entry)) return empty
    const diff = D(value).minus(entry) // + means level above entry
    const wantsAbove = (direction === 'long') === (side === 'target')
    wrongSide = !diff.isZero() && diff.isPositive() !== wantsAbove
    raw = diff.abs()
  }
  const ticks = raw.dividedBy(contract.tickSize).toDecimalPlaces(0, Decimal.ROUND_HALF_UP)
  const points = ticks.times(contract.tickSize)
  return {
    points: points.toNumber(),
    ticks: ticks.toNumber(),
    rawPoints: raw.toNumber(),
    snapped: !points.equals(raw),
    wrongSide,
  }
}

/** Express a points distance in the given input mode (for switching modes without losing data). */
export function fromPoints(args: {
  mode: DistanceMode
  points: number
  contract: Contract
  entry: number
  direction: Direction
  side: Side
}): number {
  const { mode, points, contract, entry, direction, side } = args
  if (mode === 'points') return points
  if (mode === 'ticks') return D(points).dividedBy(contract.tickSize).round().toNumber()
  return levelPrice(entry, points, direction, side)
}

/** Absolute price of a target/stop `points` away from entry. */
export function levelPrice(entry: number, points: number, direction: Direction, side: Side): number {
  const up = (direction === 'long') === (side === 'target')
  return (up ? D(entry).plus(points) : D(entry).minus(points)).toNumber()
}

// ── Trade results ────────────────────────────────────────────────────────────

export interface TradeInput {
  contract: Contract
  direction: Direction
  entry: number
  contracts: number
  /** Target distance in points (≥ 0, tick-aligned). */
  targetPoints: number
  /** Stop distance in points (≥ 0, tick-aligned). 0 = no stop. */
  stopPoints: number
  /** Round-turn commission + fees per contract, in dollars. */
  feePerContract: number
  accountSize?: number | null
  /** Risk per trade as a fraction (0.01 = 1%). */
  riskPct?: number | null
  /** Win rate as a fraction (0.55 = 55%). */
  winRate?: number | null
}

export type WarningCode =
  | 'no-contracts'
  | 'no-entry'
  | 'no-target'
  | 'no-stop'
  | 'fees-eat-target'
  | 'risk-exceeds-account'
  | 'risk-over-budget'

export interface TradeResult {
  pointValue: number
  tickValue: number
  targetTicks: number
  stopTicks: number
  targetPrice: number | null
  stopPrice: number | null
  notional: number
  grossWin: number
  grossLoss: number
  fees: number
  netWin: number
  netLoss: number
  /** targetPoints / stopPoints. Infinity when there is no stop; null when there is no target. */
  plannedRR: number | null
  /** netWin / netLoss. Infinity when there is no stop; null when netWin ≤ 0 or no target. */
  netRR: number | null
  /** Fraction of trades you must win to break even after fees. null when undefined. */
  breakevenWinRate: number | null
  /** Expected net $ per trade. null without a win rate or with no stop. */
  expectancy: number | null
  /** netLoss / account. null without account or with no stop (unlimited). */
  riskPctOfAccount: number | null
  /** floor((A × r) / (stopPoints × multiplier + f)). null without the inputs or with no stop. */
  maxContracts: number | null
  /** $ the whole position moves per 1.00 of price. */
  dollarPerPointPosition: number
  /** Price at which the trade nets $0 after fees. */
  breakevenPrice: number | null
  noStop: boolean
  feesEatTarget: boolean
  warnings: WarningCode[]
}

export function computeTrade(input: TradeInput): TradeResult {
  const c = input.contract
  const n = isNum(input.contracts) && input.contracts > 0 ? Math.floor(input.contracts) : 0
  const entry = isNum(input.entry) && input.entry > 0 ? input.entry : 0
  const tPts = isNum(input.targetPoints) ? Math.abs(input.targetPoints) : 0
  const sPts = isNum(input.stopPoints) ? Math.abs(input.stopPoints) : 0
  const f = isNum(input.feePerContract) && input.feePerContract > 0 ? input.feePerContract : 0

  const mult = D(c.multiplier)
  const grossWin = D(tPts).times(mult).times(n)
  const grossLoss = D(sPts).times(mult).times(n)
  const fees = D(f).times(n)
  const netWin = grossWin.minus(fees)
  const netLoss = grossLoss.plus(fees)

  const noStop = sPts === 0
  const hasTarget = tPts > 0
  const feesEatTarget = hasTarget && n > 0 && netWin.lte(0)

  const warnings: WarningCode[] = []
  if (n === 0) warnings.push('no-contracts')
  if (entry === 0) warnings.push('no-entry')
  if (!hasTarget) warnings.push('no-target')
  if (noStop) warnings.push('no-stop')
  if (feesEatTarget) warnings.push('fees-eat-target')

  // R:R
  let plannedRR: number | null = null
  let netRR: number | null = null
  if (hasTarget) {
    plannedRR = noStop ? Infinity : D(tPts).dividedBy(sPts).toNumber()
    if (netWin.gt(0)) netRR = noStop ? Infinity : netLoss.isZero() ? Infinity : netWin.dividedBy(netLoss).toNumber()
  }

  // Breakeven win rate: netLoss / (netWin + netLoss)
  let breakevenWinRate: number | null = null
  if (hasTarget && !noStop && n > 0 && netWin.gt(0)) {
    breakevenWinRate = netLoss.dividedBy(netWin.plus(netLoss)).toNumber()
  }

  // Expectancy: p × netWin − (1 − p) × netLoss
  let expectancy: number | null = null
  const p = input.winRate
  if (isNum(p) && p >= 0 && p <= 1 && !noStop && n > 0 && hasTarget) {
    expectancy = cents(D(p).times(netWin).minus(D(1).minus(p).times(netLoss)))
  }

  // Account risk
  const A = input.accountSize
  let riskPctOfAccount: number | null = null
  if (isNum(A) && A > 0 && !noStop && n > 0) {
    riskPctOfAccount = netLoss.dividedBy(A).toNumber()
    if (riskPctOfAccount > 1) warnings.push('risk-exceeds-account')
  }

  let maxContracts: number | null = null
  const r = input.riskPct
  if (isNum(A) && A > 0 && isNum(r) && r > 0 && !noStop) {
    const perContract = D(sPts).times(mult).plus(f)
    maxContracts = D(A).times(r).dividedBy(perContract).floor().toNumber()
    if (n > maxContracts) warnings.push('risk-over-budget')
  }

  const dollarPerPoint = mult.times(n)
  let breakevenPrice: number | null = null
  if (entry > 0 && n > 0) {
    const offset = fees.dividedBy(dollarPerPoint) // points needed to pay fees
    breakevenPrice = (input.direction === 'long' ? D(entry).plus(offset) : D(entry).minus(offset)).toNumber()
  }

  return {
    pointValue: c.multiplier,
    tickValue: tickValueOf(c),
    targetTicks: D(tPts).dividedBy(c.tickSize).round().toNumber(),
    stopTicks: D(sPts).dividedBy(c.tickSize).round().toNumber(),
    targetPrice: entry > 0 && hasTarget ? levelPrice(entry, tPts, input.direction, 'target') : null,
    stopPrice: entry > 0 && !noStop ? levelPrice(entry, sPts, input.direction, 'stop') : null,
    notional: cents(D(entry).times(mult).times(n)),
    grossWin: cents(grossWin),
    grossLoss: cents(grossLoss),
    fees: cents(fees),
    netWin: cents(netWin),
    netLoss: cents(netLoss),
    plannedRR,
    netRR,
    breakevenWinRate,
    expectancy,
    riskPctOfAccount,
    maxContracts,
    dollarPerPointPosition: cents(dollarPerPoint),
    breakevenPrice,
    noStop,
    feesEatTarget,
    warnings,
  }
}

// ── R:R presets ──────────────────────────────────────────────────────────────

/** Given a fixed side and a ratio (target:stop), return the other side snapped to ticks. */
export function applyRatio(args: {
  ratio: number
  fixed: Side
  fixedPoints: number
  tickSize: number
}): number {
  const { ratio, fixed, fixedPoints, tickSize } = args
  if (!isNum(ratio) || ratio <= 0 || !isNum(fixedPoints) || fixedPoints <= 0) return 0
  const other = fixed === 'stop' ? D(fixedPoints).times(ratio) : D(fixedPoints).dividedBy(ratio)
  const ticks = other.dividedBy(tickSize).toDecimalPlaces(0, Decimal.ROUND_HALF_UP)
  return Decimal.max(ticks, 1).times(tickSize).toNumber()
}

// ── Size equivalents ─────────────────────────────────────────────────────────

export interface Equivalent {
  id: string
  contracts: number
  /** True when the equivalent is a whole number of contracts. */
  exact: boolean
}

/** Show `n` contracts of `from` in every other size of the same family. 3 NQ = 30 MNQ. */
export function sizeEquivalents(from: Contract, n: number, family: readonly Contract[]): Equivalent[] {
  if (!isNum(n) || n <= 0) return []
  return family
    .filter((c) => c.id !== from.id && c.family === from.family)
    .map((c) => {
      const v = D(n).times(from.ratioToStandard).dividedBy(c.ratioToStandard)
      const rounded = v.toDecimalPlaces(4).toNumber()
      return { id: c.id, contracts: rounded, exact: v.isInteger() }
    })
}

// ── Price ladder ─────────────────────────────────────────────────────────────

export interface LadderRow {
  r: number
  price: number
  points: number
  pnl: number
  isBreakeven: boolean
  isEntry: boolean
}

/**
 * Net P&L if price moves from −maxR to +maxR in `step` R increments.
 * 1R = the stop distance (or the target distance if there is no stop).
 * Every price is snapped to a valid tick; P&L is net of round-turn fees.
 */
export function priceLadder(args: {
  contract: Contract
  direction: Direction
  entry: number
  contracts: number
  stopPoints: number
  targetPoints: number
  feePerContract: number
  step?: number
  maxR?: number
}): LadderRow[] {
  const { contract: c, direction, entry, contracts, feePerContract } = args
  const step = args.step && args.step > 0 ? args.step : 0.5
  const maxR = args.maxR && args.maxR > 0 ? args.maxR : 3
  const unit = args.stopPoints > 0 ? args.stopPoints : args.targetPoints
  if (!(unit > 0) || !(entry > 0) || !(contracts > 0)) return []

  const steps = Math.round(maxR / step)
  if (steps > 400) return []
  const fees = D(feePerContract > 0 ? feePerContract : 0).times(contracts)
  const sign = direction === 'long' ? 1 : -1
  const rows: LadderRow[] = []
  for (let i = steps; i >= -steps; i--) {
    const r = D(i).times(step)
    const rawPts = r.times(unit)
    const ticks = rawPts.dividedBy(c.tickSize).toDecimalPlaces(0, Decimal.ROUND_HALF_UP)
    const pts = ticks.times(c.tickSize) // signed: + favours the trade
    const price = D(entry).plus(pts.times(sign))
    const pnl = pts.times(c.multiplier).times(contracts).minus(fees)
    rows.push({
      r: r.toNumber(),
      price: price.toNumber(),
      points: pts.toNumber(),
      pnl: cents(pnl),
      isBreakeven: false,
      isEntry: i === 0,
    })
  }
  // Mark the row closest to breakeven (first row where P&L crosses from ≥0 to <0, take the smaller |pnl|).
  for (let i = 0; i < rows.length - 1; i++) {
    const a = rows[i]
    const b = rows[i + 1]
    if (a && b && a.pnl >= 0 && b.pnl < 0) {
      const target = Math.abs(a.pnl) <= Math.abs(b.pnl) ? a : b
      target.isBreakeven = true
      break
    }
  }
  return rows
}

// ── Defaults ─────────────────────────────────────────────────────────────────

/** Default round-turn cost per contract by size class. Varies by broker. */
export const DEFAULT_FEES: Record<Contract['size'], number> = {
  Micro: 1.24,
  '1-oz': 1.24,
  '100-oz': 1.24,
  'E-mini': 4.5,
  Standard: 4.5,
}

export const RR_PRESETS = [1, 1.5, 2, 3, 5] as const
