// pages/shared/production/WOEditor.jsx — create a work order; then issue material, log shifts, send outside steps,
// receive finished pieces and close with a cost card.
import { Fragment, useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import api from '../../../api/axios'
import Toast from '../../../components/Toast'
import { BORDER, FONT, LABEL, PRIMARY, card, dangerBtn, dateIN, errorText, input, money, outlineBtn, primaryBtn, qty, td, th, today,
  Field, ItemPicker, Modal, Pill, Row, Tabs, Page, PageBanner, Card, Btn, ic, Loading } from '../erpUI'
import { useJobWorkers } from '../jobwork/jwUI'
import { PriorityTag, ProgressBar, WOStatus, n, pct, useOperators, useWorkCentres } from './prodUI'

export default function WOEditor({ role = 'employee' }) {
  const { id } = useParams()
  return id ? <WODetail id={id} role={role} /> : <WONew role={role} />
}

// ───────────────────────────── new
function WONew({ role }) {
  const navigate = useNavigate()
  const [f, setF] = useState({ item: null, quantity: '', priority: 'NORMAL', planned_start: today(), planned_end: '', sales_order_ref: '', remarks: '' })
  const [bom, setBom] = useState(null)
  const [toast, setToast] = useState(null)
  const [busy, setBusy] = useState(false)
  useEffect(() => {
    setBom(null)
    if (!f.item) return
    api.get('/engineering/boms/', { params: { item: f.item.id, status: 'ACTIVE' } })
      .then(r => { const b = (r.data?.results || r.data || [])[0]; if (!b) return setBom(false); return api.get(`/engineering/boms/${b.id}/`).then(x => setBom(x.data)) })
      .catch(() => setBom(false))
  }, [f.item])
  const create = async () => {
    if (!f.item || !n(f.quantity)) return setToast('Choose the item and quantity.')
    setBusy(true)
    try {
      const r = await api.post('/production/work-orders/', { item_id: f.item.id, quantity: f.quantity, priority: f.priority,
        planned_start: f.planned_start || null, planned_end: f.planned_end || null, sales_order_ref: f.sales_order_ref, remarks: f.remarks })
      navigate(`/${role}/production/work-orders/${r.data.id}`, { replace: true })
    } catch (e) { setToast(errorText(e)) } finally { setBusy(false) }
  }
  return (
    <Page>
      {toast && <Toast message={toast} onClose={() => setToast(null)} />}
      <PageBanner eyebrow="Production · New work order" title="New work order" subtitle="Materials and steps are copied from the item's active BOM revision. It starts as a draft."
        actions={<Btn variant="glass" icon={ic.back} onClick={() => navigate(-1)}>Back</Btn>} />
      <Card title="Order details" style={{ maxWidth: 1000 }}>
        <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr 1fr', gap: 14 }}>
          <Field label="Item to make *"><ItemPicker value={f.item} onChange={v => setF({ ...f, item: v })} params={{ is_manufactured: true, sellable: 'all' }} /></Field>
          <Field label="Quantity *"><input type="number" style={input} value={f.quantity} onChange={e => setF({ ...f, quantity: e.target.value })} /></Field>
          <Field label="Priority">
            <select style={input} value={f.priority} onChange={e => setF({ ...f, priority: e.target.value })}>
              {['LOW', 'NORMAL', 'HIGH', 'URGENT'].map(p => <option key={p} value={p}>{p[0] + p.slice(1).toLowerCase()}</option>)}
            </select>
          </Field>
          <Field label="Customer order / reference"><input style={input} value={f.sales_order_ref} onChange={e => setF({ ...f, sales_order_ref: e.target.value })} /></Field>
          <Field label="Start"><input type="date" style={input} value={f.planned_start} onChange={e => setF({ ...f, planned_start: e.target.value })} /></Field>
          <Field label="Due"><input type="date" style={input} value={f.planned_end} onChange={e => setF({ ...f, planned_end: e.target.value })} /></Field>
        </div>
        <Field label="Remarks"><input style={input} value={f.remarks} onChange={e => setF({ ...f, remarks: e.target.value })} /></Field>
        {bom === false && <div style={{ background: '#fffbeb', border: '1px solid #fde68a', color: '#92400e', borderRadius: 10, padding: '10px 14px', fontSize: 13, marginBottom: 14 }}>This item has no active BOM — activate one under Engineering first.</div>}
        {bom && (
          <div style={{ background: '#f8fafc', border: `1px solid ${BORDER}`, borderRadius: 12, padding: 16, marginBottom: 16, fontSize: 12.5, lineHeight: 1.7 }}>
            <b style={{ color: PRIMARY, fontSize: 13 }}>BOM rev {bom.revision}</b> · {bom.lines?.length} materials · {bom.operations?.length} steps
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16, marginTop: 8 }}>
              <div>{(bom.lines || []).map(l => <div key={l.id}><span style={{ fontFamily: 'monospace' }}>{l.part_no}</span> × {Number(l.quantity)}{Number(l.scrap_percent) ? ` (+${Number(l.scrap_percent)}%)` : ''}{n(f.quantity) ? <b> → {qty(n(l.quantity) * n(f.quantity) * (1 + n(l.scrap_percent) / 100) / n(bom.quantity || 1))}</b> : ''}</div>)}</div>
              <div>{(bom.operations || []).map(o => <div key={o.id}>Op {o.sequence} {o.name} <span style={{ color: '#94a3b8' }}>· {o.mode === 'IN_HOUSE' ? (o.work_centre_code || 'in-house') : o.mode === 'JOB_WORK' ? `job work${o.default_vendor_name ? ' · ' + o.default_vendor_name : ''}` : 'in-house or job work'}</span></div>)}</div>
            </div>
          </div>
        )}
        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8, borderTop: '1px solid #f1f5f9', paddingTop: 16 }}>
          <Btn onClick={() => navigate(-1)}>Cancel</Btn>
          <Btn variant="primary" icon={ic.save} disabled={busy || bom === false} onClick={create}>{busy ? 'Creating…' : 'Create draft'}</Btn>
        </div>
      </Card>
    </Page>
  )
}

// ───────────────────────────── detail
function WODetail({ id, role }) {
  const navigate = useNavigate()
  const [w, setW] = useState(null)
  const [tab, setTab] = useState('materials')
  const [hist, setHist] = useState({ movements: [], logs: [], receipts: [] })
  const [modal, setModal] = useState(null)
  const [toast, setToast] = useState(null)
  const isMgr = role === 'manager'

  const load = () => {
    api.get(`/production/work-orders/${id}/`).then(r => setW(r.data)).catch(e => setToast(errorText(e)))
    api.get(`/production/work-orders/${id}/history/`).then(r => setHist(r.data)).catch(() => {})
  }
  useEffect(load, [id])

  const act = async (path, confirmText, body) => {
    if (confirmText && !window.confirm(confirmText)) return
    try { await api.post(`/production/work-orders/${id}/${path}/`, body || {}); load() } catch (e) { setToast(errorText(e)) }
  }
  const remove = async () => {
    if (!window.confirm('Delete this draft?')) return
    try { await api.delete(`/production/work-orders/${id}/`); navigate(`/${role}/production/work-orders`) } catch (e) { setToast(errorText(e)) }
  }

  if (!w) return toast ? <Page><Card><div style={{ color: '#dc2626', fontSize: 13 }}>{toast}</div></Card></Page> : <Loading />
  const active = ['RELEASED', 'IN_PROGRESS', 'COMPLETED'].includes(w.status)
  const ih = w.operations.filter(o => o.mode === 'IN_HOUSE')
  const canReceive = active && w.routing !== 'all_jw'
  const readyToReceive = ih.length ? n(ih[ih.length - 1].good_qty) - hist.receipts.reduce((s, r) => s + n(r.good_qty) + n(r.scrap_qty), 0) : null

  return (
    <Page>
      {toast && <Toast message={toast} onClose={() => setToast(null)} />}
      <PageBanner
        eyebrow="Production · Work order"
        title={<>{w.wo_number}<WOStatus status={w.status} late={w.is_late} /><PriorityTag p={w.priority} /></>}
        subtitle={<><span style={{ fontFamily: 'monospace' }}>{w.part_no}</span> — {w.item_name} · BOM rev {w.bom_revision}</>}
        actions={<>
          <Btn variant="glass" icon={ic.back} onClick={() => navigate(`/${role}/production/work-orders`)}>Back</Btn>
          {isMgr && w.status === 'DRAFT' && <Btn variant="glass-danger" icon={ic.x} onClick={remove}>Delete draft</Btn>}
          {isMgr && w.status === 'DRAFT' && <Btn variant="white" icon={ic.send} onClick={() => act('release')}>Release to shop floor</Btn>}
          {isMgr && w.status === 'RELEASED' && <Btn variant="glass-danger" icon={ic.x} onClick={() => act('cancel', 'Cancel this work order?')}>Cancel</Btn>}
          {active && <Btn variant="glass" icon={ic.box} onClick={() => setModal('issue')}>Issue material</Btn>}
          {canReceive && <Btn variant="white" icon={ic.truck} onClick={() => setModal('receive')}>Receive {w.routing === 'trailing_jw' ? 'into WIP' : 'finished pieces'}</Btn>}
          {isMgr && active && <Btn variant={w.status === 'COMPLETED' ? 'success' : 'glass'} icon={ic.check} onClick={() => setModal('close')}>{w.status === 'COMPLETED' ? 'Close order' : 'Short-close'}</Btn>}
        </>}
      />

      <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1.2fr) minmax(0, 1fr)', gap: 20 }}>
        <Card title="Order details">
          <Info label="Quantity">{qty(w.quantity)}{isMgr && w.status === 'DRAFT' && <button style={{ ...outlineBtn, padding: '2px 10px', marginLeft: 10, fontSize: 12 }} onClick={() => setModal('edit')}>Edit</button>}</Info>
          <Info label="Planned">{dateIN(w.planned_start)} → {dateIN(w.planned_end)}</Info>
          {w.sales_order_ref && <Info label="For">{w.sales_order_ref}</Info>}
          {w.parent_number && <Info label="Made for"><a style={{ color: PRIMARY, cursor: 'pointer', fontWeight: 700 }} onClick={() => navigate(`/${role}/production/work-orders/${w.parent}`)}>{w.parent_number}</a></Info>}
          <Info label="Material from / output to">{w.issue_from_code || '—'} → {w.routing === 'trailing_jw' ? `WIP → job worker → ${w.output_to_code}` : w.output_to_code || '—'}</Info>
          <Info label="Routing">{{ none: 'No steps', in_house: 'All in-house', trailing_jw: 'In-house, then job work', all_jw: 'All by job workers', invalid: 'Needs fixing (job work in the middle)' }[w.routing]}</Info>
          {w.remarks && <Info label="Remarks">{w.remarks}</Info>}
          <Info label="Created">{dateIN(w.created_at)}{w.created_by_name ? ` by ${w.created_by_name}` : ''}{w.released_at ? ` · released ${dateIN(w.released_at)}` : ''}</Info>
          {w.children.length > 0 && <Info label="Sub-orders">{w.children.map(c => <a key={c.id} style={{ color: PRIMARY, cursor: 'pointer', marginRight: 10, fontWeight: 600 }} onClick={() => navigate(`/${role}/production/work-orders/${c.id}`)}>{c.wo_number} <span style={{ color: '#64748b', fontWeight: 400 }}>({qty(c.completed_qty)}/{qty(c.quantity)} · {c.status.toLowerCase().replace('_', ' ')})</span></a>)}</Info>}
        </Card>
        <Card title="Progress">
          <div style={{ fontSize: 26, fontWeight: 700, color: PRIMARY }}>{qty(w.completed_qty)} <span style={{ fontSize: 14, color: '#64748b', fontWeight: 500 }}>of {qty(w.quantity)} done</span></div>
          <div style={{ margin: '8px 0 12px' }}><ProgressBar done={w.completed_qty} scrap={w.scrapped_qty} total={w.quantity} /></div>
          {n(w.scrapped_qty) > 0 && <div style={{ fontSize: 12.5, color: '#b91c1c', marginBottom: 8 }}>{qty(w.scrapped_qty)} rejected along the way</div>}
          {w.operations.map(o => (
            <div key={o.id} style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 12.5, padding: '3px 0' }}>
              <div style={{ width: 210, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>Op {o.sequence} {o.name}</div>
              <div style={{ flex: 1 }}><ProgressBar done={o.good_qty} scrap={o.reject_qty} total={w.quantity} /></div>
              <div style={{ width: 70, textAlign: 'right' }}>{qty(o.good_qty)}</div>
            </div>
          ))}
        </Card>
      </div>

      <Tabs value={tab} onChange={setTab} tabs={[['materials', 'Materials'], ['operations', 'Steps'], ['logs', `Shift logs (${hist.logs.length})`],
        ['receipts', `Receipts (${hist.receipts.length})`], ['movements', 'Issues & returns'], ['cost', 'Cost & yield']]} />

      {tab === 'materials' && <MaterialsTab w={w} onIssue={() => setModal('issue')} onReturn={() => setModal('return')} active={active} isMgr={isMgr} reload={load} setToast={setToast} navigate={navigate} role={role} />}
      {tab === 'operations' && <OperationsTab w={w} isMgr={isMgr} active={active} reload={load} setToast={setToast} navigate={navigate} role={role} onLog={op => setModal({ log: op })} />}
      {tab === 'logs' && <LogsTable logs={hist.logs} />}
      {tab === 'receipts' && <ReceiptsTable receipts={hist.receipts} />}
      {tab === 'movements' && <MovementsTable movements={hist.movements} />}
      {tab === 'cost' && <CostTab id={id} />}

      {modal === 'issue' && <MoveModal w={w} kind="issue" onClose={() => setModal(null)} onDone={d => { setModal(null); load(); setToast(`${d.doc_no} posted.`) }} />}
      {modal === 'return' && <MoveModal w={w} kind="return" onClose={() => setModal(null)} onDone={d => { setModal(null); load(); setToast(`${d.doc_no} posted.`) }} />}
      {modal === 'receive' && <ReceiveModal w={w} ready={readyToReceive} onClose={() => setModal(null)} onDone={r => { setModal(null); load(); setTab('receipts'); setToast(`${r.receipt_number}: ${qty(r.good_qty)} pcs at ${money(r.unit_cost)} each.`) }} />}
      {modal === 'close' && <CloseModal w={w} onClose={() => setModal(null)} onDone={() => { setModal(null); load(); setTab('cost') }} />}
      {modal === 'edit' && <EditModal w={w} onClose={() => setModal(null)} onDone={() => { setModal(null); load() }} />}
      {modal?.log && <LogModal op={modal.log} w={w} onClose={() => setModal(null)} onDone={() => { setModal(null); load(); setToast('Shift log saved.') }} />}
    </Page>
  )
}

function Info({ label, children }) {
  return <div style={{ display: 'flex', gap: 12, padding: '7px 0', fontSize: 13, borderBottom: '1px solid #f1f5f9' }}><div style={{ width: 170, color: LABEL, flexShrink: 0, fontSize: 12, fontWeight: 600, textTransform: 'uppercase', letterSpacing: '.04em', paddingTop: 1 }}>{label}</div><div style={{ color: '#1e293b', minWidth: 0 }}>{children}</div></div>
}

// ───────────────────────────── materials
function MaterialsTab({ w, onIssue, onReturn, active, isMgr, reload, setToast, navigate, role }) {
  const [short, setShort] = useState(null)
  const [open, setOpen] = useState({})
  useEffect(() => {
    if (['DRAFT', 'RELEASED', 'IN_PROGRESS'].includes(w.status)) api.get(`/production/work-orders/${w.id}/shortage/`).then(r => setShort(r.data)).catch(() => {})
  }, [w])
  const shortRows = (short || []).filter(r => n(r.short) > 0)
  const makeChildren = async () => {
    try { const r = await api.post(`/production/work-orders/${w.id}/create-children/`); setToast(`Created ${r.data.created.map(c => c.wo_number).join(', ') || 'nothing (already planned)'}`); reload() } catch (e) { setToast(errorText(e)) }
  }
  const anyWip = w.materials.some(m => n(m.in_wip) > 0)
  return (
    <>
      {shortRows.length > 0 && (
        <div style={{ background: '#fffbeb', border: '1px solid #fde68a', borderRadius: 12, padding: '12px 16px', marginBottom: 20, fontSize: 13 }}>
          <b style={{ color: '#92400e' }}>Not enough in stores:</b>
          {shortRows.map(r => (
            <div key={r.material_id} style={{ marginTop: 4 }}>
              <span style={{ fontFamily: 'monospace' }}>{r.part_no}</span> — need {qty(r.to_issue)}, have {qty(r.available)}, short <b>{qty(r.short)}</b>
              {r.action === 'make' ? <span style={{ color: '#1d4ed8' }}> · make it{n(r.child_orders_qty) ? ` (${qty(r.child_orders_qty)} already on sub-orders)` : ''}</span> : <span style={{ color: '#b45309' }}> · buy it (raise a PO)</span>}
            </div>
          ))}
          {isMgr && shortRows.some(r => r.action === 'make' && n(r.short) > n(r.child_orders_qty)) && <button style={{ ...primaryBtn, marginTop: 10, padding: '6px 14px' }} onClick={makeChildren}>Create sub-work-orders for the parts we make</button>}
        </div>
      )}
      <div style={{ ...card, overflow: 'auto' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, padding: '14px 20px', borderBottom: `1px solid ${BORDER}` }}>
          <h2 style={{ margin: 0, fontSize: 15, fontWeight: 700, color: PRIMARY }}>Materials</h2>
          <div style={{ display: 'flex', gap: 8 }}>
            {active && anyWip && <Btn icon={ic.undo} onClick={onReturn}>Return unused</Btn>}
            {active && <Btn variant="primary" icon={ic.box} onClick={onIssue}>Issue material</Btn>}
          </div>
        </div>
        <table style={{ width: '100%', borderCollapse: 'collapse' }}>
          <thead><tr><th style={th}>Material</th><th style={{ ...th, textAlign: 'right' }}>Per piece</th><th style={{ ...th, textAlign: 'right' }}>Required</th>
            <th style={{ ...th, textAlign: 'right' }}>Issued</th><th style={{ ...th, textAlign: 'right' }}>Used</th><th style={{ ...th, textAlign: 'right' }}>Returned</th>
            <th style={{ ...th, textAlign: 'right' }}>Written off</th><th style={{ ...th, textAlign: 'right' }}>In WIP</th><th style={{ ...th, textAlign: 'right' }}>Still to issue</th></tr></thead>
          <tbody>
            {w.materials.map(m => (
              <Fragment key={m.id}>
                <Row onClick={m.batches.length ? () => setOpen(o => ({ ...o, [m.id]: !o[m.id] })) : undefined}>
                  <td style={td}>{m.batches.length ? (open[m.id] ? '▾ ' : '▸ ') : ''}<span style={{ fontFamily: 'monospace', color: PRIMARY }}>{m.part_no}</span><div style={{ fontSize: 11.5, color: '#64748b' }}>{m.item_name}{!m.is_stockable && ' · not stocked'}</div></td>
                  <td style={{ ...td, textAlign: 'right' }}>{qty(m.qty_per_piece)}{n(m.scrap_percent) ? <div style={{ fontSize: 11, color: '#94a3b8' }}>+{n(m.scrap_percent)}%</div> : null}</td>
                  <td style={{ ...td, textAlign: 'right' }}>{qty(m.required_qty)}</td>
                  <td style={{ ...td, textAlign: 'right', color: n(m.issued_qty) - n(m.returned_qty) > n(m.required_qty) ? '#c2410c' : undefined }}>{qty(m.issued_qty)}</td>
                  <td style={{ ...td, textAlign: 'right' }}>{qty(m.consumed_qty)}</td><td style={{ ...td, textAlign: 'right' }}>{qty(m.returned_qty)}</td>
                  <td style={{ ...td, textAlign: 'right', color: n(m.written_off_qty) ? '#b91c1c' : undefined }}>{qty(m.written_off_qty)}</td>
                  <td style={{ ...td, textAlign: 'right', fontWeight: 600 }}>{qty(m.in_wip)}</td>
                  <td style={{ ...td, textAlign: 'right', color: n(m.to_issue) ? '#1d4ed8' : '#15803d' }}>{m.is_stockable ? qty(m.to_issue) : '—'}</td>
                </Row>
                {open[m.id] && m.batches.map((b, i) => (
                  <tr key={m.id + '-' + i} style={{ background: '#f8fafc', fontSize: 12 }}>
                    <td style={{ ...td, paddingLeft: 34 }}>Batch {b.batch_no || '—'}{b.heat_no && b.heat_no !== b.batch_no ? ` · heat ${b.heat_no}` : ''}</td><td style={td} /><td style={td} />
                    <td style={{ ...td, textAlign: 'right' }}>{qty(b.issued)}</td><td style={{ ...td, textAlign: 'right' }}>{qty(b.consumed)}</td>
                    <td style={{ ...td, textAlign: 'right' }}>{qty(b.returned)}</td><td style={{ ...td, textAlign: 'right' }}>{qty(b.written_off)}</td>
                    <td style={{ ...td, textAlign: 'right' }}>{qty(b.in_wip)}</td><td style={td} />
                  </tr>
                ))}
              </Fragment>
            ))}
          </tbody>
        </table>
        <div style={{ padding: '8px 14px 14px', fontSize: 12, color: '#94a3b8' }}>Material is used from WIP when finished pieces are received (BOM quantity per piece, oldest batch first). Anything left at closing is returned or written off — that difference is your excess use.</div>
      </div>
    </>
  )
}

function MoveModal({ w, kind, onClose, onDone }) {
  const issue = kind === 'issue'
  const [rows, setRows] = useState([])
  const [locs, setLocs] = useState([])
  const [wh, setWh] = useState(w.issue_from || '')
  const [err, setErr] = useState('')
  const [busy, setBusy] = useState(false)
  useEffect(() => { api.get('/stock/warehouses/', { params: { kind: 'STORES', active: 'true' } }).then(r => setLocs(r.data || [])) }, [])
  useEffect(() => {
    if (issue) {
      api.get(`/production/work-orders/${w.id}/issue-plan/`, { params: { warehouse: wh || undefined } }).then(r => {
        setRows(r.data.flatMap(p => p.batches.length ? p.batches.map(b => ({ material: p.material, part_no: p.part_no, short: p.short, to_issue: p.to_issue, ...b, quantity: n(b.suggested) ? String(n(b.suggested)) : '' }))
          : [{ material: p.material, part_no: p.part_no, short: p.short, to_issue: p.to_issue, batch: null, batch_no: '', available: 0, quantity: '', none: true }]))
      }).catch(e => setErr(errorText(e)))
    } else {
      setRows(w.materials.flatMap(m => m.batches.filter(b => n(b.in_wip) > 0).map(b => ({ material: m.id, part_no: m.part_no, batch: b.batch, batch_no: b.batch_no, heat_no: b.heat_no, available: b.in_wip, quantity: '' }))))
    }
  }, [wh])
  const set = (i, v) => setRows(rs => rs.map((r, j) => j === i ? { ...r, quantity: v } : r))
  const submit = async () => {
    setErr('')
    const lines = rows.filter(r => n(r.quantity) > 0)
    if (!lines.length) return setErr('Enter quantities.')
    const over = lines.find(r => n(r.quantity) > n(r.available))
    if (over) return setErr(`${over.part_no} ${over.batch_no}: only ${qty(over.available)} available.`)
    setBusy(true)
    try {
      const r = await api.post(`/production/work-orders/${w.id}/${issue ? 'issue' : 'return'}/`, { warehouse: wh || null, lines: lines.map(r => ({ material: r.material, batch: r.batch, quantity: r.quantity })) })
      onDone(r.data)
    } catch (e) { setErr(errorText(e)) } finally { setBusy(false) }
  }
  return (
    <Modal title={issue ? `Issue material to ${w.wo_number}` : `Return unused material from ${w.wo_number}`} onClose={onClose} width={820}>
      <Field label={issue ? 'Issue from' : 'Return to'}>
        <select style={{ ...input, maxWidth: 320 }} value={wh} onChange={e => setWh(e.target.value)}>
          {locs.map(l => <option key={l.id} value={l.id}>{l.code} — {l.name}</option>)}
        </select>
      </Field>
      {issue && <div style={{ fontSize: 12.5, color: '#64748b', marginBottom: 8 }}>Filled with what is still to issue, oldest batch first. Change as needed.</div>}
      <table style={{ width: '100%', borderCollapse: 'collapse', border: `1px solid ${BORDER}` }}>
        <thead><tr><th style={th}>Material</th><th style={th}>Batch / heat</th><th style={{ ...th, textAlign: 'right' }}>{issue ? 'In stock' : 'In WIP'}</th>{issue && <th style={{ ...th, textAlign: 'right' }}>To issue</th>}<th style={{ ...th, width: 120 }}>{issue ? 'Issue' : 'Return'}</th></tr></thead>
        <tbody>
          {rows.length === 0 ? <tr><td colSpan={5} style={{ ...td, textAlign: 'center', color: '#94a3b8', padding: 18 }}>{issue ? 'Nothing to issue.' : 'Nothing in WIP for this order.'}</td></tr>
            : rows.map((r, i) => (
              <tr key={i}>
                <td style={td}><span style={{ fontFamily: 'monospace', fontSize: 12 }}>{r.part_no}</span></td>
                <td style={td}>{r.none ? <span style={{ color: '#b91c1c' }}>None in stock</span> : <>{r.batch_no || '—'}{r.heat_no && r.heat_no !== r.batch_no ? ` · ${r.heat_no}` : ''}</>}</td>
                <td style={{ ...td, textAlign: 'right' }}>{qty(r.available)}</td>
                {issue && <td style={{ ...td, textAlign: 'right' }}>{qty(r.to_issue)}{n(r.short) > 0 && <div style={{ fontSize: 11, color: '#b91c1c' }}>short {qty(r.short)}</div>}</td>}
                <td style={td}>{!r.none && <input type="number" style={input} value={r.quantity} onChange={e => set(i, e.target.value)} />}</td>
              </tr>
            ))}
        </tbody>
      </table>
      {err && <div style={{ color: '#b91c1c', fontSize: 13, margin: '10px 0' }}>{err}</div>}
      <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8, marginTop: 14 }}>
        <button style={outlineBtn} onClick={onClose}>Cancel</button>
        <button style={primaryBtn} disabled={busy} onClick={submit}>{busy ? 'Posting…' : issue ? 'Issue' : 'Return'}</button>
      </div>
    </Modal>
  )
}

// ───────────────────────────── steps
function OperationsTab({ w, isMgr, active, reload, setToast, navigate, role, onLog }) {
  const vendors = useJobWorkers()
  const editable = isMgr && ['DRAFT', 'RELEASED'].includes(w.status)
  const setOp = async (op, body) => {
    try { await api.post(`/production/work-orders/${w.id}/set-operation/`, { operation: op.id, ...body }); reload() } catch (e) { setToast(errorText(e)) }
  }
  const send = async op => {
    try {
      const r = await api.post(`/production/work-orders/${w.id}/send-job-work/`, { operation: op.id })
      navigate(`/${role}/jobwork/orders/${r.data.id}`)
    } catch (e) { setToast(errorText(e)) }
  }
  return (
    <div style={{ ...card, overflow: 'auto' }}>
      {w.routing === 'invalid' && <div style={{ padding: '12px 16px', color: '#b91c1c', fontSize: 13 }}>A job-work step has in-house steps after it. Make it in-house on this order, or split the stage into its own semi-finished item.</div>}
      <table style={{ width: '100%', borderCollapse: 'collapse' }}>
        <thead><tr><th style={th}>Step</th><th style={th}>Done by</th><th style={{ ...th, textAlign: 'right' }}>Std / pc</th><th style={{ ...th, textAlign: 'right' }}>Good</th>
          <th style={{ ...th, textAlign: 'right' }}>Rejected</th><th style={{ ...th, textAlign: 'right' }}>Time</th><th style={{ ...th, textAlign: 'right' }}>Cost so far</th><th style={th} /></tr></thead>
        <tbody>
          {w.operations.length === 0 ? <tr><td colSpan={8} style={{ ...td, textAlign: 'center', color: '#94a3b8', padding: 24 }}>The BOM has no routing steps.</td></tr>
            : w.operations.map(o => (
              <tr key={o.id}>
                <td style={td}><b>Op {o.sequence}</b> {o.name}<div style={{ fontSize: 11, color: '#94a3b8' }}>{o.process_name}</div></td>
                <td style={td}>
                  {editable && o.can_outsource ? (
                    <select style={{ ...input, padding: '5px 8px', maxWidth: 150 }} value={o.mode} onChange={e => setOp(o, { mode: e.target.value })}>
                      <option value="IN_HOUSE">In-house</option><option value="JOB_WORK">Job work</option>
                    </select>
                  ) : <Pill value={o.mode === 'IN_HOUSE' ? 'APPROVED' : 'SENT'} label={o.mode === 'IN_HOUSE' ? 'IN-HOUSE' : 'JOB WORK'} />}
                  <div style={{ fontSize: 12, marginTop: 4 }}>
                    {o.mode === 'IN_HOUSE' ? (o.work_centre_code || '—') : editable ? (
                      <select style={{ ...input, padding: '4px 8px', maxWidth: 220, fontSize: 12 }} value={o.vendor || ''} onChange={e => setOp(o, { vendor: e.target.value || null })}>
                        <option value="">— job worker —</option>{vendors.map(v => <option key={v.id} value={v.id}>{v.name}</option>)}
                      </select>
                    ) : (o.vendor_name || <span style={{ color: '#b91c1c' }}>no job worker</span>)}
                  </div>
                </td>
                <td style={{ ...td, textAlign: 'right' }}>{o.mode === 'IN_HOUSE' ? `${Number(o.std_minutes_per_piece)} min` : money(o.job_work_rate)}<div style={{ fontSize: 11, color: '#94a3b8' }}>{money(o.std_cost_per_piece)}</div></td>
                <td style={{ ...td, textAlign: 'right', fontWeight: 600 }}>{qty(o.good_qty)}</td>
                <td style={{ ...td, textAlign: 'right', color: n(o.reject_qty) ? '#b91c1c' : undefined }}>{qty(o.reject_qty)}</td>
                <td style={{ ...td, textAlign: 'right' }}>{o.mode === 'IN_HOUSE' ? `${qty(o.actual_minutes)} min` : '—'}</td>
                <td style={{ ...td, textAlign: 'right' }}>{money(o.actual_cost)}</td>
                <td style={{ ...td, whiteSpace: 'nowrap' }}>
                  {active && o.mode === 'IN_HOUSE' && <button style={{ ...outlineBtn, padding: '5px 12px' }} onClick={() => onLog(o)}>Log production</button>}
                  {active && o.mode === 'JOB_WORK' && <button style={{ ...outlineBtn, padding: '5px 12px' }} onClick={() => send(o)}>Send to job worker</button>}
                  {o.job_work_orders.map(j => (
                    <div key={j.id} style={{ fontSize: 11.5, marginTop: 4 }}>
                      <a style={{ color: PRIMARY, cursor: 'pointer', fontWeight: 600 }} onClick={() => navigate(`/${role}/jobwork/orders/${j.id}`)}>{j.jwo_number}</a>
                      <span style={{ color: '#64748b' }}> · sent {qty(j.sent)}, back {qty(j.good)}{n(j.pending) ? `, with JW ${qty(j.pending)}` : ''}</span>
                    </div>
                  ))}
                </td>
              </tr>
            ))}
        </tbody>
      </table>
      <div style={{ padding: '8px 14px 14px', fontSize: 12, color: '#94a3b8' }}>
        Each step can pass only what the step before it passed. Job-work steps create a job-work order linked to this work order; send and receive the goods there.
      </div>
    </div>
  )
}

function LogModal({ op, w, onClose, onDone }) {
  const operators = useOperators()
  const wcs = useWorkCentres()
  const [f, setF] = useState({ log_date: today(), shift: 'GENERAL', operator: '', work_centre: op.work_centre || '', good_qty: '', reject_qty: '', reject_reason: '', minutes: '', remarks: '' })
  const [err, setErr] = useState('')
  const [busy, setBusy] = useState(false)
  const stdMin = n(op.std_minutes_per_piece) * (n(f.good_qty) + n(f.reject_qty))
  const save = async () => {
    setBusy(true); setErr('')
    try {
      await api.post('/production/logs/', { operation: op.id, ...f, operator: f.operator || null, work_centre: f.work_centre || null,
        good_qty: f.good_qty || 0, reject_qty: f.reject_qty || 0, minutes: f.minutes || 0 })
      onDone()
    } catch (e) { setErr(errorText(e)) } finally { setBusy(false) }
  }
  return (
    <Modal title={`${w.wo_number} · Op ${op.sequence} ${op.name}`} onClose={onClose} width={640}>
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 12 }}>
        <Field label="Date"><input type="date" style={input} value={f.log_date} onChange={e => setF({ ...f, log_date: e.target.value })} /></Field>
        <Field label="Shift"><select style={input} value={f.shift} onChange={e => setF({ ...f, shift: e.target.value })}>{['GENERAL', 'A', 'B', 'C'].map(s => <option key={s} value={s}>{s === 'GENERAL' ? 'General' : `Shift ${s}`}</option>)}</select></Field>
        <Field label="Machine / work centre"><select style={input} value={f.work_centre} onChange={e => setF({ ...f, work_centre: e.target.value })}><option value="">—</option>{wcs.map(c => <option key={c.id} value={c.id}>{c.code}</option>)}</select></Field>
      </div>
      <Field label="Operator" hint={operators.length ? '' : 'Add operators as employees under HR & People.'}>
        <select style={input} value={f.operator} onChange={e => setF({ ...f, operator: e.target.value })}><option value="">—</option>{operators.map(o => <option key={o.id} value={o.id}>{o.name} ({o.code}){o.department ? ` · ${o.department}` : ''}</option>)}</select>
      </Field>
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 12 }}>
        <Field label="Good pieces"><input type="number" style={input} value={f.good_qty} onChange={e => setF({ ...f, good_qty: e.target.value })} /></Field>
        <Field label="Rejected pieces"><input type="number" style={input} value={f.reject_qty} onChange={e => setF({ ...f, reject_qty: e.target.value })} /></Field>
        <Field label="Time spent (minutes)" hint={stdMin ? `Standard: ${stdMin.toFixed(0)} min` : ''}><input type="number" style={input} value={f.minutes} onChange={e => setF({ ...f, minutes: e.target.value })} /></Field>
      </div>
      {n(f.reject_qty) > 0 && <Field label="Reason for rejection *"><input style={input} value={f.reject_reason} onChange={e => setF({ ...f, reject_reason: e.target.value })} placeholder="e.g. thread damage, seat leak" /></Field>}
      <Field label="Remarks"><input style={input} value={f.remarks} onChange={e => setF({ ...f, remarks: e.target.value })} /></Field>
      <div style={{ fontSize: 12.5, color: '#64748b', marginBottom: 10 }}>Done so far: {qty(op.good_qty)} good, {qty(op.reject_qty)} rejected of {qty(w.quantity)}.</div>
      {err && <div style={{ color: '#b91c1c', fontSize: 13, marginBottom: 10 }}>{err}</div>}
      <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}><button style={outlineBtn} onClick={onClose}>Cancel</button><button style={primaryBtn} disabled={busy} onClick={save}>{busy ? 'Saving…' : 'Save log'}</button></div>
    </Modal>
  )
}

// ───────────────────────────── receive / close / edit
function ReceiveModal({ w, ready, onClose, onDone }) {
  const [locs, setLocs] = useState([])
  const [f, setF] = useState({ receipt_date: today(), good_qty: ready && ready > 0 ? String(ready) : '', scrap_qty: '', scrap_reason: '', warehouse: w.output_to || '', batch_no: '', remarks: '' })
  const [err, setErr] = useState('')
  const [busy, setBusy] = useState(false)
  useEffect(() => { api.get('/stock/warehouses/', { params: { active: 'true' } }).then(r => setLocs((r.data || []).filter(l => ['STORES', 'FINISHED'].includes(l.kind)))) }, [])
  const save = async () => {
    setBusy(true); setErr('')
    try {
      const r = await api.post(`/production/work-orders/${w.id}/receive/`, { ...f, good_qty: f.good_qty || 0, scrap_qty: f.scrap_qty || 0, warehouse: f.warehouse || null })
      onDone(r.data)
    } catch (e) { setErr(errorText(e)) } finally { setBusy(false) }
  }
  const trailing = w.routing === 'trailing_jw'
  return (
    <Modal title={`Receive ${w.part_no}`} onClose={onClose} width={600}>
      {ready !== null && <div style={{ fontSize: 13, color: '#475569', marginBottom: 10 }}><b>{qty(Math.max(ready, 0))}</b> pieces have passed the last in-house step and are not yet received.</div>}
      {trailing && <div style={{ background: '#eff6ff', borderRadius: 8, padding: '8px 12px', fontSize: 12.5, color: '#1e40af', marginBottom: 12 }}>The remaining steps are job work, so these pieces go into WIP; then use "Send to job worker" on the Steps tab.</div>}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
        <Field label="Date"><input type="date" style={input} value={f.receipt_date} onChange={e => setF({ ...f, receipt_date: e.target.value })} /></Field>
        {!trailing && <Field label="Into"><select style={input} value={f.warehouse} onChange={e => setF({ ...f, warehouse: e.target.value })}>{locs.map(l => <option key={l.id} value={l.id}>{l.code} — {l.name}</option>)}</select></Field>}
        <Field label="Good pieces"><input type="number" style={input} value={f.good_qty} onChange={e => setF({ ...f, good_qty: e.target.value })} /></Field>
        <Field label="Rejected at final inspection" hint="Material is used, nothing comes in"><input type="number" style={input} value={f.scrap_qty} onChange={e => setF({ ...f, scrap_qty: e.target.value })} /></Field>
        {w.item_tracking === 'BATCH' && <Field label="Batch no." hint="Blank = automatic (WO number)"><input style={input} value={f.batch_no} onChange={e => setF({ ...f, batch_no: e.target.value })} /></Field>}
      </div>
      {n(f.scrap_qty) > 0 && <Field label="Reason *"><input style={input} value={f.scrap_reason} onChange={e => setF({ ...f, scrap_reason: e.target.value })} /></Field>}
      <div style={{ fontSize: 12, color: '#94a3b8', marginBottom: 10 }}>Costed at the material actually used + standard in-house conversion + overhead.</div>
      {err && <div style={{ color: '#b91c1c', fontSize: 13, marginBottom: 10 }}>{err}</div>}
      <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}><button style={outlineBtn} onClick={onClose}>Cancel</button><button style={primaryBtn} disabled={busy} onClick={save}>{busy ? 'Posting…' : 'Receive'}</button></div>
    </Modal>
  )
}

function CloseModal({ w, onClose, onDone }) {
  const [left, setLeft] = useState(null)
  const [err, setErr] = useState('')
  const [busy, setBusy] = useState(false)
  useEffect(() => { api.get(`/production/work-orders/${w.id}/leftovers/`).then(r => setLeft(r.data)).catch(e => setErr(errorText(e))) }, [w.id])
  const returnAll = async () => {
    setBusy(true); setErr('')
    try {
      await api.post(`/production/work-orders/${w.id}/return/`, { lines: left.map(l => ({ material: l.material, batch: l.batch, quantity: l.quantity })) })
      setLeft([])
    } catch (e) { setErr(errorText(e)) } finally { setBusy(false) }
  }
  const close = async writeOff => {
    setBusy(true); setErr('')
    try { await api.post(`/production/work-orders/${w.id}/close/`, { write_off: writeOff }); onDone() } catch (e) { setErr(errorText(e)) } finally { setBusy(false) }
  }
  const short = n(w.completed_qty) < n(w.quantity)
  return (
    <Modal title={`Close ${w.wo_number}`} onClose={onClose} width={680}>
      {short && <div style={{ background: '#fffbeb', borderRadius: 8, padding: '8px 12px', fontSize: 13, color: '#92400e', marginBottom: 12 }}>Only {qty(w.completed_qty)} of {qty(w.quantity)} are done. Closing now ends the order short.</div>}
      {left === null ? <div style={{ color: '#94a3b8' }}>Checking WIP…</div> : left.length === 0 ? (
        <div style={{ fontSize: 13, marginBottom: 14 }}>No material of this order is left in WIP. The cost card will be frozen.</div>
      ) : (
        <>
          <div style={{ fontSize: 13, marginBottom: 8 }}>Still in WIP for this order:</div>
          <table style={{ width: '100%', borderCollapse: 'collapse', border: `1px solid ${BORDER}`, marginBottom: 12 }}>
            <thead><tr><th style={th}>Material</th><th style={th}>Batch</th><th style={{ ...th, textAlign: 'right' }}>Qty</th><th style={{ ...th, textAlign: 'right' }}>Value</th></tr></thead>
            <tbody>{left.map((l, i) => <tr key={i}><td style={td}><span style={{ fontFamily: 'monospace', fontSize: 12 }}>{l.part_no}</span></td><td style={td}>{l.batch_no || '—'}</td><td style={{ ...td, textAlign: 'right' }}>{qty(l.quantity)}</td><td style={{ ...td, textAlign: 'right' }}>{money(l.value)}</td></tr>)}</tbody>
          </table>
          <div style={{ fontSize: 12.5, color: '#64748b', marginBottom: 12 }}>Return what is physically there and reusable. Anything you write off is counted as excess use / process loss on this order.</div>
        </>
      )}
      {err && <div style={{ color: '#b91c1c', fontSize: 13, marginBottom: 10 }}>{err}</div>}
      <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8, flexWrap: 'wrap' }}>
        <button style={outlineBtn} onClick={onClose}>Cancel</button>
        {left?.length > 0 && <button style={outlineBtn} disabled={busy} onClick={returnAll}>Return all to stores</button>}
        {left?.length > 0 && <button style={dangerBtn} disabled={busy} onClick={() => close(true)}>Write off and close</button>}
        {left?.length === 0 && <button style={primaryBtn} disabled={busy} onClick={() => close(false)}>Close order</button>}
      </div>
    </Modal>
  )
}

function EditModal({ w, onClose, onDone }) {
  const [f, setF] = useState({ quantity: w.quantity, priority: w.priority, planned_start: w.planned_start || '', planned_end: w.planned_end || '', sales_order_ref: w.sales_order_ref, remarks: w.remarks })
  const [err, setErr] = useState('')
  const save = () => api.patch(`/production/work-orders/${w.id}/`, { ...f, planned_start: f.planned_start || null, planned_end: f.planned_end || null }).then(onDone).catch(e => setErr(errorText(e)))
  return (
    <Modal title={`Edit ${w.wo_number}`} onClose={onClose}>
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
        <Field label="Quantity"><input type="number" style={input} value={f.quantity} onChange={e => setF({ ...f, quantity: e.target.value })} /></Field>
        <Field label="Priority"><select style={input} value={f.priority} onChange={e => setF({ ...f, priority: e.target.value })}>{['LOW', 'NORMAL', 'HIGH', 'URGENT'].map(p => <option key={p}>{p}</option>)}</select></Field>
        <Field label="Start"><input type="date" style={input} value={f.planned_start} onChange={e => setF({ ...f, planned_start: e.target.value })} /></Field>
        <Field label="Due"><input type="date" style={input} value={f.planned_end} onChange={e => setF({ ...f, planned_end: e.target.value })} /></Field>
      </div>
      <Field label="Customer order / reference"><input style={input} value={f.sales_order_ref} onChange={e => setF({ ...f, sales_order_ref: e.target.value })} /></Field>
      <Field label="Remarks"><input style={input} value={f.remarks} onChange={e => setF({ ...f, remarks: e.target.value })} /></Field>
      {err && <div style={{ color: '#b91c1c', fontSize: 13, marginBottom: 10 }}>{err}</div>}
      <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}><button style={outlineBtn} onClick={onClose}>Cancel</button><button style={primaryBtn} onClick={save}>Save</button></div>
    </Modal>
  )
}

// ───────────────────────────── history tables
export function LogsTable({ logs, onDelete, showWo, bare }) {
  return (
    <div style={bare ? { overflow: 'auto', borderRadius: 10 } : { ...card, overflow: 'auto' }}>
      <table style={{ width: '100%', borderCollapse: 'collapse' }}>
        <thead><tr><th style={th}>Date</th><th style={th}>Shift</th>{showWo && <th style={th}>Work order</th>}<th style={th}>Step</th><th style={th}>Operator</th><th style={th}>Machine</th>
          <th style={{ ...th, textAlign: 'right' }}>Good</th><th style={{ ...th, textAlign: 'right' }}>Rejected</th><th style={{ ...th, textAlign: 'right' }}>Minutes</th><th style={{ ...th, textAlign: 'right' }}>Std min</th><th style={th}>Remarks</th>{onDelete && <th style={th} />}</tr></thead>
        <tbody>
          {logs.length === 0 ? <tr><td colSpan={12} style={{ ...td, textAlign: 'center', color: '#94a3b8', padding: 24 }}>No shift logs.</td></tr>
            : logs.map(l => (
              <tr key={l.id}>
                <td style={td}>{dateIN(l.log_date)}</td><td style={td}>{l.shift === 'GENERAL' ? 'Gen' : l.shift}</td>
                {showWo && <td style={td}><b>{l.wo_number}</b><div style={{ fontSize: 11, color: '#94a3b8', fontFamily: 'monospace' }}>{l.part_no}</div></td>}
                <td style={td}>Op {l.op_sequence} {l.op_name}</td><td style={td}>{l.operator_name || '—'}</td><td style={td}>{l.work_centre_code || '—'}</td>
                <td style={{ ...td, textAlign: 'right' }}>{qty(l.good_qty)}</td>
                <td style={{ ...td, textAlign: 'right', color: n(l.reject_qty) ? '#b91c1c' : undefined }} title={l.reject_reason}>{qty(l.reject_qty)}</td>
                <td style={{ ...td, textAlign: 'right', color: n(l.minutes) > n(l.std_minutes) * 1.15 ? '#c2410c' : undefined }}>{qty(l.minutes)}</td>
                <td style={{ ...td, textAlign: 'right', color: '#94a3b8' }}>{qty(l.std_minutes)}</td>
                <td style={{ ...td, fontSize: 12 }}>{[l.reject_reason, l.remarks].filter(Boolean).join(' · ') || '—'}</td>
                {onDelete && <td style={td}><Btn small variant="danger" onClick={() => onDelete(l)}>Delete</Btn></td>}
              </tr>
            ))}
        </tbody>
      </table>
    </div>
  )
}

function ReceiptsTable({ receipts }) {
  const navigate = useNavigate()
  const base = `/${window.location.pathname.split('/')[1]}`
  return (
    <div style={{ ...card, overflow: 'auto' }}>
      <table style={{ width: '100%', borderCollapse: 'collapse' }}>
        <thead><tr><th style={th}>Receipt</th><th style={th}>Date</th><th style={th}>Into</th><th style={th}>Batch</th><th style={{ ...th, textAlign: 'right' }}>Good</th>
          <th style={{ ...th, textAlign: 'right' }}>Rejected</th><th style={{ ...th, textAlign: 'right' }}>Material</th><th style={{ ...th, textAlign: 'right' }}>Conversion</th>
          <th style={{ ...th, textAlign: 'right' }}>Overhead</th><th style={{ ...th, textAlign: 'right' }}>Cost / pc</th><th style={th}>Final QC</th></tr></thead>
        <tbody>
          {receipts.length === 0 ? <tr><td colSpan={11} style={{ ...td, textAlign: 'center', color: '#94a3b8', padding: 24 }}>Nothing received yet.</td></tr>
            : receipts.map(r => (
              <tr key={r.id}>
                <td style={{ ...td, fontWeight: 700, color: PRIMARY }}>{r.receipt_number}</td><td style={td}>{dateIN(r.receipt_date)}</td><td style={td}>{r.warehouse_code}</td>
                <td style={td}>{r.batch_no || '—'}{r.heat_no ? ` · heat ${r.heat_no}` : ''}</td>
                <td style={{ ...td, textAlign: 'right', fontWeight: 600 }}>{qty(r.good_qty)}</td>
                <td style={{ ...td, textAlign: 'right' }} title={r.scrap_reason}>{qty(r.scrap_qty)}</td>
                <td style={{ ...td, textAlign: 'right' }}>{money(r.material_value)}</td><td style={{ ...td, textAlign: 'right' }}>{money(r.conversion_value)}</td>
                <td style={{ ...td, textAlign: 'right' }}>{money(r.overhead_value)}</td><td style={{ ...td, textAlign: 'right', fontWeight: 600 }}>{money(r.unit_cost)}</td>
                <td style={{ ...td, fontSize: 12 }}>{r.qc_lot ? (
                  <a style={{ color: '#2563eb', cursor: 'pointer' }} onClick={() => navigate(`${base}/quality/lots/${r.qc_lot.id}`)}>
                    {r.qc_lot.lot_no}<div style={{ color: '#64748b' }}>{r.qc_lot.status === 'DECIDED' ? `${qty(r.qc_lot.accepted_qty)} ok · ${qty(r.qc_lot.rejected_qty)} rej` : 'in quarantine'}</div>
                  </a>) : '—'}</td>
              </tr>
            ))}
        </tbody>
      </table>
    </div>
  )
}

function MovementsTable({ movements }) {
  return (
    <div style={{ ...card, overflow: 'auto' }}>
      <table style={{ width: '100%', borderCollapse: 'collapse' }}>
        <thead><tr><th style={th}>Document</th><th style={th}>Date</th><th style={th}>Type</th><th style={th}>Location</th><th style={th}>Lines</th><th style={th}>By</th></tr></thead>
        <tbody>
          {movements.length === 0 ? <tr><td colSpan={6} style={{ ...td, textAlign: 'center', color: '#94a3b8', padding: 24 }}>No material issued yet.</td></tr>
            : movements.map(m => (
              <tr key={m.id}>
                <td style={{ ...td, fontWeight: 700, color: PRIMARY }}>{m.doc_no}</td><td style={td}>{dateIN(m.posted_on)}</td>
                <td style={td}><Pill value={m.kind === 'ISSUE' ? 'SENT' : 'RECEIVED'} label={m.kind === 'ISSUE' ? 'ISSUE' : 'RETURN'} /></td><td style={td}>{m.warehouse_code}</td>
                <td style={{ ...td, fontSize: 12 }}>{m.lines.map(l => `${l.part_no}${l.batch_no ? ' [' + l.batch_no + ']' : ''} × ${qty(l.quantity)}`).join(', ')}</td>
                <td style={td}>{m.created_by_name}</td>
              </tr>
            ))}
        </tbody>
      </table>
    </div>
  )
}

// ───────────────────────────── cost & yield
function CostTab({ id }) {
  const [c, setC] = useState(null)
  useEffect(() => { api.get(`/production/work-orders/${id}/cost-card/`).then(r => setC(r.data)).catch(() => setC(false)) }, [id])
  if (c === null) return <div style={{ color: '#94a3b8' }}>Loading…</div>
  if (c === false) return <div style={{ color: '#b91c1c' }}>Could not load the cost card.</div>
  const varColor = v => (n(v) > 0.5 ? '#b91c1c' : n(v) < -0.5 ? '#15803d' : undefined)
  return (
    <>
      <div style={{ fontSize: 12.5, color: '#64748b', marginBottom: 10 }}>
        {c.final ? 'Final — frozen when the order was closed.' : 'Live — material still in WIP is not counted until it is used, returned or written off.'}
        {' '}Standard is for the {qty(c.good)} good pieces made. Overhead {Number(c.overhead_percent)}%.
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: '1.1fr 1fr', gap: 16 }}>
        <div style={{ ...card, overflow: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse' }}>
            <thead><tr><th style={th}>Cost</th><th style={{ ...th, textAlign: 'right' }}>Standard</th><th style={{ ...th, textAlign: 'right' }}>Actual</th><th style={{ ...th, textAlign: 'right' }}>Variance</th></tr></thead>
            <tbody>
              {c.summary.map(s => (
                <tr key={s.head} style={{ fontWeight: s.head === 'Total' ? 700 : 400 }}>
                  <td style={td}>{s.head}</td><td style={{ ...td, textAlign: 'right' }}>{money(s.standard)}</td><td style={{ ...td, textAlign: 'right' }}>{money(s.actual)}</td>
                  <td style={{ ...td, textAlign: 'right', color: varColor(s.variance) }}>{n(s.variance) > 0 ? '+' : ''}{money(s.variance)}</td>
                </tr>
              ))}
              <tr><td style={td}>Per good piece</td><td style={{ ...td, textAlign: 'right' }}>{money(c.per_piece?.standard)}</td><td style={{ ...td, textAlign: 'right', fontWeight: 700 }}>{money(c.per_piece?.actual)}</td><td style={td} /></tr>
              {n(c.recovered_from_job_workers) > 0 && <tr><td style={td} colSpan={2}>Recovered from job workers (debit notes)</td><td style={{ ...td, textAlign: 'right', color: '#15803d' }}>{money(c.recovered_from_job_workers)}</td><td style={td} /></tr>}
            </tbody>
          </table>
        </div>
        <div style={{ ...card, padding: 18, fontSize: 13 }}>
          <div style={{ fontSize: 15, fontWeight: 700, color: PRIMARY, marginBottom: 12 }}>Output</div>
          <div>Good: <b>{qty(c.good)}</b> of {qty(c.quantity)} ({pct(c.completion_pct)})</div>
          <div>Rejected along the way: <b style={{ color: n(c.scrapped) ? '#b91c1c' : undefined }}>{qty(c.scrapped)}</b></div>
          <div>Output yield: <b>{pct(c.output_yield_pct)}</b></div>
        </div>
      </div>
      <div style={{ ...card, overflow: 'auto' }}>
        <div style={{ padding: '14px 20px', fontSize: 15, fontWeight: 700, color: PRIMARY, borderBottom: `1px solid ${BORDER}` }}>Material use against the BOM</div>
        <table style={{ width: '100%', borderCollapse: 'collapse' }}>
          <thead><tr><th style={th}>Material</th><th style={{ ...th, textAlign: 'right' }}>Net need</th><th style={{ ...th, textAlign: 'right' }}>Allowed (+scrap %)</th>
            <th style={{ ...th, textAlign: 'right' }}>Actually used</th><th style={{ ...th, textAlign: 'right' }}>Over / under</th><th style={{ ...th, textAlign: 'right' }}>Yield</th>
            <th style={{ ...th, textAlign: 'right' }}>Std value</th><th style={{ ...th, textAlign: 'right' }}>Actual value</th></tr></thead>
          <tbody>
            {c.materials.map(m => (
              <tr key={m.material_id}>
                <td style={td}><span style={{ fontFamily: 'monospace', fontSize: 12 }}>{m.part_no}</span>{m.batches.length > 0 && <div style={{ fontSize: 11, color: '#94a3b8' }}>{m.batches.map(b => b.heat_no || b.batch_no).filter(Boolean).join(', ')}</div>}</td>
                <td style={{ ...td, textAlign: 'right' }}>{qty(m.net_need)}</td><td style={{ ...td, textAlign: 'right' }}>{qty(m.std_qty)}</td>
                <td style={{ ...td, textAlign: 'right', fontWeight: 600 }}>{qty(m.used)}{n(m.in_wip) > 0 && !c.final && <div style={{ fontSize: 11, color: '#94a3b8' }}>+{qty(m.in_wip)} in WIP</div>}</td>
                <td style={{ ...td, textAlign: 'right', color: varColor(m.usage_variance) }}>{n(m.usage_variance) > 0 ? '+' : ''}{qty(m.usage_variance)}{m.usage_variance_pct !== null && <span style={{ fontSize: 11 }}> ({pct(m.usage_variance_pct)})</span>}</td>
                <td style={{ ...td, textAlign: 'right' }}>{pct(m.yield_pct)}</td>
                <td style={{ ...td, textAlign: 'right' }}>{money(m.std_value)}</td><td style={{ ...td, textAlign: 'right' }}>{money(m.actual_value)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div style={{ ...card, overflow: 'auto' }}>
        <div style={{ padding: '14px 20px', fontSize: 15, fontWeight: 700, color: PRIMARY, borderBottom: `1px solid ${BORDER}` }}>Steps</div>
        <table style={{ width: '100%', borderCollapse: 'collapse' }}>
          <thead><tr><th style={th}>Step</th><th style={th}>Where</th><th style={{ ...th, textAlign: 'right' }}>Good</th><th style={{ ...th, textAlign: 'right' }}>Rejected</th>
            <th style={{ ...th, textAlign: 'right' }}>Yield</th><th style={{ ...th, textAlign: 'right' }}>Std min</th><th style={{ ...th, textAlign: 'right' }}>Actual min</th>
            <th style={{ ...th, textAlign: 'right' }}>Efficiency</th><th style={{ ...th, textAlign: 'right' }}>Std cost</th><th style={{ ...th, textAlign: 'right' }}>Actual cost</th></tr></thead>
          <tbody>
            {c.operations.map(o => (
              <tr key={o.sequence}>
                <td style={td}>Op {o.sequence} {o.name}</td><td style={td}>{o.where || '—'}</td>
                <td style={{ ...td, textAlign: 'right' }}>{qty(o.good)}</td><td style={{ ...td, textAlign: 'right', color: n(o.rejected) ? '#b91c1c' : undefined }}>{qty(o.rejected)}</td>
                <td style={{ ...td, textAlign: 'right' }}>{pct(o.yield_pct)}</td>
                <td style={{ ...td, textAlign: 'right' }}>{o.std_minutes === null ? '—' : qty(o.std_minutes)}</td><td style={{ ...td, textAlign: 'right' }}>{o.actual_minutes === null ? '—' : qty(o.actual_minutes)}</td>
                <td style={{ ...td, textAlign: 'right', color: o.efficiency_pct !== null && n(o.efficiency_pct) < 85 ? '#c2410c' : undefined }}>{pct(o.efficiency_pct)}</td>
                <td style={{ ...td, textAlign: 'right' }}>{money(o.std_cost)}</td><td style={{ ...td, textAlign: 'right' }}>{money(o.actual_cost)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  )
}
