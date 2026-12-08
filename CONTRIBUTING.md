# Contributing to TICKWRIT

Thanks for helping. Accuracy beats features here: a wrong tick value makes the tool worthless.

## Setup

```sh
pnpm i
pnpm dev        # http://localhost:5173
pnpm test       # every formula and every contract spec
pnpm lint && pnpm typecheck && pnpm format:check
```

## Ground rules

- **Never invent a contract spec.** Every row in `src/data/contracts.ts` must come from a CME Group
  page (contract specs, rulebook chapter, fact card or FAQ). Put the URL in `sourceUrl` and the date
  you checked it in `lastVerified`. If you can't verify it, don't add it.
- **Money math goes through decimal.js** (`src/lib/calc.ts`). No raw float sums of dollars.
- **Every formula change needs a hand-checked test** in `tests/calc.test.ts`.
- Keep `src/lib/*` pure: no React or DOM imports.
- Use only the palette tokens in `src/styles/globals.css`. Green and red mean profit/loss and long/short only.
- Switches are `NotchedRail`. Keep the motion rules: glide easing, no bounce, no blur, and never re-play an enter animation when a value changes.
- No live-price scraping. A real feed must implement `PriceProvider` in `src/lib/price-provider.ts`
  and come from a licensed source.

## Adding a contract

See "How to add a new contract" in the README.

## Reporting issues

Use the issue templates: **Bug report** or **Contract spec correction** (include the CME link).

## Pull requests

CI runs lint, format check, typecheck, tests and build on every push and PR. Keep PRs focused, and
describe how you verified any spec change (paste the CME text you relied on).
