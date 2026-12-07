// pages/shared/quality/CertificateEditor.jsx — draft a certificate from accepted lots; issue, revoke, reissue, print.
import { useEffect, useState } from 'react'
import { useNavigate, useParams, useSearchParams } from 'react-router-dom'
import api from '../../../api/axios'
import Toast from '../../../components/Toast'
import { FONT, PRIMARY, card, dangerBtn, dateIN, errorText, input, outlineBtn, primaryBtn, qty, td, th, Field, Modal, PageHeader } from '../engineering/engUI'
import { QPill } from './qcUI'
import { CERT_TYPES, n } from './qc'

const TYPE_HINT = {
  EN10204_31: 'Results of specific inspection on the supplied pieces, validated by the inspection department. Prints measurements, pressure tests and heat numbers.',
  EN10204_22: 'Manufacturer’s test report based on non-specific inspection. Prints the results recorded on the lots.',
  HYDRO: 'Pressure / leak test certificate: prints only the pressure tests. Every lot needs a passed pressure test.',
  COC: 'Certificate of conformity: statement only, no results table.',
}

export default function CertificateEditor({ role = 'employee' }) {
  const { id } = useParams()
  const [qs] = useSearchParams()
  const navigate = useNavigate()
  const isNew = !id
  const isMgr = role === 'manager'
  const [c, setC] = useState(isNew ? { cert_type: 'EN10204_31', status: 'DRAFT', customer_name: '', customer_po_ref: '', sales_order_ref: '', standard_ref: '', issue_date: new Date().toISOString().slice(0, 10), remarks: '', signatory_name: '', signatory_designation: '', lines: [] } : null)
  const [picking, setPicking] = useState(false)
  const [revoking, setRevoking] = useState(false)
  const [toast, setToast] = useState(null)
  const [busy, setBusy] = useState(false)
  const preLot = qs.get('lot')
  useEffect(() => {
    if (!isNew) { api.get(`/quality/certificates/${id}/`).then(r => setC(r.data)).catch(e => setToast(errorText(e))); return }
    if (!preLot) return
    api.get('/quality/certificates/available-lots/').then(r => {
      const l = (r.data || []).find(x => x.lot === preLot)
      if (l) setC(x => ({ ...x, customer_name: x.customer_name, sales_order_ref: l.customer_ref || '', lines: [toLine(l)] }))
    }).catch(() => {})
  }, [id, isNew, preLot])
  if (!c) return <div style={{ fontFamily: FONT, padding: 20, color: '#94a3b8' }}>{toast || 'Loading…'}</div>
  const draft = c.status === 'DRAFT'
  const set = (k, v) => setC({ ...c, [k]: v })
  const setLine = (i, k, v) => set('lines', c.lines.map((l, j) => j === i ? { ...l, [k]: v } : l))
  const run = (p, after) => { setBusy(true); p.then(after).catch(e => setToast(errorText(e))).finally(() => setBusy(false)) }

  const save = () => {
    const body = {
      cert_type: c.cert_type, customer_name: c.customer_name, customer_po_ref: c.customer_po_ref, sales_order_ref: c.sales_order_ref,
      standard_ref: c.standard_ref, issue_date: c.issue_date, remarks: c.remarks, signatory_name: c.signatory_name, signatory_designation: c.signatory_designation,
      lines: c.lines.map(l => ({ lot: l.lot, quantity: l.quantity, description: l.description, serial_nos: l.serial_nos })),
    }
    return isNew ? api.post('/quality/certificates/', body) : api.patch(`/quality/certificates/${id}/`, body)
  }
  const onSave = () => run(save(), r => { setToast('Draft saved'); if (isNew) navigate(`/${role}/quality/certificates/${r.data.id}`, { replace: true }); else setC(r.data) })
  const issue = () => run(save().then(() => api.post(`/quality/certificates/${id}/issue/`)), r => { setC(r.data); setToast(`Issued as ${r.data.cert_no}`) })
  const reissue = () => run(api.post(`/quality/certificates/${id}/reissue/`), r => navigate(`/${role}/quality/certificates/${r.data.id}`))
  const remove = () => run(api.delete(`/quality/certificates/${id}/`), () => navigate(`/${role}/quality/certificates`))
  const addLots = rows => { set('lines', [...c.lines, ...rows.map(toLine)]); setPicking(false) }

  return (
    <div style={{ fontFamily: FONT }}>
      {toast && <Toast message={toast} onClose={() => setToast(null)} />}
      <PageHeader title={isNew ? 'New certificate' : `${c.cert_no || 'Draft certificate'}`} subtitle={c.type_label || CERT_TYPES.find(t => t[0] === c.cert_type)?.[1]}>
        <button style={outlineBtn} onClick={() => navigate(`/${role}/quality/certificates`)}>Back</button>
        {!isNew && <button style={outlineBtn} onClick={() => navigate(`/${role}/print-preview/qc-certificate/${id}`)}>{draft ? 'Preview' : 'Print / Download'}</button>}
        {draft && !isNew && <button style={dangerBtn} disabled={busy} onClick={remove}>Delete draft</button>}
        {draft && <button style={isMgr && !isNew ? outlineBtn : primaryBtn} disabled={busy} onClick={onSave}>Save draft</button>}
        {draft && !isNew && isMgr && <button style={primaryBtn} disabled={busy} onClick={issue}>Issue</button>}
        {c.status === 'ISSUED' && isMgr && <button style={dangerBtn} onClick={() => setRevoking(true)}>Revoke</button>}
        {c.status === 'REVOKED' && isMgr && !c.replaced_by && <button style={primaryBtn} disabled={busy} onClick={reissue}>Reissue as new draft</button>}
      </PageHeader>

      {!isNew && (
        <div style={{ ...card, padding: 14, display: 'flex', gap: 20, alignItems: 'center', flexWrap: 'wrap', fontSize: 13 }}>
          <QPill value={c.status} />
          {c.status === 'ISSUED' && <span>Issued {dateIN(c.issued_at)} by {c.issued_by_name || '—'} · signed {c.signatory_name || '—'}</span>}
          {c.status === 'REVOKED' && <span style={{ color: '#b91c1c' }}>Revoked {dateIN(c.revoked_at)}: {c.revoked_reason}. The QR code now shows it as revoked.</span>}
          {c.replaces_no && <span>Replaces <a style={{ color: '#2563eb', cursor: 'pointer' }} onClick={() => navigate(`/${role}/quality/certificates/${c.replaces}`)}>{c.replaces_no}</a></span>}
          {c.replaced_by && <span>Replaced by <a style={{ color: '#2563eb', cursor: 'pointer' }} onClick={() => navigate(`/${role}/quality/certificates/${c.replaced_by.id}`)}>{c.replaced_by.cert_no || 'draft'}</a></span>}
          {draft && <span style={{ color: '#64748b' }}>{isMgr ? 'Issue gives it a number, signs it and activates the QR verification.' : 'A manager issues the certificate.'}</span>}
        </div>
      )}

      <div style={{ ...card, padding: 16 }}>
        <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr 1fr', gap: 12 }}>
          <Field label="Certificate type" hint={TYPE_HINT[c.cert_type]}>
            <select style={input} disabled={!draft} value={c.cert_type} onChange={e => set('cert_type', e.target.value)}>{CERT_TYPES.map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select></Field>
          <Field label="Date"><input style={input} type="date" disabled={!draft} value={c.issue_date || ''} onChange={e => set('issue_date', e.target.value)} /></Field>
          <Field label="Our order ref."><input style={input} disabled={!draft} value={c.sales_order_ref} onChange={e => set('sales_order_ref', e.target.value)} /></Field>
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr 2fr', gap: 12 }}>
          <Field label="Customer"><input style={input} disabled={!draft} value={c.customer_name} onChange={e => set('customer_name', e.target.value)} /></Field>
          <Field label="Customer PO no. / date"><input style={input} disabled={!draft} value={c.customer_po_ref} onChange={e => set('customer_po_ref', e.target.value)} /></Field>
          <Field label="Standards / specification" hint="Blank = from the inspection plans."><input style={input} disabled={!draft} value={c.standard_ref} onChange={e => set('standard_ref', e.target.value)} placeholder="API 598, ASME B16.34…" /></Field>
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 2fr', gap: 12 }}>
          <Field label="Signatory" hint="Blank = from quality settings."><input style={input} disabled={!draft} value={c.signatory_name} onChange={e => set('signatory_name', e.target.value)} /></Field>
          <Field label="Designation"><input style={input} disabled={!draft} value={c.signatory_designation} onChange={e => set('signatory_designation', e.target.value)} /></Field>
          <Field label="Remarks"><input style={input} disabled={!draft} value={c.remarks} onChange={e => set('remarks', e.target.value)} /></Field>
        </div>
      </div>

      <div style={{ ...card, overflow: 'auto' }}>
        <div style={{ padding: '12px 16px 0', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <span style={{ fontWeight: 700, color: PRIMARY }}>Items certified</span>
          {draft && <button style={{ ...outlineBtn, padding: '5px 12px' }} onClick={() => setPicking(true)}>+ Add inspected lots</button>}
        </div>
        <table style={{ width: '100%', borderCollapse: 'collapse' }}>
          <thead><tr><th style={th}>Lot</th><th style={th}>Item</th><th style={th}>Description on certificate</th><th style={th}>Batch / heat</th><th style={{ ...th, width: 110 }}>Qty</th><th style={th}>Tag / serial nos.</th>{draft && <th style={th}></th>}</tr></thead>
          <tbody>
            {c.lines.length === 0 ? <tr><td colSpan={7} style={{ ...td, textAlign: 'center', color: '#94a3b8', padding: 24 }}>Add the inspection lots this certificate covers. Only accepted pieces not already on another certificate can be added.</td></tr>
              : c.lines.map((l, i) => (
                <tr key={`${l.lot}-${i}`}>
                  <td style={{ ...td, fontWeight: 600 }}>{l.lot_no}</td>
                  <td style={{ ...td, fontFamily: 'monospace', fontSize: 12 }}>{l.part_no}</td>
                  <td style={td}>{draft ? <input style={{ ...input, padding: '5px 8px' }} value={l.description || ''} onChange={e => setLine(i, 'description', e.target.value)} /> : l.description}</td>
                  <td style={{ ...td, fontSize: 12 }}>{l.batch_no || '—'}{l.heat_no && <div style={{ color: '#64748b' }}>heat {l.heat_no}</div>}</td>
                  <td style={td}>{draft ? <input style={{ ...input, padding: '5px 8px' }} type="number" value={l.quantity} onChange={e => setLine(i, 'quantity', e.target.value)} />
                    : qty(l.quantity)}{draft && l.available !== undefined && <div style={{ fontSize: 10.5, color: '#94a3b8' }}>max {qty(l.available)}</div>}</td>
                  <td style={td}>{draft ? <input style={{ ...input, padding: '5px 8px' }} value={l.serial_nos || ''} onChange={e => setLine(i, 'serial_nos', e.target.value)} placeholder="optional" /> : (l.serial_nos || '—')}</td>
                  {draft && <td style={td}><button style={{ ...dangerBtn, padding: '3px 10px' }} onClick={() => set('lines', c.lines.filter((_, j) => j !== i))}>Remove</button></td>}
                </tr>
              ))}
          </tbody>
        </table>
      </div>
      {picking && <PickLots exclude={c.lines.map(l => l.lot)} certType={c.cert_type} onClose={() => setPicking(false)} onDone={addLots} />}
      {revoking && <Revoke id={id} onClose={() => setRevoking(false)} onDone={d => { setC(d); setRevoking(false) }} setToast={setToast} />}
    </div>
  )
}

function toLine(l) {
  return { lot: l.lot, lot_no: l.lot_no, part_no: l.part_no, description: l.item_name, batch_no: l.batch_no, heat_no: l.heat_no, quantity: l.available, available: l.available, serial_nos: '' }
}

function PickLots({ exclude, certType, onClose, onDone }) {
  const [search, setSearch] = useState('')
  const [rows, setRows] = useState(null)
  const [sel, setSel] = useState({})
  useEffect(() => {
    const t = setTimeout(() => {
      api.get('/quality/certificates/available-lots/', { params: { customer_ref: search || undefined } }).then(r => setRows(r.data || [])).catch(() => setRows([]))
    }, 250)
    return () => clearTimeout(t)
  }, [search])
  const list = (rows || []).filter(r => !exclude.includes(r.lot))
  const chosen = list.filter(r => sel[r.lot])
  return (
    <Modal title="Add inspected lots" onClose={onClose} width={860}>
      <input style={{ ...input, marginBottom: 10 }} placeholder="Filter by customer order…" value={search} onChange={e => setSearch(e.target.value)} />
      <div style={{ maxHeight: 420, overflow: 'auto' }}>
        <table style={{ width: '100%', borderCollapse: 'collapse' }}>
          <thead><tr><th style={th}></th><th style={th}>Lot</th><th style={th}>Item</th><th style={th}>Batch / heat</th><th style={th}>WO / order</th><th style={{ ...th, textAlign: 'right' }}>Available</th><th style={th}>Pressure test</th></tr></thead>
          <tbody>
            {rows === null ? <tr><td colSpan={7} style={{ ...td, color: '#94a3b8', padding: 20 }}>Loading…</td></tr>
              : list.length === 0 ? <tr><td colSpan={7} style={{ ...td, textAlign: 'center', color: '#94a3b8', padding: 20 }}>No accepted final / in-process lots waiting for a certificate.</td></tr>
                : list.map(r => (
                  <tr key={r.lot} style={{ cursor: 'pointer', background: sel[r.lot] ? '#eff6ff' : undefined }} onClick={() => setSel({ ...sel, [r.lot]: !sel[r.lot] })}>
                    <td style={td}><input type="checkbox" readOnly checked={!!sel[r.lot]} /></td>
                    <td style={{ ...td, fontWeight: 600 }}>{r.lot_no}<div style={{ fontSize: 11, color: '#94a3b8' }}>{dateIN(r.decided_at)}</div></td>
                    <td style={td}><span style={{ fontFamily: 'monospace', fontSize: 12 }}>{r.part_no}</span><div style={{ fontSize: 11.5, color: '#64748b' }}>{r.item_name}</div></td>
                    <td style={{ ...td, fontSize: 12 }}>{r.batch_no || '—'}{r.heat_no && <div style={{ color: '#64748b' }}>heat {r.heat_no}</div>}</td>
                    <td style={{ ...td, fontSize: 12 }}>{r.work_order || '—'}{r.customer_ref && <div style={{ color: '#64748b' }}>{r.customer_ref}</div>}</td>
                    <td style={{ ...td, textAlign: 'right' }}>{qty(r.available)}</td>
                    <td style={td}>{r.has_pressure_test ? <QPill value="PASS" /> : <span style={{ fontSize: 12, color: certType === 'HYDRO' ? '#b91c1c' : '#94a3b8' }}>none</span>}</td>
                  </tr>
                ))}
          </tbody>
        </table>
      </div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 12 }}>
        <span style={{ fontSize: 13, color: '#64748b' }}>{chosen.length} selected · {qty(chosen.reduce((s, r) => s + n(r.available), 0))} pcs</span>
        <button style={primaryBtn} disabled={!chosen.length} onClick={() => onDone(chosen)}>Add</button>
      </div>
    </Modal>
  )
}

function Revoke({ id, onClose, onDone, setToast }) {
  const [reason, setReason] = useState('')
  const go = () => api.post(`/quality/certificates/${id}/revoke/`, { reason }).then(r => onDone(r.data)).catch(e => setToast(errorText(e)))
  return (
    <Modal title="Revoke certificate" onClose={onClose}>
      <div style={{ fontSize: 13, color: '#64748b', marginBottom: 12 }}>The certificate stays on record and its QR code will show it as revoked. Its pieces become free to certify again; use Reissue to make a corrected copy.</div>
      <Field label="Reason"><input style={input} value={reason} onChange={e => setReason(e.target.value)} placeholder="Wrong heat no., customer PO changed…" /></Field>
      <div style={{ display: 'flex', justifyContent: 'flex-end' }}><button style={dangerBtn} disabled={!reason.trim()} onClick={go}>Revoke</button></div>
    </Modal>
  )
}
