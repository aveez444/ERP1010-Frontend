// pages/shared/production/WOList.jsx
import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import api from '../../../api/axios'
import Toast from '../../../components/Toast'
import { FONT, PRIMARY, card, dateIN, errorText, input, primaryBtn, qty, td, th, PageHeader, Pager, Row } from '../engineering/engUI'
import { PriorityTag, ProgressBar, WOStatus } from './prodUI'

export default function WOList({ role = 'employee' }) {
  const navigate = useNavigate()
  const [status, setStatus] = useState('DRAFT,RELEASED,IN_PROGRESS,COMPLETED')
  const [search, setSearch] = useState('')
  const [late, setLate] = useState(false)
  const [page, setPage] = useState(1)
  const [data, setData] = useState({ results: [], count: 0 })
  const [toast, setToast] = useState(null)
  useEffect(() => {
    const t = setTimeout(() => {
      api.get('/production/work-orders/', { params: { status: status || undefined, search: search || undefined, late: late ? 'true' : undefined, page } })
        .then(r => setData(r.data?.results ? r.data : { results: r.data || [], count: (r.data || []).length }))
        .catch(e => setToast(errorText(e)))
    }, 250)
    return () => clearTimeout(t)
  }, [status, search, late, page])
  return (
    <div style={{ fontFamily: FONT }}>
      {toast && <Toast message={toast} onClose={() => setToast(null)} />}
      <PageHeader title="Work Orders" subtitle="Each work order makes a batch of one item from its active BOM revision.">
        {role === 'manager' && <button style={primaryBtn} onClick={() => navigate(`/${role}/production/work-orders/new`)}>+ New work order</button>}
      </PageHeader>
      <div style={{ display: 'flex', gap: 10, marginBottom: 14, alignItems: 'center', flexWrap: 'wrap' }}>
        <select style={{ ...input, maxWidth: 220 }} value={status} onChange={e => { setStatus(e.target.value); setPage(1) }}>
          <option value="DRAFT,RELEASED,IN_PROGRESS,COMPLETED">Open (not closed)</option><option value="DRAFT">Draft</option>
          <option value="RELEASED,IN_PROGRESS">Released / in progress</option><option value="COMPLETED">Completed (to close)</option>
          <option value="CLOSED">Closed</option><option value="CANCELLED">Cancelled</option><option value="">All</option>
        </select>
        <input style={{ ...input, maxWidth: 300 }} placeholder="WO no., part no., customer order…" value={search} onChange={e => { setSearch(e.target.value); setPage(1) }} />
        <label style={{ fontSize: 13, display: 'flex', gap: 6, alignItems: 'center' }}><input type="checkbox" checked={late} onChange={e => { setLate(e.target.checked); setPage(1) }} /> Late only</label>
      </div>
      <div style={{ ...card, overflow: 'auto' }}>
        <table style={{ width: '100%', borderCollapse: 'collapse' }}>
          <thead><tr><th style={th}>Work order</th><th style={th}>Item</th><th style={{ ...th, textAlign: 'right' }}>Qty</th><th style={th}>Progress</th>
            <th style={th}>Current step</th><th style={th}>Due</th><th style={th}>For</th><th style={th}>Status</th></tr></thead>
          <tbody>
            {data.results.length === 0 ? <tr><td colSpan={8} style={{ ...td, textAlign: 'center', color: '#94a3b8', padding: 30 }}>No work orders.</td></tr>
              : data.results.map(w => (
                <Row key={w.id} onClick={() => navigate(`/${role}/production/work-orders/${w.id}`)}>
                  <td style={{ ...td, fontWeight: 700, color: PRIMARY }}>{w.wo_number}<PriorityTag p={w.priority} />{w.parent_number && <div style={{ fontSize: 11, color: '#94a3b8', fontWeight: 500 }}>for {w.parent_number}</div>}</td>
                  <td style={td}><span style={{ fontFamily: 'monospace', fontSize: 12 }}>{w.part_no}</span><div style={{ fontSize: 11.5, color: '#64748b' }}>{w.item_name}</div></td>
                  <td style={{ ...td, textAlign: 'right' }}>{qty(w.quantity)}</td>
                  <td style={td}><ProgressBar done={w.completed_qty} scrap={w.scrapped_qty} total={w.quantity} /><div style={{ fontSize: 11, color: '#64748b', marginTop: 3 }}>{qty(w.completed_qty)} done{Number(w.scrapped_qty) ? ` · ${qty(w.scrapped_qty)} rejected` : ''}</div></td>
                  <td style={{ ...td, fontSize: 12 }}>{['RELEASED', 'IN_PROGRESS'].includes(w.status) ? (w.current_step || '—') : '—'}</td>
                  <td style={td}>{dateIN(w.planned_end)}</td><td style={{ ...td, fontSize: 12 }}>{w.sales_order_ref || '—'}</td>
                  <td style={td}><WOStatus status={w.status} late={w.is_late} /></td>
                </Row>
              ))}
          </tbody>
        </table>
      </div>
      <Pager page={page} count={data.count} onChange={setPage} />
    </div>
  )
}
