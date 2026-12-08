import { describe, expect, it } from 'vitest'
import { CONTRACTS, familyOf, getContract } from '@/data/contracts'
import { ContractListSchema } from '@/data/contracts.schema'

describe('contract data', () => {
  it('passes the Zod schema', () => {
    expect(() => ContractListSchema.parse(CONTRACTS)).not.toThrow()
  })

  it('has unique ids', () => {
    expect(new Set(CONTRACTS.map((c) => c.id)).size).toBe(CONTRACTS.length)
  })

  it.each(CONTRACTS.map((c) => [c.id, c] as const))('%s: tickValue === tickSize × multiplier', (_id, c) => {
    expect(Math.abs(c.tickValue - c.tickSize * c.multiplier)).toBeLessThan(1e-9)
  })

  it.each(CONTRACTS.map((c) => [c.id, c] as const))('%s: has a CME source and verification date', (_id, c) => {
    expect(c.sourceUrl).toMatch(/^https:\/\/www\.cmegroup\.com\//)
    expect(c.lastVerified).toMatch(/^\d{4}-\d{2}-\d{2}$/)
    expect(Number.isNaN(Date.parse(c.lastVerified))).toBe(false)
  })

  it.each(CONTRACTS.map((c) => [c.id, c] as const))('%s: reference price sits on a valid tick', (_id, c) => {
    const ticks = c.referencePrice / c.tickSize
    expect(Math.abs(ticks - Math.round(ticks))).toBeLessThan(1e-6)
  })

  it.each(CONTRACTS.map((c) => [c.id, c] as const))('%s: priceDecimals can display one tick', (_id, c) => {
    const shown = Number(c.tickSize.toFixed(c.priceDecimals))
    expect(Math.abs(shown - c.tickSize)).toBeLessThan(1e-12)
  })

  describe('family ratios are consistent', () => {
    const families = [...new Set(CONTRACTS.map((c) => c.family))]
    it.each(families)('%s', (family) => {
      const members = CONTRACTS.filter((c) => c.family === family)
      const largest = members.reduce((a, b) => (b.multiplier > a.multiplier ? b : a))
      expect(largest.ratioToStandard).toBe(1)
      for (const c of members) {
        // ratio must match the multiplier ratio to the largest contract
        expect(c.ratioToStandard).toBeCloseTo(c.multiplier / largest.multiplier, 12)
        // every member quotes the same price (same root)
        expect(c.root).toBe(largest.root)
        expect(c.assetClass).toBe(largest.assetClass)
        expect(c.unitLabel).toBe(largest.unitLabel)
      }
      // no two sizes in one family share a size label
      expect(new Set(members.map((m) => m.sizeLabel)).size).toBe(members.length)
    })
  })

  describe('spec table (hand-checked against CME, 2026-12-08)', () => {
    const table: [string, number, number, number][] = [
      ['NQ', 20, 0.25, 5],
      ['MNQ', 2, 0.25, 0.5],
      ['ES', 50, 0.25, 12.5],
      ['MES', 5, 0.25, 1.25],
      ['YM', 5, 1, 5],
      ['MYM', 0.5, 1, 0.5],
      ['RTY', 50, 0.1, 5],
      ['M2K', 5, 0.1, 0.5],
      ['GC', 100, 0.1, 10],
      ['MGC', 10, 0.1, 1],
      ['1OZ', 1, 0.25, 0.25],
      ['SI', 5000, 0.005, 25],
      ['SIL', 1000, 0.005, 5],
      ['SIC', 100, 0.01, 1],
      ['HG', 25000, 0.0005, 12.5],
      ['MHG', 2500, 0.0005, 1.25],
      ['CL', 1000, 0.01, 10],
      ['QM', 500, 0.025, 12.5],
      ['MCL', 100, 0.01, 1],
      ['NG', 10000, 0.001, 10],
      ['QG', 2500, 0.005, 12.5],
      ['MNG', 1000, 0.001, 1],
      ['BTC', 5, 5, 25],
      ['MBT', 0.1, 5, 0.5],
      ['ETH', 50, 0.5, 25],
      ['MET', 0.1, 0.5, 0.05],
      ['6E', 125000, 0.00005, 6.25],
      ['M6E', 12500, 0.0001, 1.25],
      ['ZN', 1000, 0.015625, 15.625],
      ['ZB', 1000, 0.03125, 31.25],
    ]
    it('covers every contract', () => {
      expect(table.map((r) => r[0]).sort()).toEqual(CONTRACTS.map((c) => c.id).sort())
    })
    it.each(table)('%s: $%d/pt, tick %d = $%d', (id, mult, tick, value) => {
      const c = getContract(id)
      expect(c).toBeDefined()
      expect(c?.multiplier).toBe(mult)
      expect(c?.tickSize).toBe(tick)
      expect(c?.tickValue).toBe(value)
    })
  })

  it('familyOf returns members largest first', () => {
    const nq = getContract('MNQ')
    expect(nq).toBeDefined()
    if (nq) expect(familyOf(nq).map((c) => c.id)).toEqual(['NQ', 'MNQ'])
    const gc = getContract('GC')
    if (gc) expect(familyOf(gc).map((c) => c.id)).toEqual(['GC', 'MGC', '1OZ'])
  })

  it('getContract is case-insensitive', () => {
    expect(getContract('mnq')?.id).toBe('MNQ')
    expect(getContract('nope')).toBeUndefined()
  })
})
