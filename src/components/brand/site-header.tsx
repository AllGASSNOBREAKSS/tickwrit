import type { ReactNode } from 'react'
import Typewriter from '@/components/fancy/text/typewriter'
import ScrambleIn from '@/components/fancy/text/scramble-in'
import { NotchedRail, RAIL } from '@/components/common/notched-rail'
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip'
import type { Theme } from '@/hooks/use-prefs'
import { LogoMark } from './logo'

const TAGLINE = 'KNOW THE COST OF EVERY TICK BEFORE YOU TAKE IT'

/**
 * Logo + wordmark + tagline on the left; theme rail, session chips and settings on the right.
 * The scramble and typewriter run once, on first load, and never on state changes.
 */
export function SiteHeader({
  theme,
  onTheme,
  animateIntro,
  settings,
}: {
  theme: Theme
  onTheme: (t: Theme) => void
  animateIntro: boolean
  settings: ReactNode
}) {
  return (
    <header className="flex flex-wrap items-center justify-between gap-4 pt-[26px]">
      <div className="flex min-w-0 items-center gap-3.5">
        <LogoMark draw={animateIntro} />
        <div className="flex min-w-0 flex-col">
          <h1 className="font-display text-[clamp(28px,7vw,34px)] leading-none tracking-[.06em]">
            {animateIntro ? <ScrambleIn text="TICKWRIT" scrambleSpeed={28} scrambledLetterCount={3} /> : 'TICKWRIT'}
            <span aria-hidden className="cursor-blink">
              _
            </span>
          </h1>
          <p className="text-[11px] tracking-[.14em] text-cream-dim sm:text-xs">
            {animateIntro ? (
              // The invisible copy reserves the final size so typing never shifts the layout.
              <span className="relative block">
                <span className="invisible">{TAGLINE}</span>
                <span className="sr-only">{TAGLINE}</span>
                <Typewriter
                  as="span"
                  aria-hidden
                  text={TAGLINE}
                  speed={18}
                  initialDelay={250}
                  loop={false}
                  showCursor={false}
                  className="absolute inset-0 tracking-[inherit]"
                />
              </span>
            ) : (
              TAGLINE
            )}
          </p>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2.5 text-xs text-cream-dim">
        <NotchedRail<Theme>
          label="Theme"
          size={RAIL.theme}
          value={theme}
          onChange={onTheme}
          className="w-[300px] max-w-full"
          options={[
            { value: 'chart', label: 'CHART' },
            { value: 'receipt', label: 'RECEIPT' },
            { value: 'ledger', label: 'LEDGER' },
          ]}
        />
        <TooltipProvider delayDuration={250}>
          <Chip tip="Regular trading hours for US equity index futures. Each contract's full session is on its spec card.">
            <span className="rounded border border-cream/14 px-3 py-[7px]">GLOBEX · RTH 09:30–16:00 ET</span>
          </Chip>
          <Chip tip="Entry prices are rough reference values, not a live feed. Type your own.">
            <span className="rounded border border-dashed border-cream/30 px-3 py-[7px]">REF PRICES · NOT LIVE</span>
          </Chip>
        </TooltipProvider>
        {settings}
      </div>
    </header>
  )
}

function Chip({ tip, children }: { tip: string; children: ReactNode }) {
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <span tabIndex={0} className="cursor-help rounded">
          {children}
        </span>
      </TooltipTrigger>
      <TooltipContent
        side="bottom"
        sideOffset={6}
        className="max-w-[260px] rounded-[3px] bg-cream text-xs leading-snug text-ink [&_svg]:bg-cream [&_svg]:fill-cream"
      >
        {tip}
      </TooltipContent>
    </Tooltip>
  )
}
