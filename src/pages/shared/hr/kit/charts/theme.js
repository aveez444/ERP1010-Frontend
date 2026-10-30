// components/charts/theme.js
// One look for every dashboard in the ERP: colours, ink, and number formats.
//
// SERIES is the fixed order for "one colour per thing" (rep, product, status …). It starts with the
// green and purple of the reference design and was checked with the colour-blind validator
// (dataviz skill): every neighbouring pair stays distinguishable for red-green colour blindness.
// Always give colours in this order — never pick by rank — so a rep keeps their colour when a filter changes.

export const SERIES = ['#2E9E4A', '#B455D6', '#E8710A', '#1565C0', '#0097A7', '#C2185B']

// One hue, dark → light, for shares of a whole (donut of product lines, as in the reference).
export const PURPLES = ['#7B1FA2', '#9B3CC0', '#B866D3', '#D39BE5', '#EACDF3']

export const INK = '#1F2937'        // titles, values
export const BODY = '#374151'       // labels
export const MUTED = '#6B7280'      // axis ticks, secondary text
export const GRID = '#ECEEF2'       // recessive grid
export const AXIS = '#1E3A5F'       // axis lines (navy, as in the reference)
export const NAVY = '#0B3B5C'       // progress bars
export const TRACK = '#E5E7EB'      // progress track, "remaining" slice
export const SURFACE = '#FFFFFF'
export const BORDER = '#E3E6EB'
export const FONT = "'Inter', 'Lato', 'Segoe UI', sans-serif"

const num = v => Number(v || 0)

/** ₹ in Indian grouping: 12,00,00,000 */
export const inr = (v, digits = 0) =>
  num(v).toLocaleString('en-IN', { minimumFractionDigits: digits, maximumFractionDigits: digits })

/** Short Indian units for axes and tiles: 12 Cr · 4.5 L · 12K · 950 */
export function inrShort(v) {
  const n = num(v)
  const a = Math.abs(n)
  const s = n < 0 ? '−' : ''
  const trim = x => String(Number(x.toFixed(a >= 1e7 ? (a >= 1e9 ? 0 : 1) : 1)))
  if (a >= 1e7) return `${s}${trim(a / 1e7)} Cr`
  if (a >= 1e5) return `${s}${trim(a / 1e5)} L`
  if (a >= 1e3) return `${s}${trim(a / 1e3)}K`
  return `${s}${Math.round(a)}`
}

/** ₹ with short units: ₹12 Cr */
export const rupeeShort = v => `₹${inrShort(v)}`

/** Plain count with Indian grouping */
export const count = v => num(v).toLocaleString('en-IN')

export const pct = (v, digits = 0) => (v === null || v === undefined || Number.isNaN(Number(v)) ? '—' : `${Number(v).toFixed(digits)}%`)

/** Colour for the i-th series (fixed order; folds beyond six into grey "Other"). */
export const seriesColor = i => SERIES[i] || '#9CA3AF'
