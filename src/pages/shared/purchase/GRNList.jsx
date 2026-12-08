// pages/shared/purchase/GRNList.jsx
import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import api from '../../../api/axios'
import Toast from '../../../components/Toast'
import { PRIMARY, dateIN, errorText, Page, PageBanner, Card, FilterBar, Table, Row, EmptyRow, Pager, Pill } from '../erpUI'

const STATUSES = [['', 'All'], ['DRAFT', 'Draft'], ['QC_PENDING', 'Awaiting inspection'], ['STOCK_UPDATED', 'Inspected'], ['CANCELLED', 'Cancelled']]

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
    <Page>
      {toast && <Toast message={toast} onClose={() => setToast(null)} />}
      <PageBanner
        eyebrow="Purchase · Goods Inward"
        title="Goods Receipts (GRN)"
        subtitle="Received goods wait in quarantine until inspected. Start a GRN from an approved purchase order."
      />
      <Card>
        <FilterBar tabs={STATUSES} value={status} onChange={v => { setStatus(v); setPage(1) }} />
        <Table head={<><th>GRN No.</th><th>Received</th><th>Vendor</th><th>PO</th><th>Vendor DC</th><th>Status</th></>}>
          {data.results.length === 0 ? <EmptyRow cols={6} text="No GRNs." hint="Open an approved purchase order and choose Receive goods." />
            : data.results.map(g => (
              <Row key={g.id} onClick={() => navigate(`/${role}/purchase/grns/${g.id}`)}>
                <td style={{ fontWeight: 700, color: PRIMARY }}>{g.grn_number}</td><td>{dateIN(g.received_date)}</td>
                <td>{g.vendor_name}</td><td>{g.po_number || '—'}</td><td>{g.dc_number || '—'}</td>
                <td><Pill value={g.status} label={g.status === 'QC_PENDING' ? 'Awaiting inspection' : g.status === 'STOCK_UPDATED' ? 'Inspected' : undefined} /></td>
              </Row>
            ))}
        </Table>
        <Pager page={page} count={data.count} onChange={setPage} />
      </Card>
    </Page>
  )
}
