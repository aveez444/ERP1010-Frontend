// pages/shared/jobwork/ChallanList.jsx — all job-work delivery challans with their ageing.
import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import api from '../../../api/axios'
import Toast from '../../../components/Toast'
import { FONT, PRIMARY, card, dateIN, errorText, input, money, qty, td, th, PageHeader, Pager, Pill, Row } from '../engineering/engUI'
import { LevelPill, useJobWorkers } from './jwUI'

export default function ChallanList({ role = 'employee' }) {
  const navigate = useNavigate()
  const vendors = useJobWorkers()
  const [status, setStatus] = useState('OPEN,PARTIAL')
  const [vendor, setVendor] = useState('')
  const [search, setSearch] = useState('')
  const [page, setPage] = useState(1)
  const [data, setData] = useState({ results: [], count: 0 })
  const [toast, setToast] = useState(null)
  useEffect(() => {
    const t = setTimeout(() => {
      api.get('/jobwork/challans/', { params: { status: status || undefined, vendor: vendor || undefined, search: search || undefined, page } })
        .then(r => setData(r.data?.results ? r.data : { results: r.data || [], count: (r.data || []).length }))
        .catch(e => setToast(errorText(e)))
    }, 250)
    return () => clearTimeout(t)
  }, [status, vendor, search, page])
  return (
    <div style={{ fontFamily: FONT }}>
      {toast && <Toast message={toast} onClose={() => setToast(null)} />}
      <PageHeader title="Job-Work Challans" subtitle="Delivery challans for goods sent to job workers. Send goods from a job-work order." />
      <div style={{ display: 'flex', gap: 10, marginBottom: 14, flexWrap: 'wrap' }}>
        <select style={{ ...input, maxWidth: 220 }} value={status} onChange={e => { setStatus(e.target.value); setPage(1) }}>
          <option value="OPEN,PARTIAL">With job worker</option><option value="CLOSED">Fully accounted</option><option value="CANCELLED">Cancelled</option><option value="">All</option>
        </select>
        <select style={{ ...input, maxWidth: 260 }} value={vendor} onChange={e => { setVendor(e.target.value); setPage(1) }}>
          <option value="">All job workers</option>{vendors.filter(v => v.vendor_type === 'SUBCONTRACTOR').map(v => <option key={v.id} value={v.id}>{v.name}</option>)}
        </select>
        <input style={{ ...input, maxWidth: 300 }} placeholder="Challan, order, part no., heat no…" value={search} onChange={e => { setSearch(e.target.value); setPage(1) }} />
      </div>
      <div style={{ ...card, overflow: 'auto' }}>
        <table style={{ width: '100%', borderCollapse: 'collapse' }}>
          <thead><tr><th style={th}>Challan</th><th style={th}>Date</th><th style={th}>Job worker</th><th style={th}>Order / process</th><th style={th}>Goods</th>
            <th style={{ ...th, textAlign: 'right' }}>Sent</th><th style={{ ...th, textAlign: 'right' }}>Pending</th><th style={{ ...th, textAlign: 'right' }}>Value</th><th style={th}>Status</th></tr></thead>
          <tbody>
            {data.results.length === 0 ? <tr><td colSpan={9} style={{ ...td, textAlign: 'center', color: '#94a3b8', padding: 30 }}>No challans.</td></tr>
              : data.results.map(c => (
                <Row key={c.id} onClick={() => navigate(`/${role}/jobwork/challans/${c.id}`)}>
                  <td style={{ ...td, fontWeight: 700, color: PRIMARY }}>{c.challan_number}</td><td style={td}>{dateIN(c.challan_date)}</td><td style={td}>{c.vendor_name}</td>
                  <td style={td}>{c.jwo_number}<div style={{ fontSize: 11, color: '#94a3b8' }}>{c.process_name}</div></td>
                  <td style={{ ...td, fontSize: 12 }}>{c.lines.map(l => `${l.part_no}${l.batch_no ? ' [' + l.batch_no + ']' : ''}`).join(', ')}{c.goods_kind === 'CAPITAL' && <div style={{ color: '#7c3aed' }}>Capital goods</div>}</td>
                  <td style={{ ...td, textAlign: 'right' }}>{qty(c.total_qty)}</td><td style={{ ...td, textAlign: 'right', fontWeight: 600 }}>{qty(c.pending_qty)}</td>
                  <td style={{ ...td, textAlign: 'right' }}>{money(c.total_value)}</td>
                  <td style={td}>{c.status === 'CANCELLED' ? <Pill value="CANCELLED" /> : <LevelPill level={c.level} days={c.status === 'CLOSED' ? undefined : c.days_out} />}</td>
                </Row>
              ))}
          </tbody>
        </table>
      </div>
      <Pager page={page} count={data.count} onChange={setPage} />
    </div>
  )
}
