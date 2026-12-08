// pages/shared/engineering/BOMList.jsx — all BOM revisions, filterable by status.
import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import api from '../../../api/axios'
import Toast from '../../../components/Toast'
import { useAuth } from '../../../auth/AuthContext'
import { PRIMARY, money, errorText, input, Page, PageBanner, Card, FilterBar, Btn, ic, Table, Row, EmptyRow, LoadingRow, Pager, Pill } from '../erpUI'

const STATUSES = [['ACTIVE,DRAFT', 'Active and draft'], ['ACTIVE', 'Active only'], ['DRAFT', 'Draft only'], ['OBSOLETE', 'Obsolete'], ['', 'All revisions']]

export default function BOMList({ role = 'employee' }) {
  const navigate = useNavigate()
  const { user } = useAuth()
  const canEdit = user?.role === 'manager'
  const base = `/${role}/engineering/boms`

  const [rows, setRows] = useState([])
  const [count, setCount] = useState(0)
  const [page, setPage] = useState(1)
  const [search, setSearch] = useState('')
  const [status, setStatus] = useState('ACTIVE,DRAFT')
  const [loading, setLoading] = useState(true)
  const [toast, setToast] = useState(null)

  useEffect(() => {
    const timer = setTimeout(() => {
      setLoading(true)
      api.get('/engineering/boms/', { params: { search, status: status || undefined, page } })
        .then(res => { setRows(res.data?.results || []); setCount(res.data?.count || 0) })
        .catch(err => setToast(errorText(err)))
        .finally(() => setLoading(false))
    }, 250)
    return () => clearTimeout(timer)
  }, [search, status, page])

  return (
    <Page>
      {toast && <Toast message={toast} onClose={() => setToast(null)} />}
      <PageBanner
        eyebrow="Engineering · BOMs"
        title="Bills of Materials"
        subtitle="What goes into each manufactured item, and the steps to make it."
        actions={canEdit && <Btn variant="white" icon={ic.plus} onClick={() => navigate(`${base}/new`)}>New BOM</Btn>}
      />
      <Card>
        <FilterBar tabs={STATUSES} value={status} onChange={v => { setStatus(v); setPage(1) }}>
          <input style={{ ...input, width: 300 }} placeholder="Search part no. or item name…" value={search}
            onChange={e => { setSearch(e.target.value); setPage(1) }} />
        </FilterBar>
        <Table head={<>
          <th>Part No</th><th>Item</th><th>Rev</th><th>Status</th>
          <th style={{ textAlign: 'right' }}>Lines</th><th style={{ textAlign: 'right' }}>Steps</th>
          <th style={{ textAlign: 'right' }}>Standard cost</th>
        </>}>
          {loading ? <LoadingRow cols={7} />
            : rows.length === 0 ? <EmptyRow cols={7} text="No BOMs found." hint={canEdit ? 'Create one with New BOM above.' : undefined} />
            : rows.map(b => (
              <Row key={b.id} onClick={() => navigate(`${base}/${b.id}`)}>
                <td style={{ fontFamily: 'monospace', fontWeight: 700, color: PRIMARY }}>{b.part_no}</td>
                <td>{b.item_name}</td>
                <td><span style={{ background: '#f1f5f9', color: '#334155', padding: '2px 9px', borderRadius: 6, fontSize: 12, fontWeight: 700 }}>Rev {b.revision}</span></td>
                <td><Pill value={b.status} /></td>
                <td className="erp-num" style={{ textAlign: 'right' }}>{b.line_count}</td>
                <td className="erp-num" style={{ textAlign: 'right' }}>{b.operation_count}</td>
                <td className="erp-num" style={{ textAlign: 'right', fontWeight: 600 }}>{b.status === 'ACTIVE' ? money(b.standard_cost) : '—'}</td>
              </Row>
            ))}
        </Table>
        <Pager page={page} count={count} onChange={setPage} />
      </Card>
    </Page>
  )
}
