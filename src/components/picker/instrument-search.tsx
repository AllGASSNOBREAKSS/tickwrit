import * as Ariakit from '@ariakit/react'
import { Search } from 'lucide-react'
import { startTransition, useMemo, useState } from 'react'
import { searchContracts } from '@/lib/search'

/** Instrument search: Ariakit combobox (the only Ariakit primitive in the app). */
export function InstrumentSearch({ onSelect }: { onSelect: (id: string) => void }) {
  const [query, setQuery] = useState('')
  const matches = useMemo(() => searchContracts(query), [query])

  return (
    <Ariakit.ComboboxProvider
      resetValueOnHide
      setValue={(v) => startTransition(() => setQuery(v))}
      setSelectedValue={(v) => {
        if (typeof v === 'string' && v) {
          onSelect(v)
          setQuery('')
        }
      }}
    >
      <Ariakit.ComboboxLabel className="sr-only">Search markets by ticker or name</Ariakit.ComboboxLabel>
      <div className="glow relative flex items-center rounded-xl border border-line bg-bg/70 focus-within:border-cream/50">
        <Search className="pointer-events-none absolute left-3 size-4 text-cream-dim" aria-hidden />
        <Ariakit.Combobox
          placeholder='Search "mnq", "gold", "silver micro"'
          autoSelect
          className="num w-full bg-transparent py-2 pr-3 pl-9 text-sm text-cream outline-none placeholder:text-cream-dim/60 focus-visible:outline-none"
        />
      </div>
      <Ariakit.ComboboxPopover
        gutter={6}
        sameWidth
        unmountOnHide
        className="pop-in z-50 max-h-[min(320px,var(--popover-available-height))] overflow-auto rounded-xl border border-line bg-surface-2 p-1"
      >
        {matches.length === 0 ? (
          <div className="px-3 py-2 text-sm text-cream-dim">No market matches “{query}”.</div>
        ) : (
          matches.map((c) => (
            <Ariakit.ComboboxItem
              key={c.id}
              value={c.id}
              className="data-active-item:bg-cream data-active-item:text-bg flex cursor-pointer items-center justify-between gap-3 rounded-lg px-3 py-2 text-sm text-cream"
            >
              <span className="flex min-w-0 items-baseline gap-2">
                <span className="num w-10 shrink-0 font-bold">{c.id}</span>
                <span className="truncate">{c.name}</span>
              </span>
              <span className="shrink-0 text-xs opacity-70">{c.sizeLabel}</span>
            </Ariakit.ComboboxItem>
          ))
        )}
      </Ariakit.ComboboxPopover>
    </Ariakit.ComboboxProvider>
  )
}
