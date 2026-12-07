// pages/shared/quality/CertificateList.jsx — test certificates (EN 10204 3.1 / 2.2, hydro test, CoC).
import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import api from '../../../api/axios'
import Toast from '../../../components/Toast'
import { FONT, PRIMARY, card, dateIN, errorText, input, primaryBtn, qty, td, th, PageHeader, Pager, Row } from '../engineering/engUI'
import { QPill } from './qcUI'
import { CERT_TYPES } from './qc'

export default function CertificateList({ role = 'employee' }) {
  const navigate = useNavigate()
  const [status, setStatus] = useState('')
  const [type, setType] = useState('')
  const [search, setSearch] = useState('')
  const [page, setPage] = useState(1)
  const [data, setData] = useState({ results: [], count: 0 })
  const [toast, setToast] = useState(null)
  useEffect(() => {
    const t = setTimeout(() => {
      api.get('/quality/certificates/', { params: { status: status || undefined, type: type || undefined, search: search || undefined, page } })
        .then(r => setData(r.data?.results ? r.data : { results: r.data || [], count: (r.data || []).length }))
        .catch(e => setToast(errorText(e)))
    }, 250)
    return () => clearTimeout(t)
  }, [status, type, search, page])
  return (
    <div style={{ fontFamily: FONT }}>
      {toast && <Toast message={toast} onClose={() => setToast(null)} />}
      <PageHeader title="Test Certificates" subtitle="Built from accepted inspection lots: results, heat numbers and a QR code the customer scans to confirm it is genuine.">
        <button style={primaryBtn} onClick={() => navigate(`/${role}/quality/certificates/new`)}>+ New certificate</button>
      </PageHeader>
      <div style={{ display: 'flex', gap: 10, marginBottom: 14, flexWrap: 'wrap' }}>
        <select style={{ ...input, maxWidth: 160 }} value={status} onChange={e => { setStatus(e.target.value); setPage(1) }}>
          <option value="">All</option><option value="DRAFT">Drafts</option><option value="ISSUED">Issued</option><option value="REVOKED">Revoked</option>
        </select>
        <select style={{ ...input, maxWidth: 300 }} value={type} onChange={e => { setType(e.target.value); setPage(1) }}>
          <option value="">All types</option>{CERT_TYPES.map(([k, l]) => <option key={k} value={k}>{l}</option>)}
        </select>
        <input style={{ ...input, maxWidth: 320 }} placeholder="Certificate, customer, PO, part no., heat no.…" value={search} onChange={e => { setSearch(e.target.value); setPage(1) }} />
      </div>
      <div style={{ ...card, overflow: 'auto' }}>
        <table style={{ width: '100%', borderCollapse: 'collapse' }}>
          <thead><tr><th style={th}>Certificate</th><th style={th}>Type</th><th style={th}>Date</th><th style={th}>Customer</th><th style={th}>Customer PO</th><th style={th}>Items</th><th style={{ ...th, textAlign: 'right' }}>Qty</th><th style={th}>Status</th></tr></thead>
          <tbody>
            {data.results.length === 0 ? <tr><td colSpan={8} style={{ ...td, textAlign: 'center', color: '#94a3b8', padding: 30 }}>No certificates.</td></tr>
              : data.results.map(c => (
                <Row key={c.id} onClick={() => navigate(`/${role}/quality/certificates/${c.id}`)}>
                  <td style={{ ...td, fontWeight: 700, color: PRIMARY }}>{c.cert_no || 'Draft'}{c.replaces_no && <div style={{ fontSize: 11, color: '#64748b', fontWeight: 400 }}>replaces {c.replaces_no}</div>}</td>
                  <td style={{ ...td, fontSize: 12.5 }}>{c.type_label}</td>
                  <td style={td}>{dateIN(c.issue_date)}</td>
                  <td style={td}>{c.customer_name || '—'}</td>
                  <td style={{ ...td, fontSize: 12.5 }}>{c.customer_po_ref || '—'}</td>
                  <td style={{ ...td, fontSize: 12, fontFamily: 'monospace' }}>{[...new Set(c.lines.map(l => l.part_no))].join(', ')}</td>
                  <td style={{ ...td, textAlign: 'right' }}>{qty(c.total_qty)}</td>
                  <td style={td}><QPill value={c.status} /></td>
                </Row>
              ))}
          </tbody>
        </table>
      </div>
      <Pager page={page} count={data.count} onChange={setPage} />
    </div>
  )
}
