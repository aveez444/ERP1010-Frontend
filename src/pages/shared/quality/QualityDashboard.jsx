// pages/shared/quality/QualityDashboard.jsx
import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import api from '../../../api/axios'
import Toast from '../../../components/Toast'
import { FONT, PRIMARY, card, dateIN, errorText, outlineBtn, qty, td, th, PageHeader, Row } from '../engineering/engUI'
import { Stat } from '../jobwork/jwUI'
import { QPill } from './qcUI'
import { STAGE_LABEL, n } from './qc'

export default function QualityDashboard({ role = 'employee' }) {
  const navigate = useNavigate()
  const [d, setD] = useState(null)
  const [toast, setToast] = useState(null)
  useEffect(() => { api.get('/quality/dashboard/').then(r => setD(r.data)).catch(e => setToast(errorText(e))) }, [])
  if (!d) return <div style={{ fontFamily: FONT, padding: 20, color: '#94a3b8' }}>{toast || 'Loading…'}</div>
  const go = p => navigate(`/${role}/quality/${p}`)
  return (
    <div style={{ fontFamily: FONT }}>
      {toast && <Toast message={toast} onClose={() => setToast(null)} />}
      <PageHeader title="Quality" subtitle="Inspection lots waiting, rejections, open NCRs, gauges due for calibration and certificates issued.">
        <button style={outlineBtn} onClick={() => go('lots')}>Inspection lots</button>
        <button style={outlineBtn} onClick={() => go('certificates')}>Certificates</button>
      </PageHeader>
      <div style={{ display: 'flex', gap: 14, flexWrap: 'wrap', marginBottom: 20 }}>
        <Stat label="Lots to inspect" value={d.open_lots} sub={`${d.by_stage.INCOMING} incoming · ${d.by_stage.IN_PROCESS} in-process · ${d.by_stage.FINAL} final`} tone={d.open_lots ? 'amber' : 'green'} />
        <Stat label="Overdue lots" value={d.overdue_count} tone={d.overdue_count ? 'red' : 'green'} />
        <Stat label="Open NCRs" value={d.ncr_open} sub={`${d.ncr_awaiting_disposition} awaiting disposition`} tone={d.ncr_open ? 'amber' : 'green'} />
        <Stat label="Gauges due" value={d.instruments_due.length} tone={d.instruments_due.some(i => i.status === 'OVERDUE') ? 'red' : d.instruments_due.length ? 'amber' : 'green'} />
        <Stat label="Certificates issued (30 d)" value={d.certificates_30d} sub={d.drafts ? `${d.drafts} drafts` : undefined} />
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: '1.4fr 1fr', gap: 16 }}>
        <div style={{ ...card, overflow: 'auto' }}>
          <div style={{ padding: '12px 16px 0', fontWeight: 700, color: PRIMARY }}>Overdue inspection lots</div>
          <table style={{ width: '100%', borderCollapse: 'collapse' }}>
            <thead><tr><th style={th}>Lot</th><th style={th}>Stage</th><th style={th}>Item</th><th style={{ ...th, textAlign: 'right' }}>Qty</th><th style={th}>From</th><th style={th}>Due</th></tr></thead>
            <tbody>
              {d.overdue_lots.length === 0 ? <tr><td colSpan={6} style={{ ...td, textAlign: 'center', color: '#15803d', padding: 24 }}>Nothing overdue.</td></tr>
                : d.overdue_lots.map(l => (
                  <Row key={l.id} onClick={() => go(`lots/${l.id}`)}>
                    <td style={{ ...td, fontWeight: 700, color: PRIMARY }}>{l.lot_no}</td><td style={td}>{STAGE_LABEL[l.stage]}</td>
                    <td style={{ ...td, fontFamily: 'monospace', fontSize: 12 }}>{l.part_no}</td><td style={{ ...td, textAlign: 'right' }}>{qty(l.quantity)}</td>
                    <td style={{ ...td, fontSize: 12 }}>{l.source_ref}</td><td style={{ ...td, color: '#b91c1c' }}>{dateIN(l.due_on)}</td>
                  </Row>
                ))}
            </tbody>
          </table>
        </div>
        <div style={{ ...card, overflow: 'auto' }}>
          <div style={{ padding: '12px 16px 0', fontWeight: 700, color: PRIMARY }}>Gauges due for calibration</div>
          <table style={{ width: '100%', borderCollapse: 'collapse' }}>
            <tbody>
              {d.instruments_due.length === 0 ? <tr><td style={{ ...td, textAlign: 'center', color: '#15803d', padding: 24 }}>All gauges in calibration.</td></tr>
                : d.instruments_due.map(i => (
                  <Row key={i.id} onClick={() => go('instruments')}>
                    <td style={td}><b>{i.code}</b> <span style={{ color: '#64748b', fontSize: 12 }}>{i.name}</span></td>
                    <td style={td}>{dateIN(i.due)}</td><td style={td}><QPill value={i.status} /></td>
                  </Row>
                ))}
            </tbody>
          </table>
        </div>
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
        <div style={{ ...card, overflow: 'auto' }}>
          <div style={{ padding: '12px 16px 0', fontWeight: 700, color: PRIMARY }}>Rejection rate, last 30 days</div>
          <table style={{ width: '100%', borderCollapse: 'collapse' }}>
            <thead><tr><th style={th}>Stage</th><th style={{ ...th, textAlign: 'right' }}>Lots</th><th style={{ ...th, textAlign: 'right' }}>Accepted</th><th style={{ ...th, textAlign: 'right' }}>Rejected</th><th style={{ ...th, textAlign: 'right' }}>Rejection</th></tr></thead>
            <tbody>
              {d.rates_30d.length === 0 ? <tr><td colSpan={5} style={{ ...td, textAlign: 'center', color: '#94a3b8', padding: 24 }}>No decisions yet.</td></tr>
                : d.rates_30d.map(r => (
                  <tr key={r.stage}><td style={td}>{STAGE_LABEL[r.stage]}</td><td style={{ ...td, textAlign: 'right' }}>{r.lots}</td>
                    <td style={{ ...td, textAlign: 'right' }}>{qty(r.accepted)}</td><td style={{ ...td, textAlign: 'right' }}>{qty(r.rejected)}</td>
                    <td style={{ ...td, textAlign: 'right', fontWeight: 700, color: n(r.rejection_pct) > 2 ? '#b91c1c' : '#15803d' }}>{r.rejection_pct === null ? '—' : `${n(r.rejection_pct).toFixed(2)}%`}</td></tr>
                ))}
            </tbody>
          </table>
        </div>
        <div style={{ ...card, overflow: 'auto' }}>
          <div style={{ padding: '12px 16px 0', fontWeight: 700, color: PRIMARY }}>Supplier quality, last 30 days</div>
          <table style={{ width: '100%', borderCollapse: 'collapse' }}>
            <thead><tr><th style={th}>Vendor</th><th style={{ ...th, textAlign: 'right' }}>Lots</th><th style={{ ...th, textAlign: 'right' }}>Rejected</th><th style={{ ...th, textAlign: 'right' }}>Rejection</th></tr></thead>
            <tbody>
              {d.vendors_30d.length === 0 ? <tr><td colSpan={4} style={{ ...td, textAlign: 'center', color: '#94a3b8', padding: 24 }}>No incoming inspections yet.</td></tr>
                : d.vendors_30d.map(v => {
                  const tot = n(v.accepted) + n(v.rejected)
                  const pct = tot ? (n(v.rejected) * 100) / tot : 0
                  return (
                    <tr key={v.vendor}><td style={td}>{v.vendor}</td><td style={{ ...td, textAlign: 'right' }}>{v.lots}</td>
                      <td style={{ ...td, textAlign: 'right' }}>{qty(v.rejected)}</td>
                      <td style={{ ...td, textAlign: 'right', fontWeight: 700, color: pct > 2 ? '#b91c1c' : '#15803d' }}>{pct.toFixed(2)}%</td></tr>
                  )
                })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}
