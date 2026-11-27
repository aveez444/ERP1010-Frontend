// pages/shared/engineering/BOMList.jsx — all BOM revisions, filterable by status.
import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import api from '../../../api/axios'
import Toast from '../../../components/Toast'
import { useAuth } from '../../../auth/AuthContext'
import { FONT, PRIMARY, money, errorText, input, th, td, primaryBtn, outlineBtn, card, PageHeader, StatusPill } from './engUI'

export default function BOMList({ role = 'employee' }) {
  const navigate = useNavigate()
  const { user } = useAuth()
  const canEdit = user?.role === 'manager'
  const base = `/${role}/engineering/boms`

  const [rows, setRows] = useState([])
  const [count, setCount] = useState(0)
  const [page, setPage] = useState(1)
  const [search, setSearch] = useState('')
  const [status, setStatus] = useState('ACTIVE,DRAFT')
  const [loading, setLoading] = useState(true)
  const [toast, setToast] = useState(null)

  useEffect(() => {
    const timer = setTimeout(() => {
      setLoading(true)
      api.get('/engineering/boms/', { params: { search, status: status || undefined, page } })
        .then(res => { setRows(res.data?.results || []); setCount(res.data?.count || 0) })
        .catch(err => setToast(errorText(err)))
        .finally(() => setLoading(false))
    }, 250)
    return () => clearTimeout(timer)
  }, [search, status, page])

  const pages = Math.max(1, Math.ceil(count / 20))

  return (
    <div style={{ fontFamily: FONT }}>
      {toast && <Toast message={toast} onClose={() => setToast(null)} />}
      <PageHeader title="Bills of Materials" subtitle="What goes into each manufactured item, and the steps to make it.">
        {canEdit && <button style={primaryBtn} onClick={() => navigate(`${base}/new`)}>+ New BOM</button>}
      </PageHeader>

      <div style={{ display: 'flex', gap: 10, marginBottom: 14 }}>
        <input style={{ ...input, maxWidth: 340 }} placeholder="Search part no. or item name…" value={search}
          onChange={e => { setSearch(e.target.value); setPage(1) }} />
        <select style={{ ...input, maxWidth: 220 }} value={status} onChange={e => { setStatus(e.target.value); setPage(1) }}>
          <option value="ACTIVE,DRAFT">Active and draft</option>
          <option value="ACTIVE">Active only</option>
          <option value="DRAFT">Draft only</option>
          <option value="OBSOLETE">Obsolete</option>
          <option value="">All revisions</option>
        </select>
      </div>

      <div style={{ ...card, overflow: 'auto' }}>
        <table style={{ width: '100%', borderCollapse: 'collapse' }}>
          <thead>
            <tr>
              <th style={th}>Part No</th><th style={th}>Item</th><th style={th}>Rev</th><th style={th}>Status</th>
              <th style={{ ...th, textAlign: 'right' }}>Lines</th><th style={{ ...th, textAlign: 'right' }}>Steps</th>
              <th style={{ ...th, textAlign: 'right' }}>Standard cost</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr><td colSpan={7} style={{ ...td, textAlign: 'center', color: '#94a3b8', padding: 32 }}>Loading…</td></tr>
            ) : rows.length === 0 ? (
              <tr><td colSpan={7} style={{ ...td, textAlign: 'center', color: '#94a3b8', padding: 32 }}>No BOMs found.</td></tr>
            ) : rows.map(b => (
              <tr key={b.id} onClick={() => navigate(`${base}/${b.id}`)} style={{ cursor: 'pointer' }}
                onMouseEnter={e => { e.currentTarget.style.background = '#f8fafc' }}
                onMouseLeave={e => { e.currentTarget.style.background = '' }}>
                <td style={{ ...td, fontFamily: 'monospace', fontWeight: 700, color: PRIMARY }}>{b.part_no}</td>
                <td style={td}>{b.item_name}</td>
                <td style={td}>{b.revision}</td>
                <td style={td}><StatusPill status={b.status} /></td>
                <td style={{ ...td, textAlign: 'right' }}>{b.line_count}</td>
                <td style={{ ...td, textAlign: 'right' }}>{b.operation_count}</td>
                <td style={{ ...td, textAlign: 'right', fontWeight: 600 }}>{b.status === 'ACTIVE' ? money(b.standard_cost) : '—'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {pages > 1 && (
        <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end', alignItems: 'center', fontSize: 13 }}>
          <button style={outlineBtn} disabled={page <= 1} onClick={() => setPage(p => p - 1)}>Previous</button>
          <span>Page {page} of {pages}</span>
          <button style={outlineBtn} disabled={page >= pages} onClick={() => setPage(p => p + 1)}>Next</button>
        </div>
      )}
    </div>
  )
}
