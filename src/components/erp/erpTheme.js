// components/erp/erpTheme.js
// The Finance module's look, shared by every ERP module: colours, icons, banner buttons, module names and status tones.
// Components live in ErpUI.jsx (kept apart so React fast refresh works — that file exports components only).
import { useLocation } from 'react-router-dom'

export const PRIMARY = '#122C41'
export const ACCENT = '#1e88e5'
export const BORDER = '#e2e8f0'
export const MUTED = '#64748b'
export const INK = '#0f172a'
export const BG = '#f8fafc'
export const FONT = "'Inter', 'Segoe UI', sans-serif"

export const ic = {
  plus: 'M12 5v14M5 12h14',
  search: 'M21 21l-4.35-4.35M17 11A6 6 0 1 1 5 11a6 6 0 0 1 12 0z',
  chevR: 'M9 18l6-6-6-6',
  chevL: 'M15 18l-6-6 6-6',
  chevD: 'M6 9l6 6 6-6',
  arrowLeft: 'M19 12H5M12 19l-7-7 7-7',
  check: 'M20 6L9 17l-5-5',
  x: 'M18 6L6 18M6 6l12 12',
  refresh: 'M23 4v6h-6M1 20v-6h6M3.51 9a9 9 0 0 1 14.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0 0 20.49 15',
  download: 'M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M7 10l5 5 5-5M12 15V3',
  printer: ['M6 9V2h12v7', 'M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2', 'M6 14h12v8H6z'],
  edit: ['M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7', 'M18.5 2.5a2.12 2.12 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z'],
  trash: ['M3 6h18', 'M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6', 'M10 11v6M14 11v6', 'M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2'],
  send: ['M22 2L11 13', 'M22 2l-7 20-4-9-9-4 20-7z'],
  copy: ['M20 9h-9a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h9a2 2 0 0 0 2-2v-9a2 2 0 0 0-2-2z', 'M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1'],
  book: ['M4 19.5A2.5 2.5 0 0 1 6.5 17H20', 'M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z'],
  alert: ['M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z', 'M12 9v4M12 17h.01'],
  lock: ['M5 11h14v10H5z', 'M8 11V7a4 4 0 0 1 8 0v4'],
  unlock: ['M5 11h14v10H5z', 'M8 11V7a4 4 0 0 1 7.9-1'],
  paperclip: 'M21.44 11.05l-9.19 9.19a6 6 0 0 1-8.49-8.49l9.19-9.19a4 4 0 0 1 5.66 5.66l-9.2 9.19a2 2 0 0 1-2.83-2.83l8.49-8.48',
  clock: ['M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20z', 'M12 6v6l4 2'],
  eye: ['M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z', 'M12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6z'],
  keyboard: ['M2 6h20v12H2z', 'M6 10h.01M10 10h.01M14 10h.01M18 10h.01M7 14h10'],
  folder: 'M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z',
  filter: 'M22 3H2l8 9.46V19l4 2v-8.54z',
  box: ['M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z', 'M3.27 6.96L12 12.01l8.73-5.05M12 22.08V12'],
  excel: ['M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z', 'M14 2v6h6', 'M8 13l4 5M12 13l-4 5'],
}

/** White button on the dark page banner (primary action), and its see-through twin (secondary action). */
export const bannerBtn = {
  background: '#fff', border: 'none', padding: '10px 18px', borderRadius: 9, fontWeight: 700, fontSize: 13.5,
  cursor: 'pointer', color: PRIMARY, boxShadow: '0 2px 8px rgba(0,0,0,0.15)', display: 'inline-flex', alignItems: 'center', gap: 8,
  fontFamily: FONT, whiteSpace: 'nowrap',
}
export const bannerBtnGhost = { ...bannerBtn, background: 'rgba(255,255,255,0.12)', color: '#fff', boxShadow: 'none', border: '1px solid rgba(255,255,255,0.25)' }

/** Which module an address belongs to — the small label above every page title (the banner "eyebrow"). */
const MODULES = [
  ['finance', 'Finance & Accounts'], ['hr', 'HR & People'], ['logistics', 'Logistics & Procurement'], ['field-service', 'Customer Support'],
  ['vendors', 'Vendors'], ['engineering', 'Engineering'], ['projects', 'Projects'], ['mrp', 'MRP'], ['purchase', 'Purchase'],
  ['inventory', 'Inventory'], ['production', 'Production'], ['qc', 'Quality Control'], ['documents', 'Documents'],
  ['products', 'Sales & Marketing'], ['reports', 'Reports'], ['notifications', 'Notifications'],
]
export function moduleLabelFor(pathname = '') {
  const seg = pathname.split('/')[2] || ''
  return (MODULES.find(([key]) => key === seg) || [null, 'Sales & Marketing'])[1]
}

/** Module name for the current page — the small label above the title. */
export function useModuleLabel() {
  return moduleLabelFor(useLocation().pathname)
}

/** Colour of a status pill from the status text itself, so every module shows the same colour for the same meaning. */
export const TONES = {
  good: { bg: '#e6fff5', color: '#0a9e6e', dot: '#0fc878' },
  warn: { bg: '#fffbe6', color: '#b45309', dot: '#f0a500' },
  bad: { bg: '#fef2f2', color: '#dc2626', dot: '#dc2626' },
  info: { bg: '#eff6ff', color: '#1d4ed8', dot: '#3b82f6' },
  violet: { bg: '#f4f3ff', color: '#6941c6', dot: '#7a5af8' },
  neutral: { bg: '#f1f5f9', color: '#475569', dot: '#94a3b8' },
}
// First match wins, so the specific words come before the general ones ("inactive" before "active", "unpaid" before "paid").
const TONE_WORDS = [
  ['neutral', /inactive|archiv|void/],
  ['bad', /reject|cancel|fail|blacklist|overdue|breach|lost|declin|expired|blocked|critical|unpaid/],
  ['warn', /partial|unassign|not started/],
  ['good', /approv|active|complet|paid|receiv|deliver|pass|accept|won|posted|resolved|fulfil|confirm|done|ok\b|in stock|verified/],
  ['warn', /pend|await|review|progress|negotiat|due|submitted|requested|low|waiting|hold/],
  ['info', /sent|open|issued|dispatch|transit|new|quoted|assigned|scheduled|planned|released|raised|ordered/],
  ['neutral', /draft|closed/],
]
export function statusTone(status) {
  const s = String(status || '').toLowerCase().replace(/[_-]+/g, ' ')
  for (const [tone, re] of TONE_WORDS) if (re.test(s)) return tone
  return 'neutral'
}
export const prettyStatus = s => String(s || '—').replace(/_/g, ' ').toLowerCase().replace(/(^|\s)\S/g, c => c.toUpperCase())
