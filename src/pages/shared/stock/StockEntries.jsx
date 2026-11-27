// pages/shared/stock/StockEntries.jsx — opening stock, adjustments and transfers (posted when saved).
import { useCallback, useEffect, useState } from 'react'
import api from '../../../api/axios'
import Toast from '../../../components/Toast'
import { useAuth } from '../../../auth/AuthContext'
import {
  FONT, PRIMARY, money, qty, dateIN, today, errorText, input, th, td, card, primaryBtn, outlineBtn, PageHeader, Pager,
  Modal, Field, ItemPicker, useWarehouses,
} from '../engineering/engUI'

const TYPES = [['OPENING', 'Opening stock'], ['ADJUSTMENT', 'Adjustment (count correction)'], ['TRANSFER', 'Transfer between locations']]
const blank = () => ({ key: Math.random(), item: null, batch_id: '', new_batch_no: '', new_heat_no: '', quantity: '', rate: '', remarks: '', batches: [] })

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
    <div style={{ fontFamily: FONT }}>
      {toast && <Toast message={toast} onClose={() => setToast(null)} />}
      <PageHeader title="Stock Entries" subtitle="Opening stock, count adjustments and transfers. Entries post at once and cannot be edited — post a correcting entry instead.">
        {canEdit && <button style={primaryBtn} onClick={() => setCreating(true)}>+ New entry</button>}
      </PageHeader>
      <div style={{ ...card, overflow: 'auto' }}>
        <table style={{ width: '100%', borderCollapse: 'collapse' }}>
          <thead><tr><th style={th}>No.</th><th style={th}>Type</th><th style={th}>Date</th><th style={th}>From</th><th style={th}>To / location</th><th style={th}>Reason</th><th style={{ ...th, textAlign: 'right' }}>Lines</th><th style={th}>By</th></tr></thead>
          <tbody>
            {data.results.length === 0 ? <tr><td colSpan={8} style={{ ...td, textAlign: 'center', color: '#94a3b8', padding: 30 }}>No entries yet.</td></tr>
              : data.results.map(d => (
                <tr key={d.id} onClick={() => setOpen(d)} style={{ cursor: 'pointer' }}>
                  <td style={{ ...td, fontWeight: 700, color: PRIMARY }}>{d.doc_no}</td>
                  <td style={td}>{TYPES.find(t => t[0] === d.doc_type)?.[1]}</td>
                  <td style={td}>{dateIN(d.doc_date)}</td><td style={td}>{d.from_warehouse_code || '—'}</td>
                  <td style={td}>{d.to_warehouse_code || '—'}</td><td style={td}>{d.reason || '—'}</td>
                  <td style={{ ...td, textAlign: 'right' }}>{d.lines.length}</td><td style={td}>{d.created_by_name}</td>
                </tr>
              ))}
          </tbody>
        </table>
      </div>
      <Pager page={page} count={data.count} onChange={setPage} />
      {open && (
        <Modal title={`${open.doc_no} · ${TYPES.find(t => t[0] === open.doc_type)?.[1]}`} onClose={() => setOpen(null)} width={760}>
          <table style={{ width: '100%', borderCollapse: 'collapse' }}>
            <thead><tr><th style={th}>Part No</th><th style={th}>Item</th><th style={th}>Batch</th><th style={{ ...th, textAlign: 'right' }}>Qty</th><th style={{ ...th, textAlign: 'right' }}>Rate</th><th style={th}>Remarks</th></tr></thead>
            <tbody>{open.lines.map(l => (
              <tr key={l.id}><td style={{ ...td, fontFamily: 'monospace' }}>{l.part_no}</td><td style={td}>{l.item_name}</td><td style={td}>{l.batch_no || '—'}</td>
                <td style={{ ...td, textAlign: 'right' }}>{qty(l.quantity)}</td><td style={{ ...td, textAlign: 'right' }}>{l.rate ? money(l.rate) : 'avg'}</td><td style={td}>{l.remarks || ''}</td></tr>
            ))}</tbody>
          </table>
        </Modal>
      )}
      {creating && <NewEntry onClose={() => setCreating(false)} onSaved={doc => { setCreating(false); setToast(`${doc.doc_no} posted`); load() }} onError={setToast} />}
    </div>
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
      <div style={{ fontSize: 12, color: '#64748b', marginBottom: 6 }}>
        {type === 'ADJUSTMENT' ? 'Positive quantity adds stock, negative removes it.' : 'Quantities in the item’s stock unit.'}
        {addsStock && ' Leave rate blank to use the current average cost.'}
      </div>
      <table style={{ width: '100%', borderCollapse: 'collapse' }}>
        <thead><tr><th style={th}>Item</th><th style={th}>Existing batch</th>{addsStock && <th style={th}>…or new batch / heat</th>}<th style={th}>Qty</th>{addsStock && <th style={th}>Rate</th>}<th style={th}>Remarks</th><th style={th} /></tr></thead>
        <tbody>{lines.map((l, i) => (
          <tr key={l.key}>
            <td style={{ ...td, minWidth: 240 }}><ItemPicker value={l.item} onChange={v => pickItem(i, v)} params={{ is_stockable: true }} /></td>
            <td style={td}>
              <select style={{ ...input, minWidth: 140 }} value={l.batch_id} onChange={e => setLine(i, { batch_id: e.target.value })}>
                <option value="">—</option>
                {l.batches.map(b => <option key={b.id} value={b.id}>{b.batch_no}{b.heat_no ? ` · ${b.heat_no}` : ''} ({qty(b.on_hand || 0)})</option>)}
              </select>
            </td>
            {addsStock && (
              <td style={td}>
                <div style={{ display: 'flex', gap: 6 }}>
                  <input style={{ ...input, minWidth: 90 }} placeholder="Batch no." disabled={!!l.batch_id} value={l.new_batch_no} onChange={e => setLine(i, { new_batch_no: e.target.value })} />
                  <input style={{ ...input, minWidth: 80 }} placeholder="Heat no." disabled={!!l.batch_id} value={l.new_heat_no} onChange={e => setLine(i, { new_heat_no: e.target.value })} />
                </div>
              </td>
            )}
            <td style={td}><input style={{ ...input, minWidth: 80, textAlign: 'right' }} type="number" step="0.001" value={l.quantity} onChange={e => setLine(i, { quantity: e.target.value })} /></td>
            {addsStock && <td style={td}><input style={{ ...input, minWidth: 80, textAlign: 'right' }} type="number" step="0.01" min="0" value={l.rate} onChange={e => setLine(i, { rate: e.target.value })} /></td>}
            <td style={td}><input style={{ ...input, minWidth: 100 }} value={l.remarks} onChange={e => setLine(i, { remarks: e.target.value })} /></td>
            <td style={td}><button style={{ background: 'none', border: 'none', color: '#ef4444', fontSize: 18, cursor: 'pointer' }} onClick={() => setLines(ls => (ls.length > 1 ? ls.filter((_, j) => j !== i) : [blank()]))}>×</button></td>
          </tr>
        ))}</tbody>
      </table>
      <button style={{ ...outlineBtn, marginTop: 10 }} onClick={() => setLines(ls => [...ls, blank()])}>+ Add line</button>
      <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8, marginTop: 16 }}>
        <button style={outlineBtn} onClick={onClose}>Cancel</button>
        <button style={primaryBtn} disabled={busy} onClick={submit}>{busy ? 'Posting…' : 'Post entry'}</button>
      </div>
    </Modal>
  )
}
