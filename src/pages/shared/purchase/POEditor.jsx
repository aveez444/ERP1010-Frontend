// pages/shared/purchase/POEditor.jsx — create / view / edit a purchase order and move it through its statuses.
import { useCallback, useEffect, useMemo, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import api from '../../../api/axios'
import Toast from '../../../components/Toast'
import { useAuth } from '../../../auth/AuthContext'
import {
  PRIMARY, BORDER, LABEL, money, qty, dateIN, errorText, input, ItemPicker, useVendors,
  Page, PageBanner, Card, Btn, ic, Icon, Table, Row, Field, Pill, Notice,
} from '../erpUI'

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
    <Page>
      {toast && <Toast message={toast} onClose={() => setToast(null)} />}
      <PageBanner
        eyebrow={isNew ? 'Purchase · New order' : 'Purchase · Purchase order'}
        title={<>{isNew ? 'New Purchase Order' : po?.po_number || ''}{status && <Pill value={status} />}</>}
        subtitle={!isNew && po ? `${po.vendor_name} · ${dateIN(po.po_date)}` : 'Draft first; send for approval when ready.'}
        actions={<>
          <Btn variant="glass" icon={ic.back} onClick={() => navigate(`/${role}/purchase/orders`)}>Back</Btn>
          {editable && <Btn variant="white" icon={ic.save} disabled={busy} onClick={save}>{busy ? 'Saving…' : 'Save'}</Btn>}
          {status === 'DRAFT' && <Btn variant="glass" icon={ic.send} disabled={busy} onClick={() => act('submit-for-approval')}>Send for approval</Btn>}
          {status === 'PENDING_APPROVAL' && isManager && <Btn variant="success" icon={ic.check} disabled={busy} onClick={() => act('approve')}>Approve</Btn>}
          {status === 'APPROVED' && isManager && <Btn variant="glass" icon={ic.send} disabled={busy} onClick={() => act('send-to-vendor')}>Mark sent to vendor</Btn>}
          {['APPROVED', 'SENT', 'PARTIALLY_RECEIVED'].includes(status) && (
            <Btn variant="white" icon={ic.truck} onClick={() => navigate(`/${role}/purchase/grns/new?po=${id}`)}>Receive goods (GRN)</Btn>
          )}
          {status && !['RECEIVED', 'CANCELLED'].includes(status) && isManager && <Btn variant="glass-danger" icon={ic.x} disabled={busy} onClick={cancel}>Cancel PO</Btn>}
        </>}
      />

      <Card title="Order details">
        <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr 1.5fr', gap: 16 }}>
          <Field label="Vendor *">
            <select style={input} value={vendor} disabled={!isNew} onChange={e => setVendor(e.target.value)}>
              <option value="">Choose vendor…</option>{vendors.map(v => <option key={v.id} value={v.id}>{v.name}</option>)}
            </select>
          </Field>
          <Field label="Delivery by"><input style={input} type="date" value={deliveryDate} disabled={!editable} onChange={e => setDeliveryDate(e.target.value)} /></Field>
          <Field label="Payment terms"><input style={input} value={paymentTerms} disabled={!editable} onChange={e => setPaymentTerms(e.target.value)} placeholder="e.g. 30 days from GRN" /></Field>
        </div>
      </Card>

      <Card title="Items" subtitle={editable ? 'Pick items, quantities and rates. Amounts update as you type.' : undefined}
        actions={editable && <Btn icon={ic.plus} onClick={() => setLines(ls => [...ls, blank()])}>Add item</Btn>}>
        <Table scroll={!editable} head={<>
          <th>Item</th><th style={{ textAlign: 'right' }}>Qty</th><th>Unit</th><th style={{ textAlign: 'right' }}>Rate</th>
          <th style={{ textAlign: 'right' }}>Disc %</th><th style={{ textAlign: 'right' }}>GST %</th><th>HSN</th>
          <th style={{ textAlign: 'right' }}>Amount</th>{!editable && <th style={{ textAlign: 'right' }}>Received</th>}{editable && <th />}
        </>}>
          {lines.map((l, i) => {
            const amt = Number(l.quantity || 0) * Number(l.unit_price || 0) * (1 - Number(l.discount_pct || 0) / 100)
            const box = (field, w, extra = {}) => editable
              ? <input style={{ ...input, minWidth: w, textAlign: extra.align || 'left' }} type={extra.type || 'text'} step={extra.step} value={l[field]} onChange={e => setLine(i, { [field]: e.target.value })} />
              : <span style={{ display: 'block', textAlign: extra.align || 'left' }}>{extra.type === 'number' ? qty(l[field]) : l[field] || '—'}</span>
            return (
              <Row key={l.key}>
                <td style={{ minWidth: 260 }}>
                  {editable ? <ItemPicker value={l.item} onChange={v => pickItem(i, v)} params={{ is_purchasable: true }} />
                    : <><div style={{ fontFamily: 'monospace', color: PRIMARY, fontWeight: 600 }}>{l.item?.part_no}</div><div style={{ fontSize: 12, color: '#64748b' }}>{l.item?.name}</div></>}
                </td>
                <td>{box('quantity', 80, { type: 'number', step: '0.001', align: 'right' })}</td>
                <td>{box('uom', 60)}</td>
                <td>{box('unit_price', 90, { type: 'number', step: '0.01', align: 'right' })}</td>
                <td>{box('discount_pct', 60, { type: 'number', step: '0.01', align: 'right' })}</td>
                <td>{box('tax_pct', 60, { type: 'number', step: '0.01', align: 'right' })}</td>
                <td>{box('hsn_code', 90)}</td>
                <td className="erp-num" style={{ textAlign: 'right', fontWeight: 600 }}>{money(amt)}</td>
                {!editable && <td className="erp-num" style={{ textAlign: 'right' }}>{qty(l.received_qty)} / {qty(l.quantity)}</td>}
                {editable && (
                  <td>
                    <button type="button" aria-label="Remove line" title="Remove line"
                      style={{ background: '#fef2f2', border: '1px solid #fecaca', color: '#dc2626', width: 30, height: 30, borderRadius: 8, cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' }}
                      onClick={() => setLines(ls => (ls.length > 1 ? ls.filter((_, j) => j !== i) : [blank()]))}>
                      <Icon d={ic.x} size={14} />
                    </button>
                  </td>
                )}
              </Row>
            )
          })}
        </Table>
        <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: 16 }}>
          <div style={{ display: 'flex', alignItems: 'stretch', border: `1px solid ${BORDER}`, borderRadius: 10, overflow: 'hidden', fontSize: 13 }}>
            <div style={{ padding: '10px 18px', borderRight: `1px solid ${BORDER}` }}><div style={{ color: LABEL, fontSize: 11.5 }}>Sub-total</div><b className="erp-num">{money(totals.sub)}</b></div>
            <div style={{ padding: '10px 18px', borderRight: `1px solid ${BORDER}` }}><div style={{ color: LABEL, fontSize: 11.5 }}>GST</div><b className="erp-num">{money(totals.tax)}</b></div>
            <div style={{ padding: '10px 20px', background: PRIMARY, color: '#fff' }}><div style={{ color: '#cbd5e1', fontSize: 11.5 }}>Total</div><b className="erp-num" style={{ fontSize: 15 }}>{money(totals.sub + totals.tax)}</b></div>
          </div>
        </div>
      </Card>

      <Card title="Additional details">
        <Field label="Notes / terms"><textarea style={{ ...input, minHeight: 70, resize: 'vertical' }} value={notes} disabled={!editable} onChange={e => setNotes(e.target.value)} /></Field>
        {po?.cancelled_reason && <Notice tone="red">Cancelled: {po.cancelled_reason}</Notice>}
        {po && <div style={{ fontSize: 12, color: LABEL }}>Created by {po.created_by_name || '—'}{po.approved_by_name && ` · approved by ${po.approved_by_name}`}</div>}
      </Card>

      {grns.length > 0 && (
        <Card title="Goods received" subtitle="GRNs raised against this purchase order">
          <Table head={<><th>GRN No.</th><th>Received</th><th>Vendor DC</th><th>Status</th></>}>
            {grns.map(g => (
              <Row key={g.id} onClick={() => navigate(`/${role}/purchase/grns/${g.id}`)}>
                <td style={{ fontWeight: 700, color: PRIMARY }}>{g.grn_number}</td><td>{dateIN(g.received_date)}</td><td>DC {g.dc_number || '—'}</td><td><Pill value={g.status} /></td>
              </Row>
            ))}
          </Table>
        </Card>
      )}
    </Page>
  )
}
