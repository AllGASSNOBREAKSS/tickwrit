import { AnimatePresence, MotionConfig, motion } from 'motion/react'
import { Suspense, lazy, useCallback, useState } from 'react'
import { BootScreen } from '@/components/brand/boot-screen'
import { SiteHeader } from '@/components/brand/site-header'
import { ThemeBackground } from '@/components/brand/theme-background'
import { TickerTape } from '@/components/brand/ticker-tape'
import { TradeBuilder } from '@/components/builder/trade-builder'
import { PickerPanel } from '@/components/picker/picker-panel'
import { ResultsPanel } from '@/components/results/results-panel'
import { SettingsPopover } from '@/components/settings/settings-panel'
import { DATA_VERIFIED_ON } from '@/data/contracts'
import { PrefsContext, usePrefsState } from '@/hooks/use-prefs'
import { useTrade } from '@/hooks/use-trade'

const ScenariosPanel = lazy(() => import('@/components/scenarios/scenarios-panel'))

export const REPO_URL = 'https://github.com/AllGASSNOBREAKSS/tickwrit'

const SKIN = { ledger: 'sk-ledger', chart: 'sk-chart', receipt: 'sk-receipt' } as const

/** Page load: sections rise 18px and fade in, staggered 0 / .08 / .16 / .24s. Runs once. */
const rise = {
  hidden: { opacity: 0, y: 18 },
  show: (i: number) => ({
    opacity: 1,
    y: 0,
    transition: { delay: i * 0.08, duration: 0.9, ease: [0.16, 1, 0.3, 1] as const },
  }),
}

export default function App() {
  const { prefs, setTheme, setMotion } = usePrefsState()
  const [intro] = useState(() => prefs.motion && !sessionStorageHas('tickwrit:booted'))
  const [booting, setBooting] = useState(intro)
  const [settingsOpen, setSettingsOpen] = useState(false)
  const endBoot = useCallback(() => {
    setBooting(false)
    try {
      window.sessionStorage.setItem('tickwrit:booted', '1')
    } catch {
      /* ignore */
    }
  }, [])
  const { state, dispatch, model } = useTrade()
  const selectContract = useCallback((id: string) => dispatch({ type: 'contract', id }), [dispatch])
  const skin = SKIN[prefs.theme]

  const section = (i: number) => ({
    custom: i,
    variants: rise,
    initial: prefs.motion ? ('hidden' as const) : false,
    animate: booting ? 'hidden' : 'show',
  })

  return (
    <PrefsContext.Provider value={prefs}>
      <MotionConfig reducedMotion={prefs.motion ? 'never' : 'always'}>
        <AnimatePresence>{booting && <BootScreen key="boot" onDone={endBoot} />}</AnimatePresence>

        <a
          href="#main"
          className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:rounded focus:bg-cream focus:px-3 focus:py-2 focus:text-ink"
        >
          Skip to calculator
        </a>

        <div className="grain relative min-h-dvh overflow-hidden bg-bg text-cream">
          <ThemeBackground theme={prefs.theme} model={model} direction={state.direction} />

          <div className="relative mx-auto flex max-w-[1440px] flex-col gap-[22px] px-4 pb-10 sm:px-8">
            <SiteHeader
              theme={prefs.theme}
              onTheme={setTheme}
              animateIntro={intro && !booting}
              settings={
                <SettingsPopover
                  open={settingsOpen}
                  onOpenChange={setSettingsOpen}
                  motionOn={prefs.motion}
                  onMotion={setMotion}
                  state={state}
                  model={model}
                  dispatch={dispatch}
                />
              }
            />

            <TickerTape />

            <main id="main" className="flex flex-col gap-[22px]">
              <div className="flex flex-wrap items-stretch gap-5">
                <motion.div {...section(0)} className="flex max-w-full min-w-0 flex-[1_1_280px] flex-col">
                  <PickerPanel contract={model.contract} skin={skin} onSelect={selectContract} />
                </motion.div>
                <motion.div {...section(1)} className="flex max-w-full min-w-0 flex-[2_1_460px] flex-col">
                  <TradeBuilder
                    state={state}
                    model={model}
                    dispatch={dispatch}
                    skin={skin}
                    onEditFees={() => setSettingsOpen(true)}
                  />
                </motion.div>
                <motion.div {...section(2)} className="flex max-w-full min-w-0 flex-[1_1_360px] flex-col">
                  <ResultsPanel model={model} direction={state.direction} />
                </motion.div>
              </div>

              <motion.div {...section(3)}>
                <Suspense
                  fallback={<div className={`card ${skin} h-[520px]`} role="status" aria-label="Loading scenarios" />}
                >
                  <ScenariosPanel model={model} direction={state.direction} fees={state.fees} skin={skin} />
                </Suspense>
              </motion.div>
            </main>

            <footer className="flex flex-wrap justify-between gap-3 border-t border-line pt-4 text-xs text-cream-dim">
              <p>
                Educational tool. Not financial advice. Futures are leveraged and you can lose more than you deposit.
              </p>
              <p className="flex flex-wrap gap-x-3 gap-y-1">
                <span>Prices are reference values, edit them. Specs from CME Group, verified {DATA_VERIFIED_ON}.</span>
                <a
                  href={REPO_URL}
                  target="_blank"
                  rel="noreferrer"
                  className="text-cream underline decoration-cream/30 underline-offset-2 hover:decoration-cream"
                >
                  Source on GitHub
                </a>
              </p>
            </footer>
          </div>
        </div>
      </MotionConfig>
    </PrefsContext.Provider>
  )
}

function sessionStorageHas(key: string): boolean {
  try {
    return window.sessionStorage.getItem(key) !== null
  } catch {
    return false
  }
}
