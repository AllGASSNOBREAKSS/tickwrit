import { z } from 'zod'

export const AssetClass = z.enum(['Equity Index', 'Metals', 'Energy', 'Crypto', 'FX', 'Rates'])
export const ContractSize = z.enum(['Standard', 'E-mini', 'Micro', '100-oz', '1-oz'])
export const Exchange = z.enum(['CME', 'COMEX', 'NYMEX', 'CBOT'])

export const ContractSchema = z
  .object({
    id: z.string().regex(/^[A-Z0-9]{2,4}$/),
    root: z.string().min(1),
    family: z.string().min(1),
    assetClass: AssetClass,
    size: ContractSize,
    /** Human label for the size switcher, e.g. "Micro (10 oz)". */
    sizeLabel: z.string().min(1),
    name: z.string().min(1),
    exchange: Exchange,
    /** Dollars per 1.00 move in the quoted price. */
    multiplier: z.number().positive(),
    tickSize: z.number().positive(),
    /** Dollars per one tick. Must equal tickSize × multiplier (tested). */
    tickValue: z.number().positive(),
    priceDecimals: z.number().int().min(0).max(8),
    unitLabel: z.string().min(1),
    /** Position size relative to the family's largest contract (1 = largest). */
    ratioToStandard: z.number().positive().max(1),
    sessionNote: z.string().min(1),
    /** A rough reference price. NOT live. The user edits it. */
    referencePrice: z.number().positive(),
    /** Quote in 32nds of a point (Treasuries). */
    quote32nds: z.boolean().default(false),
    sourceUrl: z.url().startsWith('https://www.cmegroup.com/'),
    /** Optional second CME source (rulebook chapter, FAQ, fact card) used during verification. */
    secondarySourceUrl: z.url().startsWith('https://www.cmegroup.com/').optional(),
    verificationNote: z.string().optional(),
    lastVerified: z.iso.date(),
  })
  .strict()

export type Contract = z.output<typeof ContractSchema>
export type ContractInput = z.input<typeof ContractSchema>
export type AssetClassName = z.infer<typeof AssetClass>
export type ContractSizeName = z.infer<typeof ContractSize>

export const ContractListSchema = z
  .array(ContractSchema)
  .min(1)
  .refine((list) => new Set(list.map((c) => c.id)).size === list.length, {
    message: 'Contract ids must be unique',
  })
