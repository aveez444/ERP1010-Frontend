// pages/shared/production/WOList.jsx
import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import api from '../../../api/axios'
import Toast from '../../../components/Toast'
import { PRIMARY, dateIN, errorText, input, qty, Page, PageBanner, Card, FilterBar, Check, Btn, ic, Table, Row, EmptyRow, Pager } from '../erpUI'
import { PriorityTag, ProgressBar, WOStatus } from './prodUI'

const STATUSES = [['DRAFT,RELEASED,IN_PROGRESS,COMPLETED', 'Open (not closed)'], ['DRAFT', 'Draft'], ['RELEASED,IN_PROGRESS', 'Released / in progress'],
  ['COMPLETED', 'Completed (to close)'], ['CLOSED', 'Closed'], ['CANCELLED', 'Cancelled'], ['', 'All']]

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
    <Page>
      {toast && <Toast message={toast} onClose={() => setToast(null)} />}
      <PageBanner
        eyebrow="Production · Shop floor"
        title="Work Orders"
        subtitle="Each work order makes a batch of one item from its active BOM revision."
        actions={role === 'manager' && <Btn variant="white" icon={ic.plus} onClick={() => navigate(`/${role}/production/work-orders/new`)}>New work order</Btn>}
      />
      <Card>
        <FilterBar tabs={STATUSES} value={status} onChange={v => { setStatus(v); setPage(1) }}>
          <input style={{ ...input, width: 260 }} placeholder="WO no., part no., customer order…" value={search} onChange={e => { setSearch(e.target.value); setPage(1) }} />
          <Check checked={late} onChange={e => { setLate(e.target.checked); setPage(1) }}>Late only</Check>
        </FilterBar>
        <Table head={<><th>Work order</th><th>Item</th><th style={{ textAlign: 'right' }}>Qty</th><th>Progress</th>
          <th>Current step</th><th>Due</th><th>For</th><th>Status</th></>}>
          {data.results.length === 0 ? <EmptyRow cols={8} text="No work orders." />
            : data.results.map(w => (
              <Row key={w.id} onClick={() => navigate(`/${role}/production/work-orders/${w.id}`)}>
                <td style={{ fontWeight: 700, color: PRIMARY, whiteSpace: 'nowrap' }}>{w.wo_number}<PriorityTag p={w.priority} />{w.parent_number && <div style={{ fontSize: 11, color: '#94a3b8', fontWeight: 500 }}>for {w.parent_number}</div>}</td>
                <td><span style={{ fontFamily: 'monospace', fontSize: 12, color: PRIMARY, fontWeight: 600 }}>{w.part_no}</span><div style={{ fontSize: 11.5, color: '#64748b' }}>{w.item_name}</div></td>
                <td className="erp-num" style={{ textAlign: 'right' }}>{qty(w.quantity)}</td>
                <td style={{ minWidth: 130 }}><ProgressBar done={w.completed_qty} scrap={w.scrapped_qty} total={w.quantity} /><div style={{ fontSize: 11, color: '#64748b', marginTop: 4 }}>{qty(w.completed_qty)} done{Number(w.scrapped_qty) ? ` · ${qty(w.scrapped_qty)} rejected` : ''}</div></td>
                <td style={{ fontSize: 12 }}>{['RELEASED', 'IN_PROGRESS'].includes(w.status) ? (w.current_step || '—') : '—'}</td>
                <td>{dateIN(w.planned_end)}</td><td style={{ fontSize: 12 }}>{w.sales_order_ref || '—'}</td>
                <td><WOStatus status={w.status} late={w.is_late} /></td>
              </Row>
            ))}
        </Table>
        <Pager page={page} count={data.count} onChange={setPage} />
      </Card>
    </Page>
  )
}
