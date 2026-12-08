import { ChevronRight } from 'lucide-react'
import { File, Folder, Tree } from '@/components/ui/file-tree'
import { ASSET_CLASS_ORDER, CONTRACTS, getContract } from '@/data/contracts'
import type { Contract } from '@/data/contracts.schema'
import { perPointLabel, sizeName } from '@/lib/labels'

const familyId = (f: string) => `fam:${f}`

/** Families in asset-class order, each with its sizes largest-first. */
const FAMILIES: { name: string; assetClass: string; items: Contract[] }[] = ASSET_CLASS_ORDER.flatMap((ac) => {
  const inClass = CONTRACTS.filter((c) => c.assetClass === ac)
  return [...new Set(inClass.map((c) => c.family))].map((f) => ({
    name: f,
    assetClass: ac,
    items: inClass.filter((c) => c.family === f).sort((a, b) => b.ratioToStandard - a.ratioToStandard),
  }))
})

const ELEMENTS = FAMILIES.map((f) => ({
  id: familyId(f.name),
  name: f.name,
  isSelectable: true,
  children: f.items.map((c) => ({ id: c.id, name: c.id, isSelectable: true })),
}))

/**
 * Market tree on the Magic UI File Tree: families are folders (chevron + asset class),
 * sizes are rows (ID · size · $/pt). The selected row gets a cream left bar and a tint.
 */
export function MarketTree({ selectedId, onSelect }: { selectedId: string; onSelect: (id: string) => void }) {
  const selFamily = getContract(selectedId)?.family
  return (
    <nav aria-label="Markets" className="-mx-2">
      <Tree
        initialSelectedId={selectedId}
        initialExpandedItems={selFamily ? [familyId(selFamily)] : []}
        elements={ELEMENTS}
        indicator={false}
        sort="none"
        openIcon={
          <ChevronRight
            className="size-3 rotate-90 text-cream-dim transition-transform"
            strokeWidth={1.5}
            aria-hidden
          />
        }
        closeIcon={
          <ChevronRight className="size-3 text-cream-dim transition-transform" strokeWidth={1.5} aria-hidden />
        }
        className="h-[300px] sm:h-[360px] lg:h-[420px]"
      >
        {FAMILIES.map((f) => (
          <Folder
            key={f.name}
            value={familyId(f.name)}
            isSelect={false}
            element={
              <span className="flex w-full items-center gap-2">
                <span className="text-cream">{f.name}</span>
                <span className="ml-auto text-[11px] text-cream-dim">{f.assetClass}</span>
              </span>
            }
            className="w-full gap-2 rounded-none px-1 py-[7px] text-left text-sm text-cream-dim [&>span]:flex-1"
          >
            {f.items.map((c) => {
              const on = c.id === selectedId
              return (
                <File
                  key={c.id}
                  value={c.id}
                  isSelect={false}
                  fileIcon={<></>}
                  aria-current={on ? 'true' : undefined}
                  handleSelect={onSelect}
                  className="tree-row num -ml-5 flex w-[calc(100%+1.25rem)] gap-2.5 rounded-none border-l-2 py-[7px] pr-2 pl-7 text-left text-sm"
                  style={{
                    borderColor: on ? 'var(--cream)' : 'transparent',
                    color: on ? 'var(--cream)' : 'var(--cream-dim)',
                    backgroundColor: on ? 'rgba(239,230,210,.07)' : undefined,
                  }}
                >
                  <span className="w-11 shrink-0 font-bold">{c.id}</span>
                  <span className="truncate">{sizeName(c)}</span>
                  <span className="ml-auto shrink-0 text-cream-dim">{perPointLabel(c)}</span>
                </File>
              )
            })}
          </Folder>
        ))}
      </Tree>
    </nav>
  )
}
