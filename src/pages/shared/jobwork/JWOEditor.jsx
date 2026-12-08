// pages/shared/jobwork/JWOEditor.jsx — create a job-work order, then send goods (challan) and receive them back.
import { useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import api from '../../../api/axios'
import Toast from '../../../components/Toast'
import { BORDER, LABEL, PRIMARY, card, dateIN, errorText, input, money, outlineBtn, primaryBtn, qty, td, th, today,
  Field, ItemPicker, Modal, Pill, Row, Tabs, Page, PageBanner, Card, Btn, ic, Loading } from '../erpUI'
import { LevelPill, num, useJobWorkers } from './jwUI'

const blankOrder = { vendor_id: '', process_type_id: '', bom_operation_id: null, input: null, output: null, quantity: '', rate: '',
  tax_pct: '12', expected_return_date: '', work_order_ref: '', instructions: '' }

export default function JWOEditor({ role = 'employee' }) {
  const { id } = useParams()
  const navigate = useNavigate()
  const isNew = !id
  const vendors = useJobWorkers()
  const [processes, setProcesses] = useState([])
  const [steps, setSteps] = useState([])
  const [f, setF] = useState(blankOrder)
  const [o, setO] = useState(null)
  const [hist, setHist] = useState({ challans: [], receipts: [] })
  const [tab, setTab] = useState('challans')
  const [modal, setModal] = useState(null)
  const [toast, setToast] = useState(null)
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    api.get('/engineering/process-types/').then(r => setProcesses(r.data?.results || r.data || [])).catch(() => {})
    if (isNew) {
      api.get('/jobwork/orders/suggest/').then(r => setSteps(r.data || [])).catch(() => {})
      api.get('/jobwork/settings/').then(r => setF(x => ({ ...x, tax_pct: r.data.default_tax_pct }))).catch(() => {})
    }
  }, [isNew])

  const load = () => {
    if (isNew) return
    api.get(`/jobwork/orders/${id}/`).then(r => setO(r.data)).catch(e => setToast(errorText(e)))
    api.get(`/jobwork/orders/${id}/history/`).then(r => setHist(r.data)).catch(() => {})
  }
  useEffect(load, [id])

  const pickStep = key => {
    const s = steps.find(x => String(x.bom_operation_id) === key)
    if (!s) return setF({ ...f, bom_operation_id: null })
    setF({
      ...f, bom_operation_id: s.bom_operation_id, vendor_id: s.vendor_id || f.vendor_id, process_type_id: s.process_type_id || '',
      rate: s.rate ?? f.rate,
      input: { id: s.input_item_id, part_no: s.input_part_no, name: s.input_name },
      output: { id: s.output_item_id, part_no: s.output_part_no, name: s.output_name },
    })
  }

  const create = async () => {
    if (!f.vendor_id || !f.input || !f.output || !f.quantity || f.rate === '') return setToast('Fill job worker, items, quantity and rate.')
    setSaving(true)
    try {
      const r = await api.post('/jobwork/orders/', {
        vendor_id: f.vendor_id, process_type_id: f.process_type_id || null, bom_operation_id: f.bom_operation_id,
        input_item_id: f.input.id, output_item_id: f.output.id, quantity: f.quantity, rate: f.rate, tax_pct: f.tax_pct || 0,
        expected_return_date: f.expected_return_date || null, work_order_ref: f.work_order_ref, instructions: f.instructions,
      })
      navigate(`/${role}/jobwork/orders/${r.data.id}`, { replace: true })
    } catch (e) { setToast(errorText(e)) } finally { setSaving(false) }
  }

  const act = async (path, confirmText) => {
    if (confirmText && !window.confirm(confirmText)) return
    try { await api.post(`/jobwork/orders/${id}/${path}/`); load() } catch (e) { setToast(errorText(e)) }
  }

  if (isNew) {
    return (
      <Page>
        {toast && <Toast message={toast} onClose={() => setToast(null)} />}
        <PageBanner eyebrow="Job Work · New order" title="New job-work order" subtitle="Usually started from a routing step of an active BOM, which fills in the job worker, items and rate."
          actions={<Btn variant="glass" icon={ic.back} onClick={() => navigate(-1)}>Back</Btn>} />
        <Card title="Order details" style={{ maxWidth: 960 }}>
          <Field label="Start from a routing step (optional)" hint={steps.length ? 'Outside-process steps (job work / either) of active BOMs.' : 'No active BOM has an outside-process step yet — fill in by hand.'}>
            <select style={input} value={f.bom_operation_id || ''} onChange={e => pickStep(e.target.value)}>
              <option value="">— choose —</option>
              {steps.map(s => <option key={s.bom_operation_id} value={s.bom_operation_id}>{s.output_part_no} · op {s.sequence} {s.name}{s.vendor_name ? ` · ${s.vendor_name}` : ''} · ₹{s.rate}/pc</option>)}
            </select>
          </Field>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14 }}>
            <Field label="Job worker *">
              <select style={input} value={f.vendor_id || ''} onChange={e => setF({ ...f, vendor_id: e.target.value })}>
                <option value="">— choose —</option>
                {vendors.map(v => <option key={v.id} value={v.id}>{v.name}{v.vendor_type === 'SUBCONTRACTOR' ? '' : ` (${String(v.vendor_type || '').toLowerCase()})`}</option>)}
              </select>
            </Field>
            <Field label="Process">
              <select style={input} value={f.process_type_id || ''} onChange={e => setF({ ...f, process_type_id: e.target.value })}>
                <option value="">—</option>{processes.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
              </select>
            </Field>
            <Field label="Item sent *" hint="e.g. the casting"><ItemPicker value={f.input} onChange={v => setF({ ...f, input: v, output: f.output || v })} params={{ is_stockable: true, sellable: 'all' }} /></Field>
            <Field label="Item received back *" hint="Same item for painting / plating"><ItemPicker value={f.output} onChange={v => setF({ ...f, output: v })} params={{ is_stockable: true, sellable: 'all' }} /></Field>
            <Field label="Planned quantity (pcs) *"><input type="number" style={input} value={f.quantity} onChange={e => setF({ ...f, quantity: e.target.value })} /></Field>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
              <Field label="Rate per good piece (₹) *"><input type="number" style={input} value={f.rate} onChange={e => setF({ ...f, rate: e.target.value })} /></Field>
              <Field label="GST %"><input type="number" style={input} value={f.tax_pct} onChange={e => setF({ ...f, tax_pct: e.target.value })} /></Field>
            </div>
            <Field label="Expected back by"><input type="date" style={input} value={f.expected_return_date} onChange={e => setF({ ...f, expected_return_date: e.target.value })} /></Field>
            <Field label="Work order / reference"><input style={input} value={f.work_order_ref} onChange={e => setF({ ...f, work_order_ref: e.target.value })} /></Field>
          </div>
          <Field label="Instructions to the job worker" hint="Printed on the delivery challan (drawing revision, tolerances, finish…)">
            <textarea style={{ ...input, minHeight: 70 }} value={f.instructions} onChange={e => setF({ ...f, instructions: e.target.value })} />
          </Field>
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8, borderTop: '1px solid #f1f5f9', paddingTop: 16 }}>
            <Btn onClick={() => navigate(-1)}>Cancel</Btn>
            <Btn variant="primary" icon={ic.save} disabled={saving} onClick={create}>{saving ? 'Saving…' : 'Create order'}</Btn>
          </div>
        </Card>
      </Page>
    )
  }

  if (!o) return toast ? <Page><Card><div style={{ color: '#dc2626', fontSize: 13 }}>{toast}</div></Card></Page> : <Loading />
  const p = o.progress || {}
  const isOpen = o.status === 'OPEN'
  return (
    <Page>
      {toast && <Toast message={toast} onClose={() => setToast(null)} />}
      <PageBanner
        eyebrow="Job Work · Order"
        title={<>{o.jwo_number}<Pill value={o.status} /></>}
        subtitle={`${o.vendor_name}${o.process_name ? ' · ' + o.process_name : ''} · ${money(o.rate)} per good piece + ${Number(o.tax_pct)}% GST`}
        actions={<>
          <Btn variant="glass" icon={ic.back} onClick={() => navigate(`/${role}/jobwork/orders`)}>Back</Btn>
          {isOpen && <Btn variant="white" icon={ic.send} onClick={() => setModal('send')}>Send goods</Btn>}
          {o.status !== 'CANCELLED' && num(p.pending) > 0 && <Btn variant="white" icon={ic.truck} onClick={() => setModal('receive')}>Receive goods</Btn>}
          {isOpen && num(p.pending) === 0 && num(p.sent) > 0 && <Btn variant="glass" icon={ic.check} onClick={() => act('close', 'Close this order? No more goods can be sent on it.')}>Close order</Btn>}
          {isOpen && role === 'manager' && num(p.sent) === 0 && <Btn variant="glass-danger" icon={ic.x} onClick={() => act('cancel', 'Cancel this order?')}>Cancel</Btn>}
        </>}
      />

      <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1.3fr) minmax(0, 1fr)', gap: 20 }}>
        <Card title="Order details">
          <Info label="Sends"><span style={{ fontFamily: 'monospace', color: PRIMARY }}>{o.input_part_no}</span> — {o.input_name}</Info>
          <Info label="Gets back"><span style={{ fontFamily: 'monospace', color: PRIMARY }}>{o.output_part_no}</span> — {o.output_name}</Info>
          <Info label="Expected back by">{dateIN(o.expected_return_date)}</Info>
          {o.work_order && <Info label="Work order"><a style={{ color: PRIMARY, fontWeight: 700, cursor: 'pointer' }} onClick={() => navigate(`/${role}/production/work-orders/${o.work_order}`)}>{o.work_order_number}</a>{o.wo_step ? ` · ${o.wo_step}` : ''}</Info>}
          {o.work_order_ref && <Info label="Reference">{o.work_order_ref}</Info>}
          {o.instructions && <Info label="Instructions">{o.instructions}</Info>}
          <Info label="Created">{dateIN(o.created_at)}{o.created_by_name ? ` by ${o.created_by_name}` : ''}</Info>
        </Card>
        <Card title="Progress">
          <Bar planned={num(o.quantity)} p={p} />
          <table style={{ width: '100%', fontSize: 13, marginTop: 12, borderCollapse: 'collapse' }}><tbody>
            {[['Planned', o.quantity], ['Sent', p.sent], ['Back good', p.good], ['Rejected', p.rejected], ['Process loss', p.lost], ['Returned unprocessed', p.unprocessed], ['Still with job worker', p.pending], ['Left to send', p.to_send]].map(([k, v]) => (
              <tr key={k} style={{ borderBottom: '1px solid #f1f5f9' }}><td style={{ padding: '6px 0', color: '#64748b' }}>{k}</td><td className="erp-num" style={{ textAlign: 'right', fontWeight: 600, color: PRIMARY }}>{qty(v)}</td></tr>
            ))}
          </tbody></table>
        </Card>
      </div>

      <Tabs value={tab} onChange={setTab} tabs={[['challans', `Challans (${hist.challans.length})`], ['receipts', `Receipts (${hist.receipts.length})`]]} />
      {tab === 'challans' ? (
        <div style={{ ...card, overflow: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse' }}>
            <thead><tr><th style={th}>Challan</th><th style={th}>Date</th><th style={th}>From</th><th style={th}>Lines</th><th style={{ ...th, textAlign: 'right' }}>Sent</th><th style={{ ...th, textAlign: 'right' }}>Pending</th><th style={{ ...th, textAlign: 'right' }}>Value</th><th style={th}>Status</th></tr></thead>
            <tbody>
              {hist.challans.length === 0 ? <tr><td colSpan={8} style={{ ...td, textAlign: 'center', color: '#94a3b8', padding: 24 }}>Nothing sent yet.</td></tr>
                : hist.challans.map(c => (
                  <Row key={c.id} onClick={() => navigate(`/${role}/jobwork/challans/${c.id}`)}>
                    <td style={{ ...td, fontWeight: 700, color: PRIMARY }}>{c.challan_number}</td><td style={td}>{dateIN(c.challan_date)}</td><td style={td}>{c.from_code}</td>
                    <td style={{ ...td, fontSize: 12 }}>{c.lines.map(l => `${l.part_no}${l.batch_no ? ' [' + l.batch_no + ']' : ''}`).join(', ')}</td>
                    <td style={{ ...td, textAlign: 'right' }}>{qty(c.total_qty)}</td><td style={{ ...td, textAlign: 'right' }}>{qty(c.pending_qty)}</td>
                    <td style={{ ...td, textAlign: 'right' }}>{money(c.total_value)}</td>
                    <td style={td}>{c.status === 'CANCELLED' ? <Pill value="CANCELLED" /> : <LevelPill level={c.level} days={c.status === 'CLOSED' ? undefined : c.days_out} />}</td>
                  </Row>
                ))}
            </tbody>
          </table>
        </div>
      ) : (
        <ReceiptTable receipts={hist.receipts} />
      )}

      {modal === 'send' && <ChallanModal order={o} onClose={() => setModal(null)} onDone={c => { setModal(null); load(); setToast(`Challan ${c.challan_number} posted.`) }} role={role} navigate={navigate} />}
      {modal === 'receive' && <ReceiptModal order={o} onClose={() => setModal(null)} onDone={r => { setModal(null); load(); setTab('receipts'); setToast(`Receipt ${r.receipt_number} posted.`) }} />}
    </Page>
  )
}

function Info({ label, children }) {
  return <div style={{ display: 'flex', gap: 12, padding: '7px 0', fontSize: 13, borderBottom: '1px solid #f1f5f9' }}><div style={{ width: 140, color: LABEL, flexShrink: 0, fontSize: 12, fontWeight: 600, textTransform: 'uppercase', letterSpacing: '.04em', paddingTop: 1 }}>{label}</div><div style={{ color: '#1e293b', minWidth: 0 }}>{children}</div></div>
}

function Bar({ planned, p }) {
  const total = Math.max(planned, num(p.sent), 1)
  const seg = (v, color) => <div style={{ width: `${(num(v) / total) * 100}%`, background: color }} />
  return (
    <div>
      <div style={{ display: 'flex', height: 12, borderRadius: 99, overflow: 'hidden', background: '#e2e8f0' }}>
        {seg(p.good, '#0fc878')}{seg(p.rejected, '#ef4444')}{seg(p.lost, '#f0a500')}{seg(p.unprocessed, '#94a3b8')}{seg(p.pending, '#1a7fd4')}
      </div>
      <div style={{ display: 'flex', gap: 12, fontSize: 11.5, color: '#64748b', marginTop: 8, flexWrap: 'wrap' }}>
        {[['#0fc878', 'good'], ['#ef4444', 'rejected'], ['#f0a500', 'loss'], ['#94a3b8', 'unprocessed'], ['#1a7fd4', 'with job worker']].map(([c, l]) => (
          <span key={l}><span style={{ display: 'inline-block', width: 8, height: 8, borderRadius: '50%', background: c, marginRight: 5 }} />{l}</span>
        ))}
      </div>
    </div>
  )
}

export function ReceiptTable({ receipts }) {
  return (
    <div style={{ ...card, overflow: 'auto' }}>
      <table style={{ width: '100%', borderCollapse: 'collapse' }}>
        <thead><tr><th style={th}>Receipt</th><th style={th}>Date</th><th style={th}>JW challan</th><th style={th}>Against</th><th style={{ ...th, textAlign: 'right' }}>Good</th>
          <th style={{ ...th, textAlign: 'right' }}>Rejected</th><th style={{ ...th, textAlign: 'right' }}>Loss</th><th style={{ ...th, textAlign: 'right' }}>Unproc.</th>
          <th style={{ ...th, textAlign: 'right' }}>Cost / pc</th><th style={{ ...th, textAlign: 'right' }}>Charges</th><th style={th}>Debit note</th><th style={th}>Bill</th></tr></thead>
        <tbody>
          {receipts.length === 0 ? <tr><td colSpan={12} style={{ ...td, textAlign: 'center', color: '#94a3b8', padding: 24 }}>Nothing received yet.</td></tr>
            : receipts.flatMap(r => r.lines.map((l, i) => (
              <tr key={l.id}>
                <td style={{ ...td, fontWeight: 700, color: PRIMARY }}>{i === 0 ? r.receipt_number : ''}</td><td style={td}>{i === 0 ? dateIN(r.receipt_date) : ''}</td>
                <td style={td}>{i === 0 ? (r.vendor_challan_number || '—') : ''}</td>
                <td style={{ ...td, fontSize: 12 }}>{l.challan_number}{l.input_batch_no ? ` · ${l.input_batch_no}` : ''}</td>
                <td style={{ ...td, textAlign: 'right', fontWeight: 600 }}>{qty(l.good_qty)}</td>
                <td style={{ ...td, textAlign: 'right' }} title={l.reject_reason}>{qty(num(l.jw_reject_qty) + num(l.material_reject_qty))}</td>
                <td style={{ ...td, textAlign: 'right' }}>{qty(l.loss_qty)}</td><td style={{ ...td, textAlign: 'right' }}>{qty(l.unprocessed_qty)}</td>
                <td style={{ ...td, textAlign: 'right' }}>{num(l.good_qty) ? money(l.output_rate) : '—'}</td><td style={{ ...td, textAlign: 'right' }}>{money(l.charge)}</td>
                <td style={td}>{l.debit_note_number || '—'}</td><td style={td}>{i === 0 ? (r.bill_number || <Pill value="UNPAID" label="Not billed" />) : ''}</td>
              </tr>
            )))}
        </tbody>
      </table>
    </div>
  )
}

// ───────────────────────────── send goods
function ChallanModal({ order, onClose, onDone }) {
  const [locations, setLocations] = useState([])
  const [from, setFrom] = useState('')
  const [balances, setBalances] = useState([])
  const [lines, setLines] = useState([])
  const [f, setF] = useState({ challan_date: today(), goods_kind: 'INPUT', vehicle_number: '', transporter: '', eway_bill_number: '', eway_bill_date: '', place_of_supply: '', remarks: '' })
  const [extra, setExtra] = useState(null)
  const [err, setErr] = useState('')
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    api.get('/stock/warehouses/', { params: { active: 'true' } }).then(r => {
      const all = (r.data || []).filter(w => ['STORES', 'WIP', 'FINISHED'].includes(w.kind))
      setLocations(all)
      const def = all.find(w => w.id === order.default_from) || all.find(w => w.kind === 'STORES' && w.is_default) || all.find(w => w.kind === 'STORES') || all[0]
      if (def) setFrom(def.id)
    }).catch(() => {})
  }, [order.vendor_id, order.default_from])

  const loadBalances = (items) => {
    if (!from) return
    Promise.all(items.map(it => api.get('/stock/balances/', { params: { item: it.id, warehouse: from, page_size: 500 } })
      .then(r => (r.data?.results || r.data || []).map(b => ({ ...b, _item: it })))))
      .then(all => {
        const flat = all.flat()
        setBalances(flat)
        setLines(flat.map(b => ({ key: b.id, item: b._item, batch: b.batch, batch_no: b.batch_no, heat_no: b.heat_no, available: num(b.quantity), quantity: '' })))
      })
  }
  useEffect(() => {
    loadBalances([{ id: order.input_item_id, part_no: order.input_part_no, name: order.input_name }])
  }, [from])

  const remaining = Math.max(num(order.progress?.to_send), 0)
  const fillFifo = () => {
    let left = remaining
    setLines(ls => ls.map(l => { const q = Math.min(left, l.available); left -= q; return { ...l, quantity: q ? String(q) : '' } }))
  }
  const addItem = it => {
    if (!it || lines.some(l => l.item.id === it.id)) return
    api.get('/stock/balances/', { params: { item: it.id, warehouse: from, page_size: 500 } }).then(r => {
      const bs = r.data?.results || r.data || []
      if (!bs.length) return setErr(`No ${it.part_no} at this location.`)
      setLines(ls => [...ls, ...bs.map(b => ({ key: b.id, item: it, batch: b.batch, batch_no: b.batch_no, heat_no: b.heat_no, available: num(b.quantity), quantity: '' }))])
    })
    setExtra(null)
  }

  const total = lines.reduce((s, l) => s + num(l.quantity), 0)
  const submit = async () => {
    setErr('')
    const chosen = lines.filter(l => num(l.quantity) > 0)
    if (!chosen.length) return setErr('Enter the quantity to send.')
    const over = chosen.find(l => num(l.quantity) > l.available)
    if (over) return setErr(`${over.item.part_no}${over.batch_no ? ' / ' + over.batch_no : ''}: only ${over.available} available.`)
    setBusy(true)
    try {
      const r = await api.post('/jobwork/challans/', { order: order.id, from_warehouse: from, ...f, eway_bill_date: f.eway_bill_date || null,
        lines: chosen.map(l => ({ item: l.item.id, batch: l.batch || null, quantity: l.quantity })) })
      onDone(r.data)
    } catch (e) { setErr(errorText(e)) } finally { setBusy(false) }
  }

  return (
    <Modal title={`Send goods to ${order.vendor_name}`} onClose={onClose} width={860}>
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 12 }}>
        <Field label="Send from">
          <select style={input} value={from} onChange={e => setFrom(e.target.value)}>
            {locations.map(w => <option key={w.id} value={w.id}>{w.code} — {w.name}</option>)}
          </select>
        </Field>
        <Field label="Challan date"><input type="date" style={input} value={f.challan_date} onChange={e => setF({ ...f, challan_date: e.target.value })} /></Field>
        <Field label="Type of goods">
          <select style={input} value={f.goods_kind} onChange={e => setF({ ...f, goods_kind: e.target.value })}>
            <option value="INPUT">Inputs / semi-finished (1 year)</option><option value="CAPITAL">Capital goods — dies, jigs (3 years)</option>
          </select>
        </Field>
      </div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', margin: '4px 0 8px' }}>
        <div style={{ fontSize: 12.5, color: '#64748b' }}>Left to send on this order: <b>{remaining}</b> pcs. Oldest batch first is usual.</div>
        {remaining > 0 && lines.length > 0 && <button style={{ ...outlineBtn, padding: '5px 12px' }} onClick={fillFifo}>Fill {remaining} from oldest batches</button>}
      </div>
      <table style={{ width: '100%', borderCollapse: 'collapse', border: `1px solid ${BORDER}`, borderRadius: 8 }}>
        <thead><tr><th style={th}>Item</th><th style={th}>Batch / heat</th><th style={{ ...th, textAlign: 'right' }}>Available</th><th style={{ ...th, width: 130 }}>Send</th></tr></thead>
        <tbody>
          {lines.length === 0 ? <tr><td colSpan={4} style={{ ...td, textAlign: 'center', color: '#b45309', padding: 18 }}>No {order.input_part_no} at this location.</td></tr>
            : lines.map((l, i) => (
              <tr key={l.key}>
                <td style={td}><span style={{ fontFamily: 'monospace' }}>{l.item.part_no}</span></td>
                <td style={td}>{l.batch_no || '—'}{l.heat_no && l.heat_no !== l.batch_no ? ` · ${l.heat_no}` : ''}</td>
                <td style={{ ...td, textAlign: 'right' }}>{qty(l.available)}</td>
                <td style={td}><input type="number" style={input} value={l.quantity} onChange={e => setLines(ls => ls.map((x, j) => j === i ? { ...x, quantity: e.target.value } : x))} /></td>
              </tr>
            ))}
        </tbody>
      </table>
      <div style={{ margin: '8px 0 14px', fontSize: 12.5 }}>
        {extra === null ? <button style={{ ...outlineBtn, padding: '5px 12px' }} onClick={() => setExtra(true)}>+ Another item (e.g. a fixture)</button>
          : <div style={{ maxWidth: 420 }}><ItemPicker value={null} onChange={addItem} params={{ is_stockable: true, sellable: 'all' }} /></div>}
        <span style={{ float: 'right', fontWeight: 700 }}>Total: {qty(total)} pcs</span>
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr 1fr', gap: 12 }}>
        <Field label="Vehicle no."><input style={input} value={f.vehicle_number} onChange={e => setF({ ...f, vehicle_number: e.target.value })} /></Field>
        <Field label="Transporter"><input style={input} value={f.transporter} onChange={e => setF({ ...f, transporter: e.target.value })} /></Field>
        <Field label="E-way bill no."><input style={input} value={f.eway_bill_number} onChange={e => setF({ ...f, eway_bill_number: e.target.value })} /></Field>
        <Field label="E-way bill date"><input type="date" style={input} value={f.eway_bill_date} onChange={e => setF({ ...f, eway_bill_date: e.target.value })} /></Field>
      </div>
      <Field label="Remarks"><input style={input} value={f.remarks} onChange={e => setF({ ...f, remarks: e.target.value })} /></Field>
      {err && <div style={{ color: '#b91c1c', fontSize: 13, marginBottom: 10 }}>{err}</div>}
      <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
        <button style={outlineBtn} onClick={onClose}>Cancel</button>
        <button style={primaryBtn} disabled={busy} onClick={submit}>{busy ? 'Posting…' : 'Post challan'}</button>
      </div>
    </Modal>
  )
}

// ───────────────────────────── receive goods
const COLS = [['good_qty', 'Good'], ['jw_reject_qty', 'Spoiled by JW'], ['material_reject_qty', 'Material defect'], ['loss_qty', 'Process loss'], ['unprocessed_qty', 'Unprocessed']]

function ReceiptModal({ order, onClose, onDone }) {
  const [rows, setRows] = useState([])
  const [locations, setLocations] = useState([])
  const [f, setF] = useState({ receipt_date: today(), to_warehouse: '', vendor_challan_number: '', vendor_challan_date: '', scrap_returned_kg: '', remarks: '' })
  const [err, setErr] = useState('')
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    api.get(`/jobwork/orders/${order.id}/pending-lines/`).then(r => setRows((r.data || []).map(l => ({ ...l, good_qty: '', jw_reject_qty: '', material_reject_qty: '', loss_qty: '', unprocessed_qty: '', reject_reason: '' })))).catch(e => setErr(errorText(e)))
    api.get('/stock/warehouses/', { params: { active: 'true' } }).then(r => {
      const all = (r.data || []).filter(w => ['STORES', 'WIP', 'FINISHED'].includes(w.kind))
      setLocations(all)
      const def = all.find(w => w.id === order.default_to) || all.find(w => w.kind === 'STORES' && w.is_default) || all[0]
      if (def) setF(x => ({ ...x, to_warehouse: def.id }))
    })
  }, [order.id, order.vendor_id])

  const set = (i, k, v) => setRows(rs => rs.map((r, j) => j === i ? { ...r, [k]: v } : r))
  const sumRow = r => COLS.reduce((s, [k]) => s + num(r[k]), 0)
  const good = rows.reduce((s, r) => s + num(r.good_qty), 0)
  const jwr = rows.reduce((s, r) => s + num(r.jw_reject_qty), 0)

  const submit = async () => {
    setErr('')
    const chosen = rows.filter(r => sumRow(r) > 0)
    if (!chosen.length) return setErr('Enter what came back.')
    const over = chosen.find(r => sumRow(r) > num(r.pending))
    if (over) return setErr(`${over.challan_number}: ${sumRow(over)} entered, only ${num(over.pending)} pending.`)
    const noReason = chosen.find(r => (num(r.jw_reject_qty) || num(r.material_reject_qty)) && !r.reject_reason.trim())
    if (noReason) return setErr(`${noReason.challan_number}: give the reason for the rejected pieces.`)
    setBusy(true)
    try {
      const r = await api.post('/jobwork/receipts/', {
        order: order.id, ...f, vendor_challan_date: f.vendor_challan_date || null, scrap_returned_kg: f.scrap_returned_kg || 0,
        lines: chosen.map(r => ({ challan_line: r.id, reject_reason: r.reject_reason, ...Object.fromEntries(COLS.map(([k]) => [k, r[k] || 0])) })),
      })
      onDone(r.data)
    } catch (e) { setErr(errorText(e)) } finally { setBusy(false) }
  }

  return (
    <Modal title={`Receive from ${order.vendor_name}`} onClose={onClose} width={1040}>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 12 }}>
        <Field label="Received on"><input type="date" style={input} value={f.receipt_date} onChange={e => setF({ ...f, receipt_date: e.target.value })} /></Field>
        <Field label="Their challan / DC no."><input style={input} value={f.vendor_challan_number} onChange={e => setF({ ...f, vendor_challan_number: e.target.value })} /></Field>
        <Field label="Their challan date"><input type="date" style={input} value={f.vendor_challan_date} onChange={e => setF({ ...f, vendor_challan_date: e.target.value })} /></Field>
        <Field label={`Good ${order.output_part_no} go to`}>
          <select style={input} value={f.to_warehouse} onChange={e => setF({ ...f, to_warehouse: e.target.value })}>
            {locations.map(w => <option key={w.id} value={w.id}>{w.code} — {w.name}</option>)}
          </select>
        </Field>
      </div>
      <div style={{ overflow: 'auto' }}>
        <table style={{ width: '100%', borderCollapse: 'collapse', border: `1px solid ${BORDER}` }}>
          <thead><tr><th style={th}>Challan</th><th style={th}>Batch / heat</th><th style={{ ...th, textAlign: 'right' }}>Pending</th>
            {COLS.map(([k, l]) => <th key={k} style={{ ...th, width: 92 }}>{l}</th>)}<th style={th}>Reason (if rejected)</th></tr></thead>
          <tbody>
            {rows.length === 0 ? <tr><td colSpan={9} style={{ ...td, textAlign: 'center', color: '#94a3b8', padding: 18 }}>Nothing pending.</td></tr>
              : rows.map((r, i) => {
                const bad = sumRow(r) > num(r.pending)
                return (
                  <tr key={r.id} style={{ background: bad ? '#fef2f2' : undefined }}>
                    <td style={td}><b>{r.challan_number}</b><div style={{ fontSize: 11, color: '#94a3b8' }}>{dateIN(r.challan_date)} · {r.days_out} d · <span style={{ fontFamily: 'monospace' }}>{r.part_no}</span></div></td>
                    <td style={td}>{r.batch_no || '—'}{r.heat_no && r.heat_no !== r.batch_no ? ` · ${r.heat_no}` : ''}</td>
                    <td style={{ ...td, textAlign: 'right', fontWeight: 600 }}>
                      {qty(r.pending)}
                      <div><button onClick={() => set(i, 'good_qty', String(num(r.pending)))} style={{ border: 'none', background: 'none', color: '#2563eb', fontSize: 11, cursor: 'pointer', padding: 0 }}>all good</button></div>
                    </td>
                    {COLS.map(([k]) => <td key={k} style={{ ...td, padding: '6px 4px' }}><input type="number" style={{ ...input, padding: '6px 7px' }} value={r[k]} onChange={e => set(i, k, e.target.value)} /></td>)}
                    <td style={{ ...td, padding: '6px 4px' }}><input style={{ ...input, padding: '6px 7px', minWidth: 150 }} value={r.reject_reason} onChange={e => set(i, 'reject_reason', e.target.value)} placeholder="e.g. bore oversize" /></td>
                  </tr>
                )
              })}
          </tbody>
        </table>
      </div>
      <div style={{ background: '#f8fafc', borderRadius: 8, padding: '10px 14px', margin: '12px 0', fontSize: 12.5, color: '#475569', lineHeight: 1.6 }}>
        <b>Good</b> pieces come in as {order.output_part_no}, costed at the material used (good + process loss) plus {money(order.rate)} each.
        {' '}<b>Spoiled by JW</b>: written off and a debit note is raised on the job worker, to adjust in their next bill.
        {' '}<b>Material defect</b> (e.g. casting blow holes): our material goes to rejected stock, same heat no.
        {' '}<b>Process loss</b>: normal loss, its cost is spread over the good pieces. <b>Unprocessed</b>: back to where it was sent from.
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 3fr', gap: 12 }}>
        <Field label="Scrap / chips returned (kg)"><input type="number" style={input} value={f.scrap_returned_kg} onChange={e => setF({ ...f, scrap_returned_kg: e.target.value })} /></Field>
        <Field label="Remarks"><input style={input} value={f.remarks} onChange={e => setF({ ...f, remarks: e.target.value })} /></Field>
      </div>
      <div style={{ fontSize: 13, marginBottom: 10 }}>Job-work charge: <b>{money(good * num(order.rate))}</b> + GST {Number(order.tax_pct)}%{jwr > 0 && <span style={{ color: '#b91c1c' }}> · debit note for {jwr} spoiled pcs</span>}</div>
      {err && <div style={{ color: '#b91c1c', fontSize: 13, marginBottom: 10 }}>{err}</div>}
      <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
        <button style={outlineBtn} onClick={onClose}>Cancel</button>
        <button style={primaryBtn} disabled={busy} onClick={submit}>{busy ? 'Posting…' : 'Post receipt'}</button>
      </div>
    </Modal>
  )
}
