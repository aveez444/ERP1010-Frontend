// pages/shared/jobwork/JWOList.jsx
import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import api from '../../../api/axios'
import Toast from '../../../components/Toast'
import { PRIMARY, dateIN, errorText, input, money, qty, Page, PageBanner, Card, FilterBar, Btn, ic, Table, Row, EmptyRow, Pager, Pill } from '../erpUI'

const STATUSES = [['OPEN', 'Open'], ['CLOSED', 'Closed'], ['CANCELLED', 'Cancelled'], ['', 'All']]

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
    <Page>
      {toast && <Toast message={toast} onClose={() => setToast(null)} />}
      <PageBanner
        eyebrow="Job Work · Orders"
        title="Job-Work Orders"
        subtitle="What each job worker does for us: what goes out, what comes back, and the rate per piece."
        actions={<Btn variant="white" icon={ic.plus} onClick={() => navigate(`/${role}/jobwork/orders/new`)}>New order</Btn>}
      />
      <Card>
        <FilterBar tabs={STATUSES} value={status} onChange={v => { setStatus(v); setPage(1) }}>
          <input style={{ ...input, width: 300 }} placeholder="Search order, job worker, part no…" value={search} onChange={e => { setSearch(e.target.value); setPage(1) }} />
        </FilterBar>
        <Table head={<><th>Order</th><th>Job worker</th><th>Process</th><th>Sends → gets back</th>
          <th style={{ textAlign: 'right' }}>Planned</th><th style={{ textAlign: 'right' }}>Sent</th><th style={{ textAlign: 'right' }}>Back good</th>
          <th style={{ textAlign: 'right' }}>With JW</th><th style={{ textAlign: 'right' }}>Rate</th><th>Status</th></>}>
          {data.results.length === 0 ? <EmptyRow cols={10} text="No job-work orders." />
            : data.results.map(o => (
              <Row key={o.id} onClick={() => navigate(`/${role}/jobwork/orders/${o.id}`)}>
                <td style={{ fontWeight: 700, color: PRIMARY }}>{o.jwo_number}<div style={{ fontSize: 11, color: '#94a3b8', fontWeight: 500 }}>{dateIN(o.created_at)}</div></td>
                <td>{o.vendor_name}</td><td>{o.process_name || '—'}</td>
                <td style={{ fontSize: 12 }}><span style={{ fontFamily: 'monospace' }}>{o.input_part_no}</span>{o.output_part_no !== o.input_part_no && <> → <span style={{ fontFamily: 'monospace' }}>{o.output_part_no}</span></>}</td>
                <td className="erp-num" style={{ textAlign: 'right' }}>{qty(o.quantity)}</td><td className="erp-num" style={{ textAlign: 'right' }}>{qty(o.progress?.sent)}</td>
                <td className="erp-num" style={{ textAlign: 'right' }}>{qty(o.progress?.good)}</td>
                <td className="erp-num" style={{ textAlign: 'right', fontWeight: 600, color: Number(o.progress?.pending) ? '#c2410c' : undefined }}>{qty(o.progress?.pending)}</td>
                <td className="erp-num" style={{ textAlign: 'right' }}>{money(o.rate)}</td><td><Pill value={o.status} /></td>
              </Row>
            ))}
        </Table>
        <Pager page={page} count={data.count} onChange={setPage} />
      </Card>
    </Page>
  )
}
