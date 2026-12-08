import { motion } from 'motion/react'
import { useState } from 'react'
import { NotchedRail, RAIL } from '@/components/common/notched-rail'
import { useGlide } from '@/hooks/use-prefs'
import type { TradeModel } from '@/hooks/use-trade'
import type { Direction } from '@/lib/calc'
import { BreakevenGauge } from './breakeven-gauge'
import { PriceLadder } from './price-ladder'
import { SessionSim } from './session-sim'
import { SizeCompare } from './size-compare'

const TABS = [
  { value: 'ladder', label: 'Price ladder', short: 'Ladder' },
  { value: 'sizes', label: 'Size compare', short: 'Sizes' },
  { value: 'sim', label: 'Simulator', short: 'Sim' },
] as const
type Tab = (typeof TABS)[number]['value']

/** 04 · SCENARIOS */
export default function ScenariosPanel({
  model,
  direction,
  fees,
  skin,
}: {
  model: TradeModel
  direction: Direction
  fees: Record<string, number>
  skin: string
}) {
  const [tab, setTab] = useState<Tab>('ladder')
  const glide = useGlide()
  return (
    <section
      aria-labelledby="scenarios-title"
      className={`card ${skin} flex flex-col gap-5 px-5 py-[22px] sm:px-[26px]`}
    >
      <div className="flex flex-wrap items-end justify-between gap-4">
        <h2 id="scenarios-title" className="tab-label">
          04 · Scenarios
        </h2>
        <NotchedRail<Tab>
          tabs
          label="Scenario"
          size={RAIL.tabs}
          value={tab}
          onChange={setTab}
          className="w-[520px] max-w-full"
          options={TABS.map((t) => ({
            value: t.value,
            label: (
              <>
                <span className="sm:hidden">{t.short}</span>
                <span className="max-sm:hidden">{t.label}</span>
              </>
            ),
            id: `tab-${t.value}`,
            controls: `panel-${t.value}`,
          }))}
        />
      </div>

      <div className="flex flex-wrap gap-[22px]">
        <div className="flex max-w-full min-w-0 flex-[3_1_520px] flex-col">
          <motion.div
            key={tab}
            id={`panel-${tab}`}
            role="tabpanel"
            aria-labelledby={`tab-${tab}`}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={glide(0.7)}
          >
            {tab === 'ladder' && <PriceLadder model={model} direction={direction} />}
            {tab === 'sizes' && <SizeCompare model={model} direction={direction} fees={fees} />}
            {tab === 'sim' && <SessionSim model={model} />}
          </motion.div>
        </div>
        <BreakevenGauge value={model.result.breakevenWinRate} />
      </div>
    </section>
  )
}
