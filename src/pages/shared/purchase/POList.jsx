// pages/shared/purchase/POList.jsx
import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import api from '../../../api/axios'
import Toast from '../../../components/Toast'
import { PRIMARY, money, dateIN, errorText, input, useVendors, Page, PageBanner, Card, FilterBar, Btn, ic, Table, Row, EmptyRow, Pager, Pill } from '../erpUI'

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
    <Page>
      {toast && <Toast message={toast} onClose={() => setToast(null)} />}
      <PageBanner
        eyebrow="Purchase · Procurement"
        title="Purchase Orders"
        subtitle="Draft → approval → send to vendor → receive with a GRN."
        actions={<Btn variant="white" icon={ic.plus} onClick={() => navigate(`/${role}/purchase/orders/new`)}>New PO</Btn>}
      />
      <Card>
        <FilterBar tabs={STATUSES} value={status} onChange={v => { setStatus(v); setPage(1) }}>
          <select style={{ ...input, width: 260 }} value={vendor} onChange={e => { setVendor(e.target.value); setPage(1) }}>
            <option value="">All vendors</option>{vendors.map(v => <option key={v.id} value={v.id}>{v.name}</option>)}
          </select>
        </FilterBar>
        <Table head={<><th>PO No.</th><th>Date</th><th>Vendor</th><th>Delivery by</th><th style={{ textAlign: 'right' }}>Value (incl. tax)</th><th>Status</th></>}>
          {data.results.length === 0 ? <EmptyRow cols={6} text="No purchase orders." hint="Create a PO with the New PO button above." />
            : data.results.map(p => (
              <Row key={p.id} onClick={() => navigate(`/${role}/purchase/orders/${p.id}`)}>
                <td style={{ fontWeight: 700, color: PRIMARY }}>{p.po_number}</td><td>{dateIN(p.po_date)}</td>
                <td>{p.vendor_name}</td><td>{dateIN(p.delivery_date)}</td>
                <td className="erp-num" style={{ textAlign: 'right', fontWeight: 600 }}>{money(p.total_value)}</td><td><Pill value={p.status} /></td>
              </Row>
            ))}
        </Table>
        <Pager page={page} count={data.count} onChange={setPage} />
      </Card>
    </Page>
  )
}
