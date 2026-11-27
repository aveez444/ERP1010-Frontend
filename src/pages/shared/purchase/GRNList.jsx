// pages/shared/purchase/GRNList.jsx
import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import api from '../../../api/axios'
import Toast from '../../../components/Toast'
import { FONT, PRIMARY, dateIN, errorText, input, th, td, card, PageHeader, Pager, Row, Pill } from '../engineering/engUI'

export default function GRNList({ role = 'employee' }) {
  const navigate = useNavigate()
  const [status, setStatus] = useState('')
  const [page, setPage] = useState(1)
  const [data, setData] = useState({ results: [], count: 0 })
  const [toast, setToast] = useState(null)
  useEffect(() => {
    api.get('/purchase/grns/', { params: { status: status || undefined, page } })
      .then(r => setData(r.data?.results ? r.data : { results: r.data || [], count: (r.data || []).length }))
      .catch(e => setToast(errorText(e)))
  }, [status, page])
  return (
    <div style={{ fontFamily: FONT }}>
      {toast && <Toast message={toast} onClose={() => setToast(null)} />}
      <PageHeader title="Goods Receipts (GRN)" subtitle="Received goods wait in quarantine until inspected. Start a GRN from an approved purchase order." />
      <div style={{ display: 'flex', gap: 10, marginBottom: 14 }}>
        <select style={{ ...input, maxWidth: 240 }} value={status} onChange={e => { setStatus(e.target.value); setPage(1) }}>
          <option value="">All</option><option value="DRAFT">Draft</option><option value="QC_PENDING">Awaiting inspection</option>
          <option value="STOCK_UPDATED">Inspected</option><option value="CANCELLED">Cancelled</option>
        </select>
      </div>
      <div style={{ ...card, overflow: 'auto' }}>
        <table style={{ width: '100%', borderCollapse: 'collapse' }}>
          <thead><tr><th style={th}>GRN No.</th><th style={th}>Received</th><th style={th}>Vendor</th><th style={th}>PO</th><th style={th}>Vendor DC</th><th style={th}>Status</th></tr></thead>
          <tbody>
            {data.results.length === 0 ? <tr><td colSpan={6} style={{ ...td, textAlign: 'center', color: '#94a3b8', padding: 30 }}>No GRNs.</td></tr>
              : data.results.map(g => (
                <Row key={g.id} onClick={() => navigate(`/${role}/purchase/grns/${g.id}`)}>
                  <td style={{ ...td, fontWeight: 700, color: PRIMARY }}>{g.grn_number}</td><td style={td}>{dateIN(g.received_date)}</td>
                  <td style={td}>{g.vendor_name}</td><td style={td}>{g.po_number || '—'}</td><td style={td}>{g.dc_number || '—'}</td>
                  <td style={td}><Pill value={g.status} label={g.status === 'QC_PENDING' ? 'AWAITING INSPECTION' : g.status === 'STOCK_UPDATED' ? 'INSPECTED' : undefined} /></td>
                </Row>
              ))}
          </tbody>
        </table>
      </div>
      <Pager page={page} count={data.count} onChange={setPage} />
    </div>
  )
}
