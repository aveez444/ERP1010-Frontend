// pages/shared/hr/hrCore.js
// Shared HR state and helpers: who am I (role, capabilities, my employee record), form dropdown data, API helper,
// formatters and status colours. HrProvider wraps every HR page (standalone App.jsx today, ERP router after the merge).
import { createContext, createElement, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import api from '../../../api/axios'
import { loadHrMe } from './hrSession'

export const PRIMARY = '#122C41'
export const ACCENT = '#1e88e5'
export const BG = '#f4f6fb'
export const BORDER = '#e2e8f0'
export const INK = '#0f172a'
export const MUTED = '#64748b'
export const FONT = "'Inter', -apple-system, 'Segoe UI', sans-serif"
export const GOOD = '#067647'
export const BAD = '#b42318'
export const WARN = '#b54708'

/** API helper — every HR endpoint lives under /api/hr/ (same path inside the ERP). */
export const hr = {
  get: (p, params) => api.get(`/hr/${p}`, { params }).then(r => r.data),
  post: (p, body, cfg) => api.post(`/hr/${p}`, body, cfg).then(r => r.data),
  put: (p, body) => api.put(`/hr/${p}`, body).then(r => r.data),
  patch: (p, body, cfg) => api.patch(`/hr/${p}`, body, cfg).then(r => r.data),
  del: (p, params) => api.delete(`/hr/${p}`, { params }).then(r => r.data),
}

const HrCtx = createContext(null)

export { hrNavState, loadHrMe } from './hrSession'

export function HrProvider({ role, children }) {
  const [me, setMe] = useState(null)
  const [lookups, setLookups] = useState(null)
  const [error, setError] = useState(null)
  const [tick, setTick] = useState(0)
  const [lkTick, setLkTick] = useState(0)

  useEffect(() => {
    let alive = true
    loadHrMe({ fresh: tick > 0 }).then(d => { if (alive) setMe(d) }).catch(e => { if (alive) setError(errMsg(e)) })
    return () => { alive = false }
  }, [tick])
  useEffect(() => {
    let alive = true
    hr.get('lookups/').then(d => { if (alive) setLookups(d) }).catch(() => {})
    return () => { alive = false }
  }, [lkTick])

  const value = useMemo(() => {
    const caps = new Set(me?.capabilities || [])
    const can = cap => caps.has(cap)
    return {
      me, lookups, error, role, base: `/${role}/hr`, can,
      canAny: (...cs) => cs.some(c => caps.has(c)),
      isManager: !!me?.is_line_manager,
      isHr: can('employee.manage') || can('employee.view_all'),
      employee: me?.employee,
      reloadMe: () => setTick(t => t + 1),
      reloadLookups: () => setLkTick(t => t + 1),
      choice: (group, code) => (lookups?.choices?.[group] || []).find(c => c[0] === code)?.[1] || code,
    }
  }, [me, lookups, error, role])

  return createElement(HrCtx.Provider, { value }, children)
}

export const useHr = () => useContext(HrCtx)

/** Loads data with a reload() — `fn` returns a promise. */
export function useLoad(fn, deps = []) {
  const [state, setState] = useState({ data: null, loading: true, error: null })
  const [tick, setTick] = useState(0)
  useEffect(() => {
    let alive = true
    setState(s => ({ ...s, loading: true, error: null }))
    Promise.resolve().then(fn).then(data => { if (alive) setState({ data, loading: false, error: null }) })
      .catch(e => { if (alive) setState({ data: null, loading: false, error: errMsg(e) }) })
    return () => { alive = false }
  }, [...deps, tick])   // eslint-disable-line react-hooks/exhaustive-deps
  const reload = useCallback(() => setTick(t => t + 1), [])
  const setData = useCallback(fnOrVal => setState(s => ({ ...s, data: typeof fnOrVal === 'function' ? fnOrVal(s.data) : fnOrVal })), [])
  return { ...state, reload, setData }
}

export function errMsg(e) {
  const d = e?.response?.data
  if (!e?.response) return 'Cannot reach the server. Check your connection and try again.'
  if (typeof d === 'string') return e.response.status >= 500 ? 'Something went wrong on the server.' : d.slice(0, 200)
  if (d?.detail) return String(d.detail)
  if (d?.error) return String(d.error)          // ERP endpoints (accounts, tenant check) answer { error }
  if (d && typeof d === 'object') {
    const first = Object.entries(d)[0]
    if (first) {
      const [k, v] = first
      const msg = Array.isArray(v) ? v[0] : (typeof v === 'object' ? JSON.stringify(v) : v)
      return k === 'non_field_errors' ? msg : `${k.replace(/_/g, ' ')}: ${msg}`
    }
  }
  return `Request failed (${e.response.status}).`
}

// ── toasts ──
export function toast(message, tone = 'success') {
  window.dispatchEvent(new CustomEvent('hr-toast', { detail: { message, tone, id: Math.random() } }))
}
export async function run(promise, okMessage) {
  try {
    const r = await promise
    if (okMessage) toast(typeof okMessage === 'function' ? okMessage(r) : okMessage)
    return r
  } catch (e) {
    toast(errMsg(e), 'error')
    throw e
  }
}

// ── formatting ──
const num = v => Number(v || 0)
export const inr = (v, digits = 0) => `₹${num(v).toLocaleString('en-IN', { minimumFractionDigits: digits, maximumFractionDigits: digits })}`
export const count = v => num(v).toLocaleString('en-IN')
export function inrShort(v) {
  const n = num(v)
  const a = Math.abs(n)
  const s = n < 0 ? '−' : ''
  if (a >= 1e7) return `${s}₹${(a / 1e7).toFixed(a >= 1e9 ? 0 : 2).replace(/\.?0+$/, '')} Cr`
  if (a >= 1e5) return `${s}₹${(a / 1e5).toFixed(1).replace(/\.0$/, '')} L`
  if (a >= 1e3) return `${s}₹${(a / 1e3).toFixed(1).replace(/\.0$/, '')}K`
  return `${s}₹${Math.round(a)}`
}
export const pct = (v, d = 0) => (v === null || v === undefined || v === '' ? '—' : `${Number(v).toFixed(d)}%`)
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
export const MONTH_NAMES = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']
export function fmtDate(v, opts = {}) {
  if (!v) return '—'
  const d = new Date(String(v).length <= 10 ? `${v}T00:00:00` : v)
  if (Number.isNaN(d.getTime())) return String(v)
  return `${String(d.getDate()).padStart(2, '0')} ${MONTHS[d.getMonth()]}${opts.noYear ? '' : ` ${d.getFullYear()}`}`
}
export function fmtTime(v) {
  if (!v) return '—'
  const d = new Date(v)
  return d.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', hour12: true })
}
export const fmtDateTime = v => (v ? `${fmtDate(v)}, ${fmtTime(v)}` : '—')
export function ago(v) {
  if (!v) return 'never'
  const s = Math.round((Date.now() - new Date(v).getTime()) / 1000)
  if (s < 45) return 'just now'
  if (s < 3600) return `${Math.round(s / 60)} min ago`
  if (s < 86400) return `${Math.round(s / 3600)} h ago`
  return `${Math.round(s / 86400)} days ago`
}
export const hm = mins => (mins ? `${Math.floor(mins / 60)}h ${String(mins % 60).padStart(2, '0')}m` : '—')
export const todayISO = () => new Date().toLocaleDateString('en-CA')
export const isoOf = d => d.toLocaleDateString('en-CA')
export const addDays = (iso, n) => { const d = new Date(`${iso}T00:00:00`); d.setDate(d.getDate() + n); return isoOf(d) }
export const initials = name => (name || '?').split(/\s+/).filter(Boolean).slice(0, 2).map(p => p[0]).join('').toUpperCase()
export const decimal = v => Number(v || 0).toLocaleString('en-IN', { maximumFractionDigits: 2 })

// ── colours by status ──
export const ATT = {
  P: { label: 'Present', color: '#067647', bg: '#ecfdf3' }, OD: { label: 'On duty', color: '#0b5394', bg: '#eff6ff' },
  WFH: { label: 'Work from home', color: '#6d28d9', bg: '#f5f3ff' }, HD: { label: 'Half day', color: '#b54708', bg: '#fffaeb' },
  A: { label: 'Absent', color: '#b42318', bg: '#fef3f2' }, L: { label: 'Leave', color: '#7a2e98', bg: '#fbf0ff' },
  H: { label: 'Holiday', color: '#0e7490', bg: '#ecfeff' }, WO: { label: 'Week off', color: '#64748b', bg: '#f1f5f9' },
  NJ: { label: 'Not employed', color: '#94a3b8', bg: '#f8fafc' },
}
const T = {
  green: { color: '#067647', bg: '#ecfdf3', dot: '#12b76a' }, red: { color: '#b42318', bg: '#fef3f2', dot: '#f04438' },
  amber: { color: '#b54708', bg: '#fffaeb', dot: '#f79009' }, blue: { color: '#175cd3', bg: '#eff8ff', dot: '#2e90fa' },
  grey: { color: '#475467', bg: '#f2f4f7', dot: '#98a2b3' }, purple: { color: '#6941c6', bg: '#f4f3ff', dot: '#7a5af8' },
  teal: { color: '#0e7490', bg: '#ecfeff', dot: '#06aed4' },
}
const TONE_OF = {
  APPROVED: 'green', ACTIVE: 'green', COMPLETED: 'green', PAID: 'green', DONE: 'green', ON_TRACK: 'green', HIRED: 'green', ACCEPTED: 'green',
  LIVE: 'green', ACKNOWLEDGED: 'green', PASSED: 'green', VERIFIED: 'green', OPEN: 'green', IN_STOCK: 'green', SUBMITTED_OK: 'green',
  PENDING: 'amber', SUBMITTED: 'amber', MANAGER_APPROVED: 'amber', AT_RISK: 'amber', ON_NOTICE: 'amber', CALCULATED: 'amber',
  STALE: 'amber', IN_PROGRESS: 'blue', PLANNED: 'blue', SCHEDULED: 'blue', ONBOARDING: 'blue', SELF_REVIEW: 'blue', MANAGER_REVIEW: 'blue',
  CALIBRATION: 'purple', SHARED: 'purple', OFFERED: 'purple', INTERVIEW: 'blue', SCREENING: 'blue', APPLIED: 'grey', ASSIGNED: 'blue',
  REJECTED: 'red', OFF_TRACK: 'red', MISSED: 'red', CANCELLED: 'grey', WITHDRAWN: 'grey', SEPARATED: 'grey', INACTIVE: 'grey', CLOSED: 'grey',
  DRAFT: 'grey', NOT_STARTED: 'grey', OFFLINE: 'red', OFF_DUTY: 'grey', FILLED: 'purple', ON_HOLD: 'grey', DECLINED: 'red', FAILED: 'red',
  EXTENDED: 'amber', REQUESTED: 'amber', LOST: 'red', REPAIR: 'amber', RETIRED: 'grey', HIGH: 'red', MEDIUM: 'amber', LOW: 'green',
  AUTO_CLOSED: 'grey', ENDED: 'grey', SENT: 'blue', GOAL_SETTING: 'blue', PLANNING: 'grey',
}
export const tone = status => T[TONE_OF[status] || 'grey']
export const TONES = T

export const HEALTH_LABEL = { ON_TRACK: 'On track', AT_RISK: 'At risk', OFF_TRACK: 'Off track', DONE: 'Done', NOT_STARTED: 'Not started' }
export const HEALTH_COLOR = { ON_TRACK: '#2E9E4A', AT_RISK: '#E8710A', OFF_TRACK: '#C2185B', DONE: '#1565C0', NOT_STARTED: '#9CA3AF' }

/** Downloads a file from the API with the login headers (Excel, CSV, ECR …). */
export async function download(path, filename) {
  try {
    const r = await api.get(`/hr/${path}`, { responseType: 'blob' })
    const url = URL.createObjectURL(r.data)
    const a = document.createElement('a')
    a.href = url
    a.download = filename
    document.body.appendChild(a)
    a.click()
    a.remove()
    setTimeout(() => URL.revokeObjectURL(url), 2000)
  } catch (e) {
    toast(errMsg(e), 'error')
  }
}

/** Current phone / browser position (rejects with a plain-English message). */
export function getPosition({ timeout = 15000, highAccuracy = true } = {}) {
  return new Promise((resolve, reject) => {
    if (!navigator.geolocation) { reject(new Error('This browser cannot share location.')); return }
    navigator.geolocation.getCurrentPosition(
      p => resolve({ lat: p.coords.latitude, lng: p.coords.longitude, accuracy: Math.round(p.coords.accuracy), speed: p.coords.speed, heading: p.coords.heading, at: new Date(p.timestamp).toISOString() }),
      err => reject(new Error(err.code === 1 ? 'Location is blocked. Allow location for this site in the browser settings.'
        : err.code === 3 ? 'GPS took too long. Step outside or near a window and try again.'
          : (window.isSecureContext ? 'Could not read your location.' : 'Location needs a secure (https) page. Open the HR app with the https address.'))),
      { enableHighAccuracy: highAccuracy, timeout, maximumAge: 10000 })
  })
}
