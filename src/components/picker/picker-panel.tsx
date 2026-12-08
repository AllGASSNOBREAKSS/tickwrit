import { Segmented } from '@/components/common/segmented'
import type { Contract } from '@/data/contracts.schema'
import { InstrumentSearch } from './instrument-search'
import { MarketTree } from './market-tree'
import { SpecCard } from './spec-card'

export function PickerPanel({
  contract,
  family,
  onSelect,
}: {
  contract: Contract
  family: Contract[]
  onSelect: (id: string) => void
}) {
  return (
    <section aria-labelledby="picker-title" className="panel flex flex-col gap-4 p-4">
      <h2 id="picker-title" className="eyebrow">
        01 · Instrument
      </h2>
      <InstrumentSearch onSelect={onSelect} />
      <MarketTree selectedId={contract.id} onSelect={onSelect} />
      {family.length > 1 && (
        <div className="flex flex-col gap-1.5">
          <span className="eyebrow">{contract.family} size</span>
          <Segmented
            label={`${contract.family} contract size`}
            value={contract.id}
            onChange={onSelect}
            size="sm"
            options={family.map((c) => ({
              value: c.id,
              label: c.size === 'Standard' ? 'Std' : c.size,
              ariaLabel: `${c.size === 'Standard' ? 'Std' : c.size}: ${c.sizeLabel} (${c.id})`,
            }))}
          />
        </div>
      )}
      <SpecCard contract={contract} />
    </section>
  )
}
