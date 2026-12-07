// pages/VerifyCertificate.jsx — public page the certificate QR code opens. No login.
import { useEffect, useState } from 'react'
import { useParams } from 'react-router-dom'
import { publicApi } from '../api/axios'

const fmtDate = d => (d ? new Date(d).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }) : '—')
const num = v => Number(v || 0).toLocaleString('en-IN', { maximumFractionDigits: 3 })

export default function VerifyCertificate() {
  const { token } = useParams()
  const [d, setD] = useState(null)
  const [err, setErr] = useState(null)
  useEffect(() => {
    publicApi.get(`/quality/verify/${token}/`).then(r => setD(r.data))
      .catch(e => setErr(e.response?.status === 404 ? 'No certificate matches this code.' : 'Could not check the certificate right now. Please try again.'))
  }, [token])

  const state = err ? 'unknown' : !d ? 'loading' : d.valid ? 'valid' : d.status === 'REVOKED' ? 'revoked' : 'unknown'
  const banner = {
    valid: ['#dcfce7', '#15803d', '✓ Genuine certificate', 'This certificate was issued and is currently valid.'],
    revoked: ['#fee2e2', '#b91c1c', '✕ Certificate revoked', `It is no longer valid${d?.revoked_reason ? `: ${d.revoked_reason}` : '.'}`],
    unknown: ['#fef9c3', '#a16207', 'Certificate not confirmed', err || 'This certificate has not been issued.'],
    loading: ['#f1f5f9', '#475569', 'Checking…', ''],
  }[state]

  return (
    <div style={{ minHeight: '100vh', background: '#f1f5f9', display: 'flex', justifyContent: 'center', padding: '40px 16px', fontFamily: 'Inter, Arial, sans-serif' }}>
      <div style={{ width: '100%', maxWidth: 620 }}>
        <div style={{ background: banner[0], color: banner[1], borderRadius: 12, padding: '18px 22px', marginBottom: 16 }}>
          <div style={{ fontSize: 20, fontWeight: 800 }}>{banner[2]}</div>
          {banner[3] && <div style={{ fontSize: 14, marginTop: 4 }}>{banner[3]}</div>}
        </div>
        {d && (
          <div style={{ background: '#fff', borderRadius: 12, boxShadow: '0 1px 8px rgba(0,0,0,.06)', padding: 22 }}>
            <div style={{ fontSize: 13, color: '#64748b' }}>{d.company_name}</div>
            <div style={{ fontSize: 19, fontWeight: 800, color: '#122C41', marginTop: 2 }}>{d.title}</div>
            {d.subtitle && <div style={{ fontSize: 13, color: '#334155' }}>{d.subtitle}</div>}
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12, margin: '18px 0' }}>
              <Info k="Certificate no." v={d.cert_no} />
              <Info k="Date" v={fmtDate(d.issue_date)} />
              <Info k="Customer" v={d.customer_name} />
              <Info k="Customer order" v={d.customer_po_ref} />
              <Info k="Signed by" v={[d.signatory_name, d.signatory_designation].filter(Boolean).join(', ')} />
            </div>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
              <thead><tr>{['Part no.', 'Description', 'Batch', 'Qty'].map(h => <th key={h} style={{ textAlign: h === 'Qty' ? 'right' : 'left', padding: '8px 6px', borderBottom: '2px solid #e2e8f0', color: '#475569', fontSize: 12 }}>{h}</th>)}</tr></thead>
              <tbody>{d.lines.map((l, i) => (
                <tr key={i}><td style={cell}><b>{l.part_no}</b></td><td style={cell}>{l.description}</td><td style={cell}>{l.batch_no || '—'}</td><td style={{ ...cell, textAlign: 'right' }}>{num(l.quantity)}</td></tr>))}</tbody>
            </table>
            <div style={{ fontSize: 12, color: '#64748b', marginTop: 16 }}>Compare these details with the printed certificate. If anything differs, the printed copy is not genuine.</div>
          </div>
        )}
      </div>
    </div>
  )
}

const cell = { padding: '8px 6px', borderBottom: '1px solid #f1f5f9' }

function Info({ k, v }) {
  return <div><div style={{ fontSize: 11.5, color: '#64748b', fontWeight: 600 }}>{k}</div><div style={{ fontSize: 14, fontWeight: 600, marginTop: 2 }}>{v || '—'}</div></div>
}
