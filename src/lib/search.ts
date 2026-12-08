import { CONTRACTS } from '@/data/contracts'
import type { Contract } from '@/data/contracts.schema'

function haystack(c: Contract) {
  return `${c.id} ${c.name} ${c.family} ${c.size} ${c.sizeLabel} ${c.assetClass} ${c.exchange}`.toLowerCase()
}

/** Every whitespace-separated token must appear somewhere: "silver micro" → SIL. */
export function searchContracts(query: string): Contract[] {
  const tokens = query.toLowerCase().split(/\s+/).filter(Boolean)
  if (tokens.length === 0) return [...CONTRACTS]
  const scored = CONTRACTS.filter((c) => tokens.every((t) => haystack(c).includes(t))).map((c) => {
    const q = query.trim().toLowerCase()
    const score = c.id.toLowerCase() === q ? 0 : c.id.toLowerCase().startsWith(q) ? 1 : 2
    return { c, score }
  })
  return scored.sort((a, b) => a.score - b.score).map((s) => s.c)
}
