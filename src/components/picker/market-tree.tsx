import { File, Folder, Tree, type TreeViewElement } from '@/components/ui/file-tree'
import { ASSET_CLASS_ORDER, CONTRACTS, getContract } from '@/data/contracts'
import { cn } from '@/lib/utils'

const folderId = (...parts: string[]) => `dir:${parts.join('/')}`

function buildTree(): TreeViewElement[] {
  return ASSET_CLASS_ORDER.map((ac) => {
    const inClass = CONTRACTS.filter((c) => c.assetClass === ac)
    const families = [...new Set(inClass.map((c) => c.family))]
    return {
      id: folderId(ac),
      name: ac,
      isSelectable: true,
      children: families.map((f) => ({
        id: folderId(ac, f),
        name: f,
        isSelectable: true,
        children: inClass
          .filter((c) => c.family === f)
          .sort((a, b) => b.ratioToStandard - a.ratioToStandard)
          .map((c) => ({ id: c.id, name: `${c.sizeLabel} (${c.id})`, isSelectable: true })),
      })),
    }
  })
}

const ELEMENTS = buildTree()

function expandedFor(id: string): string[] {
  const c = getContract(id)
  return c ? [folderId(c.assetClass), folderId(c.assetClass, c.family)] : []
}

const TickIcon = ({ active }: { active: boolean }) => (
  <svg viewBox="0 0 12 12" className="size-3 shrink-0" aria-hidden>
    <path
      d="M2 3h8M2 6h5M2 9h8"
      stroke="currentColor"
      strokeWidth="1.4"
      strokeLinecap="round"
      opacity={active ? 1 : 0.6}
    />
  </svg>
)

/**
 * Market tree: Asset class › Family › Size. Built on the Magic UI File Tree,
 * where folders are asset classes/families and "files" are contracts.
 */
export function MarketTree({ selectedId, onSelect }: { selectedId: string; onSelect: (id: string) => void }) {
  return (
    <nav aria-label="Markets">
      <Tree
        // initialSelectedId drives auto-expansion of the selected contract's folders
        initialSelectedId={selectedId}
        // Open the selected contract's folders on the very first render (avoids a layout shift).
        initialExpandedItems={expandedFor(selectedId)}
        elements={ELEMENTS}
        indicator
        sort="none"
        className="max-h-[340px] overflow-hidden lg:max-h-[380px]"
      >
        {ELEMENTS.map((ac) => (
          <Folder
            key={ac.id}
            value={ac.id}
            element={ac.name}
            isSelect={false}
            className="w-full py-0.5 text-cream hover:text-cream"
          >
            {ac.children?.map((fam) => (
              <Folder
                key={fam.id}
                value={fam.id}
                element={fam.name}
                isSelect={false}
                className="w-full py-0.5 text-cream-dim hover:text-cream"
              >
                {fam.children?.map((leaf) => {
                  const active = leaf.id === selectedId
                  return (
                    <File
                      key={leaf.id}
                      value={leaf.id}
                      isSelect={active}
                      aria-current={active ? 'true' : undefined}
                      handleSelect={onSelect}
                      fileIcon={<TickIcon active={active} />}
                      className={cn(
                        'num w-full rounded-md px-1.5 py-0.5 text-left text-[13px] transition-colors',
                        active ? 'bg-cream text-bg' : 'text-cream-dim hover:text-cream',
                      )}
                    >
                      {leaf.name}
                    </File>
                  )
                })}
              </Folder>
            ))}
          </Folder>
        ))}
      </Tree>
    </nav>
  )
}
