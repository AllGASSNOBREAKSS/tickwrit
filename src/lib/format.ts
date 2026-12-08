import Decimal from 'decimal.js'
import type { Contract } from '@/data/contracts.schema'

/** A real minus sign (U+2212), not a hyphen. */
export const MINUS = '−'

const usd = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' })
const usdSmall = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD',
  minimumFractionDigits: 2,
  maximumFractionDigits: 5,
})

const fix0 = (v: number) => (Object.is(v, -0) ? 0 : v)

/**
 * Currency with an explicit sign: +$1,240.00 / −$410.00 / $0.00.
 * `sign: false` drops the + (but keeps − for negatives).
 */
export function formatMoney(value: number, opts: { sign?: boolean } = {}): string {
  if (!Number.isFinite(value)) return value > 0 ? '∞' : `${MINUS}∞`
  const rounded = fix0(new Decimal(value).toDecimalPlaces(2, Decimal.ROUND_HALF_UP).toNumber())
  const body = usd.format(Math.abs(rounded))
  if (rounded < 0) return `${MINUS}${body}`
  if (rounded > 0 && opts.sign !== false) return `+${body}`
  return body
}

/** Money for a known loss: always shown with a minus (−$410.00), even when stored as positive. */
export function formatLoss(value: number): string {
  if (value === 0) return usd.format(0)
  return `${MINUS}${usd.format(Math.abs(value))}`
}

/** Tick values can be fractions of a cent (e.g. ZN = $15.625). */
export function formatTickValue(value: number): string {
  return usdSmall.format(value)
}

/** Percent from a fraction: 0.4321 → "43.2%". */
export function formatPct(fraction: number | null, decimals = 1): string {
  if (fraction === null || !Number.isFinite(fraction)) return '—'
  const v = fix0(new Decimal(fraction).times(100).toDecimalPlaces(decimals, Decimal.ROUND_HALF_UP).toNumber())
  return `${v < 0 ? MINUS : ''}${Math.abs(v).toFixed(decimals)}%`
}

export function formatInt(value: number): string {
  if (!Number.isFinite(value)) return '∞'
  const v = Math.round(value)
  return `${v < 0 ? MINUS : ''}${Math.abs(v).toLocaleString('en-US')}`
}

/** Signed tick count: +80 / −40. */
export function formatTicks(value: number): string {
  return formatInt(value)
}

/** R:R as "1 : 2.00". */
export function formatRR(value: number | null): string {
  if (value === null || Number.isNaN(value)) return '—'
  if (!Number.isFinite(value)) return '1 : ∞'
  return `1 : ${value.toFixed(2)}`
}

/** Price to the contract's decimals, with thousands separators. */
export function formatPrice(contract: Pick<Contract, 'priceDecimals'>, price: number | null): string {
  if (price === null || !Number.isFinite(price)) return '—'
  const v = new Decimal(price).toDecimalPlaces(contract.priceDecimals, Decimal.ROUND_HALF_UP).toNumber()
  const s = Math.abs(v).toLocaleString('en-US', {
    minimumFractionDigits: contract.priceDecimals,
    maximumFractionDigits: contract.priceDecimals,
  })
  return `${v < 0 ? MINUS : ''}${s}`
}

/**
 * Treasury price in points and 32nds: 112.5 → "112-16", 112.515625 → "112-16.5",
 * 110.125 → "110-04". Prices that are not on a 1/64 boundary are rounded to the nearest 1/64.
 */
export function to32nds(price: number): string {
  if (!Number.isFinite(price)) return '—'
  const neg = price < 0
  const sixtyFourths = new Decimal(Math.abs(price)).times(64).toDecimalPlaces(0, Decimal.ROUND_HALF_UP).toNumber()
  let whole = Math.floor(sixtyFourths / 64)
  let rem64 = sixtyFourths - whole * 64
  if (rem64 === 64) {
    whole += 1
    rem64 = 0
  }
  const thirtySeconds = rem64 / 2
  const ints = Math.floor(thirtySeconds)
  const frac = thirtySeconds - ints === 0.5 ? '.5' : ''
  return `${neg ? MINUS : ''}${whole}-${String(ints).padStart(2, '0')}${frac}`
}

/** Plain number with up to `max` decimals, trailing zeros trimmed. */
export function formatQty(value: number, max = 4): string {
  if (!Number.isFinite(value)) return '—'
  return value.toLocaleString('en-US', { maximumFractionDigits: max })
}

/** Signed P&L with an arrow so color is never the only signal: ▲ +$240.00 / ▼ −$120.00. */
export function arrowFor(value: number): '▲' | '▼' | '•' {
  if (value > 0) return '▲'
  if (value < 0) return '▼'
  return '•'
}
