// src/documents/quality/CertificateDocument.jsx — EN 10204 3.1 / 2.2, hydro test and conformity certificates.
// Printed by the browser (Print / Save PDF); the QR code opens the public verification page.
import React, { useEffect } from 'react'
import DocumentHeader from '../components/DocumentHeader'

const fmtDate = d => {
  if (!d) return '—'
  const x = new Date(d)
  return isNaN(x.getTime()) ? String(d) : x.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })
}
const num = v => (v === '' || v === null || v === undefined ? '' : Number(v).toLocaleString('en-IN', { maximumFractionDigits: 3 }))

const metaLabel = { fontSize: '7.5pt', color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.4px' }
const metaValue = { fontSize: '9.5pt', fontWeight: 600, color: '#0f172a', marginTop: '1px' }
const subHead = accent => ({ fontSize: '9.5pt', fontWeight: 800, color: accent, textTransform: 'uppercase', letterSpacing: '0.6px', margin: '16px 0 2px' })

function Watermark({ text, color }) {
  return (
    <div aria-hidden style={{
      position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', pointerEvents: 'none', zIndex: 0,
    }}>
      <div style={{ transform: 'rotate(-30deg)', fontSize: '90pt', fontWeight: 900, color, opacity: 0.12, letterSpacing: '8px' }}>{text}</div>
    </div>
  )
}

function ResultBadge({ value }) {
  if (!value) return <span style={{ color: '#94a3b8' }}>—</span>
  const ok = value === 'PASS'
  return <span style={{ fontWeight: 800, color: ok ? '#15803d' : '#b91c1c' }}>{ok ? 'OK' : 'NOT OK'}</span>
}

export default function CertificateDocument({ data }) {
  const c = data?.certificate || {}
  useFileName(c.cert_no || 'Draft certificate')
  if (!data) return null
  const lines = data.lines || []
  const results = data.results || []
  const pressure = data.pressure_tests || []
  const trace = data.traceability || []
  const accent = data.accent_color || '#122C41'
  const multi = lines.length > 1
  const watermark = c.status === 'DRAFT' ? ['DRAFT', '#64748b'] : c.status === 'REVOKED' ? ['REVOKED', '#b91c1c'] : null
  const standards = c.standard_ref

  return (
    <div style={{ position: 'relative', fontFamily: 'Arial, Helvetica, sans-serif', color: '#0f172a' }}>
      {watermark && <Watermark text={watermark[0]} color={watermark[1]} />}
      <div style={{ position: 'relative', zIndex: 1 }}>
        <DocumentHeader title={c.title} docNumber={c.cert_no} docDate={c.issue_date} data={data} />

        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '16px', marginBottom: '10px' }}>
          <div>
            <div style={{ fontSize: '17pt', fontWeight: 900, color: accent, textTransform: 'uppercase', letterSpacing: '1px' }}>{c.title}</div>
            {c.subtitle && <div style={{ fontSize: '10pt', fontWeight: 700, color: '#334155', marginTop: '2px' }}>{c.subtitle}</div>}
          </div>
          <div style={{ textAlign: 'right' }}>
            <div style={metaLabel}>Certificate no.</div>
            <div style={{ fontSize: '13pt', fontWeight: 900, color: accent }}>{c.cert_no || 'DRAFT'}</div>
            <div style={{ ...metaLabel, marginTop: '4px' }}>Date</div>
            <div style={metaValue}>{fmtDate(c.issue_date)}</div>
          </div>
        </div>

        {c.status === 'REVOKED' && (
          <div style={{ border: '1.5px solid #b91c1c', color: '#b91c1c', padding: '6px 10px', fontSize: '9pt', fontWeight: 700, marginBottom: '10px' }}>
            This certificate has been revoked{c.revoked_reason ? `: ${c.revoked_reason}` : ''}. It is not valid.
          </div>
        )}

        <table style={{ width: '100%', borderCollapse: 'collapse', border: '1px solid #cbd5e1', marginBottom: '6px' }}>
          <tbody>
            <tr>
              <MetaCell label="Customer" value={c.customer_name} wide />
              <MetaCell label="Customer order" value={c.customer_po_ref} />
              <MetaCell label="Our order ref." value={c.sales_order_ref} />
            </tr>
            <tr>
              <MetaCell label="Standards / specification" value={standards} wide />
              <MetaCell label="Inspected by" value={(c.inspectors || []).join(', ')} />
              <MetaCell label={c.replaces ? 'Supersedes' : 'Manufacturer'} value={c.replaces || data.company_name} />
            </tr>
          </tbody>
        </table>

        <div style={subHead(accent)}>Items supplied</div>
        <table className="doc-table">
          <thead>
            <tr><th style={{ width: '28px' }}>#</th><th>Part no. / description</th><th>Drawing</th><th>Batch</th><th>Heat no.</th><th style={{ textAlign: 'right' }}>Qty</th><th>Tag / serial nos.</th></tr>
          </thead>
          <tbody>
            {lines.map((l, i) => (
              <tr key={i}>
                <td>{i + 1}</td>
                <td><strong>{l.part_no}</strong><div style={{ fontSize: '8.5pt', color: '#334155' }}>{l.description}</div></td>
                <td style={{ fontSize: '8.5pt' }}>{l.drawing_no || '—'}{l.drawing_rev ? ` rev ${l.drawing_rev}` : ''}</td>
                <td style={{ fontSize: '8.5pt' }}>{l.batch_no || '—'}<div style={{ color: '#64748b' }}>{l.lot_no}</div></td>
                <td style={{ fontSize: '8.5pt', fontWeight: 700 }}>{(l.heat_nos || []).join(', ') || '—'}</td>
                <td style={{ textAlign: 'right', whiteSpace: 'nowrap' }}>{num(l.quantity)} {l.unit}</td>
                <td style={{ fontSize: '8.5pt' }}>{l.serial_nos || '—'}</td>
              </tr>
            ))}
          </tbody>
        </table>

        {results.length > 0 && (
          <>
            <div style={subHead(accent)}>Inspection results</div>
            <table className="doc-table">
              <thead>
                <tr>{multi && <th>Item</th>}<th>Characteristic</th><th>Specified</th><th>Actual</th><th>Method / gauge</th><th style={{ width: '58px' }}>Result</th></tr>
              </thead>
              <tbody>
                {results.map((r, i) => (
                  <tr key={i}>
                    {multi && <td style={{ fontSize: '8pt' }}>{r.part_no}</td>}
                    <td><strong>{r.name}</strong>{r.remarks && <div style={{ fontSize: '7.5pt', color: '#64748b' }}>{r.remarks}</div>}</td>
                    <td style={{ fontSize: '8.5pt' }}>{r.requirement}</td>
                    <td style={{ fontSize: '8.5pt' }}>{r.actual || '—'}</td>
                    <td style={{ fontSize: '8pt' }}>{[r.method, r.instrument].filter(Boolean).join(' · ') || '—'}</td>
                    <td><ResultBadge value={r.result} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </>
        )}

        {pressure.length > 0 && (
          <>
            <div style={subHead(accent)}>Pressure tests</div>
            <table className="doc-table">
              <thead>
                <tr>{multi && <th>Item</th>}<th>Test</th><th>Specified</th><th>Actual</th><th>Gauge</th><th style={{ width: '58px' }}>Result</th></tr>
              </thead>
              <tbody>
                {pressure.map((r, i) => (
                  <tr key={i}>
                    {multi && <td style={{ fontSize: '8pt' }}>{r.part_no}</td>}
                    <td><strong>{r.name}</strong>{r.method && <div style={{ fontSize: '7.5pt', color: '#64748b' }}>{r.method}</div>}</td>
                    <td style={{ fontSize: '8.5pt' }}>{r.requirement}</td>
                    <td style={{ fontSize: '8.5pt' }}>{r.actual || '—'}{r.remarks && <div style={{ fontSize: '7.5pt', color: '#64748b' }}>{r.remarks}</div>}</td>
                    <td style={{ fontSize: '8pt' }}>{r.instrument || '—'}</td>
                    <td><ResultBadge value={r.result} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </>
        )}

        {trace.length > 0 && c.cert_type !== 'COC' && (
          <>
            <div style={subHead(accent)}>Material traceability</div>
            <table className="doc-table">
              <thead><tr><th>Material</th><th>Batch</th><th>Heat no.</th><th>Mill test certificate</th><th>Supplier</th></tr></thead>
              <tbody>
                {trace.map((t, i) => (
                  <tr key={i}>
                    <td style={{ fontSize: '8.5pt' }}><strong>{t.part_no}</strong>{t.item_name && <div style={{ color: '#64748b' }}>{t.item_name}</div>}</td>
                    <td style={{ fontSize: '8.5pt' }}>{t.batch_no}</td>
                    <td style={{ fontSize: '8.5pt', fontWeight: 700 }}>{t.heat_no || '—'}</td>
                    <td style={{ fontSize: '8.5pt' }}>{t.mtc_ref || '—'}</td>
                    <td style={{ fontSize: '8.5pt' }}>{t.supplier || '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </>
        )}

        {c.remarks && <div style={{ fontSize: '9pt', margin: '10px 0' }}><strong>Remarks:</strong> {c.remarks}</div>}

        <div className="avoid-page-break" style={{ marginTop: '16px', borderTop: `2px solid ${accent}`, paddingTop: '12px' }}>
          <div style={{ fontSize: '9.5pt', lineHeight: 1.5, marginBottom: '14px' }}>
            {c.statement || 'We hereby certify that the material described above has been manufactured, inspected and tested in accordance with the order requirements and the standards stated, and conforms to them.'}
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', gap: '20px' }}>
            <div style={{ display: 'flex', gap: '12px', alignItems: 'center' }}>
              {data.qr_uri ? (
                <>
                  <img src={data.qr_uri} alt="Verification QR code" style={{ width: '92px', height: '92px', border: '1px solid #e2e8f0' }} />
                  <div style={{ fontSize: '7.5pt', color: '#475569', maxWidth: '230px', lineHeight: 1.45 }}>
                    <div style={{ fontWeight: 700, color: '#0f172a', fontSize: '8.5pt' }}>Verify this certificate</div>
                    Scan the code, or open<br /><span style={{ wordBreak: 'break-all' }}>{data.verify_url}</span>
                    <div style={{ marginTop: '3px' }}>Verification code: <strong style={{ letterSpacing: '1px' }}>{data.verification_code}</strong></div>
                  </div>
                </>
              ) : (
                <div style={{ fontSize: '8pt', color: '#64748b', maxWidth: '260px' }}>The verification QR code appears once the certificate is issued.</div>
              )}
            </div>
            <div style={{ textAlign: 'center', minWidth: '210px' }}>
              <div style={{ fontSize: '9pt', fontWeight: 700 }}>For {(data.company_name || '').toUpperCase()}</div>
              <div style={{ height: '44px' }} />
              <div style={{ borderTop: '1.5px solid #94a3b8', paddingTop: '4px', fontSize: '9.5pt', fontWeight: 800 }}>{c.signatory_name || 'Authorised signatory'}</div>
              <div style={{ fontSize: '8.5pt', color: '#475569' }}>{c.signatory_designation || 'Quality Assurance'}</div>
              {c.issued_at && <div style={{ fontSize: '7.5pt', color: '#64748b', marginTop: '2px' }}>Issued {fmtDate(c.issued_at)}</div>}
            </div>
          </div>
          <div style={{ textAlign: 'center', marginTop: '14px', fontSize: '7.5pt', color: '#94a3b8' }}>
            {c.cert_type === 'EN10204_31' ? 'Inspection certificate 3.1 per EN 10204, validated by the manufacturer’s authorised inspection representative, independent of the manufacturing department. '
              : c.cert_type === 'EN10204_22' ? 'Test report 2.2 per EN 10204, based on non-specific inspection. ' : ''}
            Electronically generated; valid only if the verification above shows it as issued.
          </div>
        </div>
      </div>
    </div>
  )
}

function MetaCell({ label, value, wide }) {
  return (
    <td style={{ border: '1px solid #cbd5e1', padding: '6px 9px', verticalAlign: 'top', width: wide ? '40%' : '30%' }}>
      <div style={metaLabel}>{label}</div>
      <div style={metaValue}>{value || '—'}</div>
    </td>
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
