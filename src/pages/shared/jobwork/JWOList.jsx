// pages/shared/jobwork/JWOList.jsx
import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import api from '../../../api/axios'
import Toast from '../../../components/Toast'
import { FONT, PRIMARY, card, dateIN, errorText, input, money, primaryBtn, qty, td, th, PageHeader, Pager, Pill, Row } from '../engineering/engUI'

export default function JWOList({ role = 'employee' }) {
  const navigate = useNavigate()
  const [status, setStatus] = useState('OPEN')
  const [search, setSearch] = useState('')
  const [page, setPage] = useState(1)
  const [data, setData] = useState({ results: [], count: 0 })
  const [toast, setToast] = useState(null)
  useEffect(() => {
    const t = setTimeout(() => {
      api.get('/jobwork/orders/', { params: { status: status || undefined, search: search || undefined, page } })
        .then(r => setData(r.data?.results ? r.data : { results: r.data || [], count: (r.data || []).length }))
        .catch(e => setToast(errorText(e)))
    }, 250)
    return () => clearTimeout(t)
  }, [status, search, page])
  return (
    <div style={{ fontFamily: FONT }}>
      {toast && <Toast message={toast} onClose={() => setToast(null)} />}
      <PageHeader title="Job-Work Orders" subtitle="What each job worker does for us: what goes out, what comes back, and the rate per piece.">
        <button style={primaryBtn} onClick={() => navigate(`/${role}/jobwork/orders/new`)}>+ New order</button>
      </PageHeader>
      <div style={{ display: 'flex', gap: 10, marginBottom: 14 }}>
        <select style={{ ...input, maxWidth: 180 }} value={status} onChange={e => { setStatus(e.target.value); setPage(1) }}>
          <option value="">All</option><option value="OPEN">Open</option><option value="CLOSED">Closed</option><option value="CANCELLED">Cancelled</option>
        </select>
        <input style={{ ...input, maxWidth: 320 }} placeholder="Search order, job worker, part no…" value={search} onChange={e => { setSearch(e.target.value); setPage(1) }} />
      </div>
      <div style={{ ...card, overflow: 'auto' }}>
        <table style={{ width: '100%', borderCollapse: 'collapse' }}>
          <thead><tr><th style={th}>Order</th><th style={th}>Job worker</th><th style={th}>Process</th><th style={th}>Sends → gets back</th>
            <th style={{ ...th, textAlign: 'right' }}>Planned</th><th style={{ ...th, textAlign: 'right' }}>Sent</th><th style={{ ...th, textAlign: 'right' }}>Back good</th>
            <th style={{ ...th, textAlign: 'right' }}>With JW</th><th style={{ ...th, textAlign: 'right' }}>Rate</th><th style={th}>Status</th></tr></thead>
          <tbody>
            {data.results.length === 0 ? <tr><td colSpan={10} style={{ ...td, textAlign: 'center', color: '#94a3b8', padding: 30 }}>No job-work orders.</td></tr>
              : data.results.map(o => (
                <Row key={o.id} onClick={() => navigate(`/${role}/jobwork/orders/${o.id}`)}>
                  <td style={{ ...td, fontWeight: 700, color: PRIMARY }}>{o.jwo_number}<div style={{ fontSize: 11, color: '#94a3b8', fontWeight: 500 }}>{dateIN(o.created_at)}</div></td>
                  <td style={td}>{o.vendor_name}</td><td style={td}>{o.process_name || '—'}</td>
                  <td style={{ ...td, fontSize: 12 }}><span style={{ fontFamily: 'monospace' }}>{o.input_part_no}</span>{o.output_part_no !== o.input_part_no && <> → <span style={{ fontFamily: 'monospace' }}>{o.output_part_no}</span></>}</td>
                  <td style={{ ...td, textAlign: 'right' }}>{qty(o.quantity)}</td><td style={{ ...td, textAlign: 'right' }}>{qty(o.progress?.sent)}</td>
                  <td style={{ ...td, textAlign: 'right' }}>{qty(o.progress?.good)}</td>
                  <td style={{ ...td, textAlign: 'right', fontWeight: 600, color: Number(o.progress?.pending) ? '#c2410c' : undefined }}>{qty(o.progress?.pending)}</td>
                  <td style={{ ...td, textAlign: 'right' }}>{money(o.rate)}</td><td style={td}><Pill value={o.status} /></td>
                </Row>
              ))}
          </tbody>
        </table>
      </div>
      <Pager page={page} count={data.count} onChange={setPage} />
    </div>
  )
}
