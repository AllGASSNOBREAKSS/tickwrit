import { SlidersHorizontal } from 'lucide-react'
import type { Dispatch } from 'react'
import { NotchedRail, RAIL } from '@/components/common/notched-rail'
import { LineField } from '@/components/common/line-field'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import type { TradeAction, TradeModel, TradeState } from '@/hooks/use-trade'
import type { DistanceMode, Side } from '@/lib/calc'

/** Header ⚙ button + popover: motion, distance units, R:R lock, fees, account, risk, win rate. */
export function SettingsPopover({
  open,
  onOpenChange,
  motionOn,
  onMotion,
  state,
  model,
  dispatch,
}: {
  open: boolean
  onOpenChange: (o: boolean) => void
  motionOn: boolean
  onMotion: (on: boolean) => void
  state: TradeState
  model: TradeModel
  dispatch: Dispatch<TradeAction>
}) {
  return (
    <Popover open={open} onOpenChange={onOpenChange}>
      <PopoverTrigger
        aria-label="Settings"
        className="key grid size-9 shrink-0 place-items-center text-cream data-[state=open]:border-cream/55"
      >
        <SlidersHorizontal className="size-[18px]" strokeWidth={1.25} aria-hidden />
      </PopoverTrigger>
      <PopoverContent
        align="end"
        sideOffset={8}
        className="pop-in flex w-[min(92vw,360px)] flex-col gap-5 rounded-md border border-line bg-surface-2 p-5 text-cream shadow-[0_24px_40px_rgba(0,0,0,.6)] ring-0"
      >
        <div className="flex items-center justify-between">
          <span className="tab-label">Settings</span>
          <span className="text-[11px] text-cream-dim">saved on this device</span>
        </div>

        <Group label="Motion">
          <NotchedRail
            label="Motion"
            size={RAIL.small}
            value={motionOn ? 'on' : 'off'}
            onChange={(v) => onMotion(v === 'on')}
            options={[
              { value: 'on', label: 'ON' },
              { value: 'off', label: 'OFF' },
            ]}
          />
        </Group>

        <Group label="Distances in">
          <NotchedRail<DistanceMode>
            label="Distances in"
            size={RAIL.small}
            value={state.mode}
            onChange={(v) => dispatch({ type: 'mode', value: v })}
            options={[
              { value: 'points', label: 'POINTS' },
              { value: 'ticks', label: 'TICKS' },
              { value: 'price', label: 'PRICE' },
            ]}
          />
        </Group>

        <Group label="R:R preset keeps fixed">
          <NotchedRail<Side>
            label="R:R preset keeps fixed"
            size={RAIL.small}
            value={state.lock}
            onChange={(v) => dispatch({ type: 'lock', value: v })}
            options={[
              { value: 'stop', label: 'STOP' },
              { value: 'target', label: 'TARGET' },
            ]}
          />
        </Group>

        <div className="grid grid-cols-2 gap-x-4 gap-y-4">
          <LineField
            label={`Fees · ${model.contract.size}`}
            value={String(model.fee)}
            onChange={(v) => dispatch({ type: 'fee', value: v })}
            prefix="$"
            hint="round turn / contract"
          />
          <LineField
            label="Win rate"
            value={state.winRate === null ? '' : String(state.winRate)}
            onChange={(v) => {
              const n = Number(v)
              dispatch({
                type: 'winRate',
                value: v.trim() === '' || !Number.isFinite(n) ? null : Math.min(99, Math.max(1, n)),
              })
            }}
            suffix="%"
            placeholder="not set"
          />
          <LineField
            label="Account size"
            value={state.account}
            onChange={(v) => dispatch({ type: 'account', value: v })}
            prefix="$"
            placeholder="optional"
          />
          <LineField
            label="Risk per trade"
            value={state.riskPct}
            onChange={(v) => dispatch({ type: 'riskPct', value: v })}
            suffix="%"
            placeholder="optional"
          />
        </div>
        <p className="text-[11px] leading-relaxed text-cream-dim">
          Fees vary by broker; set yours. They are saved per size class (Micro, E-mini, Standard…).
        </p>
      </PopoverContent>
    </Popover>
  )
}

function Group({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-1.5">
      <span className="field-label">{label}</span>
      {children}
    </div>
  )
}
