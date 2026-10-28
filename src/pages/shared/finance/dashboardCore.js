// pages/shared/finance/dashboardCore.js
// Non-visual helpers for the Finance Command Centre (FinanceDashboard.jsx + DashboardParts.jsx).
import { fmtAmt } from './financeCore'

/* Chart colours — validated with the dataviz palette checker (CVD-safe adjacent pairs). */
// Roles (names kept from the first version): blue = money in / income, orange = money out / expense, aqua = net line.
// ERP chart-kit colours: green and purple pass the colour-blind check side by side; the net line is neutral navy.
export const SERIES = { blue: '#2E9E4A', orange: '#B455D6', aqua: '#0B3B5C' }
/* Gradient fills defined once per page by <ChartGradients /> (DashStyles renders it). */
export const GRAD = { in: 'url(#fin-g-in)', out: 'url(#fin-g-out)', net: 'url(#fin-g-net)', areaIn: 'url(#fin-a-in)', areaNet: 'url(#fin-a-net)' }
export const GRAD_COLOR = { 'url(#fin-g-in)': '#2E9E4A', 'url(#fin-g-out)': '#B455D6', 'url(#fin-g-net)': '#0B3B5C', 'url(#fin-a-in)': '#2E9E4A', 'url(#fin-a-net)': '#0B3B5C' }
/* Ordinal ramp for ageing buckets (not due → 90+ days): one hue, light → dark. */
export const AGE_RAMP = ['#86b6ef', '#5598e7', '#2a78d6', '#1c5cab', '#104281']
/* Sequential ramp for the activity heatmap (0 = empty cell). */
export const HEAT_RAMP = ['#eef2f7', '#cde2fb', '#9ec5f4', '#6da7ec', '#3987e5', '#1c5cab']
/* Status colours are reserved for meaning and always shown with an icon + label. */
export const SEVERITY = {
  critical: { label: 'Critical', color: '#d03b3b', ink: '#a51f1f', bg: '#fdf0f0' },
  serious:  { label: 'Serious',  color: '#ec835a', ink: '#a8421a', bg: '#fdf3ee' },
  warning:  { label: 'Warning',  color: '#fab219', ink: '#8a5a00', bg: '#fff8e8' },
  info:     { label: 'Info',     color: '#2a78d6', ink: '#1c5cab', bg: '#eef5fd' },
  good:     { label: 'Good',     color: '#0ca30c', ink: '#006300', bg: '#ecf8ec' },
}
export const TONE_TO_SEVERITY = { good: 'good', warn: 'warning', bad: 'critical', info: 'info' }

export const AGE_BUCKETS = [
  { key: 'not_due', label: 'Not due' },
  { key: 'd0_30', label: '1–30 days' },
  { key: 'd31_60', label: '31–60 days' },
  { key: 'd61_90', label: '61–90 days' },
  { key: 'd90_plus', label: '90+ days' },
]

export const num = v => Number(v || 0)

/** ₹12.34 L / ₹1.20 Cr / ₹9,500 — Indian short form for tiles and axes. */
export const inrShort = (v, { sign = true, symbol = true } = {}) => {
  const n = num(v)
  const a = Math.abs(n)
  const s = sign && n < 0 ? '−' : ''
  const r = symbol ? '₹' : ''
  if (a >= 1e7) return `${s}${r}${(a / 1e7).toFixed(2)} Cr`
  if (a >= 1e5) return `${s}${r}${(a / 1e5).toFixed(2)} L`
  if (a >= 1e3) return `${s}${r}${(a / 1e3).toFixed(1)} K`
  return `${s}${r}${fmtAmt(a).replace(/\.00$/, '')}`
}

/** Axis ticks: 45 L, 1.5 Cr, 20 K — short enough never to wrap. */
export const axisShort = v => {
  const n = num(v)
  const a = Math.abs(n)
  const s = n < 0 ? '−' : ''
  const fmt = (x, unit) => `${s}${Number(x.toFixed(x >= 10 ? 0 : 1))} ${unit}`
  if (a >= 1e7) return fmt(a / 1e7, 'Cr')
  if (a >= 1e5) return fmt(a / 1e5, 'L')
  if (a >= 1e3) return fmt(a / 1e3, 'K')
  return `${s}${Math.round(a)}`
}

/** % change between two numbers, or null when there is no base. */
export const pctChange = (now, before) => {
  const b = num(before)
  if (!b) return null
  return Math.round(((num(now) - b) / Math.abs(b)) * 1000) / 10
}

export const greeting = () => {
  const h = new Date().getHours()
  return h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening'
}

export const shortDate = d => d ? new Date(`${String(d).slice(0, 10)}T00:00:00`).toLocaleDateString('en-IN', { day: '2-digit', month: 'short' }) : '—'

export const timeAgo = iso => {
  const s = Math.max(0, (Date.now() - new Date(iso).getTime()) / 1000)
  if (s < 60) return 'just now'
  if (s < 3600) return `${Math.floor(s / 60)} min ago`
  if (s < 86400) return `${Math.floor(s / 3600)} h ago`
  const d = Math.floor(s / 86400)
  return d === 1 ? 'yesterday' : d < 30 ? `${d} days ago` : new Date(iso).toLocaleDateString('en-IN', { day: '2-digit', month: 'short' })
}

export const ACTION_WORDS = {
  CREATE: 'created', UPDATE: 'edited', DELETE: 'deleted', SUBMIT: 'submitted', APPROVE: 'approved', REJECT: 'rejected',
  POST: 'posted', CANCEL: 'cancelled', CLOSE: 'closed', REOPEN: 'reopened', INITIALIZE: 'set up', ATTACH: 'attached a file to',
}
