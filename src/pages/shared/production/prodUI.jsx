// pages/shared/production/prodUI.jsx — small pieces shared by the production screens.
import { useEffect, useState } from 'react'
import api from '../../../api/axios'

const WO_PILL = {
  DRAFT: ['#f1f5f9', '#475569'], RELEASED: ['#dbeafe', '#1d4ed8'], IN_PROGRESS: ['#fef9c3', '#a16207'],
  COMPLETED: ['#dcfce7', '#15803d'], CLOSED: ['#e2e8f0', '#334155'], CANCELLED: ['#fee2e2', '#b91c1c'],
}
export function WOStatus({ status, late }) {
  const [bg, fg] = WO_PILL[status] || WO_PILL.DRAFT
  return (
    <span style={{ whiteSpace: 'nowrap' }}>
      <span style={{ background: bg, color: fg, padding: '2px 10px', borderRadius: 99, fontSize: 11.5, fontWeight: 700 }}>{String(status).replace('_', ' ')}</span>
      {late && <span style={{ marginLeft: 6, background: '#fee2e2', color: '#b91c1c', padding: '2px 8px', borderRadius: 99, fontSize: 11, fontWeight: 700 }}>LATE</span>}
    </span>
  )
}

export function PriorityTag({ p }) {
  if (!p || p === 'NORMAL') return null
  const c = { URGENT: '#b91c1c', HIGH: '#c2410c', LOW: '#64748b' }[p]
  return <span style={{ color: c, fontSize: 11, fontWeight: 700, marginLeft: 6 }}>{p}</span>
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
    <div style={{ display: 'flex', height: 8, borderRadius: 4, overflow: 'hidden', background: '#f1f5f9', minWidth: 90 }}>
      <div style={{ width: `${(n(done) / t) * 100}%`, background: '#16a34a' }} />
      <div style={{ width: `${(n(scrap) / t) * 100}%`, background: '#dc2626' }} />
    </div>
  )
}
