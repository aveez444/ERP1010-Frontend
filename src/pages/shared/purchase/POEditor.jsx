// pages/shared/purchase/POEditor.jsx — create / view / edit a purchase order and move it through its statuses.
import { useCallback, useEffect, useMemo, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import api from '../../../api/axios'
import Toast from '../../../components/Toast'
import { useAuth } from '../../../auth/AuthContext'
import {
  FONT, PRIMARY, BORDER, LABEL, money, qty, dateIN, errorText, input, th, td, card, primaryBtn, outlineBtn, dangerBtn,
  PageHeader, Field, ItemPicker, Pill, useVendors,
} from '../engineering/engUI'

const blank = () => ({ key: Math.random(), item: null, quantity: '', uom: '', unit_price: '', discount_pct: '0', tax_pct: '18', hsn_code: '', item_description: '' })

export default function POEditor({ role = 'employee' }) {
  const { id } = useParams()
  const isNew = !id
  const navigate = useNavigate()
  const { user } = useAuth()
  const isManager = user?.role === 'manager'
  const vendors = useVendors()
  const [po, setPo] = useState(null)
  const [vendor, setVendor] = useState('')
  const [deliveryDate, setDeliveryDate] = useState('')
  const [paymentTerms, setPaymentTerms] = useState('')
  const [notes, setNotes] = useState('')
  const [lines, setLines] = useState([blank()])
  const [grns, setGrns] = useState([])
  const [busy, setBusy] = useState(false)
  const [toast, setToast] = useState(null)

  const editable = isNew || ['DRAFT', 'PENDING_APPROVAL'].includes(po?.status)

  const fill = useCallback(d => {
    setPo(d)
    setVendor(d.vendor || '')
    setDeliveryDate(d.delivery_date || '')
    setPaymentTerms(d.payment_terms || '')
    setNotes(d.notes || '')
    setLines(d.items.map(i => ({
      key: i.id, item: { id: i.item, part_no: i.item_code, name: i.item_name }, quantity: String(i.quantity), uom: i.uom,
      unit_price: String(i.unit_price), discount_pct: String(i.discount_pct), tax_pct: String(i.tax_pct), hsn_code: i.hsn_code || '',
      item_description: i.item_description || '', received_qty: i.received_qty, pending_qty: i.pending_qty,
    })))
  }, [])

  const load = useCallback(() => {
    if (isNew) return
    api.get(`/purchase/purchase-orders/${id}/`).then(r => fill(r.data)).catch(e => setToast(errorText(e)))
    api.get('/purchase/grns/', { params: { po: id } }).then(r => setGrns(r.data?.results || r.data || [])).catch(() => {})
  }, [id, isNew, fill])
  useEffect(() => { load() }, [load])

  const setLine = (i, patch) => setLines(ls => ls.map((l, j) => (j === i ? { ...l, ...patch } : l)))
  const pickItem = async (i, it) => {
    setLine(i, { item: it, uom: it.unit_symbol || '' })
    try {
      const r = await api.get(`/products/${it.id}/`)
      setLine(i, {
        uom: r.data.purchase_unit_symbol || r.data.unit_symbol || '',
        unit_price: r.data.default_purchase_price ? String(r.data.default_purchase_price) : '',
        hsn_code: r.data.hsn_code || '',
      })
    } catch { /* keep defaults */ }
  }

  const totals = useMemo(() => lines.reduce((acc, l) => {
    const base = Number(l.quantity || 0) * Number(l.unit_price || 0) * (1 - Number(l.discount_pct || 0) / 100)
    const tax = base * Number(l.tax_pct || 0) / 100
    return { sub: acc.sub + base, tax: acc.tax + tax }
  }, { sub: 0, tax: 0 }), [lines])

  const save = async () => {
    if (!vendor) { setToast('Choose the vendor.'); return }
    setBusy(true)
    const payload = {
      vendor, delivery_date: deliveryDate || null, payment_terms: paymentTerms, notes,
      items: lines.filter(l => l.item).map(l => ({
        item: l.item.id, quantity: l.quantity, uom: l.uom || 'NOS', unit_price: l.unit_price || 0,
        discount_pct: l.discount_pct || 0, tax_pct: l.tax_pct || 0, hsn_code: l.hsn_code, item_description: l.item_description,
      })),
    }
    try {
      const r = isNew ? await api.post('/purchase/purchase-orders/', payload) : await api.patch(`/purchase/purchase-orders/${id}/`, payload)
      setToast('Purchase order saved')
      if (isNew) navigate(`/${role}/purchase/orders/${r.data.id}`, { replace: true })
      else fill(r.data)
    } catch (e) { setToast(errorText(e)) } finally { setBusy(false) }
  }

  const act = async (path, body, confirmText) => {
    if (confirmText && !window.confirm(confirmText)) return
    setBusy(true)
    try {
      const r = await api.post(`/purchase/purchase-orders/${id}/${path}/`, body || {})
      if (r.data?.id) fill(r.data); else load()
    } catch (e) { setToast(errorText(e)) } finally { setBusy(false) }
  }

  const cancel = () => {
    const reason = window.prompt('Reason for cancelling this PO?')
    if (reason) act('cancel', { reason })
  }

  const status = po?.status
  return (
    <div style={{ fontFamily: FONT }}>
      {toast && <Toast message={toast} onClose={() => setToast(null)} />}
      <PageHeader title={isNew ? 'New Purchase Order' : po?.po_number || ''} subtitle={!isNew && po ? `${po.vendor_name} · ${dateIN(po.po_date)}` : 'Draft first; send for approval when ready.'}>
        <button style={outlineBtn} onClick={() => navigate(`/${role}/purchase/orders`)}>Back</button>
        {status && <Pill value={status} />}
        {editable && <button style={primaryBtn} disabled={busy} onClick={save}>{busy ? 'Saving…' : 'Save'}</button>}
        {status === 'DRAFT' && <button style={outlineBtn} disabled={busy} onClick={() => act('submit-for-approval')}>Send for approval</button>}
        {status === 'PENDING_APPROVAL' && isManager && <button style={{ ...primaryBtn, background: '#15803d' }} disabled={busy} onClick={() => act('approve')}>Approve</button>}
        {status === 'APPROVED' && isManager && <button style={outlineBtn} disabled={busy} onClick={() => act('send-to-vendor')}>Mark sent to vendor</button>}
        {['APPROVED', 'SENT', 'PARTIALLY_RECEIVED'].includes(status) && (
          <button style={primaryBtn} onClick={() => navigate(`/${role}/purchase/grns/new?po=${id}`)}>Receive goods (GRN)</button>
        )}
        {status && !['RECEIVED', 'CANCELLED'].includes(status) && isManager && <button style={dangerBtn} disabled={busy} onClick={cancel}>Cancel PO</button>}
      </PageHeader>

      <div style={{ ...card, padding: 20, display: 'grid', gridTemplateColumns: '2fr 1fr 1.5fr', gap: 16 }}>
        <Field label="Vendor *">
          <select style={input} value={vendor} disabled={!isNew} onChange={e => setVendor(e.target.value)}>
            <option value="">Choose vendor…</option>{vendors.map(v => <option key={v.id} value={v.id}>{v.name}</option>)}
          </select>
        </Field>
        <Field label="Delivery by"><input style={input} type="date" value={deliveryDate} disabled={!editable} onChange={e => setDeliveryDate(e.target.value)} /></Field>
        <Field label="Payment terms"><input style={input} value={paymentTerms} disabled={!editable} onChange={e => setPaymentTerms(e.target.value)} placeholder="e.g. 30 days from GRN" /></Field>
      </div>

      <div style={{ ...card, overflowX: editable ? 'visible' : 'auto' }}>
        <div style={{ padding: '14px 18px', borderBottom: `1px solid ${BORDER}`, display: 'flex', justifyContent: 'space-between' }}>
          <h3 style={{ margin: 0, fontSize: 15, color: PRIMARY }}>Items</h3>
          {editable && <button style={outlineBtn} onClick={() => setLines(ls => [...ls, blank()])}>+ Add item</button>}
        </div>
        <table style={{ width: '100%', borderCollapse: 'collapse' }}>
          <thead><tr>
            <th style={th}>Item</th><th style={{ ...th, textAlign: 'right' }}>Qty</th><th style={th}>Unit</th><th style={{ ...th, textAlign: 'right' }}>Rate</th>
            <th style={{ ...th, textAlign: 'right' }}>Disc %</th><th style={{ ...th, textAlign: 'right' }}>GST %</th><th style={th}>HSN</th>
            <th style={{ ...th, textAlign: 'right' }}>Amount</th>{!editable && <th style={{ ...th, textAlign: 'right' }}>Received</th>}{editable && <th style={th} />}
          </tr></thead>
          <tbody>{lines.map((l, i) => {
            const amt = Number(l.quantity || 0) * Number(l.unit_price || 0) * (1 - Number(l.discount_pct || 0) / 100)
            const box = (field, w, extra = {}) => editable
              ? <input style={{ ...input, minWidth: w, textAlign: extra.align || 'left' }} type={extra.type || 'text'} step={extra.step} value={l[field]} onChange={e => setLine(i, { [field]: e.target.value })} />
              : <span style={{ display: 'block', textAlign: extra.align || 'left' }}>{extra.type === 'number' ? qty(l[field]) : l[field] || '—'}</span>
            return (
              <tr key={l.key}>
                <td style={{ ...td, minWidth: 260 }}>
                  {editable ? <ItemPicker value={l.item} onChange={v => pickItem(i, v)} params={{ is_purchasable: true }} />
                    : <><div style={{ fontFamily: 'monospace', color: PRIMARY, fontWeight: 600 }}>{l.item?.part_no}</div><div style={{ fontSize: 12, color: '#64748b' }}>{l.item?.name}</div></>}
                </td>
                <td style={td}>{box('quantity', 80, { type: 'number', step: '0.001', align: 'right' })}</td>
                <td style={td}>{box('uom', 60)}</td>
                <td style={td}>{box('unit_price', 90, { type: 'number', step: '0.01', align: 'right' })}</td>
                <td style={td}>{box('discount_pct', 60, { type: 'number', step: '0.01', align: 'right' })}</td>
                <td style={td}>{box('tax_pct', 60, { type: 'number', step: '0.01', align: 'right' })}</td>
                <td style={td}>{box('hsn_code', 90)}</td>
                <td style={{ ...td, textAlign: 'right', fontWeight: 600 }}>{money(amt)}</td>
                {!editable && <td style={{ ...td, textAlign: 'right' }}>{qty(l.received_qty)} / {qty(l.quantity)}</td>}
                {editable && <td style={td}><button style={{ background: 'none', border: 'none', color: '#ef4444', fontSize: 18, cursor: 'pointer' }} onClick={() => setLines(ls => (ls.length > 1 ? ls.filter((_, j) => j !== i) : [blank()]))}>×</button></td>}
              </tr>
            )
          })}</tbody>
        </table>
        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 28, padding: '14px 18px', fontSize: 13.5 }}>
          <span>Sub-total <b>{money(totals.sub)}</b></span><span>GST <b>{money(totals.tax)}</b></span>
          <span style={{ color: PRIMARY }}>Total <b>{money(totals.sub + totals.tax)}</b></span>
        </div>
      </div>

      <div style={{ ...card, padding: 20 }}>
        <Field label="Notes / terms"><textarea style={{ ...input, minHeight: 60 }} value={notes} disabled={!editable} onChange={e => setNotes(e.target.value)} /></Field>
        {po?.cancelled_reason && <div style={{ color: '#b91c1c', fontSize: 13 }}>Cancelled: {po.cancelled_reason}</div>}
        {po && <div style={{ fontSize: 12, color: LABEL }}>Created by {po.created_by_name || '—'}{po.approved_by_name && ` · approved by ${po.approved_by_name}`}</div>}
      </div>

      {grns.length > 0 && (
        <div style={{ ...card, padding: 20 }}>
          <h3 style={{ margin: '0 0 10px', fontSize: 15, color: PRIMARY }}>Goods received</h3>
          {grns.map(g => (
            <div key={g.id} onClick={() => navigate(`/${role}/purchase/grns/${g.id}`)} style={{ display: 'flex', gap: 16, padding: '8px 0', borderBottom: '1px solid #f1f5f9', cursor: 'pointer', fontSize: 13 }}>
              <b style={{ color: PRIMARY }}>{g.grn_number}</b><span>{dateIN(g.received_date)}</span><span>DC {g.dc_number || '—'}</span><Pill value={g.status} />
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
