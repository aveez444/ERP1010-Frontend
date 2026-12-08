// pages/shared/production/prodUI.jsx — small pieces shared by the production screens.
import { useEffect, useState } from 'react'
import api from '../../../api/axios'

// Same dot-badge look as the other modules: [background, text, dot]
const WO_PILL = {
  DRAFT: ['#f1f5f9', '#475569', '#94a3b8'], RELEASED: ['#e6f0ff', '#1a7fd4', '#1a7fd4'], IN_PROGRESS: ['#fffbe6', '#c8860a', '#f0a500'],
  COMPLETED: ['#e6fff5', '#0a9e6e', '#0fc878'], CLOSED: ['#eef2ff', '#4338ca', '#6366f1'], CANCELLED: ['#fef2f2', '#dc2626', '#ef4444'],
}
const badge = (bg, fg) => ({ background: bg, color: fg, padding: '4px 11px', borderRadius: 20, fontSize: 12, fontWeight: 600, display: 'inline-flex', alignItems: 'center', gap: 6, whiteSpace: 'nowrap' })

export function WOStatus({ status, late }) {
  const [bg, fg, dot] = WO_PILL[status] || WO_PILL.DRAFT
  const label = String(status).replace('_', ' ').toLowerCase().replace(/^./, c => c.toUpperCase())
  return (
    <span style={{ whiteSpace: 'nowrap', display: 'inline-flex', alignItems: 'center', gap: 6 }}>
      <span style={badge(bg, fg)}><span style={{ width: 7, height: 7, borderRadius: '50%', background: dot }} />{label}</span>
      {late && <span style={badge('#fef2f2', '#dc2626')}>Late</span>}
    </span>
  )
}

export function PriorityTag({ p }) {
  if (!p || p === 'NORMAL') return null
  const [bg, fg] = { URGENT: ['#fef2f2', '#dc2626'], HIGH: ['#fff7ed', '#c2410c'], LOW: ['#f1f5f9', '#64748b'] }[p]
  return <span style={{ background: bg, color: fg, fontSize: 10.5, fontWeight: 700, marginLeft: 8, padding: '2px 8px', borderRadius: 20, letterSpacing: '.03em', verticalAlign: 'middle' }}>{p}</span>
}

export function useOperators() {
  const [list, setList] = useState([])
  useEffect(() => { api.get('/production/operators/').then(r => setList(r.data || [])).catch(() => setList([])) }, [])
  return list
}

export function useWorkCentres() {
  const [list, setList] = useState([])
  useEffect(() => { api.get('/engineering/work-centres/', { params: { page_size: 200 } }).then(r => setList(r.data?.results || r.data || [])).catch(() => setList([])) }, [])
  return list
}

export const n = v => Number(v || 0)
export const pct = v => (v === null || v === undefined ? '—' : `${Number(v).toFixed(1)}%`)

export function ProgressBar({ done, scrap, total }) {
  const t = Math.max(n(total), n(done) + n(scrap), 1)
  return (
    <div style={{ display: 'flex', height: 8, borderRadius: 99, overflow: 'hidden', background: '#e2e8f0', minWidth: 90 }}>
      <div style={{ width: `${(n(done) / t) * 100}%`, background: '#0fc878', transition: 'width .3s' }} />
      <div style={{ width: `${(n(scrap) / t) * 100}%`, background: '#ef4444', transition: 'width .3s' }} />
    </div>
  )
}
