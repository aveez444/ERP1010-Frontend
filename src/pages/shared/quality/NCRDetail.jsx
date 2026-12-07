// pages/shared/quality/NCRDetail.jsx — one NCR: disposition, root cause, CAPA, close.
import { useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import api from '../../../api/axios'
import Toast from '../../../components/Toast'
import { FONT, PRIMARY, card, dateIN, errorText, input, outlineBtn, primaryBtn, qty, Field, PageHeader } from '../engineering/engUI'
import { QPill } from './qcUI'
import { DISPOSITIONS, NCR_CATEGORIES, STAGE_LABEL } from './qc'

const DISP = Object.fromEntries(DISPOSITIONS)
const DISP_HINT = {
  SCRAP: 'The pieces are issued out of the rejected location as scrap.',
  REWORK: 'The pieces stay in the rejected location until reworked; re-inspect them with a new lot.',
  USE_AS_IS: 'Concession: the pieces move back to the good location. Record who approved it and why.',
  RETURN_TO_VENDOR: 'The pieces are issued out against the GRN debit note as returned to the vendor.',
}

export default function NCRDetail({ role = 'employee' }) {
  const { id } = useParams()
  const navigate = useNavigate()
  const isMgr = role === 'manager'
  const [x, setX] = useState(null)
  const [f, setF] = useState(null)
  const [disp, setDisp] = useState({ disposition: '', remarks: '' })
  const [toast, setToast] = useState(null)
  const [busy, setBusy] = useState(false)
  const load = d => { setX(d); setF({ category: d.category, description: d.description, root_cause: d.root_cause, corrective_action: d.corrective_action, preventive_action: d.preventive_action }) }
  useEffect(() => { api.get(`/quality/ncrs/${id}/`).then(r => load(r.data)).catch(e => setToast(errorText(e))) }, [id])
  if (!x) return <div style={{ fontFamily: FONT, padding: 20, color: '#94a3b8' }}>{toast || 'Loading…'}</div>
  const closed = x.status === 'CLOSED'
  const run = (p, msg) => { setBusy(true); p.then(r => { load(r.data); setToast(msg) }).catch(e => setToast(errorText(e))).finally(() => setBusy(false)) }
  const save = () => run(api.patch(`/quality/ncrs/${id}/`, f), 'Saved')
  const setDisposition = () => run(api.post(`/quality/ncrs/${id}/disposition/`, disp), 'Disposition recorded')
  const close = () => run(api.patch(`/quality/ncrs/${id}/`, f).then(() => api.post(`/quality/ncrs/${id}/close/`, f)), 'NCR closed')
  const disposable = DISPOSITIONS.filter(([k]) => k !== 'RETURN_TO_VENDOR' || x.stage === 'INCOMING')

  return (
    <div style={{ fontFamily: FONT }}>
      {toast && <Toast message={toast} onClose={() => setToast(null)} />}
      <PageHeader title={`NCR ${x.ncr_no}`} subtitle={`${STAGE_LABEL[x.stage]} · raised ${dateIN(x.created_at)}${x.raised_by_name ? ` by ${x.raised_by_name}` : ''}`}>
        {x.lot_id && <button style={outlineBtn} onClick={() => navigate(`/${role}/quality/lots/${x.lot_id}`)}>Lot {x.lot_no}</button>}
        {!closed && <button style={outlineBtn} disabled={busy} onClick={save}>Save</button>}
        {isMgr && x.status === 'DISPOSITIONED' && <button style={primaryBtn} disabled={busy} onClick={close}>Close NCR</button>}
      </PageHeader>
      <div style={{ ...card, padding: 16, display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 14 }}>
        <Info label="Item" value={<><span style={{ fontFamily: 'monospace' }}>{x.part_no}</span><div style={{ fontSize: 12, color: '#64748b' }}>{x.item_name}</div></>} />
        <Info label="Quantity" value={qty(x.quantity)} />
        <Info label="Batch" value={x.batch_no || '—'} />
        <Info label="Status" value={<QPill value={x.status} />} />
        <Info label="Vendor / work order" value={x.vendor_name || x.wo_number || '—'} />
        <Info label="Disposition" value={x.disposition ? `${DISP[x.disposition]}${x.dispositioned_at ? ` · ${dateIN(x.dispositioned_at)}` : ''}` : 'Not decided'} />
        <Info label="Disposition remarks" value={x.disposition_remarks || '—'} />
        <Info label="Closed" value={closed ? `${dateIN(x.closed_at)} · ${x.closed_by_name}` : '—'} />
      </div>

      {isMgr && x.status === 'OPEN' && (
        <div style={{ ...card, padding: 16 }}>
          <div style={{ fontWeight: 700, color: PRIMARY, marginBottom: 10 }}>Disposition</div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 2fr auto', gap: 12, alignItems: 'end' }}>
            <Field label="What happens to the pieces"><select style={input} value={disp.disposition} onChange={e => setDisp({ ...disp, disposition: e.target.value })}>
              <option value="">Choose…</option>{disposable.map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select></Field>
            <Field label="Remarks / approval"><input style={input} value={disp.remarks} onChange={e => setDisp({ ...disp, remarks: e.target.value })} /></Field>
            <div style={{ marginBottom: 14 }}><button style={primaryBtn} disabled={busy || !disp.disposition} onClick={setDisposition}>Record</button></div>
          </div>
          {disp.disposition && <div style={{ fontSize: 12.5, color: '#64748b' }}>{DISP_HINT[disp.disposition]}</div>}
        </div>
      )}

      <div style={{ ...card, padding: 16 }}>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 3fr', gap: 12 }}>
          <Field label="Category"><select style={input} disabled={closed} value={f.category} onChange={e => setF({ ...f, category: e.target.value })}>{NCR_CATEGORIES.map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select></Field>
          <Field label="Non-conformance"><textarea style={{ ...input, minHeight: 60 }} disabled={closed} value={f.description} onChange={e => setF({ ...f, description: e.target.value })} /></Field>
        </div>
        <Field label="Root cause (why-why)"><textarea style={{ ...input, minHeight: 70 }} disabled={closed} value={f.root_cause} onChange={e => setF({ ...f, root_cause: e.target.value })} /></Field>
        <Field label="Corrective action (fix this occurrence)"><textarea style={{ ...input, minHeight: 60 }} disabled={closed} value={f.corrective_action} onChange={e => setF({ ...f, corrective_action: e.target.value })} /></Field>
        <Field label="Preventive action (stop it recurring)"><textarea style={{ ...input, minHeight: 60 }} disabled={closed} value={f.preventive_action} onChange={e => setF({ ...f, preventive_action: e.target.value })} /></Field>
        {!closed && <div style={{ fontSize: 12, color: '#64748b' }}>A manager closes the NCR once the disposition is done and the root cause and corrective action are recorded.</div>}
      </div>
    </div>
  )
}

function Info({ label, value }) {
  return <div><div style={{ fontSize: 11.5, color: '#64748b', fontWeight: 600 }}>{label}</div><div style={{ fontSize: 13.5, marginTop: 2 }}>{value}</div></div>
}
