// pages/shared/jobwork/ChallanList.jsx — all job-work delivery challans with their ageing.
import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import api from '../../../api/axios'
import Toast from '../../../components/Toast'
import { PRIMARY, dateIN, errorText, input, money, qty, Page, PageBanner, Card, FilterBar, Table, Row, EmptyRow, Pager, Pill } from '../erpUI'
import { LevelPill, useJobWorkers } from './jwUI'

const STATUSES = [['OPEN,PARTIAL', 'With job worker'], ['CLOSED', 'Fully accounted'], ['CANCELLED', 'Cancelled'], ['', 'All']]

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
    <Page>
      {toast && <Toast message={toast} onClose={() => setToast(null)} />}
      <PageBanner eyebrow="Job Work · Challans" title="Job-Work Challans" subtitle="Delivery challans for goods sent to job workers. Send goods from a job-work order." />
      <Card>
        <FilterBar tabs={STATUSES} value={status} onChange={v => { setStatus(v); setPage(1) }}>
          <select style={{ ...input, width: 220 }} value={vendor} onChange={e => { setVendor(e.target.value); setPage(1) }}>
            <option value="">All job workers</option>{vendors.filter(v => v.vendor_type === 'SUBCONTRACTOR').map(v => <option key={v.id} value={v.id}>{v.name}</option>)}
          </select>
          <input style={{ ...input, width: 260 }} placeholder="Challan, order, part no., heat no…" value={search} onChange={e => { setSearch(e.target.value); setPage(1) }} />
        </FilterBar>
        <Table head={<><th>Challan</th><th>Date</th><th>Job worker</th><th>Order / process</th><th>Goods</th>
          <th style={{ textAlign: 'right' }}>Sent</th><th style={{ textAlign: 'right' }}>Pending</th><th style={{ textAlign: 'right' }}>Value</th><th>Status</th></>}>
          {data.results.length === 0 ? <EmptyRow cols={9} text="No challans." hint="Challans are created when you send goods from a job-work order." />
            : data.results.map(c => (
              <Row key={c.id} onClick={() => navigate(`/${role}/jobwork/challans/${c.id}`)}>
                <td style={{ fontWeight: 700, color: PRIMARY }}>{c.challan_number}</td><td>{dateIN(c.challan_date)}</td><td>{c.vendor_name}</td>
                <td>{c.jwo_number}<div style={{ fontSize: 11, color: '#94a3b8' }}>{c.process_name}</div></td>
                <td style={{ fontSize: 12 }}>{c.lines.map(l => `${l.part_no}${l.batch_no ? ' [' + l.batch_no + ']' : ''}`).join(', ')}{c.goods_kind === 'CAPITAL' && <div style={{ color: '#7c3aed', fontWeight: 600 }}>Capital goods</div>}</td>
                <td className="erp-num" style={{ textAlign: 'right' }}>{qty(c.total_qty)}</td><td className="erp-num" style={{ textAlign: 'right', fontWeight: 600 }}>{qty(c.pending_qty)}</td>
                <td className="erp-num" style={{ textAlign: 'right' }}>{money(c.total_value)}</td>
                <td>{c.status === 'CANCELLED' ? <Pill value="CANCELLED" /> : <LevelPill level={c.level} days={c.status === 'CLOSED' ? undefined : c.days_out} />}</td>
              </Row>
            ))}
        </Table>
        <Pager page={page} count={data.count} onChange={setPage} />
      </Card>
    </Page>
  )
}
