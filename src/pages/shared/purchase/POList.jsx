// pages/shared/purchase/POList.jsx
import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import api from '../../../api/axios'
import Toast from '../../../components/Toast'
import { FONT, PRIMARY, money, dateIN, errorText, input, th, td, card, primaryBtn, PageHeader, Pager, Row, Pill, useVendors } from '../engineering/engUI'

const STATUSES = [['', 'All'], ['DRAFT', 'Draft'], ['PENDING_APPROVAL', 'Pending approval'], ['APPROVED,SENT,PARTIALLY_RECEIVED', 'Open (to receive)'],
  ['RECEIVED', 'Received'], ['CANCELLED', 'Cancelled']]

export default function POList({ role = 'employee' }) {
  const navigate = useNavigate()
  const vendors = useVendors()
  const [status, setStatus] = useState('')
  const [vendor, setVendor] = useState('')
  const [page, setPage] = useState(1)
  const [data, setData] = useState({ results: [], count: 0 })
  const [toast, setToast] = useState(null)
  useEffect(() => {
    api.get('/purchase/purchase-orders/', { params: { status: status || undefined, vendor: vendor || undefined, page } })
      .then(r => setData(r.data?.results ? r.data : { results: r.data || [], count: (r.data || []).length }))
      .catch(e => setToast(errorText(e)))
  }, [status, vendor, page])
  return (
    <div style={{ fontFamily: FONT }}>
      {toast && <Toast message={toast} onClose={() => setToast(null)} />}
      <PageHeader title="Purchase Orders" subtitle="Draft → approval → send to vendor → receive with a GRN.">
        <button style={primaryBtn} onClick={() => navigate(`/${role}/purchase/orders/new`)}>+ New PO</button>
      </PageHeader>
      <div style={{ display: 'flex', gap: 10, marginBottom: 14 }}>
        <select style={{ ...input, maxWidth: 220 }} value={status} onChange={e => { setStatus(e.target.value); setPage(1) }}>{STATUSES.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select>
        <select style={{ ...input, maxWidth: 280 }} value={vendor} onChange={e => { setVendor(e.target.value); setPage(1) }}>
          <option value="">All vendors</option>{vendors.map(v => <option key={v.id} value={v.id}>{v.name}</option>)}
        </select>
      </div>
      <div style={{ ...card, overflow: 'auto' }}>
        <table style={{ width: '100%', borderCollapse: 'collapse' }}>
          <thead><tr><th style={th}>PO No.</th><th style={th}>Date</th><th style={th}>Vendor</th><th style={th}>Delivery by</th><th style={{ ...th, textAlign: 'right' }}>Value (incl. tax)</th><th style={th}>Status</th></tr></thead>
          <tbody>
            {data.results.length === 0 ? <tr><td colSpan={6} style={{ ...td, textAlign: 'center', color: '#94a3b8', padding: 30 }}>No purchase orders.</td></tr>
              : data.results.map(p => (
                <Row key={p.id} onClick={() => navigate(`/${role}/purchase/orders/${p.id}`)}>
                  <td style={{ ...td, fontWeight: 700, color: PRIMARY }}>{p.po_number}</td><td style={td}>{dateIN(p.po_date)}</td>
                  <td style={td}>{p.vendor_name}</td><td style={td}>{dateIN(p.delivery_date)}</td>
                  <td style={{ ...td, textAlign: 'right', fontWeight: 600 }}>{money(p.total_value)}</td><td style={td}><Pill value={p.status} /></td>
                </Row>
              ))}
          </tbody>
        </table>
      </div>
      <Pager page={page} count={data.count} onChange={setPage} />
    </div>
  )
}
