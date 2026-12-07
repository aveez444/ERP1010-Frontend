// pages/shared/quality/LotList.jsx — inspection lots (incoming, in-process, final).
import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import api from '../../../api/axios'
import Toast from '../../../components/Toast'
import { FONT, PRIMARY, card, dateIN, errorText, input, primaryBtn, qty, td, th, Field, ItemPicker, Modal, PageHeader, Pager, Row, useWarehouses } from '../engineering/engUI'
import { QPill } from './qcUI'
import { STAGES, STAGE_LABEL } from './qc'

export default function LotList({ role = 'employee' }) {
  const navigate = useNavigate()
  const [status, setStatus] = useState('OPEN,IN_PROGRESS')
  const [stage, setStage] = useState('')
  const [search, setSearch] = useState('')
  const [page, setPage] = useState(1)
  const [data, setData] = useState({ results: [], count: 0 })
  const [adding, setAdding] = useState(false)
  const [toast, setToast] = useState(null)
  useEffect(() => {
    const t = setTimeout(() => {
      api.get('/quality/lots/', { params: { status: status || undefined, stage: stage || undefined, search: search || undefined, page } })
        .then(r => setData(r.data?.results ? r.data : { results: r.data || [], count: (r.data || []).length }))
        .catch(e => setToast(errorText(e)))
    }, 250)
    return () => clearTimeout(t)
  }, [status, stage, search, page])
  const today = new Date().toISOString().slice(0, 10)
  return (
    <div style={{ fontFamily: FONT }}>
      {toast && <Toast message={toast} onClose={() => setToast(null)} />}
      <PageHeader title="Inspection Lots" subtitle="Raised automatically for GRN lines and work-order receipts (goods wait in quarantine), or by hand for in-process checks and re-inspection.">
        <button style={primaryBtn} onClick={() => setAdding(true)}>+ New lot</button>
      </PageHeader>
      <div style={{ display: 'flex', gap: 10, marginBottom: 14, flexWrap: 'wrap' }}>
        <select style={{ ...input, maxWidth: 200 }} value={status} onChange={e => { setStatus(e.target.value); setPage(1) }}>
          <option value="OPEN,IN_PROGRESS">To inspect</option><option value="DECIDED">Decided</option><option value="CANCELLED">Cancelled</option><option value="">All</option>
        </select>
        <select style={{ ...input, maxWidth: 180 }} value={stage} onChange={e => { setStage(e.target.value); setPage(1) }}>
          <option value="">All stages</option>{STAGES.map(([k, l]) => <option key={k} value={k}>{l}</option>)}
        </select>
        <input style={{ ...input, maxWidth: 320 }} placeholder="Lot, part no., GRN / WO, batch, heat no., customer order…" value={search} onChange={e => { setSearch(e.target.value); setPage(1) }} />
      </div>
      <div style={{ ...card, overflow: 'auto' }}>
        <table style={{ width: '100%', borderCollapse: 'collapse' }}>
          <thead><tr><th style={th}>Lot</th><th style={th}>Stage</th><th style={th}>Item</th><th style={th}>Batch / heat</th><th style={{ ...th, textAlign: 'right' }}>Qty</th>
            <th style={th}>From</th><th style={th}>Due</th><th style={th}>Status</th><th style={th}>Decision</th></tr></thead>
          <tbody>
            {data.results.length === 0 ? <tr><td colSpan={9} style={{ ...td, textAlign: 'center', color: '#94a3b8', padding: 30 }}>No inspection lots.</td></tr>
              : data.results.map(l => (
                <Row key={l.id} onClick={() => navigate(`/${role}/quality/lots/${l.id}`)}>
                  <td style={{ ...td, fontWeight: 700, color: PRIMARY }}>{l.lot_no}</td>
                  <td style={td}>{STAGE_LABEL[l.stage]}<div style={{ fontSize: 11, color: '#94a3b8' }}>{l.origin_label}</div></td>
                  <td style={td}><span style={{ fontFamily: 'monospace', fontSize: 12 }}>{l.part_no}</span><div style={{ fontSize: 11.5, color: '#64748b' }}>{l.item_name}</div></td>
                  <td style={{ ...td, fontSize: 12 }}>{l.batch_no || '—'}{l.heat_no && <div style={{ color: '#64748b' }}>heat {l.heat_no}</div>}</td>
                  <td style={{ ...td, textAlign: 'right' }}>{qty(l.quantity)} {l.unit}</td>
                  <td style={{ ...td, fontSize: 12 }}>{l.source_ref || '—'}{l.vendor_name && <div style={{ color: '#64748b' }}>{l.vendor_name}</div>}</td>
                  <td style={{ ...td, color: ['OPEN', 'IN_PROGRESS'].includes(l.status) && l.due_on && l.due_on < today ? '#b91c1c' : undefined }}>{dateIN(l.due_on)}</td>
                  <td style={td}><QPill value={l.status} /></td>
                  <td style={td}><QPill value={l.decision} />{l.decision === 'PARTIAL' && <div style={{ fontSize: 11, color: '#64748b' }}>{qty(l.accepted_qty)} ok · {qty(l.rejected_qty)} rej</div>}</td>
                </Row>
              ))}
          </tbody>
        </table>
      </div>
      <Pager page={page} count={data.count} onChange={setPage} />
      {adding && <NewLot onClose={() => setAdding(false)} onDone={l => navigate(`/${role}/quality/lots/${l.id}`)} setToast={setToast} />}
    </div>
  )
}

function NewLot({ onClose, onDone, setToast }) {
  const whs = useWarehouses()
  const [f, setF] = useState({ item: null, stage: 'IN_PROCESS', quantity: '', warehouse: '', source_ref: '', customer_ref: '' })
  const [busy, setBusy] = useState(false)
  const save = () => {
    setBusy(true)
    api.post('/quality/lots/', { ...f, item: f.item?.id, warehouse: f.warehouse || null })
      .then(r => onDone(r.data)).catch(e => setToast(errorText(e))).finally(() => setBusy(false))
  }
  return (
    <Modal title="New inspection lot" onClose={onClose}>
      <Field label="Item"><ItemPicker value={f.item} onChange={v => setF({ ...f, item: v })} params={{ sellable: 'all' }} /></Field>
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
        <Field label="Stage"><select style={input} value={f.stage} onChange={e => setF({ ...f, stage: e.target.value })}>{STAGES.map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select></Field>
        <Field label="Quantity"><input style={input} type="number" value={f.quantity} onChange={e => setF({ ...f, quantity: e.target.value })} /></Field>
      </div>
      <Field label="Stock location (optional)" hint="If set, rejected pieces are moved from here to the rejected location on the decision.">
        <select style={input} value={f.warehouse} onChange={e => setF({ ...f, warehouse: e.target.value })}>
          <option value="">No stock movement</option>{whs.map(w => <option key={w.id} value={w.id}>{w.code} — {w.name}</option>)}
        </select>
      </Field>
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
        <Field label="Reference"><input style={input} value={f.source_ref} onChange={e => setF({ ...f, source_ref: e.target.value })} placeholder="WO / op / customer return…" /></Field>
        <Field label="Customer order"><input style={input} value={f.customer_ref} onChange={e => setF({ ...f, customer_ref: e.target.value })} /></Field>
      </div>
      <div style={{ display: 'flex', justifyContent: 'flex-end' }}><button style={primaryBtn} disabled={busy || !f.item || !f.quantity} onClick={save}>Create lot</button></div>
    </Modal>
  )
}
