# Changelog

All notable changes to this project are documented here. Format: [Keep a Changelog](https://keepachangelog.com/), versioning: [SemVer](https://semver.org/).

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
