// pages/shared/finance/financeCore.js
// Non-visual shared code for Finance pages: tokens, money maths, formatting, voucher metadata, hooks.
// Kept apart from financeUI.jsx so React fast refresh works — that file exports components only.
import { createElement as h, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { financeApi } from './financeApi'

export const PRIMARY = '#122C41'
export const ACCENT = '#1e88e5'
export const BORDER = '#e2e8f0'
export const MUTED = '#64748b'
export const INK = '#0f172a'
export const BG = '#f8fafc'
export const DR = '#0f766e'
export const CR = '#b42318'
export const FONT = "'Inter', 'Segoe UI', sans-serif"

export const financeBase = role => `/${role === 'manager' ? 'manager' : 'employee'}/finance`

export const toPaise = v => {
  if (v === null || v === undefined || v === '') return 0
  const n = Number(String(v).replace(/,/g, ''))
  return Number.isFinite(n) ? Math.round(n * 100) : 0
}
export const fromPaise = p => (p / 100).toFixed(2)

const inrFmt = new Intl.NumberFormat('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
export const fmtAmt = v => inrFmt.format(Number(v || 0))
export const fmtINR = v => `₹${fmtAmt(v)}`
export const fmtDrCr = v => {
  const n = Number(v || 0)
  if (Math.abs(n) < 0.005) return '0.00'
  return `${fmtAmt(Math.abs(n))} ${n > 0 ? 'Dr' : 'Cr'}`
}
export const fmtDate = d => d ? new Date(d + (String(d).length === 10 ? 'T00:00:00' : '')).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }) : '—'
export const fmtDateTime = d => d ? new Date(d).toLocaleString('en-IN', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' }) : '—'
export const todayISO = () => new Date().toLocaleDateString('en-CA')
export const fyStartISO = (d = new Date()) => `${d.getMonth() >= 3 ? d.getFullYear() : d.getFullYear() - 1}-04-01`

/** Safely evaluates "100000*1.18" style input. Returns null when the text isn't simple arithmetic. */
export const evalAmount = text => {
  const s = String(text ?? '').replace(/,/g, '').trim()
  if (!s) return ''
  if (!/^[\d+\-*/().\s]+$/.test(s)) return null
  try {
    const n = Function(`"use strict"; return (${s})`)()
    return Number.isFinite(n) ? (Math.round(n * 100) / 100).toFixed(2) : null
  } catch { return null }
}

const ONES = ['', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten', 'Eleven', 'Twelve',
  'Thirteen', 'Fourteen', 'Fifteen', 'Sixteen', 'Seventeen', 'Eighteen', 'Nineteen']
const TENS = ['', '', 'Twenty', 'Thirty', 'Forty', 'Fifty', 'Sixty', 'Seventy', 'Eighty', 'Ninety']
const twoDigits = n => n < 20 ? ONES[n] : `${TENS[Math.floor(n / 10)]}${n % 10 ? ' ' + ONES[n % 10] : ''}`
const threeDigits = n => `${n >= 100 ? ONES[Math.floor(n / 100)] + ' Hundred' + (n % 100 ? ' ' : '') : ''}${n % 100 ? twoDigits(n % 100) : ''}`
export const amountInWords = value => {
  const paise = toPaise(value)
  let rupees = Math.floor(paise / 100)
  const p = paise % 100
  if (rupees === 0 && p === 0) return 'Rupees Zero Only'
  const parts = []
  const crore = Math.floor(rupees / 10000000); rupees %= 10000000
  const lakh = Math.floor(rupees / 100000); rupees %= 100000
  const thousand = Math.floor(rupees / 1000); rupees %= 1000
  if (crore) parts.push(`${threeDigits(crore)} Crore`)
  if (lakh) parts.push(`${twoDigits(lakh)} Lakh`)
  if (thousand) parts.push(`${twoDigits(thousand)} Thousand`)
  if (rupees) parts.push(threeDigits(rupees))
  return `Rupees ${parts.join(' ') || 'Zero'}${p ? ` and ${twoDigits(p)} Paise` : ''} Only`
}

export const apiError = (err, fallback = 'Something went wrong. Please try again.') => {
  const d = err?.response?.data
  if (!d) return { message: err?.message || fallback, errors: [] }
  if (typeof d === 'string') return { message: fallback, errors: [] }
  if (d.detail) return { message: d.detail, errors: Array.isArray(d.errors) ? d.errors : [] }
  const first = Object.entries(d)[0]
  if (first) {
    const [field, val] = first
    const msg = Array.isArray(val) ? (typeof val[0] === 'string' ? val[0] : JSON.stringify(val[0])) : String(val)
    return { message: field === 'non_field_errors' ? msg : `${field.replace(/_/g, ' ')}: ${msg}`, errors: [] }
  }
  return { message: fallback, errors: [] }
}

export const VOUCHER_TYPES = {
  PAYMENT:     { label: 'Payment',     key: 'F5',      mode: 'account', color: '#b42318', bg: '#fef2f2', hint: 'Money paid out from bank or cash.' },
  RECEIPT:     { label: 'Receipt',     key: 'F6',      mode: 'account', color: '#067647', bg: '#ecfdf3', hint: 'Money received into bank or cash.' },
  CONTRA:      { label: 'Contra',      key: 'F4',      mode: 'account', color: '#6941c6', bg: '#f4f3ff', hint: 'Moving money between your own cash and bank accounts.' },
  JOURNAL:     { label: 'Journal',     key: 'F7',      mode: 'journal', color: '#475467', bg: '#f2f4f7', hint: 'Adjustments with no cash or bank — depreciation, provisions, corrections.' },
  SALES:       { label: 'Sales',       key: 'F8',      mode: 'invoice', color: '#026aa2', bg: '#f0f9ff', hint: 'A customer invoice on credit. Money is recorded later with a Receipt.' },
  PURCHASE:    { label: 'Purchase',    key: 'F9',      mode: 'invoice', color: '#b54708', bg: '#fffaeb', hint: 'A supplier bill on credit. Money is recorded later with a Payment.' },
  EXPENSE:     { label: 'Expense',     key: 'Alt+F5',  mode: 'invoice', color: '#c11574', bg: '#fdf2fa', hint: 'A business expense paid with a bill — repairs, travel, courier.' },
  CREDIT_NOTE: { label: 'Credit Note', key: 'Ctrl+F8', mode: 'invoice', color: '#0e7090', bg: '#ecfdff', hint: 'Sales return or discount given to a customer after invoicing.' },
  DEBIT_NOTE:  { label: 'Debit Note',  key: 'Ctrl+F9', mode: 'invoice', color: '#93370d', bg: '#fef6ee', hint: 'Purchase return or price reduction claimed from a supplier.' },
}
export const VOUCHER_ORDER = ['PAYMENT', 'RECEIPT', 'CONTRA', 'JOURNAL', 'SALES', 'PURCHASE', 'EXPENSE', 'CREDIT_NOTE', 'DEBIT_NOTE']

export const STATUS = {
  DRAFT:            { label: 'Draft',            bg: '#f1f5f9', color: '#475569', dot: '#94a3b8' },
  PENDING_APPROVAL: { label: 'Pending Approval', bg: '#fffbe6', color: '#b45309', dot: '#f0a500' },
  REJECTED:         { label: 'Rejected',         bg: '#fef2f2', color: '#dc2626', dot: '#dc2626' },
  POSTED:           { label: 'Posted',           bg: '#e6fff5', color: '#0a9e6e', dot: '#0fc878' },
  CANCELLED:        { label: 'Cancelled',        bg: '#f1f5f9', color: '#64748b', dot: '#64748b' },
}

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
}

export const bannerBtn = {
  background: '#fff', border: 'none', padding: '10px 18px', borderRadius: 9, fontWeight: 700, fontSize: 13.5,
  cursor: 'pointer', color: PRIMARY, boxShadow: '0 2px 8px rgba(0,0,0,0.15)', display: 'inline-flex', alignItems: 'center', gap: 8,
}
export const bannerBtnGhost = { ...bannerBtn, background: 'rgba(255,255,255,0.12)', color: '#fff', boxShadow: 'none', border: '1px solid rgba(255,255,255,0.25)' }

export function useToast() {
  const [toast, setToast] = useState(null)
  const timer = useRef()
  const show = useCallback((message, tone = 'success') => {
    clearTimeout(timer.current)
    setToast({ message, tone, id: Date.now() })
    timer.current = setTimeout(() => setToast(null), 3800)
  }, [])
  useEffect(() => () => clearTimeout(timer.current), [])
  const bad = toast?.tone === 'error'
  const node = toast ? createPortal(
    h('div', { className: 'fin-root', role: 'status', style: { position: 'fixed', top: 24, right: 24, zIndex: 2000, maxWidth: 420, animation: 'fin-fade .2s ease', fontFamily: FONT } },
      h('div', { style: { background: '#fff', border: '1px solid ' + (bad ? '#fecaca' : '#bbf7d0'), borderLeft: '4px solid ' + (bad ? '#dc2626' : '#22c55e'), borderRadius: 8, padding: '12px 16px', boxShadow: '0 8px 24px rgba(0,0,0,0.12)', fontSize: 13.5, fontWeight: 600, color: INK } }, toast.message)),
    document.body) : null
  return [node, show]
}

export function useHotkeys(map, enabled = true) {
  const ref = useRef(map)
  useLayoutEffect(() => { ref.current = map })
  useEffect(() => {
    if (!enabled) return
    const onKey = e => {
      const parts = []
      if (e.ctrlKey || e.metaKey) parts.push('Ctrl')
      if (e.altKey) parts.push('Alt')
      if (e.shiftKey && e.key.length > 1) parts.push('Shift')
      const key = e.key.length === 1 ? e.key.toUpperCase() : e.key
      parts.push(key)
      const combo = parts.join('+')
      const fn = ref.current[combo]
      if (fn) {
        e.preventDefault()
        e.stopPropagation()
        fn(e)
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [enabled])
}

/** Runs an async loader whenever deps change; loading and error are derived, never set synchronously inside the effect. */
export function useAsync(loader, deps) {
  const [nonce, setNonce] = useState(0)
  const key = JSON.stringify([deps, nonce])
  const [state, setState] = useState({ key: null, data: undefined, error: null })
  useEffect(() => {
    let alive = true
    Promise.resolve().then(loader)
      .then(data => { if (alive) setState({ key, data, error: null }) })
      .catch(error => { if (alive) setState(prev => ({ key, data: prev.data, error })) })
    return () => { alive = false }
  }, [key]) // eslint-disable-line react-hooks/exhaustive-deps
  const reload = useCallback(() => setNonce(n => n + 1), [])
  return { data: state.data, error: state.error, loading: state.key !== key, reload }
}

export function useLedgers() {
  const { data, loading, reload } = useAsync(() => financeApi.ledgerLookup().catch(() => []), [])
  const ledgers = useMemo(() => data || [], [data])
  const byId = useMemo(() => Object.fromEntries(ledgers.map(l => [l.id, l])), [ledgers])
  return { ledgers, byId, loading: loading && !data, reload }
}

/* ── what the logged-in user may do (role capabilities, fetched once per page load) ── */
let accessPromise = null
let accessToken = null
export const refreshAccess = () => { accessPromise = null }
export function loadAccess() {
  const token = localStorage.getItem('access_token')
  if (token !== accessToken) { accessPromise = null; accessToken = token }   // another login in the same tab
  accessPromise = accessPromise || financeApi.myAccess().catch(() => ({ capabilities: [], role: '', failed: true }))
  return accessPromise
}
export function useAccess() {
  const [acc, setAcc] = useState(null)
  useEffect(() => {
    let alive = true
    loadAccess()
    accessPromise.then(a => { if (alive) setAcc(a) })
    return () => { alive = false }
  }, [])
  const caps = useMemo(() => new Set(acc?.capabilities || []), [acc])
  const can = useCallback(cap => caps.has(cap), [caps])
  return { access: acc, can, loading: !acc }
}

/** ERP pages: Finance status of several ERP documents of one type → { [erpId]: row }. */
export function useFinanceStatus(type, ids) {
  const key = (ids || []).filter(Boolean).map(String).join(',')
  const [state, setState] = useState({ key: '', map: {} })
  useEffect(() => {
    if (!key) return undefined
    let alive = true
    financeApi.erpStatus(type, key.split(',')).then(r => r.documents || {}).catch(() => ({}))
      .then(map => { if (alive) setState({ key, map }) })
    return () => { alive = false }
  }, [type, key])
  return state.key === key ? state.map : {}
}

export const MONTHS_ISO = (n = 18) => {
  const out = []
  const d = new Date()
  for (let i = 0; i < n; i++) {
    const m = new Date(d.getFullYear(), d.getMonth() - i, 1)
    out.push({ value: `${m.getFullYear()}-${String(m.getMonth() + 1).padStart(2, '0')}`, label: m.toLocaleDateString('en-IN', { month: 'long', year: 'numeric' }) })
  }
  return out
}

export function useFinanceSetup() {
  const { data, loading, error, reload } = useAsync(() => financeApi.getSetup(), [])
  return { settings: data || null, loading: loading && !data, error: error ? apiError(error).message : null, reload }
}

const iso = d => d.toLocaleDateString('en-CA')
export const DATE_PRESETS = {
  'This month': () => { const n = new Date(); return [iso(new Date(n.getFullYear(), n.getMonth(), 1)), iso(n)] },
  'Last month': () => { const n = new Date(); return [iso(new Date(n.getFullYear(), n.getMonth() - 1, 1)), iso(new Date(n.getFullYear(), n.getMonth(), 0))] },
  'This quarter': () => { const n = new Date(); const q = Math.floor(n.getMonth() / 3) * 3; return [iso(new Date(n.getFullYear(), q, 1)), iso(n)] },
  'This FY': () => [fyStartISO(), todayISO()],
  'Last FY': () => { const s = new Date(fyStartISO()); return [iso(new Date(s.getFullYear() - 1, 3, 1)), iso(new Date(s.getFullYear(), 2, 31))] },
}

export async function exportExcel(title, subtitle, columns, rows) {
  const res = await financeApi.exportExcel({ title, subtitle, columns, rows })
  const url = URL.createObjectURL(new Blob([res.data], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }))
  const a = document.createElement('a')
  a.href = url
  a.download = `${title.replace(/[^\w -]/g, '_')}.xlsx`
  document.body.appendChild(a)
  a.click()
  a.remove()
  URL.revokeObjectURL(url)
}

/* ── chart of accounts helpers ── */
const KIND_BY_CODE = {
  BANK_ACCOUNTS: 'BANK', BANK_OD: 'BANK', CASH_IN_HAND: 'CASH',
  SUNDRY_DEBTORS: 'CUSTOMER', SUNDRY_CREDITORS: 'VENDOR', DUTIES_TAXES: 'TAX',
}

export function resolveGroup(groups, groupId) {
  const byId = Object.fromEntries(groups.map(g => [g.id, g]))
  let node = byId[groupId]
  const start = node
  let guard = 0
  while (node && !node.system_code && guard++ < 20) node = byId[node.parent]
  return { group: start, kind: KIND_BY_CODE[node?.system_code] || 'GENERAL', nature: start?.nature }
}

export function groupOptions(groups) {
  const children = {}
  groups.forEach(g => { (children[g.parent || 'root'] ||= []).push(g) })
  const out = []
  const walk = (parent, depth) => {
    (children[parent] || []).sort((a, b) => a.sequence - b.sequence || a.name.localeCompare(b.name)).forEach(g => {
      out.push({ ...g, depth })
      walk(g.id, depth + 1)
    })
  }
  walk('root', 0)
  return out
}
