// components/dashboard/dashboardData.js — small helpers for module dashboard data.

/** Backend trend block {labels, months, series: {name: [..]}} → rows for GradientArea / GradientBars. */
export function trendRows(trend) {
  if (!trend?.labels) return []
  return trend.labels.map((label, i) => {
    const row = { month: label, key: trend.months?.[i] }
    Object.entries(trend.series || {}).forEach(([name, values]) => { row[name] = Number(values[i] || 0) })
    return row
  })
}

/** True when every value of every series is zero (show the empty state instead of a flat line). */
export const trendIsEmpty = trend => !trend?.series || Object.values(trend.series).every(v => v.every(x => !Number(x)))

/** [{label, count}] / [{label, value}] → donut items. */
export const countItems = rows => (rows || []).map(r => ({ label: r.label, value: Number(r.count ?? r.value ?? 0) }))

/** Item classes keep the same colour on every dashboard, listed A → B → C (A = critical). */
const CLASS_COLOR = { 'Class A': '#C2185B', 'Class B': '#E8710A', 'Class C': '#1565C0' }
export const classItems = rows => countItems(rows)
  .sort((a, b) => a.label.localeCompare(b.label))
  .map(it => ({ ...it, color: CLASS_COLOR[it.label] || '#9CA3AF' }))
