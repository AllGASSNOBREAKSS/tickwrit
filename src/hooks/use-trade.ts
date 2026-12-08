import { useEffect, useMemo, useReducer } from 'react'
import { DEFAULT_CONTRACT_ID, familyOf, getContract } from '@/data/contracts'
import type { Contract } from '@/data/contracts.schema'
import {
  DEFAULT_FEES,
  RR_PRESETS,
  applyRatio,
  computeTrade,
  fromPoints,
  isOnTick,
  sizeEquivalents,
  snapPrice,
  toDistance,
  type Direction,
  type DistanceMode,
  type DistanceResult,
  type Side,
  type TradeResult,
  type Equivalent,
} from '@/lib/calc'
import { loadSettings, parseSetup, saveSettings, serializeSetup } from '@/lib/url-state'

export interface TradeState {
  contractId: string
  direction: Direction
  entry: string
  contracts: string
  mode: DistanceMode
  target: string
  stop: string
  /** Active R:R preset (target:stop ratio), or null for custom. */
  preset: number | null
  /** Which side stays fixed when a preset recomputes the other. */
  lock: Side
  fees: Record<string, number>
  account: string
  riskPct: string
  /** Win rate in percent 0..100, or null when unset. */
  winRate: number | null
}

export type TradeAction =
  | { type: 'contract'; id: string }
  | { type: 'direction'; value: Direction }
  | { type: 'entry'; value: string }
  | { type: 'contracts'; value: string }
  | { type: 'mode'; value: DistanceMode }
  | { type: 'target'; value: string }
  | { type: 'stop'; value: string }
  | { type: 'preset'; value: number | null }
  | { type: 'lock'; value: Side }
  | { type: 'fee'; value: string }
  | { type: 'account'; value: string }
  | { type: 'riskPct'; value: string }
  | { type: 'winRate'; value: number | null }

const str = (n: number) => (Number.isFinite(n) ? String(Number(n.toPrecision(12))) : '')
const parse = (s: string) => (s.trim() === '' ? Number.NaN : Number(s))

function contractOf(id: string): Contract {
  const c = getContract(id) ?? getContract(DEFAULT_CONTRACT_ID)
  if (!c) throw new Error('contract data is empty')
  return c
}

function entryNumber(state: TradeState, c: Contract): number {
  const e = parse(state.entry)
  return Number.isFinite(e) && e > 0 ? snapPrice(e, c.tickSize) : c.referencePrice
}

function distance(state: TradeState, side: Side, override?: Partial<TradeState>): DistanceResult {
  const s = { ...state, ...override }
  const c = contractOf(s.contractId)
  return toDistance({
    mode: s.mode,
    value: parse(side === 'target' ? s.target : s.stop),
    contract: c,
    entry: entryNumber(s, c),
    direction: s.direction,
    side,
  })
}

/** Express `points` on `side` in the state's current mode, as an input string. */
function asInput(state: TradeState, side: Side, points: number): string {
  if (!(points > 0)) return ''
  const c = contractOf(state.contractId)
  return str(
    fromPoints({
      mode: state.mode,
      points,
      contract: c,
      entry: entryNumber(state, c),
      direction: state.direction,
      side,
    }),
  )
}

function reapplyPreset(state: TradeState): TradeState {
  if (state.preset === null) return state
  const c = contractOf(state.contractId)
  const fixedPoints = distance(state, state.lock).points
  if (!(fixedPoints > 0)) return state
  const other: Side = state.lock === 'stop' ? 'target' : 'stop'
  const pts = applyRatio({ ratio: state.preset, fixed: state.lock, fixedPoints, tickSize: c.tickSize })
  return { ...state, [other]: asInput(state, other, pts) }
}

/** Re-express target/stop after something that changes their meaning in price mode. */
function keepPoints(prev: TradeState, next: TradeState): TradeState {
  const t = distance(prev, 'target').points
  const s = distance(prev, 'stop').points
  return { ...next, target: asInput(next, 'target', t), stop: asInput(next, 'stop', s) }
}

export function reducer(state: TradeState, action: TradeAction): TradeState {
  switch (action.type) {
    case 'contract': {
      const next = getContract(action.id)
      if (!next || next.id === state.contractId) return state
      const prev = contractOf(state.contractId)
      const sameFamily = prev.family === next.family
      const base: TradeState = {
        ...state,
        contractId: next.id,
        entry: sameFamily ? state.entry : str(next.referencePrice),
      }
      if (sameFamily) return keepPoints(state, base)
      // New market: default to a 20-tick stop and 40-tick target.
      return reapplyPreset({
        ...base,
        stop: asInput(base, 'stop', next.tickSize * 20),
        target: asInput(base, 'target', next.tickSize * 40),
      })
    }
    case 'direction': {
      if (action.value === state.direction) return state
      return keepPoints(state, { ...state, direction: action.value })
    }
    case 'entry':
      // Points/ticks mode: distances stay put. Price mode: the typed levels stay put.
      return { ...state, entry: action.value }
    case 'contracts':
      return { ...state, contracts: action.value }
    case 'mode': {
      if (action.value === state.mode) return state
      return keepPoints(state, { ...state, mode: action.value })
    }
    case 'target': {
      const next = { ...state, target: action.value }
      if (state.preset === null) return next
      if (state.lock === 'target') return reapplyPreset(next)
      return { ...next, preset: null }
    }
    case 'stop': {
      const next = { ...state, stop: action.value }
      if (state.preset === null) return next
      if (state.lock === 'stop') return reapplyPreset(next)
      return { ...next, preset: null }
    }
    case 'preset':
      return reapplyPreset({ ...state, preset: action.value })
    case 'lock':
      return { ...state, lock: action.value }
    case 'fee': {
      const c = contractOf(state.contractId)
      const v = parse(action.value)
      const fees = { ...state.fees }
      if (Number.isFinite(v) && v >= 0) fees[c.size] = v
      else if (action.value.trim() === '') fees[c.size] = 0
      return { ...state, fees }
    }
    case 'account':
      return { ...state, account: action.value }
    case 'riskPct':
      return { ...state, riskPct: action.value }
    case 'winRate':
      return { ...state, winRate: action.value }
  }
}

export function initialState(search: string): TradeState {
  const url = parseSetup(search)
  const stored = loadSettings()
  const c = contractOf(url.c ?? DEFAULT_CONTRACT_ID)
  const entry = url.e ?? c.referencePrice
  const t = url.t ?? c.tickSize * 40
  const st = url.s ?? c.tickSize * 20
  // Light up the matching R:R preset when the setup is exactly 1:1, 1:1.5, 1:2, 1:3 or 1:5.
  const ratio = st > 0 ? Number((t / st).toPrecision(10)) : Number.NaN
  const preset = (RR_PRESETS as readonly number[]).includes(ratio) ? ratio : null
  const s: TradeState = {
    contractId: c.id,
    direction: url.d ?? 'long',
    entry: str(entry),
    contracts: str(url.n ?? 1),
    mode: 'points',
    target: str(t),
    stop: str(st),
    preset,
    lock: 'stop',
    fees: { ...DEFAULT_FEES, ...stored.fees },
    account: stored.account ?? '',
    riskPct: stored.riskPct ?? '1',
    winRate: null,
  }
  return s
}

// ── Derived model ────────────────────────────────────────────────────────────

export interface TradeModel {
  contract: Contract
  family: Contract[]
  entry: number
  entrySnapped: boolean
  n: number
  fee: number
  target: DistanceResult
  stop: DistanceResult
  account: number | null
  riskPct: number | null
  winRate: number | null
  result: TradeResult
  equivalents: Equivalent[]
}

export function deriveModel(state: TradeState): TradeModel {
  const contract = contractOf(state.contractId)
  const rawEntry = parse(state.entry)
  const entry = Number.isFinite(rawEntry) && rawEntry > 0 ? snapPrice(rawEntry, contract.tickSize) : 0
  const entrySnapped = Number.isFinite(rawEntry) && rawEntry > 0 && !isOnTick(rawEntry, contract.tickSize)
  const nRaw = parse(state.contracts)
  const n = Number.isFinite(nRaw) && nRaw > 0 ? Math.min(Math.floor(nRaw), 1_000_000) : 0
  const fee = state.fees[contract.size] ?? DEFAULT_FEES[contract.size]
  const target = toDistance({
    mode: state.mode,
    value: parse(state.target),
    contract,
    entry,
    direction: state.direction,
    side: 'target',
  })
  const stop = toDistance({
    mode: state.mode,
    value: parse(state.stop),
    contract,
    entry,
    direction: state.direction,
    side: 'stop',
  })
  const accRaw = parse(state.account)
  const account = Number.isFinite(accRaw) && accRaw > 0 ? accRaw : null
  const rRaw = parse(state.riskPct)
  const riskPct = Number.isFinite(rRaw) && rRaw > 0 ? rRaw / 100 : null
  const winRate = state.winRate === null ? null : state.winRate / 100
  const family = familyOf(contract)
  const result = computeTrade({
    contract,
    direction: state.direction,
    entry,
    contracts: n,
    targetPoints: target.wrongSide ? 0 : target.points,
    stopPoints: stop.wrongSide ? 0 : stop.points,
    feePerContract: fee,
    accountSize: account,
    riskPct,
    winRate,
  })
  return {
    contract,
    family,
    entry,
    entrySnapped,
    n,
    fee,
    target,
    stop,
    account,
    riskPct,
    winRate,
    result,
    equivalents: sizeEquivalents(contract, n, family),
  }
}

const SETUP_KEYS = new Set(['c', 'd', 'e', 'n', 't', 's'])

export function useTrade() {
  const [state, dispatch] = useReducer(
    reducer,
    typeof window === 'undefined' ? '' : window.location.search,
    initialState,
  )
  const model = useMemo(() => deriveModel(state), [state])

  // Sync the setup to the URL (debounced, replaceState so Back isn't flooded).
  useEffect(() => {
    const id = window.setTimeout(() => {
      const qs = serializeSetup({
        c: model.contract.id,
        d: state.direction,
        e: model.entry,
        n: model.n,
        t: model.target.wrongSide ? 0 : model.target.points,
        s: model.stop.wrongSide ? 0 : model.stop.points,
      })
      // Keep params that are not part of the setup (e.g. the theme, `th`).
      const next = new URLSearchParams(qs)
      new URLSearchParams(window.location.search).forEach((v, k) => {
        if (!SETUP_KEYS.has(k)) next.set(k, v)
      })
      const url = `?${next.toString()}`
      if (url !== window.location.search) window.history.replaceState(null, '', url)
    }, 250)
    return () => window.clearTimeout(id)
  }, [model, state.direction])

  // Persist fees, account size and risk %.
  useEffect(() => {
    saveSettings({ fees: state.fees, account: state.account, riskPct: state.riskPct })
  }, [state.fees, state.account, state.riskPct])

  return { state, dispatch, model }
}
