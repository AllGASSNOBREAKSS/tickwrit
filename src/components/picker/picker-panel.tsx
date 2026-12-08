import { CandlestickChart } from 'lucide-react'
import { InstrumentSearch } from './instrument-search'
import { MarketTree } from './market-tree'
import { SpecCard } from './spec-card'
import type { Contract } from '@/data/contracts.schema'

/** 01 · MARKET: search, market tree, spec card. */
export function PickerPanel({
  contract,
  skin,
  onSelect,
}: {
  contract: Contract
  skin: string
  onSelect: (id: string) => void
}) {
  return (
    <section aria-labelledby="market-title" className="flex flex-col gap-4">
      <div className={`card ${skin} flex flex-col gap-3.5 p-5`}>
        <div className="flex items-center justify-between">
          <h2 id="market-title" className="tab-label">
            01 · Market
          </h2>
          <CandlestickChart className="size-[18px] text-cream-dim" strokeWidth={1.25} aria-hidden />
        </div>
        <InstrumentSearch onSelect={onSelect} />
        <MarketTree selectedId={contract.id} onSelect={onSelect} />
      </div>
      <SpecCard contract={contract} />
    </section>
  )
}
