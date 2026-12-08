import { motion, useReducedMotion } from 'motion/react'
import { useState } from 'react'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import type { TradeModel } from '@/hooks/use-trade'
import type { Direction } from '@/lib/calc'
import { cn } from '@/lib/utils'
import { PriceLadder } from './price-ladder'
import { SessionSim } from './session-sim'
import { SizeCompare } from './size-compare'

const TABS = [
  { value: 'ladder', label: 'Price ladder' },
  { value: 'session', label: 'Session sim' },
  { value: 'sizes', label: 'Size compare' },
] as const

export default function ScenariosPanel({
  model,
  direction,
  fees,
}: {
  model: TradeModel
  direction: Direction
  fees: Record<string, number>
}) {
  const [tab, setTab] = useState<string>('ladder')
  const reduce = useReducedMotion()
  return (
    <section aria-labelledby="scenarios-title" className="panel p-4">
      <Tabs value={tab} onValueChange={setTab} className="gap-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 id="scenarios-title" className="eyebrow">
            04 · Scenarios
          </h2>
          <TabsList className="h-auto w-full rounded-xl border border-line bg-bg/60 p-1 sm:w-auto">
            {TABS.map((t) => (
              <TabsTrigger
                key={t.value}
                value={t.value}
                className={cn(
                  'relative z-0 rounded-lg border-0 px-3 py-1.5 font-mono text-xs shadow-none! data-active:bg-transparent',
                  tab === t.value ? 'text-bg! hover:text-bg' : 'text-cream-dim hover:text-cream',
                )}
              >
                {tab === t.value && (
                  <motion.span
                    layoutId="scenario-tab"
                    aria-hidden
                    className="absolute inset-0 -z-10 rounded-lg bg-cream"
                    transition={reduce ? { duration: 0 } : { type: 'spring', stiffness: 500, damping: 40 }}
                  />
                )}
                {t.label}
              </TabsTrigger>
            ))}
          </TabsList>
        </div>
        <TabsContent value="ladder">
          <PriceLadder model={model} direction={direction} />
        </TabsContent>
        <TabsContent value="session">
          <SessionSim model={model} />
        </TabsContent>
        <TabsContent value="sizes">
          <SizeCompare model={model} direction={direction} fees={fees} />
        </TabsContent>
      </Tabs>
    </section>
  )
}
