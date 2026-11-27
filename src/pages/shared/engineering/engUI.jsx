// pages/shared/engineering/engUI.jsx — shared look and small widgets for the engineering screens.
import { useEffect, useRef, useState } from 'react'
import api from '../../../api/axios'

export const PRIMARY = '#122C41'
export const BORDER = '#e2e8f0'
export const FONT = "'Inter', 'Segoe UI', sans-serif"
export const LABEL = '#6b7280'
export const TEXT = '#1a1a2e'

export const money = v => (v === null || v === undefined || v === '' || isNaN(Number(v)))
  ? '—'
  : `₹${Number(v).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`

export const errorText = err => {
  const d = err?.response?.data
  if (!d) return 'Something went wrong. Please try again.'
  if (typeof d === 'string') return d
  if (d.problems?.length) return d.problems.join(' • ')
  if (d.detail) return d.detail
  const first = Object.entries(d)[0]
  if (!first) return 'Validation error'
  const [field, val] = first
  const msg = Array.isArray(val) ? val[0] : (typeof val === 'object' ? JSON.stringify(val) : val)
  return field === 'non_field_errors' ? msg : `${field}: ${msg}`
}

export const input = {
  width: '100%', padding: '8px 11px', border: `1.5px solid ${BORDER}`, borderRadius: 8,
  fontSize: 13, fontFamily: FONT, color: TEXT, background: '#fff', boxSizing: 'border-box',
}
export const th = {
  padding: '10px 12px', textAlign: 'left', fontSize: 11.5, fontWeight: 700, color: '#64748b',
  textTransform: 'uppercase', letterSpacing: '.03em', borderBottom: `1.5px solid ${BORDER}`, whiteSpace: 'nowrap',
}
export const td = { padding: '9px 12px', fontSize: 13, color: TEXT, borderBottom: '1px solid #f1f5f9', verticalAlign: 'middle' }
export const primaryBtn = {
  padding: '9px 18px', border: 'none', borderRadius: 8, background: PRIMARY, color: '#fff',
  fontSize: 13, fontWeight: 700, cursor: 'pointer', fontFamily: FONT,
}
export const outlineBtn = {
  padding: '9px 16px', border: `1.5px solid ${BORDER}`, borderRadius: 8, background: '#fff', color: '#374151',
  fontSize: 13, fontWeight: 600, cursor: 'pointer', fontFamily: FONT,
}
export const dangerBtn = { ...outlineBtn, color: '#b91c1c', borderColor: '#fecaca' }
export const card = { background: '#fff', borderRadius: 12, boxShadow: '0 1px 8px rgba(0,0,0,.06)', marginBottom: 20 }

const STATUS_COLORS = {
  ACTIVE: ['#dcfce7', '#15803d'], DRAFT: ['#fef9c3', '#a16207'], OBSOLETE: ['#f1f5f9', '#64748b'],
}
export function StatusPill({ status }) {
  const [bg, fg] = STATUS_COLORS[status] || ['#f1f5f9', '#64748b']
  return (
    <span style={{ background: bg, color: fg, padding: '2px 10px', borderRadius: 99, fontSize: 11.5, fontWeight: 700 }}>
      {status}
    </span>
  )
}

export function PageHeader({ title, subtitle, children }) {
  return (
    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 20, gap: 16 }}>
      <div>
        <h1 style={{ margin: 0, fontSize: 22, fontWeight: 700, color: PRIMARY }}>{title}</h1>
        {subtitle && <p style={{ margin: '4px 0 0', fontSize: 13, color: '#64748b' }}>{subtitle}</p>}
      </div>
      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', justifyContent: 'flex-end' }}>{children}</div>
    </div>
  )
}

export function Modal({ title, onClose, children, width = 560 }) {
  return (
    <div
      onClick={onClose}
      style={{ position: 'fixed', inset: 0, background: 'rgba(15,23,42,.45)', zIndex: 1000, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 16 }}
    >
      <div
        onClick={e => e.stopPropagation()}
        style={{ background: '#fff', borderRadius: 14, width, maxWidth: '100%', maxHeight: '90vh', overflow: 'auto', fontFamily: FONT }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '16px 22px', borderBottom: `1px solid ${BORDER}` }}>
          <h3 style={{ margin: 0, fontSize: 16, fontWeight: 700, color: PRIMARY }}>{title}</h3>
          <button onClick={onClose} style={{ background: 'none', border: 'none', fontSize: 22, cursor: 'pointer', color: '#94a3b8' }}>×</button>
        </div>
        <div style={{ padding: 22 }}>{children}</div>
      </div>
    </div>
  )
}

export function Field({ label, children, hint }) {
  return (
    <div style={{ marginBottom: 14 }}>
      <label style={{ display: 'block', fontSize: 12, fontWeight: 600, color: LABEL, marginBottom: 4 }}>{label}</label>
      {children}
      {hint && <div style={{ fontSize: 11.5, color: '#94a3b8', marginTop: 3 }}>{hint}</div>}
    </div>
  )
}

/**
 * Search-as-you-type item picker over /products/.
 * value: { id, part_no, name } or null. params: extra filters, e.g. { is_manufactured: true }.
 */
export function ItemPicker({ value, onChange, params = {}, placeholder = 'Search part no. or name…', disabled }) {
  const [q, setQ] = useState('')
  const [open, setOpen] = useState(false)
  const [results, setResults] = useState([])
  const boxRef = useRef(null)
  const paramsKey = JSON.stringify(params)

  useEffect(() => {
    if (!open) return
    const timer = setTimeout(() => {
      api.get('/products/', { params: { search: q, limit: 15, ...JSON.parse(paramsKey) } })
        .then(res => setResults(res.data?.results || []))
        .catch(() => setResults([]))
    }, 250)
    return () => clearTimeout(timer)
  }, [q, open, paramsKey])

  useEffect(() => {
    const close = e => { if (boxRef.current && !boxRef.current.contains(e.target)) setOpen(false) }
    document.addEventListener('mousedown', close)
    return () => document.removeEventListener('mousedown', close)
  }, [])

  if (value && !open) {
    return (
      <div
        onClick={() => !disabled && setOpen(true)}
        style={{ ...input, cursor: disabled ? 'default' : 'pointer', background: disabled ? '#f8fafc' : '#fff', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}
        title={`${value.part_no} — ${value.name}`}
      >
        <span style={{ fontFamily: 'monospace', color: PRIMARY, fontWeight: 600 }}>{value.part_no}</span>
        <span style={{ color: '#64748b' }}> — {value.name}</span>
      </div>
    )
  }
  return (
    <div ref={boxRef} style={{ position: 'relative' }}>
      <input
        autoFocus={open}
        value={q}
        disabled={disabled}
        onFocus={() => setOpen(true)}
        onChange={e => { setQ(e.target.value); setOpen(true) }}
        placeholder={placeholder}
        style={input}
      />
      {open && (
        <div style={{ position: 'absolute', top: '100%', left: 0, right: 0, zIndex: 50, background: '#fff', border: `1px solid ${BORDER}`, borderRadius: 8, boxShadow: '0 8px 24px rgba(0,0,0,.12)', maxHeight: 280, overflow: 'auto', marginTop: 4 }}>
          {results.length === 0 ? (
            <div style={{ padding: 12, fontSize: 12.5, color: '#94a3b8' }}>No matching items</div>
          ) : results.map(r => (
            <div
              key={r.id}
              onMouseDown={() => { onChange(r); setOpen(false); setQ('') }}
              style={{ padding: '8px 12px', cursor: 'pointer', borderBottom: '1px solid #f8fafc', fontSize: 12.5 }}
              onMouseEnter={e => { e.currentTarget.style.background = '#f1f5f9' }}
              onMouseLeave={e => { e.currentTarget.style.background = '#fff' }}
            >
              <div style={{ fontFamily: 'monospace', color: PRIMARY, fontWeight: 600 }}>{r.part_no}</div>
              <div style={{ color: '#475569' }}>{r.name} <span style={{ color: '#94a3b8' }}>· {r.item_type_display}</span></div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

// ── shared by stock and purchase screens ────────────────────────────────────
export const qty = v => (v === null || v === undefined || v === '' ? '—' : Number(v).toLocaleString('en-IN', { maximumFractionDigits: 3 }))
export const dateIN = v => (v ? new Date(v).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }) : '—')
export const today = () => new Date().toISOString().slice(0, 10)

/** Vendors of the company, loaded once per screen. */
export function useVendors() {
  const [vendors, setVendors] = useState([])
  useEffect(() => {
    api.get('/vendors/', { params: { page_size: 1000 } })
      .then(r => setVendors(r.data?.results || r.data || []))
      .catch(() => setVendors([]))
  }, [])
  return vendors
}

/** Stock locations of the company. */
export function useWarehouses(params = {}) {
  const [list, setList] = useState([])
  const key = JSON.stringify(params)
  useEffect(() => {
    api.get('/stock/warehouses/', { params: JSON.parse(key) })
      .then(r => setList(r.data || []))
      .catch(() => setList([]))
  }, [key])
  return list
}

export function Tabs({ tabs, value, onChange }) {
  return (
    <div style={{ display: 'flex', gap: 4, borderBottom: `1px solid ${BORDER}`, marginBottom: 16, flexWrap: 'wrap' }}>
      {tabs.map(([key, label]) => (
        <button key={key} onClick={() => onChange(key)} style={{
          padding: '9px 16px', border: 'none', borderBottom: `2.5px solid ${value === key ? PRIMARY : 'transparent'}`,
          background: 'none', color: value === key ? PRIMARY : '#64748b', fontWeight: 700, fontSize: 13.5, cursor: 'pointer', fontFamily: FONT,
        }}>{label}</button>
      ))}
    </div>
  )
}

const PILL = {
  DRAFT: ['#f1f5f9', '#475569'], PENDING_APPROVAL: ['#fef9c3', '#a16207'], APPROVED: ['#dbeafe', '#1d4ed8'],
  SENT: ['#e0e7ff', '#4338ca'], PARTIALLY_RECEIVED: ['#ffedd5', '#c2410c'], RECEIVED: ['#dcfce7', '#15803d'],
  CANCELLED: ['#fee2e2', '#b91c1c'], QC_PENDING: ['#fef9c3', '#a16207'], STOCK_UPDATED: ['#dcfce7', '#15803d'],
  PENDING: ['#f1f5f9', '#475569'], MATCHED: ['#dcfce7', '#15803d'], MISMATCH: ['#fee2e2', '#b91c1c'],
  OPEN: ['#fef9c3', '#a16207'], ADJUSTED: ['#dcfce7', '#15803d'], UNPAID: ['#fee2e2', '#b91c1c'], PAID: ['#dcfce7', '#15803d'],
  PARTIAL: ['#ffedd5', '#c2410c'],
}
export function Pill({ value, label }) {
  const [bg, fg] = PILL[value] || ['#f1f5f9', '#475569']
  return <span style={{ background: bg, color: fg, padding: '2px 10px', borderRadius: 99, fontSize: 11.5, fontWeight: 700, whiteSpace: 'nowrap' }}>{label || String(value || '').replaceAll('_', ' ')}</span>
}

export function Pager({ page, count, size = 20, onChange }) {
  const pages = Math.max(1, Math.ceil((count || 0) / size))
  if (pages <= 1) return null
  return (
    <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end', alignItems: 'center', fontSize: 13, margin: '-8px 0 20px' }}>
      <button style={outlineBtn} disabled={page <= 1} onClick={() => onChange(page - 1)}>Previous</button>
      <span>Page {page} of {pages}</span>
      <button style={outlineBtn} disabled={page >= pages} onClick={() => onChange(page + 1)}>Next</button>
    </div>
  )
}

/** Clickable table row with hover. */
export function Row({ onClick, children }) {
  return (
    <tr onClick={onClick} style={{ cursor: onClick ? 'pointer' : 'default' }}
      onMouseEnter={e => { if (onClick) e.currentTarget.style.background = '#f8fafc' }}
      onMouseLeave={e => { e.currentTarget.style.background = '' }}>
      {children}
    </tr>
  )
}
