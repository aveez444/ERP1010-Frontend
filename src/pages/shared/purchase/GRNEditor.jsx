// pages/shared/purchase/GRNEditor.jsx — receive goods against a PO, submit into quarantine, then inspect.
// Routes: /:role/purchase/grns/new?po=<id>  and  /:role/purchase/grns/:id
import { useCallback, useEffect, useState } from 'react'
import { useNavigate, useParams, useSearchParams } from 'react-router-dom'
import api from '../../../api/axios'
import Toast from '../../../components/Toast'
import { useAuth } from '../../../auth/AuthContext'
import {
  FONT, PRIMARY, LABEL, money, qty, dateIN, today, errorText, input, th, td, card, primaryBtn, outlineBtn, dangerBtn,
  PageHeader, Field, Pill, useWarehouses,
} from '../engineering/engUI'

export default function GRNEditor({ role = 'employee' }) {
  const { id } = useParams()
  const isNew = !id
  const [sp] = useSearchParams()
  const navigate = useNavigate()
  const { user } = useAuth()
  const isManager = user?.role === 'manager'
  const stores = useWarehouses({ kind: 'STORES', active: 'true' })

  const [grn, setGrn] = useState(null)
  const [po, setPo] = useState(null)
  const [openPos, setOpenPos] = useState([])
  const [head, setHead] = useState({ received_date: today(), dc_number: '', dc_date: '', vehicle_number: '', warehouse: '', remarks: '' })
  const [lines, setLines] = useState([])
  const [inspect, setInspect] = useState({})
  const [busy, setBusy] = useState(false)
  const [toast, setToast] = useState(null)

  const loadPo = useCallback(async poId => {
    if (!poId) { setPo(null); setLines([]); return }
    try {
      const r = await api.get(`/purchase/purchase-orders/${poId}/`)
      setPo(r.data)
      setLines(r.data.items.filter(i => Number(i.pending_qty) > 0).map(i => ({
        po_item: i.id, item: i.item, item_code: i.item_code, item_name: i.item_name, uom: i.uom, is_stockable: i.is_stockable,
        ordered: i.quantity, pending: i.pending_qty, received_qty: String(Number(i.pending_qty)), batch_number: '', heat_no: '', mtc_ref: '',
      })))
    } catch (e) { setToast(errorText(e)) }
  }, [])

  useEffect(() => {
    if (!isNew) return
    api.get('/purchase/purchase-orders/', { params: { status: 'APPROVED,SENT,PARTIALLY_RECEIVED', page_size: 200 } })
      .then(r => setOpenPos(r.data?.results || r.data || [])).catch(() => {})
    if (sp.get('po')) loadPo(sp.get('po'))
  }, [isNew, sp, loadPo])

  const loadGrn = useCallback(() => {
    if (isNew) return
    api.get(`/purchase/grns/${id}/`).then(r => {
      setGrn(r.data)
      setInspect(Object.fromEntries(r.data.items.map(i => [i.id, { accepted_qty: String(Number(i.received_qty)), rejected_qty: '0', rejection_reason: '' }])))
    }).catch(e => setToast(errorText(e)))
  }, [id, isNew])
  useEffect(() => { loadGrn() }, [loadGrn])

  const setLine = (i, patch) => setLines(ls => ls.map((l, j) => (j === i ? { ...l, ...patch } : l)))

  const create = async () => {
    if (!po) { setToast('Choose the purchase order.'); return }
    setBusy(true)
    try {
      const r = await api.post('/purchase/grns/', {
        po: po.id, vendor: po.vendor, received_date: head.received_date, dc_number: head.dc_number, dc_date: head.dc_date || null,
        vehicle_number: head.vehicle_number, warehouse: head.warehouse || null, remarks: head.remarks,
        items: lines.filter(l => Number(l.received_qty) > 0).map(l => ({
          po_item: l.po_item, item: l.item, received_qty: l.received_qty, uom: l.uom,
          batch_number: l.batch_number, heat_no: l.heat_no, mtc_ref: l.mtc_ref,
        })),
      })
      navigate(`/${role}/purchase/grns/${r.data.id}`, { replace: true })
    } catch (e) { setToast(errorText(e)) } finally { setBusy(false) }
  }

  const post = async (action, body, confirmText) => {
    if (confirmText && !window.confirm(confirmText)) return
    setBusy(true)
    try {
      const r = await api.post(`/purchase/grns/${id}/${action}/`, body || {})
      if (r.data?.id) { setGrn(r.data); setToast(action === 'submit' ? 'Goods taken into quarantine stock' : action === 'inspect' ? 'Inspection saved — stock updated' : 'Done') } else loadGrn()
    } catch (e) { setToast(errorText(e)) } finally { setBusy(false) }
  }

  const setInsp = (itemId, field, value) => setInspect(s => {
    const row = { ...s[itemId], [field]: value }
    const rec = Number(grn.items.find(i => i.id === itemId).received_qty)
    if (field === 'accepted_qty') row.rejected_qty = String(Math.max(0, +(rec - Number(value || 0)).toFixed(3)))
    if (field === 'rejected_qty') row.accepted_qty = String(Math.max(0, +(rec - Number(value || 0)).toFixed(3)))
    return { ...s, [itemId]: row }
  })

  // ── new GRN
  if (isNew) {
    return (
      <div style={{ fontFamily: FONT }}>
        {toast && <Toast message={toast} onClose={() => setToast(null)} />}
        <PageHeader title="Receive goods (new GRN)" subtitle="Enter what actually arrived. Record the heat number and MTC for castings and forgings.">
          <button style={outlineBtn} onClick={() => navigate(`/${role}/purchase/grns`)}>Back</button>
          <button style={primaryBtn} disabled={busy || !po} onClick={create}>{busy ? 'Saving…' : 'Save GRN (draft)'}</button>
        </PageHeader>
        <div style={{ ...card, padding: 20, display: 'grid', gridTemplateColumns: '2fr 1fr 1fr 1fr', gap: 14 }}>
          <Field label="Purchase order *">
            <select style={input} value={po?.id || ''} onChange={e => loadPo(e.target.value)}>
              <option value="">Choose PO…</option>{openPos.map(p => <option key={p.id} value={p.id}>{p.po_number} — {p.vendor_name}</option>)}
            </select>
          </Field>
          <Field label="Received on"><input style={input} type="date" value={head.received_date} onChange={e => setHead(h => ({ ...h, received_date: e.target.value }))} /></Field>
          <Field label="Vendor DC no."><input style={input} value={head.dc_number} onChange={e => setHead(h => ({ ...h, dc_number: e.target.value }))} /></Field>
          <Field label="DC date"><input style={input} type="date" value={head.dc_date} onChange={e => setHead(h => ({ ...h, dc_date: e.target.value }))} /></Field>
          <Field label="Vehicle no."><input style={input} value={head.vehicle_number} onChange={e => setHead(h => ({ ...h, vehicle_number: e.target.value }))} /></Field>
          <Field label="Accepted goods go to">
            <select style={input} value={head.warehouse} onChange={e => setHead(h => ({ ...h, warehouse: e.target.value }))}>
              <option value="">Default stores</option>{stores.map(w => <option key={w.id} value={w.id}>{w.code} — {w.name}</option>)}
            </select>
          </Field>
          <div style={{ gridColumn: 'span 2' }}><Field label="Remarks"><input style={input} value={head.remarks} onChange={e => setHead(h => ({ ...h, remarks: e.target.value }))} /></Field></div>
        </div>
        {po && (
          <div style={{ ...card, overflow: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse' }}>
              <thead><tr><th style={th}>Item</th><th style={{ ...th, textAlign: 'right' }}>Ordered</th><th style={{ ...th, textAlign: 'right' }}>Pending</th>
                <th style={th}>Received now</th><th style={th}>Unit</th><th style={th}>Batch / lot no.</th><th style={th}>Heat no.</th><th style={th}>MTC no.</th></tr></thead>
              <tbody>{lines.length === 0 ? <tr><td colSpan={8} style={{ ...td, textAlign: 'center', color: '#94a3b8', padding: 24 }}>Nothing pending on this PO.</td></tr>
                : lines.map((l, i) => (
                  <tr key={l.po_item}>
                    <td style={td}><div style={{ fontFamily: 'monospace', color: PRIMARY, fontWeight: 600 }}>{l.item_code}</div><div style={{ fontSize: 12, color: '#64748b' }}>{l.item_name}</div>{l.is_stockable === false && <div style={{ fontSize: 11, color: '#b45309', fontWeight: 600 }}>Service — not stocked</div>}</td>
                    <td style={{ ...td, textAlign: 'right' }}>{qty(l.ordered)}</td><td style={{ ...td, textAlign: 'right' }}>{qty(l.pending)}</td>
                    <td style={td}><input style={{ ...input, minWidth: 80, textAlign: 'right' }} type="number" min="0" step="0.001" value={l.received_qty} onChange={e => setLine(i, { received_qty: e.target.value })} /></td>
                    <td style={td}>{l.uom}</td>
                    <td style={td}><input style={{ ...input, minWidth: 110 }} placeholder="auto if blank" value={l.batch_number} onChange={e => setLine(i, { batch_number: e.target.value })} /></td>
                    <td style={td}><input style={{ ...input, minWidth: 90 }} value={l.heat_no} onChange={e => setLine(i, { heat_no: e.target.value })} /></td>
                    <td style={td}><input style={{ ...input, minWidth: 90 }} value={l.mtc_ref} onChange={e => setLine(i, { mtc_ref: e.target.value })} /></td>
                  </tr>
                ))}</tbody>
            </table>
          </div>
        )}
      </div>
    )
  }

  // ── existing GRN
  if (!grn) return <div style={{ fontFamily: FONT, color: '#94a3b8' }}>Loading…</div>
  const s = grn.status
  return (
    <div style={{ fontFamily: FONT }}>
      {toast && <Toast message={toast} onClose={() => setToast(null)} />}
      <PageHeader title={grn.grn_number} subtitle={`${grn.vendor_name} · PO ${grn.po_number || '—'} · received ${dateIN(grn.received_date)}`}>
        <button style={outlineBtn} onClick={() => navigate(`/${role}/purchase/grns`)}>Back</button>
        <Pill value={s} label={s === 'QC_PENDING' ? 'AWAITING INSPECTION' : s === 'STOCK_UPDATED' ? 'INSPECTED' : undefined} />
        {s === 'DRAFT' && <button style={primaryBtn} disabled={busy} onClick={() => post('submit', null, 'Take these goods into stock (quarantine until inspected)?')}>Submit — take into stock</button>}
        {s === 'DRAFT' && isManager && <button style={dangerBtn} disabled={busy} onClick={() => post('cancel', null, 'Cancel this GRN?')}>Cancel</button>}
        {s === 'QC_PENDING' && <button style={{ ...primaryBtn, background: '#15803d' }} disabled={busy} onClick={() => post('inspect', { items: grn.items.map(i => ({ id: i.id, ...inspect[i.id] })) })}>Save inspection</button>}
      </PageHeader>

      {s === 'QC_PENDING' && (
        <div style={{ ...card, padding: '12px 16px', background: '#fffbeb', border: '1px solid #fde68a', fontSize: 13, color: '#92400e' }}>
          Goods are in quarantine. Enter accepted and rejected quantities for every line. Accepted goes to stores; rejected goes to the rejected location and a debit note is raised for the vendor.
        </div>
      )}

      <div style={{ ...card, overflow: 'auto' }}>
        <table style={{ width: '100%', borderCollapse: 'collapse' }}>
          <thead><tr>
            <th style={th}>Item</th><th style={th}>Batch</th><th style={th}>Heat / MTC</th><th style={{ ...th, textAlign: 'right' }}>Received</th>
            <th style={th}>Unit</th><th style={{ ...th, textAlign: 'right' }}>Cost</th>
            <th style={th}>Accepted</th><th style={th}>Rejected</th><th style={th}>Rejection reason</th>
          </tr></thead>
          <tbody>{grn.items.map(i => {
            const ins = inspect[i.id] || {}
            const editing = s === 'QC_PENDING'
            return (
              <tr key={i.id}>
                <td style={td}><div style={{ fontFamily: 'monospace', color: PRIMARY, fontWeight: 600 }}>{i.item_code}</div><div style={{ fontSize: 12, color: '#64748b' }}>{i.item_name}</div>{i.is_stockable === false && <div style={{ fontSize: 11, color: '#b45309', fontWeight: 600 }}>Service — not stocked</div>}</td>
                <td style={td}>{i.batch_number || '—'}</td>
                <td style={td}>{i.heat_no || '—'}{i.mtc_ref && <div style={{ fontSize: 11.5, color: '#94a3b8' }}>MTC {i.mtc_ref}</div>}</td>
                <td style={{ ...td, textAlign: 'right', fontWeight: 700 }}>{qty(i.received_qty)}</td><td style={td}>{i.uom}</td>
                <td style={{ ...td, textAlign: 'right' }}>{Number(i.unit_cost) ? money(i.unit_cost) : '—'}</td>
                <td style={td}>{editing ? <input style={{ ...input, minWidth: 80, textAlign: 'right' }} type="number" min="0" step="0.001" value={ins.accepted_qty} onChange={e => setInsp(i.id, 'accepted_qty', e.target.value)} />
                  : <b style={{ color: '#15803d' }}>{s === 'STOCK_UPDATED' ? qty(i.accepted_qty) : '—'}</b>}</td>
                <td style={td}>{editing ? <input style={{ ...input, minWidth: 80, textAlign: 'right' }} type="number" min="0" step="0.001" value={ins.rejected_qty} onChange={e => setInsp(i.id, 'rejected_qty', e.target.value)} />
                  : <b style={{ color: Number(i.rejected_qty) ? '#b91c1c' : '#cbd5e1' }}>{s === 'STOCK_UPDATED' ? qty(i.rejected_qty) : '—'}</b>}</td>
                <td style={td}>{editing ? <input style={{ ...input, minWidth: 160 }} placeholder={Number(ins.rejected_qty) ? 'Required' : ''} disabled={!Number(ins.rejected_qty)} value={ins.rejection_reason} onChange={e => setInsp(i.id, 'rejection_reason', e.target.value)} />
                  : i.rejection_reason || '—'}</td>
              </tr>
            )
          })}</tbody>
        </table>
      </div>
      <div style={{ ...card, padding: 20, display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 14, fontSize: 13 }}>
        <div><div style={{ color: LABEL }}>Vendor DC</div>{grn.dc_number || '—'} {grn.dc_date && `· ${dateIN(grn.dc_date)}`}</div>
        <div><div style={{ color: LABEL }}>Vehicle</div>{grn.vehicle_number || '—'}</div>
        <div><div style={{ color: LABEL }}>Received by</div>{grn.received_by_name || '—'}</div>
        <div><div style={{ color: LABEL }}>Inspected by</div>{grn.inspected_by_name || '—'} {grn.inspected_at && `· ${dateIN(grn.inspected_at)}`}</div>
        {grn.remarks && <div style={{ gridColumn: 'span 4' }}><div style={{ color: LABEL }}>Remarks</div>{grn.remarks}</div>}
      </div>
      {s === 'STOCK_UPDATED' && grn.items.some(i => Number(i.rejected_qty) > 0) && (
        <div style={{ fontSize: 13, color: '#475569' }}>
          Rejected lines have open debit notes — see <span style={{ color: PRIMARY, fontWeight: 600, cursor: 'pointer' }} onClick={() => navigate(`/${role}/purchase/debit-notes`)}>Debit Notes</span>.
        </div>
      )}
    </div>
  )
}
