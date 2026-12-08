import { ContractListSchema, type Contract, type ContractInput } from './contracts.schema'

/**
 * CME Group contract specifications.
 *
 * Every row was checked on 2026-12-08 against CME Group's own published material
 * (contract-specs pages, COMEX/NYMEX/CBOT rulebook chapters, fact cards and FAQs on
 * cmegroup.com). See README → "Contract data" for the method and the discrepancies found.
 *
 * `referencePrice` is a rough starting value so the form is not empty. It is NOT a quote.
 */
const VERIFIED = '2026-12-08'
const CME = 'https://www.cmegroup.com/markets'

const GLOBEX_23H = 'CME Globex Sun–Fri 6:00pm–5:00pm ET, 60-min daily break'
const CRYPTO_24_7 =
  'CME Globex 24/7 since 2026-05-29; maintenance Mon–Fri 4:00–4:02pm CT and Sat 2:00–4:00am CT'

const raw: ContractInput[] = [
  // ── Equity Index ───────────────────────────────────────────────────────────
  {
    id: 'NQ', root: 'NQ', family: 'Nasdaq-100', assetClass: 'Equity Index', size: 'E-mini',
    sizeLabel: 'E-mini', name: 'E-mini Nasdaq-100', exchange: 'CME',
    multiplier: 20, tickSize: 0.25, tickValue: 5, priceDecimals: 2, unitLabel: 'index point',
    ratioToStandard: 1, sessionNote: GLOBEX_23H, referencePrice: 21500,
    sourceUrl: `${CME}/equities/nasdaq/e-mini-nasdaq-100.contractSpecs.html`, lastVerified: VERIFIED,
  },
  {
    id: 'MNQ', root: 'NQ', family: 'Nasdaq-100', assetClass: 'Equity Index', size: 'Micro',
    sizeLabel: 'Micro', name: 'Micro E-mini Nasdaq-100', exchange: 'CME',
    multiplier: 2, tickSize: 0.25, tickValue: 0.5, priceDecimals: 2, unitLabel: 'index point',
    ratioToStandard: 0.1, sessionNote: GLOBEX_23H, referencePrice: 21500,
    sourceUrl: `${CME}/equities/nasdaq/micro-e-mini-nasdaq-100.contractSpecs.html`, lastVerified: VERIFIED,
  },
  {
    id: 'ES', root: 'ES', family: 'S&P 500', assetClass: 'Equity Index', size: 'E-mini',
    sizeLabel: 'E-mini', name: 'E-mini S&P 500', exchange: 'CME',
    multiplier: 50, tickSize: 0.25, tickValue: 12.5, priceDecimals: 2, unitLabel: 'index point',
    ratioToStandard: 1, sessionNote: GLOBEX_23H, referencePrice: 6000,
    sourceUrl: `${CME}/equities/sp/e-mini-sandp500.contractSpecs.html`, lastVerified: VERIFIED,
  },
  {
    id: 'MES', root: 'ES', family: 'S&P 500', assetClass: 'Equity Index', size: 'Micro',
    sizeLabel: 'Micro', name: 'Micro E-mini S&P 500', exchange: 'CME',
    multiplier: 5, tickSize: 0.25, tickValue: 1.25, priceDecimals: 2, unitLabel: 'index point',
    ratioToStandard: 0.1, sessionNote: GLOBEX_23H, referencePrice: 6000,
    sourceUrl: `${CME}/equities/sp/micro-e-mini-sandp-500.contractSpecs.html`, lastVerified: VERIFIED,
  },
  {
    id: 'YM', root: 'YM', family: 'Dow', assetClass: 'Equity Index', size: 'E-mini',
    sizeLabel: 'E-mini', name: 'E-mini Dow ($5)', exchange: 'CBOT',
    multiplier: 5, tickSize: 1, tickValue: 5, priceDecimals: 0, unitLabel: 'index point',
    ratioToStandard: 1, sessionNote: GLOBEX_23H, referencePrice: 44000,
    sourceUrl: `${CME}/equities/dow-jones/e-mini-dow.contractSpecs.html`, lastVerified: VERIFIED,
  },
  {
    id: 'MYM', root: 'YM', family: 'Dow', assetClass: 'Equity Index', size: 'Micro',
    sizeLabel: 'Micro', name: 'Micro E-mini Dow', exchange: 'CBOT',
    multiplier: 0.5, tickSize: 1, tickValue: 0.5, priceDecimals: 0, unitLabel: 'index point',
    ratioToStandard: 0.1, sessionNote: GLOBEX_23H, referencePrice: 44000,
    sourceUrl: `${CME}/equities/dow-jones/micro-e-mini-dow.contractSpecs.html`, lastVerified: VERIFIED,
  },
  {
    id: 'RTY', root: 'RTY', family: 'Russell 2000', assetClass: 'Equity Index', size: 'E-mini',
    sizeLabel: 'E-mini', name: 'E-mini Russell 2000', exchange: 'CME',
    multiplier: 50, tickSize: 0.1, tickValue: 5, priceDecimals: 1, unitLabel: 'index point',
    ratioToStandard: 1, sessionNote: GLOBEX_23H, referencePrice: 2300,
    sourceUrl: `${CME}/equities/russell/e-mini-russell-2000.contractSpecs.html`, lastVerified: VERIFIED,
  },
  {
    id: 'M2K', root: 'RTY', family: 'Russell 2000', assetClass: 'Equity Index', size: 'Micro',
    sizeLabel: 'Micro', name: 'Micro E-mini Russell 2000', exchange: 'CME',
    multiplier: 5, tickSize: 0.1, tickValue: 0.5, priceDecimals: 1, unitLabel: 'index point',
    ratioToStandard: 0.1, sessionNote: GLOBEX_23H, referencePrice: 2300,
    sourceUrl: `${CME}/equities/russell/micro-e-mini-russell-2000.contractSpecs.html`, lastVerified: VERIFIED,
  },

  // ── Metals ─────────────────────────────────────────────────────────────────
  {
    id: 'GC', root: 'GC', family: 'Gold', assetClass: 'Metals', size: 'Standard',
    sizeLabel: 'Standard (100 oz)', name: 'Gold', exchange: 'COMEX',
    multiplier: 100, tickSize: 0.1, tickValue: 10, priceDecimals: 1, unitLabel: 'troy oz',
    ratioToStandard: 1, sessionNote: GLOBEX_23H, referencePrice: 4000,
    sourceUrl: `${CME}/metals/precious/gold.contractSpecs.html`,
    secondarySourceUrl: 'https://www.cmegroup.com/rulebook/COMEX/1a/113.pdf', lastVerified: VERIFIED,
  },
  {
    id: 'MGC', root: 'GC', family: 'Gold', assetClass: 'Metals', size: 'Micro',
    sizeLabel: 'Micro (10 oz)', name: 'Micro Gold', exchange: 'COMEX',
    multiplier: 10, tickSize: 0.1, tickValue: 1, priceDecimals: 1, unitLabel: 'troy oz',
    ratioToStandard: 0.1, sessionNote: GLOBEX_23H, referencePrice: 4000,
    sourceUrl: `${CME}/metals/precious/e-micro-gold.contractSpecs.html`, lastVerified: VERIFIED,
  },
  {
    id: '1OZ', root: 'GC', family: 'Gold', assetClass: 'Metals', size: '1-oz',
    sizeLabel: '1-oz', name: '1-Ounce Gold', exchange: 'COMEX',
    multiplier: 1, tickSize: 0.25, tickValue: 0.25, priceDecimals: 2, unitLabel: 'troy oz',
    ratioToStandard: 0.01, sessionNote: 'CME Globex 24/7, subject to brief scheduled maintenance',
    referencePrice: 4000,
    sourceUrl: `${CME}/metals/precious/1-ounce-gold.contractSpecs.html`,
    secondarySourceUrl: 'https://www.cmegroup.com/articles/faqs/faq-1-oz-gold-futures.html',
    verificationNote: 'Cash-settled to GC. Tick $0.25/oz per CME FAQ and fact card.',
    lastVerified: VERIFIED,
  },
  {
    id: 'SI', root: 'SI', family: 'Silver', assetClass: 'Metals', size: 'Standard',
    sizeLabel: 'Standard (5,000 oz)', name: 'Silver', exchange: 'COMEX',
    multiplier: 5000, tickSize: 0.005, tickValue: 25, priceDecimals: 3, unitLabel: 'troy oz',
    ratioToStandard: 1, sessionNote: GLOBEX_23H, referencePrice: 50,
    sourceUrl: `${CME}/metals/precious/silver.contractSpecs.html`,
    secondarySourceUrl: 'https://www.cmegroup.com/rulebook/COMEX/1a/112.pdf',
    verificationNote: 'Outright tick $0.005; spreads and settlement use $0.001.',
    lastVerified: VERIFIED,
  },
  {
    id: 'SIL', root: 'SI', family: 'Silver', assetClass: 'Metals', size: 'Micro',
    sizeLabel: 'Micro (1,000 oz)', name: 'Micro Silver', exchange: 'COMEX',
    multiplier: 1000, tickSize: 0.005, tickValue: 5, priceDecimals: 3, unitLabel: 'troy oz',
    ratioToStandard: 0.2, sessionNote: GLOBEX_23H, referencePrice: 50,
    sourceUrl: `${CME}/metals/precious/1000-oz-silver.contractSpecs.html`,
    secondarySourceUrl: 'https://www.cmegroup.com/rulebook/COMEX/1a/121.pdf',
    verificationNote: 'Outright tick cut from $0.01 to $0.005 in Sept 2020 (SER-8635).',
    lastVerified: VERIFIED,
  },
  {
    id: 'SIC', root: 'SI', family: 'Silver', assetClass: 'Metals', size: '100-oz',
    sizeLabel: '100-oz', name: '100-Ounce Silver', exchange: 'COMEX',
    multiplier: 100, tickSize: 0.01, tickValue: 1, priceDecimals: 2, unitLabel: 'troy oz',
    ratioToStandard: 0.02, sessionNote: GLOBEX_23H, referencePrice: 50,
    sourceUrl: `${CME}/metals/precious/100-ounce-silver.contractSpecs.html`,
    secondarySourceUrl: 'https://www.cmegroup.com/rulebook/COMEX/1a/130.pdf',
    verificationNote:
      'Rulebook Ch. 130 and the CME fact card give $0.01/oz = $1.00. The specs page text showed a conflicting 0.25 value; the rulebook governs.',
    lastVerified: VERIFIED,
  },
  {
    id: 'HG', root: 'HG', family: 'Copper', assetClass: 'Metals', size: 'Standard',
    sizeLabel: 'Standard (25,000 lb)', name: 'Copper', exchange: 'COMEX',
    multiplier: 25000, tickSize: 0.0005, tickValue: 12.5, priceDecimals: 4, unitLabel: 'lb',
    ratioToStandard: 1, sessionNote: GLOBEX_23H, referencePrice: 5,
    sourceUrl: `${CME}/metals/base/copper.contractSpecs.html`, lastVerified: VERIFIED,
  },
  {
    id: 'MHG', root: 'HG', family: 'Copper', assetClass: 'Metals', size: 'Micro',
    sizeLabel: 'Micro (2,500 lb)', name: 'Micro Copper', exchange: 'COMEX',
    multiplier: 2500, tickSize: 0.0005, tickValue: 1.25, priceDecimals: 4, unitLabel: 'lb',
    ratioToStandard: 0.1, sessionNote: GLOBEX_23H, referencePrice: 5,
    sourceUrl: `${CME}/metals/base/micro-copper.contractSpecs.html`,
    secondarySourceUrl: 'https://www.cmegroup.com/articles/faqs/micro-copper-futures-faq.html',
    lastVerified: VERIFIED,
  },

  // ── Energy ─────────────────────────────────────────────────────────────────
  {
    id: 'CL', root: 'CL', family: 'Crude Oil', assetClass: 'Energy', size: 'Standard',
    sizeLabel: 'Standard (1,000 bbl)', name: 'Light Sweet Crude Oil (WTI)', exchange: 'NYMEX',
    multiplier: 1000, tickSize: 0.01, tickValue: 10, priceDecimals: 2, unitLabel: 'barrel',
    ratioToStandard: 1, sessionNote: GLOBEX_23H, referencePrice: 65,
    sourceUrl: `${CME}/energy/crude-oil/light-sweet-crude.contractSpecs.html`,
    secondarySourceUrl: 'https://www.cmegroup.com/rulebook/NYMEX/2/200.pdf', lastVerified: VERIFIED,
  },
  {
    id: 'QM', root: 'CL', family: 'Crude Oil', assetClass: 'Energy', size: 'E-mini',
    sizeLabel: 'E-mini (500 bbl)', name: 'E-mini Crude Oil', exchange: 'NYMEX',
    multiplier: 500, tickSize: 0.025, tickValue: 12.5, priceDecimals: 3, unitLabel: 'barrel',
    ratioToStandard: 0.5, sessionNote: GLOBEX_23H, referencePrice: 65,
    sourceUrl: `${CME}/energy/crude-oil/emini-crude-oil.contractSpecs.html`,
    secondarySourceUrl: 'https://www.cmegroup.com/rulebook/NYMEX/4/401.pdf',
    verificationNote: 'Cash-settled to CL. Trading tick $0.025/bbl; settlement tick $0.001.',
    lastVerified: VERIFIED,
  },
  {
    id: 'MCL', root: 'CL', family: 'Crude Oil', assetClass: 'Energy', size: 'Micro',
    sizeLabel: 'Micro (100 bbl)', name: 'Micro WTI Crude Oil', exchange: 'NYMEX',
    multiplier: 100, tickSize: 0.01, tickValue: 1, priceDecimals: 2, unitLabel: 'barrel',
    ratioToStandard: 0.1, sessionNote: GLOBEX_23H, referencePrice: 65,
    sourceUrl: `${CME}/energy/crude-oil/micro-wti-crude-oil.contractSpecs.html`, lastVerified: VERIFIED,
  },
  {
    id: 'NG', root: 'NG', family: 'Natural Gas', assetClass: 'Energy', size: 'Standard',
    sizeLabel: 'Standard (10,000 mmBtu)', name: 'Henry Hub Natural Gas', exchange: 'NYMEX',
    multiplier: 10000, tickSize: 0.001, tickValue: 10, priceDecimals: 3, unitLabel: 'mmBtu',
    ratioToStandard: 1, sessionNote: GLOBEX_23H, referencePrice: 3.5,
    sourceUrl: `${CME}/energy/natural-gas/natural-gas.contractSpecs.html`, lastVerified: VERIFIED,
  },
  {
    id: 'QG', root: 'NG', family: 'Natural Gas', assetClass: 'Energy', size: 'E-mini',
    sizeLabel: 'E-mini (2,500 mmBtu)', name: 'E-mini Henry Hub Natural Gas', exchange: 'NYMEX',
    multiplier: 2500, tickSize: 0.005, tickValue: 12.5, priceDecimals: 3, unitLabel: 'mmBtu',
    ratioToStandard: 0.25, sessionNote: GLOBEX_23H, referencePrice: 3.5,
    sourceUrl: `${CME}/energy/natural-gas/emini-natural-gas.contractSpecs.html`,
    verificationNote: 'Cash-settled to NG.', lastVerified: VERIFIED,
  },
  {
    id: 'MNG', root: 'NG', family: 'Natural Gas', assetClass: 'Energy', size: 'Micro',
    sizeLabel: 'Micro (1,000 mmBtu)', name: 'Micro Henry Hub Natural Gas', exchange: 'NYMEX',
    multiplier: 1000, tickSize: 0.001, tickValue: 1, priceDecimals: 3, unitLabel: 'mmBtu',
    ratioToStandard: 0.1, sessionNote: GLOBEX_23H, referencePrice: 3.5,
    sourceUrl: `${CME}/energy/natural-gas/micro-henry-hub-natural-gas.contractSpecs.html`,
    secondarySourceUrl:
      'https://www.cmegroup.com/markets/energy/files/micro-henry-hub-natural-gas-fact-card.pdf',
    lastVerified: VERIFIED,
  },

  // ── Crypto ─────────────────────────────────────────────────────────────────
  {
    id: 'BTC', root: 'BTC', family: 'Bitcoin', assetClass: 'Crypto', size: 'Standard',
    sizeLabel: 'Standard (5 BTC)', name: 'Bitcoin', exchange: 'CME',
    multiplier: 5, tickSize: 5, tickValue: 25, priceDecimals: 0, unitLabel: 'BTC',
    ratioToStandard: 1, sessionNote: CRYPTO_24_7, referencePrice: 90000,
    sourceUrl: `${CME}/cryptocurrencies/bitcoin/bitcoin.contractSpecs.html`, lastVerified: VERIFIED,
  },
  {
    id: 'MBT', root: 'BTC', family: 'Bitcoin', assetClass: 'Crypto', size: 'Micro',
    sizeLabel: 'Micro (0.1 BTC)', name: 'Micro Bitcoin', exchange: 'CME',
    multiplier: 0.1, tickSize: 5, tickValue: 0.5, priceDecimals: 0, unitLabel: 'BTC',
    ratioToStandard: 0.02, sessionNote: CRYPTO_24_7, referencePrice: 90000,
    sourceUrl: `${CME}/cryptocurrencies/bitcoin/micro-bitcoin.contractSpecs.html`, lastVerified: VERIFIED,
  },
  {
    id: 'ETH', root: 'ETH', family: 'Ether', assetClass: 'Crypto', size: 'Standard',
    sizeLabel: 'Standard (50 ETH)', name: 'Ether', exchange: 'CME',
    multiplier: 50, tickSize: 0.5, tickValue: 25, priceDecimals: 2, unitLabel: 'ETH',
    ratioToStandard: 1, sessionNote: CRYPTO_24_7, referencePrice: 3000,
    sourceUrl: `${CME}/cryptocurrencies/ether/ether.contractSpecs.html`,
    secondarySourceUrl: 'https://www.cmegroup.com/rulebook/CME/III/300/349.pdf', lastVerified: VERIFIED,
  },
  {
    id: 'MET', root: 'ETH', family: 'Ether', assetClass: 'Crypto', size: 'Micro',
    sizeLabel: 'Micro (0.1 ETH)', name: 'Micro Ether', exchange: 'CME',
    multiplier: 0.1, tickSize: 0.5, tickValue: 0.05, priceDecimals: 2, unitLabel: 'ETH',
    ratioToStandard: 0.002, sessionNote: CRYPTO_24_7, referencePrice: 3000,
    sourceUrl: `${CME}/cryptocurrencies/ether/micro-ether.contractSpecs.html`, lastVerified: VERIFIED,
  },

  // ── FX ─────────────────────────────────────────────────────────────────────
  {
    id: '6E', root: '6E', family: 'Euro FX', assetClass: 'FX', size: 'Standard',
    sizeLabel: 'Standard (125,000 EUR)', name: 'Euro FX', exchange: 'CME',
    multiplier: 125000, tickSize: 0.00005, tickValue: 6.25, priceDecimals: 5, unitLabel: 'EUR',
    ratioToStandard: 1, sessionNote: GLOBEX_23H, referencePrice: 1.15,
    sourceUrl: `${CME}/fx/g10/euro-fx.contractSpecs.html`,
    verificationNote: 'Globex outright tick 0.00005 ($6.25). ClearPort uses 0.00001 ($1.25).',
    lastVerified: VERIFIED,
  },
  {
    id: 'M6E', root: '6E', family: 'Euro FX', assetClass: 'FX', size: 'Micro',
    sizeLabel: 'Micro (12,500 EUR)', name: 'Micro EUR/USD', exchange: 'CME',
    multiplier: 12500, tickSize: 0.0001, tickValue: 1.25, priceDecimals: 4, unitLabel: 'EUR',
    ratioToStandard: 0.1, sessionNote: GLOBEX_23H, referencePrice: 1.15,
    sourceUrl: `${CME}/fx/g10/e-micro-euro.contractSpecs.html`, lastVerified: VERIFIED,
  },

  // ── Rates ──────────────────────────────────────────────────────────────────
  {
    id: 'ZN', root: 'ZN', family: '10-Yr Note', assetClass: 'Rates', size: 'Standard',
    sizeLabel: 'Standard', name: '10-Year U.S. Treasury Note', exchange: 'CBOT',
    multiplier: 1000, tickSize: 0.015625, tickValue: 15.625, priceDecimals: 6, unitLabel: 'point',
    ratioToStandard: 1, sessionNote: GLOBEX_23H, referencePrice: 112.5, quote32nds: true,
    sourceUrl: `${CME}/interest-rates/us-treasury/10-year-us-treasury-note.contractSpecs.html`,
    verificationNote: 'Outright tick ½ of 1/32 (0.015625) = $15.625.',
    lastVerified: VERIFIED,
  },
  {
    id: 'ZB', root: 'ZB', family: '30-Yr Bond', assetClass: 'Rates', size: 'Standard',
    sizeLabel: 'Standard', name: 'U.S. Treasury Bond', exchange: 'CBOT',
    multiplier: 1000, tickSize: 0.03125, tickValue: 31.25, priceDecimals: 5, unitLabel: 'point',
    ratioToStandard: 1, sessionNote: GLOBEX_23H, referencePrice: 118, quote32nds: true,
    sourceUrl: `${CME}/interest-rates/us-treasury/30-year-us-treasury-bond.contractSpecs.html`,
    verificationNote: 'Outright tick 1/32 (0.03125) = $31.25.',
    lastVerified: VERIFIED,
  },
]

export const CONTRACTS: readonly Contract[] = ContractListSchema.parse(raw)
export const DATA_VERIFIED_ON = VERIFIED

const byId = new Map(CONTRACTS.map((c) => [c.id, c]))

export function getContract(id: string): Contract | undefined {
  return byId.get(id.toUpperCase())
}

/** All contracts in the same family, largest first. */
export function familyOf(contract: Contract): Contract[] {
  return CONTRACTS.filter((c) => c.family === contract.family).sort(
    (a, b) => b.ratioToStandard - a.ratioToStandard,
  )
}

export const ASSET_CLASS_ORDER = ['Equity Index', 'Metals', 'Energy', 'Crypto', 'FX', 'Rates'] as const
export const DEFAULT_CONTRACT_ID = 'MNQ'
