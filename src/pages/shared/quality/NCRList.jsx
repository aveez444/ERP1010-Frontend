// pages/shared/quality/NCRList.jsx — non-conformance reports.
import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import api from '../../../api/axios'
import Toast from '../../../components/Toast'
import { FONT, PRIMARY, card, dateIN, errorText, input, qty, td, th, PageHeader, Pager, Row } from '../engineering/engUI'
import { QPill } from './qcUI'
import { DISPOSITIONS, NCR_CATEGORIES, STAGE_LABEL } from './qc'

const CAT = Object.fromEntries(NCR_CATEGORIES)
const DISP = Object.fromEntries(DISPOSITIONS)

export default function NCRList({ role = 'employee' }) {
  const navigate = useNavigate()
  const [status, setStatus] = useState('OPEN,DISPOSITIONED')
  const [search, setSearch] = useState('')
  const [page, setPage] = useState(1)
  const [data, setData] = useState({ results: [], count: 0 })
  const [toast, setToast] = useState(null)
  useEffect(() => {
    const t = setTimeout(() => {
      api.get('/quality/ncrs/', { params: { status: status || undefined, search: search || undefined, page } })
        .then(r => setData(r.data?.results ? r.data : { results: r.data || [], count: (r.data || []).length }))
        .catch(e => setToast(errorText(e)))
    }, 250)
    return () => clearTimeout(t)
  }, [status, search, page])
  return (
    <div style={{ fontFamily: FONT }}>
      {toast && <Toast message={toast} onClose={() => setToast(null)} />}
      <PageHeader title="Non-conformance (NCR)" subtitle="Opened automatically for every rejected quantity. Decide what happens to the pieces, then record the root cause and corrective action to close." />
      <div style={{ display: 'flex', gap: 10, marginBottom: 14, flexWrap: 'wrap' }}>
        <select style={{ ...input, maxWidth: 220 }} value={status} onChange={e => { setStatus(e.target.value); setPage(1) }}>
          <option value="OPEN,DISPOSITIONED">Not closed</option><option value="OPEN">Awaiting disposition</option><option value="DISPOSITIONED">Awaiting CAPA</option><option value="CLOSED">Closed</option><option value="">All</option>
        </select>
        <input style={{ ...input, maxWidth: 300 }} placeholder="NCR no., part no., vendor, description…" value={search} onChange={e => { setSearch(e.target.value); setPage(1) }} />
      </div>
      <div style={{ ...card, overflow: 'auto' }}>
        <table style={{ width: '100%', borderCollapse: 'collapse' }}>
          <thead><tr><th style={th}>NCR</th><th style={th}>Date</th><th style={th}>Stage</th><th style={th}>Item</th><th style={{ ...th, textAlign: 'right' }}>Qty</th><th style={th}>Category</th><th style={th}>Source</th><th style={th}>Disposition</th><th style={th}>Status</th></tr></thead>
          <tbody>
            {data.results.length === 0 ? <tr><td colSpan={9} style={{ ...td, textAlign: 'center', color: '#94a3b8', padding: 30 }}>No NCRs.</td></tr>
              : data.results.map(x => (
                <Row key={x.id} onClick={() => navigate(`/${role}/quality/ncrs/${x.id}`)}>
                  <td style={{ ...td, fontWeight: 700, color: PRIMARY }}>{x.ncr_no}</td>
                  <td style={td}>{dateIN(x.created_at)}</td>
                  <td style={td}>{STAGE_LABEL[x.stage]}</td>
                  <td style={td}><span style={{ fontFamily: 'monospace', fontSize: 12 }}>{x.part_no}</span><div style={{ fontSize: 11.5, color: '#64748b' }}>{x.item_name}</div></td>
                  <td style={{ ...td, textAlign: 'right' }}>{qty(x.quantity)}</td>
                  <td style={td}>{CAT[x.category]}</td>
                  <td style={{ ...td, fontSize: 12 }}>{x.lot_no}{(x.vendor_name || x.wo_number) && <div style={{ color: '#64748b' }}>{x.vendor_name || x.wo_number}</div>}</td>
                  <td style={td}>{DISP[x.disposition] || '—'}</td>
                  <td style={td}><QPill value={x.status} /></td>
                </Row>
              ))}
          </tbody>
        </table>
      </div>
      <Pager page={page} count={data.count} onChange={setPage} />
    </div>
  )
}
