// src/documents/quality/InspectionReportDocument.jsx — internal inspection report of one lot.
import React, { useEffect } from 'react'
import DocumentHeader from '../components/DocumentHeader'

const fmtDate = d => {
  if (!d) return '—'
  const x = new Date(d)
  return isNaN(x.getTime()) ? String(d) : x.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })
}
const num = v => (v === '' || v === null || v === undefined ? '' : Number(v).toLocaleString('en-IN', { maximumFractionDigits: 3 }))
const lbl = { fontSize: '7.5pt', color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.4px' }
const val = { fontSize: '9.5pt', fontWeight: 600, marginTop: '1px' }

export default function InspectionReportDocument({ data }) {
  const l = data?.lot || {}
  useFileName(`Inspection report ${l.lot_no || ''}`)
  if (!data) return null
  const results = data.results || []
  const accent = data.accent_color || '#122C41'
  const head = { fontSize: '9.5pt', fontWeight: 800, color: accent, textTransform: 'uppercase', letterSpacing: '0.6px', margin: '14px 0 2px' }
  const cells = [
    ['Item', <><strong>{l.part_no}</strong> {l.item_name}</>], ['Drawing', l.drawing_no ? `${l.drawing_no}${l.drawing_rev ? ` rev ${l.drawing_rev}` : ''}` : '—'],
    ['Lot quantity', `${num(l.quantity)} ${l.unit}`], ['Sample size', num(l.sample_size)],
    ['Batch / heat', l.batch_no ? `${l.batch_no}${l.heat_no ? ` · heat ${l.heat_no}` : ''}` : '—'], ['Source', [l.origin, l.source_ref].filter(Boolean).join(' · ')],
    ['Vendor', l.vendor || '—'], ['Customer order', l.customer_ref || '—'],
    ['Inspection plan', l.plan], ['Standard', l.standard_ref || '—'],
  ]
  return (
    <div style={{ fontFamily: 'Arial, Helvetica, sans-serif', color: '#0f172a' }}>
      <DocumentHeader title="Inspection Report" docNumber={l.lot_no} docDate={l.created_at} data={data} />
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', marginBottom: '10px' }}>
        <div>
          <div style={{ fontSize: '16pt', fontWeight: 900, color: accent, textTransform: 'uppercase' }}>Inspection Report</div>
          <div style={{ fontSize: '10pt', fontWeight: 700, color: '#334155' }}>{l.stage} inspection</div>
        </div>
        <div style={{ textAlign: 'right' }}>
          <div style={lbl}>Lot no.</div><div style={{ fontSize: '13pt', fontWeight: 900, color: accent }}>{l.lot_no}</div>
          <div style={{ ...lbl, marginTop: '3px' }}>Raised</div><div style={val}>{fmtDate(l.created_at)}</div>
        </div>
      </div>
      <table style={{ width: '100%', borderCollapse: 'collapse', border: '1px solid #cbd5e1' }}>
        <tbody>
          {[0, 2, 4, 6, 8].map(i => (
            <tr key={i}>{cells.slice(i, i + 2).map(([k, v]) => (
              <td key={k} style={{ border: '1px solid #cbd5e1', padding: '5px 9px', width: '50%' }}><div style={lbl}>{k}</div><div style={val}>{v}</div></td>
            ))}</tr>
          ))}
        </tbody>
      </table>

      <div style={head}>Results</div>
      <table className="doc-table">
        <thead><tr><th style={{ width: '28px' }}>#</th><th>Characteristic</th><th>Specified</th><th>Readings / actual</th><th>Gauge</th><th style={{ width: '58px' }}>Result</th></tr></thead>
        <tbody>
          {results.length === 0 ? <tr><td colSpan={6} style={{ textAlign: 'center', color: '#64748b' }}>No characteristics recorded.</td></tr>
            : results.map((r, i) => (
              <tr key={i}>
                <td>{r.sequence}</td>
                <td><strong>{r.name}</strong>{r.is_critical && <span style={{ fontSize: '7pt', color: '#b91c1c' }}> (critical)</span>}
                  {r.method && <div style={{ fontSize: '7.5pt', color: '#64748b' }}>{r.method}</div>}</td>
                <td style={{ fontSize: '8.5pt' }}>{r.requirement}</td>
                <td style={{ fontSize: '8.5pt' }}>{r.actual || '—'}
                  {(r.readings || []).length > 1 && <div style={{ fontSize: '7.5pt', color: '#475569' }}>{r.readings.join(' · ')}</div>}
                  {r.remarks && <div style={{ fontSize: '7.5pt', color: '#64748b' }}>{r.remarks}</div>}</td>
                <td style={{ fontSize: '8pt' }}>{r.instrument || '—'}</td>
                <td style={{ fontWeight: 800, color: r.result === 'PASS' ? '#15803d' : r.result === 'FAIL' ? '#b91c1c' : '#94a3b8' }}>{r.result === 'PASS' ? 'OK' : r.result === 'FAIL' ? 'NOT OK' : 'Pending'}</td>
              </tr>
            ))}
        </tbody>
      </table>

      {(data.instruments || []).length > 0 && (
        <>
          <div style={head}>Gauges used</div>
          <table className="doc-table">
            <thead><tr><th>Code</th><th>Instrument</th><th>Calibration due</th></tr></thead>
            <tbody>{data.instruments.map(([code, name, due]) => <tr key={code}><td>{code}</td><td>{name}</td><td>{fmtDate(due)}</td></tr>)}</tbody>
          </table>
        </>
      )}

      {(data.traceability || []).length > 0 && (
        <>
          <div style={head}>Material traceability</div>
          <table className="doc-table">
            <thead><tr><th>Material</th><th>Batch</th><th>Heat no.</th><th>MTC</th><th>Supplier</th></tr></thead>
            <tbody>{data.traceability.map((t, i) => <tr key={i}><td>{t.part_no}</td><td>{t.batch_no}</td><td>{t.heat_no || '—'}</td><td>{t.mtc_ref || '—'}</td><td>{t.supplier || '—'}</td></tr>)}</tbody>
          </table>
        </>
      )}

      <div className="avoid-page-break" style={{ marginTop: '14px', border: `1.5px solid ${accent}`, padding: '10px 12px' }}>
        <div style={{ ...head, margin: '0 0 6px' }}>Usage decision</div>
        {l.decision ? (
          <>
            <div style={{ fontSize: '10.5pt', fontWeight: 800 }}>{l.decision}: {num(l.accepted_qty)} accepted, {num(l.rejected_qty)} rejected</div>
            {l.decision_remarks && <div style={{ fontSize: '9pt', marginTop: '3px' }}>{l.decision_remarks}</div>}
            {(data.ncrs || []).map(n => <div key={n.ncr_no} style={{ fontSize: '8.5pt', marginTop: '3px' }}>{n.ncr_no}: {num(n.quantity)} pcs — {n.description} · disposition: {n.disposition}</div>)}
          </>
        ) : <div style={{ fontSize: '9.5pt', color: '#c2410c', fontWeight: 700 }}>Not decided yet.</div>}
        <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: '28px', fontSize: '8.5pt' }}>
          <div style={{ borderTop: '1px solid #94a3b8', paddingTop: '3px', minWidth: '180px' }}>Inspected by: <strong>{l.inspected_by || ''}</strong></div>
          <div style={{ borderTop: '1px solid #94a3b8', paddingTop: '3px', minWidth: '180px', textAlign: 'right' }}>Decided by: <strong>{l.decided_by || ''}</strong>{l.decided_at ? ` · ${fmtDate(l.decided_at)}` : ''}</div>
        </div>
      </div>
    </div>
  )
}

// The browser names the saved PDF after the page title.
function useFileName(name) {
  useEffect(() => {
    const old = document.title
    if (name) document.title = name
    return () => { document.title = old }
  }, [name])
}
