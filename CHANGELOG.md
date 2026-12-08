# Changelog

All notable changes to this project are documented here. Format: [Keep a Changelog](https://keepachangelog.com/), versioning: [SemVer](https://semver.org/).

## [1.1.0] - 2026-12-08 · Ledger redesign

### Added

- Theme rail in the header: **Ledger** (default), **Chart** and **Receipt** page backgrounds with matching card skins. Saved in `localStorage` and the URL (`th=`).
- `NotchedRail`: one shared switch with a gliding pill, marker and trail, used for contract size, direction, R:R, scenario tabs and theme. Arrow keys, Home and End move the selection.
- Settings popover with a **Motion on/off** toggle (defaults to the OS reduced-motion setting), distance units, R:R lock, fees, account size, risk % and win rate.
- Trade receipt: the results panel is now a perforated cream receipt with dotted leaders, counting net totals, a net R:R stamp and a barcode.
- Scrolling ticker tape of every contract's $/pt and $/tick.
- Breakeven win-rate gauge next to the scenarios.
- Cream index-card spec card, ⌘K / Ctrl+K search shortcut, header tooltips.
- Repository: issue templates, pull-request template, `SECURITY.md`, Dependabot, `.editorconfig`.

### Changed

- New palette tokens (`#070707` page, cream paper, ink text) and a new hairline logo that draws itself on load; favicon and social image updated.
- Price ladder shows −1R to your target R as bars on a notched track. Size compare shows one card per size.
- All transitions use one long, soft ease-out (`cubic-bezier(.22,1,.36,1)`) with no bounce, overshoot or blur. Values update in place, so changing an input never replays an enter animation.
- The R:R preset lights up on load when the setup is an exact 1:1, 1:1.5, 1:2, 1:3 or 1:5.

### Removed

- Magic UI Dither and Border Beam backgrounds, the segmented control and the direction toggle (replaced by notched rails).
- Generated `coverage/` output is no longer tracked.

## [1.0.0] - 2026-12-08

### Added

- 30 CME contracts (equity index, metals, energy, crypto, FX, rates) verified against CME Group material on 2026-12-08, with Zod schema and spec tests.
- Decimal-safe P&L, risk, R:R, breakeven, expectancy, max-contracts and size-equivalence math with tick snapping.
- Instrument picker (market tree, Ariakit search, size switcher, spec card).
- Trade builder with points/ticks/price distance modes, R:R presets with side lock, per-size-class fees.
- Results panel with animated tickers and live formula popovers for every value.
- Scenarios: price ladder, seeded Monte Carlo session simulator (Web Worker), size compare.
- URL-shareable setups and localStorage persistence for fees, account size and risk %.
- Black + cream theme, Special Elite / Courier Prime, dither background, boot sequence, monogram logo.
