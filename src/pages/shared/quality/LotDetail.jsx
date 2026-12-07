// pages/shared/quality/LotDetail.jsx — record results against the plan, then the usage decision.
import { useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import api from '../../../api/axios'
import Toast from '../../../components/Toast'
import { FONT, PRIMARY, card, dateIN, errorText, input, outlineBtn, primaryBtn, qty, td, th, Field, Modal, PageHeader } from '../engineering/engUI'
import { QPill } from './qcUI'
import { KINDS, KIND_LABEL, NCR_CATEGORIES, STAGE_LABEL, n, useInstruments } from './qc'

const small = { ...input, padding: '5px 8px', fontSize: 12.5 }

export default function LotDetail({ role = 'employee' }) {
  const { id } = useParams()
  const navigate = useNavigate()
  const instruments = useInstruments()
  const [lot, setLot] = useState(null)
  const [toast, setToast] = useState(null)
  const [deciding, setDeciding] = useState(false)
  const [adding, setAdding] = useState(false)
  useEffect(() => { api.get(`/quality/lots/${id}/`).then(r => setLot(r.data)).catch(e => setToast(errorText(e))) }, [id])
  if (!lot) return <div style={{ fontFamily: FONT, padding: 20, color: '#94a3b8' }}>{toast || 'Loading…'}</div>
  const editable = ['OPEN', 'IN_PROGRESS'].includes(lot.status)
  const s = lot.suggestion
  const cancel = () => api.post(`/quality/lots/${id}/cancel/`).then(r => setLot(r.data)).catch(e => setToast(errorText(e)))

  return (
    <div style={{ fontFamily: FONT }}>
      {toast && <Toast message={toast} onClose={() => setToast(null)} />}
      <PageHeader title={`Inspection lot ${lot.lot_no}`} subtitle={`${STAGE_LABEL[lot.stage]} inspection · ${lot.origin_label}${lot.plan_label ? ` · ${lot.plan_label}` : ' · no inspection plan for this item'}`}>
        <button style={outlineBtn} onClick={() => navigate(`/${role}/print-preview/qc-report/${lot.id}`)}>Inspection report</button>
        {editable && lot.origin === 'MANUAL' && <button style={outlineBtn} onClick={cancel}>Cancel lot</button>}
        {editable && <button style={primaryBtn} onClick={() => setDeciding(true)}>Usage decision</button>}
      </PageHeader>

      <div style={{ ...card, padding: 16, display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 14 }}>
        <Info label="Item" value={<><span style={{ fontFamily: 'monospace' }}>{lot.part_no}</span><div style={{ fontSize: 12, color: '#64748b' }}>{lot.item_name}</div></>} />
        <Info label="Quantity / sample" value={`${qty(lot.quantity)} ${lot.unit} · sample ${qty(lot.sample_size)}`} />
        <Info label="Batch / heat" value={lot.batch_no ? `${lot.batch_no}${lot.heat_no ? ` · heat ${lot.heat_no}` : ''}` : '—'} />
        <Info label="Status" value={<><QPill value={lot.status} /> <QPill value={lot.decision} /></>} />
        <Info label="From" value={<>{lot.source_ref || '—'}{lot.vendor_name && <div style={{ fontSize: 12, color: '#64748b' }}>{lot.vendor_name}</div>}
          {lot.work_order_id && <a style={{ fontSize: 12, color: '#2563eb', cursor: 'pointer' }} onClick={() => navigate(`/${role}/production/work-orders/${lot.work_order_id}`)}>open work order</a>}</>} />
        <Info label="Stock" value={lot.warehouse_code ? `Waiting in ${lot.warehouse_code}${lot.destination_code ? ` → ${lot.destination_code}` : ''}` : 'No stock movement'} />
        <Info label="Customer order" value={lot.customer_ref || '—'} />
        <Info label="Standard" value={lot.standard_ref || '—'} />
      </div>

      {lot.status === 'DECIDED' && (
        <div style={{ ...card, padding: 16, background: lot.decision === 'ACCEPTED' ? '#f0fdf4' : '#fff7ed' }}>
          <b>{lot.decision === 'ACCEPTED' ? 'Accepted' : lot.decision === 'REJECTED' ? 'Rejected' : 'Partly accepted'}</b>: {qty(lot.accepted_qty)} accepted, {qty(lot.rejected_qty)} rejected
          · by {lot.decided_by_name || '—'} on {dateIN(lot.decided_at)}
          {lot.decision_remarks && <div style={{ fontSize: 13, marginTop: 4 }}>{lot.decision_remarks}</div>}
          {lot.ncrs.length > 0 && <div style={{ fontSize: 13, marginTop: 6 }}>NCR: {lot.ncrs.map(x => (
            <a key={x.id} style={{ color: '#2563eb', cursor: 'pointer', marginRight: 10 }} onClick={() => navigate(`/${role}/quality/ncrs/${x.id}`)}>{x.ncr_no} ({x.status.toLowerCase()})</a>))}</div>}
          {n(lot.accepted_qty) > 0 && ['FINAL', 'IN_PROCESS'].includes(lot.stage) && (
            <div style={{ fontSize: 13, marginTop: 6 }}>On certificates: {qty(lot.certified_qty)} of {qty(lot.accepted_qty)}
              {n(lot.certified_qty) < n(lot.accepted_qty) && <a style={{ color: '#2563eb', cursor: 'pointer', marginLeft: 10 }} onClick={() => navigate(`/${role}/quality/certificates/new?lot=${lot.id}`)}>make certificate</a>}</div>)}
        </div>
      )}

      <div style={{ ...card, overflow: 'auto' }}>
        <div style={{ padding: '12px 16px 0', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <span style={{ fontWeight: 700, color: PRIMARY }}>Checks</span>
          {editable && <button style={{ ...outlineBtn, padding: '5px 12px' }} onClick={() => setAdding(true)}>+ Extra check</button>}
        </div>
        {editable && s.pending.length === 0 && lot.results.length > 0 && (
          <div style={{ margin: '8px 16px 0', fontSize: 13, color: s.suggest === 'REJECTED' ? '#b91c1c' : '#15803d' }}>
            All checks recorded. {s.critical_failed.length ? `Critical failures: ${s.critical_failed.join(', ')}.` : 'Everything passed.'}
          </div>
        )}
        <table style={{ width: '100%', borderCollapse: 'collapse' }}>
          <thead><tr><th style={th}>#</th><th style={th}>Check</th><th style={th}>Requirement</th><th style={{ ...th, minWidth: 320 }}>Found</th><th style={th}>Instrument</th><th style={th}>Result</th>{editable && <th style={th}></th>}</tr></thead>
          <tbody>
            {lot.results.length === 0 ? <tr><td colSpan={7} style={{ ...td, textAlign: 'center', color: '#94a3b8', padding: 24 }}>
              No inspection plan for this item and stage: add checks here, or decide on quantity alone. Plans are set up under Quality → Inspection plans.</td></tr>
              : lot.results.map(r => <ResultRow key={r.id} r={r} lotId={lot.id} editable={editable} instruments={instruments} onSaved={setLot} setToast={setToast} />)}
          </tbody>
        </table>
      </div>

      {lot.traceability.length > 0 && (
        <div style={{ ...card, overflow: 'auto' }}>
          <div style={{ padding: '12px 16px 0', fontWeight: 700, color: PRIMARY }}>Material traceability</div>
          <table style={{ width: '100%', borderCollapse: 'collapse' }}>
            <thead><tr><th style={th}>Material</th><th style={th}>Batch</th><th style={th}>Heat no.</th><th style={th}>MTC</th><th style={th}>Supplier</th></tr></thead>
            <tbody>{lot.traceability.map((t, i) => (
              <tr key={i}><td style={{ ...td, fontFamily: 'monospace', fontSize: 12 }}>{t.part_no}</td><td style={td}>{t.batch_no}</td><td style={td}>{t.heat_no || '—'}</td>
                <td style={td}>{t.mtc_ref || '—'}</td><td style={td}>{t.supplier || '—'}</td></tr>))}</tbody>
          </table>
        </div>
      )}
      {deciding && <Decide lot={lot} onClose={() => setDeciding(false)} onDone={l => { setLot(l); setDeciding(false) }} setToast={setToast} />}
      {adding && <AddCheck lotId={lot.id} onClose={() => setAdding(false)} onDone={l => { setLot(l); setAdding(false) }} setToast={setToast} />}
    </div>
  )
}

function Info({ label, value }) {
  return <div><div style={{ fontSize: 11.5, color: '#64748b', fontWeight: 600 }}>{label}</div><div style={{ fontSize: 13.5, marginTop: 2 }}>{value}</div></div>
}

function ResultRow({ r, lotId, editable, instruments, onSaved, setToast }) {
  const [f, setF] = useState(() => ({
    readings: (r.readings || []).join(', '), pieces_checked: r.pieces_checked ?? '', defects: r.defects ?? '',
    actual_pressure: r.actual_pressure ?? r.test_pressure ?? '', actual_hold_seconds: r.actual_hold_seconds ?? r.hold_seconds ?? '',
    leak_found: r.leak_found === null ? '' : String(r.leak_found), text_value: r.text_value || '', result: r.result || '',
    instrument: r.instrument || '', remarks: r.remarks || '',
  }))
  const [busy, setBusy] = useState(false)
  const set = (k, v) => setF(x => ({ ...x, [k]: v }))
  const save = () => {
    setBusy(true)
    const body = { instrument: f.instrument || null, remarks: f.remarks }
    if (r.kind === 'MEASURE') body.readings = f.readings
    if (r.kind === 'ATTRIBUTE') Object.assign(body, { pieces_checked: f.pieces_checked, defects: f.defects })
    if (r.kind === 'PRESSURE') Object.assign(body, { actual_pressure: f.actual_pressure, actual_hold_seconds: f.actual_hold_seconds, leak_found: f.leak_found === '' ? null : f.leak_found === 'true' })
    if (r.kind === 'TEXT') Object.assign(body, { text_value: f.text_value, result: f.result })
    api.post(`/quality/lots/${lotId}/results/${r.id}/`, body).then(res => onSaved(res.data)).catch(e => setToast(errorText(e))).finally(() => setBusy(false))
  }
  return (
    <tr>
      <td style={td}>{r.sequence}</td>
      <td style={td}><b>{r.name}</b>{r.is_critical && <span style={{ color: '#b91c1c', fontSize: 11, marginLeft: 4 }}>critical</span>}<div style={{ fontSize: 11.5, color: '#64748b' }}>{KIND_LABEL[r.kind]}{r.method ? ` · ${r.method}` : ''}</div></td>
      <td style={{ ...td, fontSize: 12.5 }}>{r.requirement}</td>
      <td style={td}>
        {!editable ? <span style={{ fontSize: 12.5 }}>{r.actual || '—'}{r.remarks && <div style={{ color: '#64748b' }}>{r.remarks}</div>}</span> : (
          <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
            {r.kind === 'MEASURE' && <input style={{ ...small, flex: 1, minWidth: 200 }} placeholder="Readings, comma separated: 15.01, 14.98…" value={f.readings} onChange={e => set('readings', e.target.value)} />}
            {r.kind === 'ATTRIBUTE' && <>
              <input style={{ ...small, width: 110 }} type="number" placeholder="Checked" value={f.pieces_checked} onChange={e => set('pieces_checked', e.target.value)} />
              <input style={{ ...small, width: 110 }} type="number" placeholder="Defective" value={f.defects} onChange={e => set('defects', e.target.value)} /></>}
            {r.kind === 'PRESSURE' && <>
              <input style={{ ...small, width: 90 }} type="number" placeholder="bar" value={f.actual_pressure} onChange={e => set('actual_pressure', e.target.value)} title="Pressure reached (bar)" />
              <input style={{ ...small, width: 90 }} type="number" placeholder="sec" value={f.actual_hold_seconds} onChange={e => set('actual_hold_seconds', e.target.value)} title="Held for (seconds)" />
              <select style={{ ...small, width: 130 }} value={f.leak_found} onChange={e => set('leak_found', e.target.value)}>
                <option value="">Leakage?</option><option value="false">No leakage</option><option value="true">Leakage found</option></select></>}
            {r.kind === 'TEXT' && <>
              <input style={{ ...small, flex: 1 }} placeholder="Observation" value={f.text_value} onChange={e => set('text_value', e.target.value)} />
              <select style={{ ...small, width: 90 }} value={f.result} onChange={e => set('result', e.target.value)}><option value="">—</option><option value="PASS">Pass</option><option value="FAIL">Fail</option></select></>}
            <input style={{ ...small, width: '100%' }} placeholder="Remarks" value={f.remarks} onChange={e => set('remarks', e.target.value)} />
          </div>
        )}
      </td>
      <td style={td}>
        {editable ? (
          <select style={{ ...small, width: 130 }} value={f.instrument} onChange={e => set('instrument', e.target.value)}>
            <option value="">—</option>{instruments.map(i => <option key={i.id} value={i.id} disabled={i.calibration_status === 'OVERDUE'}>{i.code}{i.calibration_status === 'OVERDUE' ? ' (overdue)' : ''}</option>)}
          </select>) : <span style={{ fontSize: 12 }}>{r.instrument_code || '—'}</span>}
      </td>
      <td style={td}><QPill value={r.result} />{r.recorded_by_name && <div style={{ fontSize: 10.5, color: '#94a3b8' }}>{r.recorded_by_name}</div>}</td>
      {editable && <td style={td}><button style={{ ...outlineBtn, padding: '5px 12px' }} disabled={busy} onClick={save}>Save</button></td>}
    </tr>
  )
}

function Decide({ lot, onClose, onDone, setToast }) {
  const s = lot.suggestion
  const [f, setF] = useState({ accepted_qty: s.suggest === 'REJECTED' ? 0 : lot.quantity, rejected_qty: s.suggest === 'REJECTED' ? lot.quantity : 0, remarks: '', category: 'DIMENSIONAL' })
  const [busy, setBusy] = useState(false)
  const setAcc = v => setF({ ...f, accepted_qty: v, rejected_qty: Math.max(n(lot.quantity) - n(v), 0) })
  const go = () => {
    setBusy(true)
    api.post(`/quality/lots/${lot.id}/decide/`, f).then(r => onDone(r.data)).catch(e => setToast(errorText(e))).finally(() => setBusy(false))
  }
  return (
    <Modal title={`Usage decision — ${lot.lot_no}`} onClose={onClose}>
      {s.pending.length > 0 && <div style={{ fontSize: 13, color: '#c2410c', marginBottom: 10 }}>Not recorded yet: {s.pending.join(', ')}. You can only reject until these are done.</div>}
      {s.critical_failed.length > 0 && <div style={{ fontSize: 13, color: '#b91c1c', marginBottom: 10 }}>Critical checks failed: {s.critical_failed.join(', ')}.</div>}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
        <Field label={`Accepted (${lot.unit})`}><input style={input} type="number" value={f.accepted_qty} onChange={e => setAcc(e.target.value)} /></Field>
        <Field label={`Rejected (${lot.unit})`}><input style={input} type="number" value={f.rejected_qty} onChange={e => setF({ ...f, rejected_qty: e.target.value })} /></Field>
      </div>
      {n(f.rejected_qty) > 0 && <Field label="NCR category"><select style={input} value={f.category} onChange={e => setF({ ...f, category: e.target.value })}>{NCR_CATEGORIES.map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select></Field>}
      <Field label="Remarks / reason" hint={n(f.rejected_qty) > 0 ? 'Becomes the NCR description and, for GRNs, the debit-note reason.' : undefined}>
        <textarea style={{ ...input, minHeight: 70 }} value={f.remarks} onChange={e => setF({ ...f, remarks: e.target.value })} />
      </Field>
      <div style={{ fontSize: 12, color: '#64748b', marginBottom: 12 }}>
        {lot.origin === 'GRN' ? 'Once every line of the GRN is decided, accepted goods move to stores, rejected goods to the rejected location, and debit notes are raised.'
          : lot.warehouse_code ? `Accepted pieces move from ${lot.warehouse_code} to ${lot.destination_code || 'stores'}; rejected pieces to the rejected location.` : 'No stock moves for this lot.'}
        {' '}Rejected pieces open an NCR.
      </div>
      <div style={{ display: 'flex', justifyContent: 'flex-end' }}><button style={primaryBtn} disabled={busy} onClick={go}>Confirm decision</button></div>
    </Modal>
  )
}

function AddCheck({ lotId, onClose, onDone, setToast }) {
  const [f, setF] = useState({ name: '', kind: 'MEASURE', unit: 'mm', nominal: '', lower_limit: '', upper_limit: '', test_pressure: '', hold_seconds: '', test_medium: 'Water', method: '', is_critical: true, on_certificate: true })
  const go = () => {
    const body = Object.fromEntries(Object.entries(f).map(([k, v]) => [k, v === '' ? null : v]))
    api.post(`/quality/lots/${lotId}/add-check/`, body).then(r => onDone(r.data)).catch(e => setToast(errorText(e)))
  }
  return (
    <Modal title="Extra check on this lot" onClose={onClose}>
      <CharFields f={f} setF={setF} />
      <div style={{ display: 'flex', justifyContent: 'flex-end' }}><button style={primaryBtn} disabled={!f.name} onClick={go}>Add</button></div>
    </Modal>
  )
}

export function CharFields({ f, setF }) {
  const set = (k, v) => setF({ ...f, [k]: v })
  return (
    <>
      <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: 12 }}>
        <Field label="Check"><input style={input} value={f.name} onChange={e => set('name', e.target.value)} placeholder="Bore dia, shell test, visual…" /></Field>
        <Field label="Type"><select style={input} value={f.kind} onChange={e => set('kind', e.target.value)}>{KINDS.map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select></Field>
      </div>
      {f.kind === 'MEASURE' && <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 12 }}>
        <Field label="Nominal"><input style={input} type="number" value={f.nominal ?? ''} onChange={e => set('nominal', e.target.value)} /></Field>
        <Field label="Lower limit"><input style={input} type="number" value={f.lower_limit ?? ''} onChange={e => set('lower_limit', e.target.value)} /></Field>
        <Field label="Upper limit"><input style={input} type="number" value={f.upper_limit ?? ''} onChange={e => set('upper_limit', e.target.value)} /></Field>
        <Field label="Unit"><input style={input} value={f.unit ?? ''} onChange={e => set('unit', e.target.value)} /></Field>
      </div>}
      {f.kind === 'PRESSURE' && <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 12 }}>
        <Field label="Test pressure (bar)"><input style={input} type="number" value={f.test_pressure ?? ''} onChange={e => set('test_pressure', e.target.value)} /></Field>
        <Field label="Hold (seconds)"><input style={input} type="number" value={f.hold_seconds ?? ''} onChange={e => set('hold_seconds', e.target.value)} /></Field>
        <Field label="Medium"><input style={input} value={f.test_medium ?? ''} onChange={e => set('test_medium', e.target.value)} /></Field>
      </div>}
      <Field label="Method / acceptance / instrument type"><input style={input} value={f.method ?? ''} onChange={e => set('method', e.target.value)} placeholder="e.g. Vernier, API 598 table 5, no visible defects" /></Field>
      <div style={{ display: 'flex', gap: 20, marginBottom: 14, fontSize: 13 }}>
        <label><input type="checkbox" checked={!!f.is_critical} onChange={e => set('is_critical', e.target.checked)} /> Critical (a failure rejects)</label>
        <label><input type="checkbox" checked={!!f.on_certificate} onChange={e => set('on_certificate', e.target.checked)} /> Print on certificates</label>
      </div>
    </>
  )
}
