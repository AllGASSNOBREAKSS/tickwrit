import * as Ariakit from '@ariakit/react'
import { Search } from 'lucide-react'
import { startTransition, useEffect, useMemo, useRef, useState } from 'react'
import { searchContracts } from '@/lib/search'

/** Instrument search: Ariakit combobox, styled as an underlined typewriter field. ⌘K / Ctrl+K focuses it. */
export function InstrumentSearch({ onSelect }: { onSelect: (id: string) => void }) {
  const [query, setQuery] = useState('')
  const matches = useMemo(() => searchContracts(query), [query])
  const inputRef = useRef<HTMLInputElement>(null)
  const isMac = typeof navigator !== 'undefined' && /Mac|iPhone|iPad/.test(navigator.platform)

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        inputRef.current?.focus()
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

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
      <div className="flex items-center gap-2 border-b border-cream/20 pb-2 text-sm text-cream-dim transition-colors focus-within:border-cream/55">
        <Search className="size-[15px] shrink-0" strokeWidth={1.25} aria-hidden />
        <Ariakit.Combobox
          ref={inputRef}
          placeholder="search ticker or market…"
          autoSelect
          className="num w-full min-w-0 bg-transparent text-sm text-cream outline-none placeholder:text-cream-dim focus-visible:outline-none"
        />
        <kbd className="shrink-0 rounded-[3px] border border-cream/20 px-1.5 py-px font-mono text-[11px] text-cream-dim">
          {isMac ? '⌘K' : 'Ctrl K'}
        </kbd>
      </div>
      <Ariakit.ComboboxPopover
        gutter={6}
        sameWidth
        unmountOnHide
        portal
        className="pop-in z-50 max-h-[min(320px,var(--popover-available-height))] overflow-auto rounded-md border border-line bg-surface-2 p-1 shadow-[0_24px_40px_rgba(0,0,0,.6)]"
      >
        {matches.length === 0 ? (
          <div className="px-3 py-2 text-sm text-cream-dim">No market matches “{query}”.</div>
        ) : (
          matches.map((c) => (
            <Ariakit.ComboboxItem
              key={c.id}
              value={c.id}
              className="data-active-item:bg-cream data-active-item:text-ink flex cursor-pointer items-center justify-between gap-3 rounded-[3px] px-3 py-2 text-sm text-cream"
            >
              <span className="flex min-w-0 items-baseline gap-2">
                <span className="num w-11 shrink-0 font-bold">{c.id}</span>
                <span className="truncate">{c.name}</span>
              </span>
              <span className="shrink-0 text-xs opacity-70">{c.size}</span>
            </Ariakit.ComboboxItem>
          ))
        )}
      </Ariakit.ComboboxPopover>
    </Ariakit.ComboboxProvider>
  )
}
