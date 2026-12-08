<p align="center">
  <img src="public/favicon.svg" width="84" alt="TICKWRIT logo: a typewriter key with three tick lines and a T stem" />
</p>

<h1 align="center">TICKWRIT</h1>
<p align="center"><em>Know the cost of every tick before you take it.</em></p>

<p align="center">
  <a href="https://github.com/AllGASSNOBREAKSS/tickwrit/actions/workflows/ci.yml"><img src="https://github.com/AllGASSNOBREAKSS/tickwrit/actions/workflows/ci.yml/badge.svg" alt="CI status" /></a>
  <a href="LICENSE"><img src="https://img.shields.io/badge/license-MIT-EFE6D2?labelColor=141413" alt="MIT license" /></a>
  <a href="https://tickwrit.vercel.app"><img src="https://img.shields.io/badge/live-tickwrit.vercel.app-EFE6D2?labelColor=141413" alt="Live site" /></a>
</p>

<p align="center">
  <a href="https://tickwrit.vercel.app"><b>Live app</b></a> ·
  <a href="#features">Features</a> ·
  <a href="#contract-data">Contract data</a> ·
  <a href="#the-math">The math</a> ·
  <a href="#local-setup">Local setup</a> ·
  <a href="CHANGELOG.md">Changelog</a>
</p>

<p align="center">
  <img src="docs/screenshot.png" alt="TICKWRIT on desktop, Ledger theme: market tree and spec card, trade builder, cream trade receipt, and the price ladder with a breakeven gauge" width="100%" />
</p>

A one-page futures P&L and risk calculator for day traders. Pick a CME market and contract size, set
direction, entry, contracts, stop and R:R, and read the result off a typed trade receipt that updates on
every keystroke: net P&L after fees, breakeven win rate, size equivalents, account risk and more. Every
number has an ⓘ that shows its formula with your numbers plugged in.

<p align="center">
  <img src="docs/screenshot-mobile.png" alt="TICKWRIT on a 375px phone screen" width="280" />
</p>

## Features

- **30 CME contracts** across equity index, metals, energy, crypto, FX and rates (standard, E-mini,
  micro, 100-oz and 1-oz sizes), each checked against CME Group's published specs.
- **01 · Market**: a market tree (family › size, with $/pt on every row), keyboard search
  (`mnq`, `gold`, `silver micro`, <kbd>Ctrl</kbd>/<kbd>⌘</kbd>+<kbd>K</kbd>) and a spec card that
  links to CME.
- **02 · Build the trade**: size and direction rails, a tick-stepped entry, contract chips, stop and
  target in **points, ticks or absolute price**, and R:R presets (1:1 to 1:5) that keep either the stop
  or the target fixed.
- **03 · Trade receipt**: position, gross target and stop, fees, notional, prices and ticks, the two
  big net totals, breakeven win rate, $ per point, size equivalents (`3 NQ = 30 MNQ`), a net R:R stamp,
  breakeven exit, account at risk, max contracts for your risk %, and expectancy.
- **04 · Scenarios** (lazy-loaded), next to a breakeven-win-rate gauge:
  - _Price ladder_: net P&L from −1R to your target R on a notched bar track.
  - _Size compare_: the same trade on every size of the family.
  - _Simulator_: 1,000 seeded Monte Carlo sessions in a Web Worker, with the median equity curve,
    5th–95th percentile band, chance of ending green, max drawdown and losing streaks.
- **Settings**: motion on/off, distance units, which side a preset keeps fixed, fees per size class,
  account size, risk per trade and win rate. Everything is saved on your device.
- **Edge cases handled**: empty inputs, no stop (R:R ∞, risk unlimited), fees that eat the target,
  wrong-side price levels, off-tick entries (snapped and flagged), huge contract counts.
- **Shareable setups**: the trade and theme sync to the URL, e.g.
  `?c=MNQ&d=long&e=21500&n=3&t=40&s=20&th=ledger` (`t`/`s` are distances in points).
- **Accessible**: full keyboard support (arrow keys move every rail), visible focus, ARIA labels,
  and color is never the only signal (gains carry `+` and ▲, losses a real minus `−` and ▼).

## Design: the Ledger

Black page, cream paper, typewriter type (Special Elite for display, Courier Prime for everything
else, both self-hosted). Green and red are used only for profit/loss and long/short.

- **Themes** (header rail, saved in `localStorage` and the URL as `th=`):
  - **Ledger** (default): ruled lines, a double margin rule and a faint "GENERAL LEDGER".
  - **Chart**: faint cream candlesticks, a dashed average line, and a price grid labeled from your
    entry and stop.
  - **Receipt**: tilted receipt slips that print your current trade.
- **Notched rails**: one shared switch (`src/components/common/notched-rail.tsx`) for size,
  direction, R:R, scenario tabs and theme. A tinted pill and a 3px marker glide to the active option
  (0.8s, `cubic-bezier(.22,1,.36,1)`) with a slower trail behind them. No bounce, no blur.
- **Motion rules**: values update in place and never replay an enter animation, so changing an input
  never flickers the page. Only the two receipt totals count up. Settings › Motion turns every
  transition off (it starts off if your OS asks for reduced motion).

## Prices are reference, not live

Real-time CME futures quotes are licensed, paid market data, and there is no legitimate free
real-time feed. P&L math doesn't need a live price anyway: only notional value and absolute
target/stop prices use the entry.

So the entry field is pre-filled with a **rough reference price** and labeled
_"Reference price, not live. Edit me."_ "Real-time" in TICKWRIT means the outputs recalculate on every
keystroke. Nothing is scraped.

`src/lib/price-provider.ts` defines a `PriceProvider` interface with a `ManualProvider`. To plug in a
licensed feed (e.g. Databento), implement the interface, register it, and select it with
`VITE_PRICE_PROVIDER`. Keep API keys on a server you control, because `VITE_` variables ship to the browser.

## Contract data

All specs live in [`src/data/contracts.ts`](src/data/contracts.ts) and are validated by the Zod schema
in [`src/data/contracts.schema.ts`](src/data/contracts.schema.ts). Tests assert for every contract that
`tickValue === tickSize × multiplier` (within 1e-9), that it has a CME `sourceUrl` and `lastVerified`
date, that reference prices sit on a valid tick, and that every family's size ratios match its
multipliers. `pnpm build` runs the contract tests before bundling.

**Verified: 2026-12-08.**

| Family       | ID  | Size                    | Exch. | $ per 1.00 |       Tick size | Tick value | Source                                                                                                                                                                                                             |
| ------------ | --- | ----------------------- | ----- | ---------: | --------------: | ---------: | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Nasdaq-100   | NQ  | E-mini                  | CME   |         20 |            0.25 |      $5.00 | [specs](https://www.cmegroup.com/markets/equities/nasdaq/e-mini-nasdaq-100.contractSpecs.html)                                                                                                                     |
| Nasdaq-100   | MNQ | Micro                   | CME   |          2 |            0.25 |      $0.50 | [specs](https://www.cmegroup.com/markets/equities/nasdaq/micro-e-mini-nasdaq-100.contractSpecs.html)                                                                                                               |
| S&P 500      | ES  | E-mini                  | CME   |         50 |            0.25 |     $12.50 | [specs](https://www.cmegroup.com/markets/equities/sp/e-mini-sandp500.contractSpecs.html)                                                                                                                           |
| S&P 500      | MES | Micro                   | CME   |          5 |            0.25 |      $1.25 | [specs](https://www.cmegroup.com/markets/equities/sp/micro-e-mini-sandp-500.contractSpecs.html)                                                                                                                    |
| Dow          | YM  | E-mini                  | CBOT  |          5 |            1.00 |      $5.00 | [specs](https://www.cmegroup.com/markets/equities/dow-jones/e-mini-dow.contractSpecs.html)                                                                                                                         |
| Dow          | MYM | Micro                   | CBOT  |       0.50 |            1.00 |      $0.50 | [specs](https://www.cmegroup.com/markets/equities/dow-jones/micro-e-mini-dow.contractSpecs.html)                                                                                                                   |
| Russell 2000 | RTY | E-mini                  | CME   |         50 |            0.10 |      $5.00 | [specs](https://www.cmegroup.com/markets/equities/russell/e-mini-russell-2000.contractSpecs.html)                                                                                                                  |
| Russell 2000 | M2K | Micro                   | CME   |          5 |            0.10 |      $0.50 | [specs](https://www.cmegroup.com/markets/equities/russell/micro-e-mini-russell-2000.contractSpecs.html)                                                                                                            |
| Gold         | GC  | Standard (100 oz)       | COMEX |        100 |            0.10 |     $10.00 | [specs](https://www.cmegroup.com/markets/metals/precious/gold.contractSpecs.html) · [rulebook](https://www.cmegroup.com/rulebook/COMEX/1a/113.pdf)                                                                 |
| Gold         | MGC | Micro (10 oz)           | COMEX |         10 |            0.10 |      $1.00 | [specs](https://www.cmegroup.com/markets/metals/precious/e-micro-gold.contractSpecs.html)                                                                                                                          |
| Gold         | 1OZ | 1-oz                    | COMEX |          1 |            0.25 |      $0.25 | [specs](https://www.cmegroup.com/markets/metals/precious/1-ounce-gold.contractSpecs.html) · [FAQ](https://www.cmegroup.com/articles/faqs/faq-1-oz-gold-futures.html)                                               |
| Silver       | SI  | Standard (5,000 oz)     | COMEX |      5,000 |           0.005 |     $25.00 | [specs](https://www.cmegroup.com/markets/metals/precious/silver.contractSpecs.html) · [rulebook](https://www.cmegroup.com/rulebook/COMEX/1a/112.pdf)                                                               |
| Silver       | SIL | Micro (1,000 oz)        | COMEX |      1,000 |           0.005 |      $5.00 | [specs](https://www.cmegroup.com/markets/metals/precious/1000-oz-silver.contractSpecs.html) · [rulebook](https://www.cmegroup.com/rulebook/COMEX/1a/121.pdf)                                                       |
| Silver       | SIC | 100-oz                  | COMEX |        100 |            0.01 |      $1.00 | [specs](https://www.cmegroup.com/markets/metals/precious/100-ounce-silver.contractSpecs.html) · [rulebook](https://www.cmegroup.com/rulebook/COMEX/1a/130.pdf)                                                     |
| Copper       | HG  | Standard (25,000 lb)    | COMEX |     25,000 |          0.0005 |     $12.50 | [specs](https://www.cmegroup.com/markets/metals/base/copper.contractSpecs.html)                                                                                                                                    |
| Copper       | MHG | Micro (2,500 lb)        | COMEX |      2,500 |          0.0005 |      $1.25 | [specs](https://www.cmegroup.com/markets/metals/base/micro-copper.contractSpecs.html) · [FAQ](https://www.cmegroup.com/articles/faqs/micro-copper-futures-faq.html)                                                |
| Crude Oil    | CL  | Standard (1,000 bbl)    | NYMEX |      1,000 |            0.01 |     $10.00 | [specs](https://www.cmegroup.com/markets/energy/crude-oil/light-sweet-crude.contractSpecs.html) · [rulebook](https://www.cmegroup.com/rulebook/NYMEX/2/200.pdf)                                                    |
| Crude Oil    | QM  | E-mini (500 bbl)        | NYMEX |        500 |           0.025 |     $12.50 | [specs](https://www.cmegroup.com/markets/energy/crude-oil/emini-crude-oil.contractSpecs.html) · [rulebook](https://www.cmegroup.com/rulebook/NYMEX/4/401.pdf)                                                      |
| Crude Oil    | MCL | Micro (100 bbl)         | NYMEX |        100 |            0.01 |      $1.00 | [specs](https://www.cmegroup.com/markets/energy/crude-oil/micro-wti-crude-oil.contractSpecs.html)                                                                                                                  |
| Natural Gas  | NG  | Standard (10,000 mmBtu) | NYMEX |     10,000 |           0.001 |     $10.00 | [specs](https://www.cmegroup.com/markets/energy/natural-gas/natural-gas.contractSpecs.html)                                                                                                                        |
| Natural Gas  | QG  | E-mini (2,500 mmBtu)    | NYMEX |      2,500 |           0.005 |     $12.50 | [specs](https://www.cmegroup.com/markets/energy/natural-gas/emini-natural-gas.contractSpecs.html)                                                                                                                  |
| Natural Gas  | MNG | Micro (1,000 mmBtu)     | NYMEX |      1,000 |           0.001 |      $1.00 | [specs](https://www.cmegroup.com/markets/energy/natural-gas/micro-henry-hub-natural-gas.contractSpecs.html) · [fact card](https://www.cmegroup.com/markets/energy/files/micro-henry-hub-natural-gas-fact-card.pdf) |
| Bitcoin      | BTC | Standard (5 BTC)        | CME   |          5 |            5.00 |     $25.00 | [specs](https://www.cmegroup.com/markets/cryptocurrencies/bitcoin/bitcoin.contractSpecs.html)                                                                                                                      |
| Bitcoin      | MBT | Micro (0.1 BTC)         | CME   |        0.1 |            5.00 |      $0.50 | [specs](https://www.cmegroup.com/markets/cryptocurrencies/bitcoin/micro-bitcoin.contractSpecs.html)                                                                                                                |
| Ether        | ETH | Standard (50 ETH)       | CME   |         50 |            0.50 |     $25.00 | [specs](https://www.cmegroup.com/markets/cryptocurrencies/ether/ether.contractSpecs.html) · [rulebook](https://www.cmegroup.com/rulebook/CME/III/300/349.pdf)                                                      |
| Ether        | MET | Micro (0.1 ETH)         | CME   |        0.1 |            0.50 |      $0.05 | [specs](https://www.cmegroup.com/markets/cryptocurrencies/ether/micro-ether.contractSpecs.html)                                                                                                                    |
| Euro FX      | 6E  | Standard (125,000 EUR)  | CME   |    125,000 |         0.00005 |      $6.25 | [specs](https://www.cmegroup.com/markets/fx/g10/euro-fx.contractSpecs.html)                                                                                                                                        |
| Euro FX      | M6E | Micro (12,500 EUR)      | CME   |     12,500 |          0.0001 |      $1.25 | [specs](https://www.cmegroup.com/markets/fx/g10/e-micro-euro.contractSpecs.html)                                                                                                                                   |
| 10-Yr Note   | ZN  | Standard                | CBOT  |      1,000 | 1/64 (0.015625) |    $15.625 | [specs](https://www.cmegroup.com/markets/interest-rates/us-treasury/10-year-us-treasury-note.contractSpecs.html)                                                                                                   |
| 30-Yr Bond   | ZB  | Standard                | CBOT  |      1,000 |  1/32 (0.03125) |     $31.25 | [specs](https://www.cmegroup.com/markets/interest-rates/us-treasury/30-year-us-treasury-bond.contractSpecs.html)                                                                                                   |

### How it was verified

- **Method.** cmegroup.com's contract-spec pages return HTTP 403 to automated requests from the build
  environment. Each row was therefore checked against CME Group's own published text (contract-spec
  page content, COMEX/NYMEX/CBOT rulebook chapters, fact cards and FAQs on cmegroup.com) as indexed
  by search on 2026-12-08. Before relying on a number with real money, open the linked CME page.
- **No tick or multiplier values needed correcting.** All 30 rows matched CME.
- **Silver (checked carefully):** SI outright tick $0.005 = $25.00 (spreads/settlement use $0.001).
  SIL outright tick $0.005 = $5.00. The tick was cut from $0.01 in September 2020
  ([SER-8635](https://www.cmegroup.com/notices/ser/2020/08/SER-8635.pdf)). SIC is $0.01 = $1.00 per
  COMEX rulebook [Ch. 130](https://www.cmegroup.com/rulebook/COMEX/1a/130.pdf) and the CME fact card.
  The SIC specs page text showed a conflicting "0.25" figure. The rulebook governs.
- **Session hours corrected for crypto.** BTC, MBT, ETH and MET have traded **24/7 on CME Globex since
  2026-05-29**, with maintenance Mon–Fri 4:00–4:02pm CT and Sat 2:00–4:00am CT. 1OZ gold also trades
  24/7. Everything else uses Sun–Fri 6:00pm–5:00pm ET with a 60-minute daily break.
- **6E:** the Globex outright tick is 0.00005 ($6.25). ClearPort uses 0.00001 ($1.25). TICKWRIT uses Globex.
- **Spec-page URLs:** some `contractSpecs.html` paths follow CME's standard URL pattern and could not
  be loaded from the build environment (403). The secondary rulebook/FAQ links are the documents that
  were actually read.

### Treasuries (ZN, ZB)

v1 takes **decimal** input (e.g. `112.515625`) and shows the 32nds notation next to it everywhere
(`112-16.5`, where `.5` = half of a 32nd). Off-tick prices are snapped to the nearest 1/64 (ZN) or
1/32 (ZB) and flagged.

## The math

All in [`src/lib/calc.ts`](src/lib/calc.ts): pure functions, money via **decimal.js**, rounded to cents
half away from zero. Inputs: contract, direction, entry, contracts `n`, target and stop distances,
round-turn fee per contract `f`, optional account `A`, risk % `r` and win rate `p`.

Distances can be typed in points, ticks or absolute price. They are converted to points and
**snapped to the nearest tick**, and the UI warns when snapping changed your number.

```
pointValue          = multiplier
tickValue           = tickSize × multiplier
targetTicks         = targetPoints / tickSize        stopTicks = stopPoints / tickSize
targetPrice         = entry ± targetPoints           stopPrice = entry ∓ stopPoints   (long: +/−, short: −/+)
notional            = entry × multiplier × n
grossWin            = targetPoints × multiplier × n
grossLoss           = stopPoints × multiplier × n
fees                = f × n
netWin              = grossWin − fees
netLoss             = grossLoss + fees
plannedRR           = targetPoints / stopPoints
netRR               = netWin / netLoss
breakevenWinRate    = netLoss / (netWin + netLoss)
expectancyPerTrade  = p × netWin − (1 − p) × netLoss
riskPctOfAccount    = netLoss / A
maxContracts        = floor((A × r) / (stopPoints × multiplier + f))
dollarPerPoint      = multiplier × n
breakevenPrice      = entry ± fees / (multiplier × n)
equivalent          = n × ratioToStandard(from) / ratioToStandard(to)     e.g. 3 NQ = 30 MNQ
```

Edge cases: stop = 0 → "no stop" warning, R:R = ∞, risk unlimited, no breakeven/expectancy/max
contracts. netWin ≤ 0 → "fees eat this target" flag, net R:R and breakeven undefined. Wrong-side price
levels are ignored and flagged. Contracts are floored to whole numbers and capped at 1,000,000.

**Price ladder:** 1R = stop distance (or the target distance if there is no stop). Prices are snapped to
ticks, and P&L is net of round-turn fees.

**Monte Carlo** ([`src/lib/montecarlo.ts`](src/lib/montecarlo.ts)): seeded mulberry32 PRNG, integer-cent
equity, each trade wins `netWin` with probability `p` or loses `netLoss`. Reports per-day 5th/50th/95th
percentiles, chance of ending green, max peak-to-trough drawdown (median, 95th) and the longest losing
streak (median, worst). Runs in a Web Worker.

## Tech stack

Vite · React 19 · TypeScript (`strict`, `noUncheckedIndexedAccess`) · Tailwind CSS v4 · shadcn/ui
(Popover, Tooltip, ScrollArea, Chart) · Magic UI (File Tree, Number Ticker) · Fancy Components
(Typewriter, Scramble In, first load only) · loading.dev (Steps, Scan) · Ariakit (instrument combobox)
· Motion · Zod · Recharts · decimal.js · Vitest · @fontsource · pnpm.

TypeScript is pinned to 6.0 because typescript-eslint does not support TS 7 yet.

## Local setup

```sh
pnpm i
pnpm dev          # http://localhost:5173
pnpm test         # 269 tests: every formula, every contract, state, formatting
pnpm lint         # ESLint (typescript-eslint strict)
pnpm typecheck
pnpm build        # typecheck → contract validation → vite build
```

## Project structure

```
tickwrit/
├─ public/                 favicon.svg, og.png
├─ docs/                   README screenshots
├─ src/
│  ├─ components/
│  │  ├─ brand/            logo, header, ticker tape, theme backgrounds, boot screen
│  │  ├─ common/           notched rail, line field, formula popover
│  │  ├─ picker/           01 · market tree, search, spec card
│  │  ├─ builder/          02 · trade builder
│  │  ├─ results/          03 · trade receipt
│  │  ├─ scenarios/        04 · price ladder, size compare, simulator, breakeven gauge (lazy)
│  │  ├─ settings/         settings popover
│  │  ├─ ui/               shadcn + Magic UI components (vendored)
│  │  └─ fancy/            Fancy Components text effects (vendored)
│  ├─ data/                contracts.ts, contracts.schema.ts
│  ├─ hooks/               use-trade.ts (reducer, derived model, URL + storage sync), use-prefs.ts (theme, motion)
│  ├─ lib/                 calc.ts, format.ts, explain.ts, montecarlo.ts (+ worker), url-state.ts,
│  │                       price-provider.ts, search.ts, labels.ts
│  ├─ styles/globals.css   palette, theme skins, receipt paper, motion rules
│  └─ App.tsx, main.tsx
├─ tests/                  calc, contracts, format and state tests
└─ .github/                CI, issue and PR templates, Dependabot
```

## How to add a new contract

1. Open the product's CME contract-specs page (and rulebook chapter if anything is ambiguous).
   Confirm the **contract unit**, **outright minimum tick** and **tick value**.
2. Add an entry to `raw` in `src/data/contracts.ts`: `multiplier` is dollars per 1.00 of the quoted
   price, `tickValue` must equal `tickSize × multiplier`, `priceDecimals` must be able to show one tick,
   `ratioToStandard` is `multiplier / largest multiplier in the family`, and `referencePrice` must be on
   a valid tick. Set `sourceUrl` and `lastVerified`.
3. Add the row to the hand-checked table in `tests/contracts.test.ts` and to the README table.
4. `pnpm test`. The schema, tick-value, ratio and source checks must pass.

If you cannot verify a spec from CME, leave the contract out.

## Contributing

See [CONTRIBUTING.md](CONTRIBUTING.md). Spec corrections are the most valuable contribution: open a
[contract spec issue](https://github.com/AllGASSNOBREAKSS/tickwrit/issues/new?template=spec-correction.yml)
with the CME source. Security issues: see [SECURITY.md](SECURITY.md).

## Disclaimer

Educational tool. Not financial advice. Futures are leveraged and you can lose more than you deposit.
Contract specs change, and fills can slip past stops. Verify specs with CME and costs with your broker
before trading.

## License

[MIT](LICENSE)
