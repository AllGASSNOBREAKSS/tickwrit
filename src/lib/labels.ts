import type { Contract } from '@/data/contracts.schema'

/** Short size name for rails and rows: "Micro", "E-mini", "1,000 bbl" (standards show their unit). */
export function sizeName(c: Pick<Contract, 'size' | 'sizeLabel'>): string {
  if (c.size !== 'Standard') return c.size.replace('-oz', ' oz')
  const unit = /\(([^)]+)\)/.exec(c.sizeLabel)?.[1]
  return unit ?? 'Standard'
}

/** "$2/pt", "$1,000/pt", "$12.5/pt". */
export function perPointLabel(c: Pick<Contract, 'multiplier'>): string {
  return `$${c.multiplier.toLocaleString('en-US', { maximumFractionDigits: 4 })}/pt`
}
