import { AnimatePresence, motion, useReducedMotion } from 'motion/react'
import { Suspense, lazy, useCallback, useState } from 'react'
import { BootScreen } from '@/components/brand/boot-screen'
import { LogoMark } from '@/components/brand/logo'
import { TradeBuilder } from '@/components/builder/trade-builder'
import ScrambleIn from '@/components/fancy/text/scramble-in'
import { PickerPanel } from '@/components/picker/picker-panel'
import { ResultsPanel } from '@/components/results/results-panel'
import { DATA_VERIFIED_ON } from '@/data/contracts'
import { useTrade } from '@/hooks/use-trade'

const ScenariosPanel = lazy(() => import('@/components/scenarios/scenarios-panel'))
// Decorative WebGL background: loaded after first paint so it never blocks the calculator.
const Dither = lazy(() => import('@/components/ui/dither').then((m) => ({ default: m.Dither })))

export const REPO_URL = 'https://github.com/AllGASSNOBREAKSS/tickwrit'

const rise = {
  hidden: { opacity: 0, y: 14 },
  show: (i: number) => ({
    opacity: 1,
    y: 0,
    transition: { delay: i * 0.06, type: 'spring' as const, stiffness: 260, damping: 30 },
  }),
}

export default function App() {
  const reduce = useReducedMotion()
  const [booting, setBooting] = useState(() => !reduce && !sessionStorageHas('tickwrit:booted'))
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

  return (
    <>
      <div aria-hidden className="pointer-events-none fixed inset-0 -z-10 bg-bg">
        <Suspense fallback={null}>
          <Dither
            pattern="horizon"
            colors={['#0A0A0A', '#1d1b17']}
            intensity={0.35}
            speed={reduce ? 0 : 0.3}
            fps={24}
            interactive={!reduce}
            className="opacity-90"
          />
        </Suspense>
      </div>

      <AnimatePresence>{booting && <BootScreen key="boot" onDone={endBoot} />}</AnimatePresence>

      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:rounded-lg focus:bg-cream focus:px-3 focus:py-2 focus:text-bg"
      >
        Skip to calculator
      </a>

      <div className="mx-auto flex min-h-dvh max-w-[1440px] flex-col gap-4 px-3 py-4 sm:px-5 lg:px-6">
        <header className="flex flex-wrap items-center justify-between gap-3 py-1">
          <div className="flex items-center gap-3">
            <LogoMark />
            <div>
              <h1 className="font-display text-2xl leading-none tracking-[0.18em] text-cream">
                {booting || reduce ? (
                  'TICKWRIT'
                ) : (
                  <ScrambleIn text="TICKWRIT" scrambleSpeed={28} scrambledLetterCount={3} />
                )}
              </h1>
              <p className="mt-1 text-xs text-cream-dim">Know the cost of every tick before you take it.</p>
            </div>
          </div>
          <p className="num rounded-full border border-line bg-surface/90 px-3 py-1 text-[11px] text-cream-dim">
            Specs verified {DATA_VERIFIED_ON} · prices are reference, not live
          </p>
        </header>

        <main id="main" className="flex flex-col gap-4">
          <div className="grid gap-4 lg:grid-cols-[minmax(260px,300px)_minmax(0,1fr)_minmax(0,1.05fr)]">
            {[
              <PickerPanel key="p" contract={model.contract} family={model.family} onSelect={selectContract} />,
              <TradeBuilder key="b" state={state} model={model} dispatch={dispatch} />,
              <ResultsPanel key="r" model={model} direction={state.direction} />,
            ].map((panel, i) => (
              <motion.div
                key={i}
                custom={i}
                variants={rise}
                initial={reduce ? false : 'hidden'}
                animate={booting ? 'hidden' : 'show'}
                className="min-w-0"
              >
                {panel}
              </motion.div>
            ))}
          </div>

          <Suspense
            fallback={<div className="panel h-[560px] animate-pulse" role="status" aria-label="Loading scenarios" />}
          >
            <ScenariosPanel model={model} direction={state.direction} fees={state.fees} />
          </Suspense>
        </main>

        <footer className="mt-4 flex flex-col gap-2 border-t border-line py-5 text-xs text-cream-dim sm:flex-row sm:items-center sm:justify-between">
          <p className="max-w-2xl">
            Educational tool. Not financial advice. Futures are leveraged and you can lose more than you deposit.
          </p>
          <p className="num flex gap-3">
            <span>Contract data verified {DATA_VERIFIED_ON}</span>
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
    </>
  )
}

function sessionStorageHas(key: string): boolean {
  try {
    return window.sessionStorage.getItem(key) !== null
  } catch {
    return false
  }
}
