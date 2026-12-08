import { describe, expect, it } from 'vitest'
import { deriveModel, initialState, reducer, type TradeState } from '@/hooks/use-trade'
import { parseSetup, serializeSetup } from '@/lib/url-state'

const base = (): TradeState => initialState('?c=MNQ&d=long&e=21500&n=3&t=40&s=20')

describe('URL setup', () => {
  it('parses the brief example', () => {
    expect(parseSetup('?c=MNQ&d=long&e=21500&n=3&t=40&s=20')).toEqual({
      c: 'MNQ',
      d: 'long',
      e: 21500,
      n: 3,
      t: 40,
      s: 20,
    })
  })
  it('drops unknown contracts and junk', () => {
    expect(parseSetup('?c=XYZ&d=sideways&e=-5&n=abc&t=&s=NaN')).toEqual({})
  })
  it('round-trips', () => {
    const s = { c: 'ES', d: 'short' as const, e: 6000.25, n: 2, t: 10, s: 5 }
    expect(parseSetup(serializeSetup(s))).toEqual(s)
  })
  it('initial state reads the URL', () => {
    const m = deriveModel(base())
    expect(m.contract.id).toBe('MNQ')
    expect(m.n).toBe(3)
    expect(m.result.netWin).toBe(236.28)
    expect(m.result.netLoss).toBe(123.72)
  })
})

describe('reducer', () => {
  it('switching mode keeps the same distances', () => {
    let s = reducer(base(), { type: 'mode', value: 'ticks' })
    expect(s.target).toBe('160')
    expect(s.stop).toBe('80')
    s = reducer(s, { type: 'mode', value: 'price' })
    expect(s.target).toBe('21540')
    expect(s.stop).toBe('21480')
    expect(deriveModel(s).result.netWin).toBe(236.28)
  })

  it('flipping direction in price mode mirrors the levels', () => {
    let s = reducer(base(), { type: 'mode', value: 'price' })
    s = reducer(s, { type: 'direction', value: 'short' })
    expect(s.target).toBe('21460')
    expect(s.stop).toBe('21520')
  })

  it('preset with stop fixed fills the target', () => {
    const s = reducer(base(), { type: 'preset', value: 3 })
    expect(s.target).toBe('60')
    const s2 = reducer(s, { type: 'stop', value: '10' })
    expect(s2.target).toBe('30')
    expect(s2.preset).toBe(3)
  })

  it('preset with target fixed fills the stop', () => {
    let s = reducer(base(), { type: 'lock', value: 'target' })
    s = reducer(s, { type: 'preset', value: 2 })
    expect(s.stop).toBe('20')
    s = reducer(s, { type: 'target', value: '100' })
    expect(s.stop).toBe('50')
  })

  it('editing the free side drops back to custom', () => {
    let s = reducer(base(), { type: 'preset', value: 2 })
    s = reducer(s, { type: 'target', value: '55' })
    expect(s.preset).toBeNull()
  })

  it('same-family size switch keeps entry and distances', () => {
    const s = reducer(base(), { type: 'contract', id: 'NQ' })
    expect(s.entry).toBe('21500')
    expect(s.target).toBe('40')
    const m = deriveModel(s)
    expect(m.result.grossWin).toBe(2400)
    expect(m.fee).toBe(4.5)
  })

  it('new family resets entry to its reference and uses 40/20 tick defaults', () => {
    const s = reducer(base(), { type: 'contract', id: 'CL' })
    expect(s.entry).toBe('65')
    expect(s.target).toBe('0.4')
    expect(s.stop).toBe('0.2')
  })

  it('fees are stored per size class', () => {
    let s = reducer(base(), { type: 'fee', value: '0.99' })
    expect(s.fees.Micro).toBe(0.99)
    s = reducer(s, { type: 'contract', id: 'NQ' })
    expect(deriveModel(s).fee).toBe(4.5)
  })

  it('off-tick entry is snapped and flagged', () => {
    const s = reducer(base(), { type: 'entry', value: '21500.1' })
    const m = deriveModel(s)
    expect(m.entry).toBe(21500)
    expect(m.entrySnapped).toBe(true)
  })

  it('wrong-side price levels are ignored in the math', () => {
    let s = reducer(base(), { type: 'mode', value: 'price' })
    s = reducer(s, { type: 'stop', value: '21520' })
    const m = deriveModel(s)
    expect(m.stop.wrongSide).toBe(true)
    expect(m.result.noStop).toBe(true)
  })
})
