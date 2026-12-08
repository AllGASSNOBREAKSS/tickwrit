/**
 * Price providers.
 *
 * Real-time CME futures quotes are licensed, paid market data. TICKWRIT ships only a
 * ManualProvider: the "price" is the contract's reference value until you type your own.
 * Nothing is scraped.
 *
 * To plug in a licensed feed (e.g. Databento), implement PriceProvider and select it
 * with the VITE_PRICE_PROVIDER env var. Keep API keys on a server you control: anything
 * in a VITE_ variable ships to the browser.
 */
import type { Contract } from '@/data/contracts.schema'

export interface PriceQuote {
  price: number
  /** 'reference' = static value from contracts.ts, 'manual' = user-typed, 'live' = licensed feed */
  kind: 'reference' | 'manual' | 'live'
  asOf: Date | null
}

export interface PriceProvider {
  readonly id: string
  readonly isLive: boolean
  getQuote(contract: Contract): Promise<PriceQuote>
  /** Optional streaming. Returns an unsubscribe function. */
  subscribe?(contract: Contract, onQuote: (q: PriceQuote) => void): () => void
}

export class ManualProvider implements PriceProvider {
  readonly id = 'manual'
  readonly isLive = false
  getQuote(contract: Contract): Promise<PriceQuote> {
    return Promise.resolve({ price: contract.referencePrice, kind: 'reference', asOf: null })
  }
}

const registry: Record<string, () => PriceProvider> = {
  manual: () => new ManualProvider(),
  // databento: () => new DatabentoProvider(import.meta.env.VITE_PRICE_PROXY_URL),
}

export function createPriceProvider(id: string | undefined = import.meta.env.VITE_PRICE_PROVIDER): PriceProvider {
  const make = (id && registry[id]) || registry.manual
  return make ? make() : new ManualProvider()
}
