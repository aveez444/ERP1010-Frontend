// pages/shared/stock/StockEntries.jsx — opening stock, adjustments and transfers (posted when saved).
import { useCallback, useEffect, useState } from 'react'
import api from '../../../api/axios'
import Toast from '../../../components/Toast'
import { useAuth } from '../../../auth/AuthContext'
import {
  PRIMARY, money, qty, dateIN, today, errorText, input, ItemPicker, useWarehouses,
  Page, PageBanner, Card, Btn, ic, Icon, Table, Row, EmptyRow, Pager, Modal, Field, Notice,
} from '../erpUI'

const TYPES = [['OPENING', 'Opening stock'], ['ADJUSTMENT', 'Adjustment (count correction)'], ['TRANSFER', 'Transfer between locations']]
const TYPE_TONE = { OPENING: ['#e6f0ff', '#1a7fd4'], ADJUSTMENT: ['#fffbe6', '#c8860a'], TRANSFER: ['#eef2ff', '#4338ca'] }
const blank = () => ({ key: Math.random(), item: null, batch_id: '', new_batch_no: '', new_heat_no: '', quantity: '', rate: '', remarks: '', batches: [] })

function TypeTag({ type }) {
  const [bg, fg] = TYPE_TONE[type] || ['#f1f5f9', '#475569']
  return <span style={{ background: bg, color: fg, padding: '4px 11px', borderRadius: 20, fontSize: 12, fontWeight: 600, whiteSpace: 'nowrap' }}>{TYPES.find(t => t[0] === type)?.[1]}</span>
}

export default function StockEntries() {
  const { user } = useAuth()
  const canEdit = user?.role === 'manager'
  const [page, setPage] = useState(1)
  const [data, setData] = useState({ results: [], count: 0 })
  const [open, setOpen] = useState(null)
  const [creating, setCreating] = useState(false)
  const [toast, setToast] = useState(null)

  const load = useCallback(() => {
    api.get('/stock/documents/', { params: { page } }).then(r => setData(r.data)).catch(e => setToast(errorText(e)))
  }, [page])
  useEffect(() => { load() }, [load])

  return (
    <Page>
      {toast && <Toast message={toast} onClose={() => setToast(null)} />}
      <PageBanner
        eyebrow="Stock · Entries"
        title="Stock Entries"
        subtitle="Opening stock, count adjustments and transfers. Entries post at once and cannot be edited — post a correcting entry instead."
        actions={canEdit && <Btn variant="white" icon={ic.plus} onClick={() => setCreating(true)}>New entry</Btn>}
      />
      <Card>
        <Table head={<><th>No.</th><th>Type</th><th>Date</th><th>From</th><th>To / location</th><th>Reason</th><th style={{ textAlign: 'right' }}>Lines</th><th>By</th></>}>
          {data.results.length === 0 ? <EmptyRow cols={8} text="No entries yet." hint={canEdit ? 'Use New entry to post opening stock.' : undefined} />
            : data.results.map(d => (
              <Row key={d.id} onClick={() => setOpen(d)}>
                <td style={{ fontWeight: 700, color: PRIMARY }}>{d.doc_no}</td>
                <td><TypeTag type={d.doc_type} /></td>
                <td>{dateIN(d.doc_date)}</td><td>{d.from_warehouse_code || '—'}</td>
                <td>{d.to_warehouse_code || '—'}</td><td>{d.reason || '—'}</td>
                <td className="erp-num" style={{ textAlign: 'right' }}>{d.lines.length}</td><td>{d.created_by_name}</td>
              </Row>
            ))}
        </Table>
        <Pager page={page} count={data.count} onChange={setPage} />
      </Card>
      {open && (
        <Modal title={`${open.doc_no} · ${TYPES.find(t => t[0] === open.doc_type)?.[1]}`} onClose={() => setOpen(null)} width={760}>
          <Table head={<><th>Part No</th><th>Item</th><th>Batch</th><th style={{ textAlign: 'right' }}>Qty</th><th style={{ textAlign: 'right' }}>Rate</th><th>Remarks</th></>}>
            {open.lines.map(l => (
              <Row key={l.id}><td style={{ fontFamily: 'monospace', color: PRIMARY, fontWeight: 600 }}>{l.part_no}</td><td>{l.item_name}</td><td>{l.batch_no || '—'}</td>
                <td className="erp-num" style={{ textAlign: 'right' }}>{qty(l.quantity)}</td><td className="erp-num" style={{ textAlign: 'right' }}>{l.rate ? money(l.rate) : 'avg'}</td><td>{l.remarks || ''}</td></Row>
            ))}
          </Table>
        </Modal>
      )}
      {creating && <NewEntry onClose={() => setCreating(false)} onSaved={doc => { setCreating(false); setToast(`${doc.doc_no} posted`); load() }} onError={setToast} />}
    </Page>
  )
}

function NewEntry({ onClose, onSaved, onError }) {
  const warehouses = useWarehouses({ active: 'true' })
  const [type, setType] = useState('OPENING')
  const [date, setDate] = useState(today())
  const [fromWh, setFromWh] = useState('')
  const [toWh, setToWh] = useState('')
  const [reason, setReason] = useState('')
  const [lines, setLines] = useState([blank()])
  const [busy, setBusy] = useState(false)

  const setLine = (i, patch) => setLines(ls => ls.map((l, j) => (j === i ? { ...l, ...patch } : l)))
  const pickItem = async (i, item) => {
    setLine(i, { item, batch_id: '', batches: [] })
    if (item?.tracking === 'BATCH' || item?.tracking === undefined) {
      try {
        const r = await api.get('/stock/batches/', { params: { item: item.id, page_size: 200 } })
        setLine(i, { batches: r.data?.results || [] })
      } catch { /* ignore */ }
    }
  }
  const addsStock = type === 'OPENING' || type === 'ADJUSTMENT'

  const submit = async () => {
    setBusy(true)
    try {
      const r = await api.post('/stock/documents/', {
        doc_type: type, doc_date: date, reason,
        from_warehouse_id: type === 'TRANSFER' ? fromWh || null : null,
        to_warehouse_id: toWh || null,
        lines: lines.filter(l => l.item).map(l => ({
          item_id: l.item.id, batch_id: l.batch_id || null,
          new_batch_no: !l.batch_id ? l.new_batch_no : '', new_heat_no: !l.batch_id ? l.new_heat_no : '',
          quantity: l.quantity, rate: l.rate === '' ? null : l.rate, remarks: l.remarks,
        })),
      })
      onSaved(r.data)
    } catch (e) { onError(errorText(e)) } finally { setBusy(false) }
  }

  return (
    <Modal title="New stock entry" onClose={onClose} width={1000}>
      <div style={{ display: 'grid', gridTemplateColumns: '1.4fr 1fr 1fr 1fr', gap: 12 }}>
        <Field label="Type">
          <select style={input} value={type} onChange={e => setType(e.target.value)}>{TYPES.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select>
        </Field>
        <Field label="Date"><input style={input} type="date" value={date} onChange={e => setDate(e.target.value)} /></Field>
        {type === 'TRANSFER' && (
          <Field label="From location">
            <select style={input} value={fromWh} onChange={e => setFromWh(e.target.value)}>
              <option value="">Choose…</option>{warehouses.map(w => <option key={w.id} value={w.id}>{w.code} — {w.name}</option>)}
            </select>
          </Field>
        )}
        <Field label={type === 'TRANSFER' ? 'To location' : 'Location'}>
          <select style={input} value={toWh} onChange={e => setToWh(e.target.value)}>
            <option value="">Choose…</option>{warehouses.map(w => <option key={w.id} value={w.id}>{w.code} — {w.name}</option>)}
          </select>
        </Field>
      </div>
      <Field label={type === 'ADJUSTMENT' ? 'Reason *' : 'Reason / note'}>
        <input style={input} value={reason} onChange={e => setReason(e.target.value)} placeholder={type === 'ADJUSTMENT' ? 'e.g. physical count 27-Nov' : ''} />
      </Field>
      <Notice>
        {type === 'ADJUSTMENT' ? 'Positive quantity adds stock, negative removes it.' : 'Quantities in the item’s stock unit.'}
        {addsStock && ' Leave rate blank to use the current average cost.'}
      </Notice>
      <Table scroll={false} head={<><th>Item</th><th>Existing batch</th>{addsStock && <th>…or new batch / heat</th>}<th>Qty</th>{addsStock && <th>Rate</th>}<th>Remarks</th><th /></>}>
        {lines.map((l, i) => (
          <Row key={l.key}>
            <td style={{ minWidth: 240 }}><ItemPicker value={l.item} onChange={v => pickItem(i, v)} params={{ is_stockable: true }} /></td>
            <td>
              <select style={{ ...input, minWidth: 140 }} value={l.batch_id} onChange={e => setLine(i, { batch_id: e.target.value })}>
                <option value="">—</option>
                {l.batches.map(b => <option key={b.id} value={b.id}>{b.batch_no}{b.heat_no ? ` · ${b.heat_no}` : ''} ({qty(b.on_hand || 0)})</option>)}
              </select>
            </td>
            {addsStock && (
              <td>
                <div style={{ display: 'flex', gap: 6 }}>
                  <input style={{ ...input, minWidth: 90 }} placeholder="Batch no." disabled={!!l.batch_id} value={l.new_batch_no} onChange={e => setLine(i, { new_batch_no: e.target.value })} />
                  <input style={{ ...input, minWidth: 80 }} placeholder="Heat no." disabled={!!l.batch_id} value={l.new_heat_no} onChange={e => setLine(i, { new_heat_no: e.target.value })} />
                </div>
              </td>
            )}
            <td><input style={{ ...input, minWidth: 80, textAlign: 'right' }} type="number" step="0.001" value={l.quantity} onChange={e => setLine(i, { quantity: e.target.value })} /></td>
            {addsStock && <td><input style={{ ...input, minWidth: 80, textAlign: 'right' }} type="number" step="0.01" min="0" value={l.rate} onChange={e => setLine(i, { rate: e.target.value })} /></td>}
            <td><input style={{ ...input, minWidth: 100 }} value={l.remarks} onChange={e => setLine(i, { remarks: e.target.value })} /></td>
            <td>
              <button type="button" aria-label="Remove line" title="Remove line"
                style={{ background: '#fef2f2', border: '1px solid #fecaca', color: '#dc2626', width: 30, height: 30, borderRadius: 8, cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' }}
                onClick={() => setLines(ls => (ls.length > 1 ? ls.filter((_, j) => j !== i) : [blank()]))}>
                <Icon d={ic.x} size={14} />
              </button>
            </td>
          </Row>
        ))}
      </Table>
      <div style={{ marginTop: 12 }}><Btn icon={ic.plus} onClick={() => setLines(ls => [...ls, blank()])}>Add line</Btn></div>
      <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8, borderTop: '1px solid #f1f5f9', paddingTop: 16, marginTop: 16 }}>
        <Btn onClick={onClose}>Cancel</Btn>
        <Btn variant="primary" icon={ic.check} disabled={busy} onClick={submit}>{busy ? 'Posting…' : 'Post entry'}</Btn>
      </div>
    </Modal>
  )
}
