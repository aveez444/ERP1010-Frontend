// pages/shared/jobwork/jwUI.jsx — small pieces shared by the job-work screens.
import { useEffect, useState } from 'react'
import api from '../../../api/axios'

export const LEVELS = {
  ok: { label: 'On time', bg: '#dcfce7', fg: '#15803d' },
  due: { label: 'Follow up', bg: '#fef9c3', fg: '#a16207' },
  warning: { label: 'Chase now', bg: '#ffedd5', fg: '#c2410c' },
  overdue: { label: 'GST limit crossed', bg: '#fee2e2', fg: '#b91c1c' },
  closed: { label: 'Closed', bg: '#f1f5f9', fg: '#64748b' },
}

export function LevelPill({ level, days }) {
  const l = LEVELS[level] || LEVELS.ok
  return (
    <span style={{ background: l.bg, color: l.fg, padding: '2px 10px', borderRadius: 99, fontSize: 11.5, fontWeight: 700, whiteSpace: 'nowrap' }}>
      {l.label}{days !== undefined && days !== null ? ` · ${days} d` : ''}
    </span>
  )
}

export function Stat({ label, value, sub, tone }) {
  const colors = { red: '#b91c1c', amber: '#c2410c', green: '#15803d' }
  return (
    <div style={{ background: '#fff', borderRadius: 12, boxShadow: '0 1px 8px rgba(0,0,0,.06)', padding: '14px 18px', minWidth: 170, flex: 1 }}>
      <div style={{ fontSize: 12, color: '#64748b', fontWeight: 600 }}>{label}</div>
      <div style={{ fontSize: 22, fontWeight: 700, color: colors[tone] || '#122C41', marginTop: 4 }}>{value}</div>
      {sub && <div style={{ fontSize: 11.5, color: '#94a3b8', marginTop: 2 }}>{sub}</div>}
    </div>
  )
}

/** Vendors with job workers (SUBCONTRACTOR) listed first. */
export function useJobWorkers() {
  const [list, setList] = useState([])
  useEffect(() => {
    api.get('/vendors/', { params: { page_size: 1000 } })
      .then(r => {
        const all = r.data?.results || r.data || []
        all.sort((a, b) => (a.vendor_type === 'SUBCONTRACTOR' ? 0 : 1) - (b.vendor_type === 'SUBCONTRACTOR' ? 0 : 1) || String(a.name).localeCompare(b.name))
        setList(all)
      })
      .catch(() => setList([]))
  }, [])
  return list
}

export const num = v => Number(v || 0)
