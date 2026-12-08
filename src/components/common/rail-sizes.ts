/** Size presets for NotchedRail, matched to the Ledger design. */
export interface RailSize {
  /** Rail height in px. */
  h: number
  /** Label font size in px. */
  font: number
  /** Notch spacing and height in px. */
  notch: [gap: number, height: number]
  /** Trail bar height in px (0 hides the trail). */
  trail: number
  /** Shrink the label on narrow screens: font-size never exceeds this many vw. */
  vw?: number
}

export const RAIL = {
  theme: { h: 36, font: 13, notch: [8, 4], trail: 0 },
  size: { h: 42, font: 14, notch: [10, 5], trail: 6 },
  direction: { h: 54, font: 22, notch: [12, 6], trail: 8, vw: 5.6 },
  rr: { h: 46, font: 17, notch: [8, 5], trail: 6, vw: 3.8 },
  tabs: { h: 40, font: 15, notch: [0, 0], trail: 6, vw: 3.6 },
  small: { h: 32, font: 12, notch: [6, 3], trail: 4 },
} satisfies Record<string, RailSize>
