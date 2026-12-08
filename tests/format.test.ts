import { describe, expect, it } from 'vitest'
import {
  MINUS,
  arrowFor,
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

describe('formatMoney', () => {
  it('explicit + for gains', () => expect(formatMoney(1240)).toBe('+$1,240.00'))
  it('real minus sign for losses', () => {
    expect(formatMoney(-410)).toBe(`${MINUS}$410.00`)
    expect(formatMoney(-410)).not.toContain('-')
  })
  it('zero has no sign, and −0 is not negative', () => {
    expect(formatMoney(0)).toBe('$0.00')
    expect(formatMoney(-0)).toBe('$0.00')
    expect(formatMoney(-0.001)).toBe('$0.00')
  })
  it('rounds half up to cents', () => {
    expect(formatMoney(15.625)).toBe('+$15.63')
    expect(formatMoney(1.005)).toBe('+$1.01')
  })
  it('sign:false drops only the +', () => {
    expect(formatMoney(129000, { sign: false })).toBe('$129,000.00')
    expect(formatMoney(-5, { sign: false })).toBe(`${MINUS}$5.00`)
  })
  it('infinity', () => expect(formatMoney(Infinity)).toBe('∞'))
})

describe('other formatters', () => {
  it('formatLoss always shows minus', () => {
    expect(formatLoss(123.72)).toBe(`${MINUS}$123.72`)
    expect(formatLoss(0)).toBe('$0.00')
  })
  it('tick values keep sub-cent precision', () => {
    expect(formatTickValue(15.625)).toBe('$15.625')
    expect(formatTickValue(0.05)).toBe('$0.05')
  })
  it('percent', () => {
    expect(formatPct(0.34366)).toBe('34.4%')
    expect(formatPct(0.012372, 2)).toBe('1.24%')
    expect(formatPct(-0.05)).toBe(`${MINUS}5.0%`)
    expect(formatPct(null)).toBe('—')
  })
  it('integers', () => {
    expect(formatInt(1600)).toBe('1,600')
    expect(formatInt(-40)).toBe(`${MINUS}40`)
    expect(formatInt(Infinity)).toBe('∞')
  })
  it('R:R', () => {
    expect(formatRR(2)).toBe('1 : 2.00')
    expect(formatRR(Infinity)).toBe('1 : ∞')
    expect(formatRR(null)).toBe('—')
  })
  it('prices use contract decimals', () => {
    expect(formatPrice({ priceDecimals: 2 }, 21500)).toBe('21,500.00')
    expect(formatPrice({ priceDecimals: 5 }, 1.15005)).toBe('1.15005')
    expect(formatPrice({ priceDecimals: 0 }, 44000)).toBe('44,000')
    expect(formatPrice({ priceDecimals: 2 }, null)).toBe('—')
  })
  it('qty trims zeros', () => {
    expect(formatQty(0.1)).toBe('0.1')
    expect(formatQty(30)).toBe('30')
  })
  it('arrows so color is never the only signal', () => {
    expect(arrowFor(1)).toBe('▲')
    expect(arrowFor(-1)).toBe('▼')
    expect(arrowFor(0)).toBe('•')
  })
})

describe('Treasury 32nds', () => {
  it.each([
    [112.5, '112-16'],
    [112.515625, '112-16.5'],
    [110.125, '110-04'],
    [118, '118-00'],
    [109.96875, '109-31'],
    [109.984375, '109-31.5'],
    [109.999, '110-00'],
  ])('%d → %s', (price, out) => expect(to32nds(price)).toBe(out))
})

describe('format edge cases', () => {
  it('negative infinity, negative 32nds, NaN inputs', () => {
    expect(formatMoney(-Infinity)).toBe(`${MINUS}∞`)
    expect(to32nds(-1.5)).toBe(`${MINUS}1-16`)
    expect(to32nds(Number.NaN)).toBe('—')
    expect(formatQty(Number.NaN)).toBe('—')
    expect(formatPrice({ priceDecimals: 2 }, -1.5)).toBe(`${MINUS}1.50`)
  })
})
