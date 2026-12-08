import { getContract } from '@/data/contracts'
import type { Direction } from './calc'

/**
 * The shareable part of a setup, as it appears in the query string:
 * ?c=MNQ&d=long&e=21500&n=3&t=40&s=20
 * t and s are distances in POINTS (mode-independent).
 */
export interface UrlSetup {
  c?: string
  d?: Direction
  e?: number
  n?: number
  t?: number
  s?: number
}

const num = (v: string | null): number | undefined => {
  if (v === null || v.trim() === '') return undefined
  const n = Number(v)
  return Number.isFinite(n) && n >= 0 ? n : undefined
}

export function parseSetup(search: string): UrlSetup {
  const q = new URLSearchParams(search)
  const out: UrlSetup = {}
  const c = q.get('c')
  if (c && getContract(c)) out.c = c.toUpperCase()
  const d = q.get('d')
  if (d === 'long' || d === 'short') out.d = d
  const e = num(q.get('e'))
  if (e !== undefined && e > 0) out.e = e
  const n = num(q.get('n'))
  if (n !== undefined && n >= 1) out.n = Math.min(Math.floor(n), 1_000_000)
  const t = num(q.get('t'))
  if (t !== undefined) out.t = t
  const s = num(q.get('s'))
  if (s !== undefined) out.s = s
  return out
}

export function serializeSetup(s: Required<UrlSetup>): string {
  const q = new URLSearchParams()
  q.set('c', s.c)
  q.set('d', s.d)
  q.set('e', String(s.e))
  q.set('n', String(s.n))
  q.set('t', String(s.t))
  q.set('s', String(s.s))
  return `?${q.toString()}`
}

// ── localStorage (fees, account, risk) ───────────────────────────────────────

const KEY = 'tickwrit:settings:v1'

export interface StoredSettings {
  fees?: Record<string, number>
  account?: string
  riskPct?: string
}

export function loadSettings(): StoredSettings {
  try {
    const raw = window.localStorage.getItem(KEY)
    if (!raw) return {}
    const parsed: unknown = JSON.parse(raw)
    if (typeof parsed !== 'object' || parsed === null) return {}
    const p = parsed as Record<string, unknown>
    const out: StoredSettings = {}
    if (typeof p.account === 'string') out.account = p.account
    if (typeof p.riskPct === 'string') out.riskPct = p.riskPct
    if (typeof p.fees === 'object' && p.fees !== null) {
      const fees: Record<string, number> = {}
      for (const [k, v] of Object.entries(p.fees)) if (typeof v === 'number' && v >= 0) fees[k] = v
      out.fees = fees
    }
    return out
  } catch {
    return {}
  }
}

export function saveSettings(s: StoredSettings): void {
  try {
    window.localStorage.setItem(KEY, JSON.stringify(s))
  } catch {
    // storage full or blocked (private mode): settings just won't persist
  }
}
