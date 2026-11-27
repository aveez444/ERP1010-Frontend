// pages/shared/purchase/DebitNotes.jsx — debit notes to vendors (rejections, shortages, price, job-work damage).
import { useCallback, useEffect, useState } from 'react'
import api from '../../../api/axios'
import Toast from '../../../components/Toast'
import { useAuth } from '../../../auth/AuthContext'
import {
  FONT, PRIMARY, money, qty, dateIN, today, errorText, input, th, td, card, primaryBtn, outlineBtn, dangerBtn, PageHeader, Pager,
  Pill, Modal, Field, useVendors,
} from '../engineering/engUI'

const REASONS = [['REJECTION', 'Rejected at inspection'], ['SHORTAGE', 'Short supply'], ['PRICE', 'Price difference'], ['JOB_WORK', 'Damaged by job worker'], ['OTHER', 'Other']]

export default function DebitNotes() {
  const { user } = useAuth()
  const isManager = user?.role === 'manager'
  const vendors = useVendors()
  const [status, setStatus] = useState('OPEN')
  const [vendor, setVendor] = useState('')
  const [page, setPage] = useState(1)
  const [data, setData] = useState({ results: [], count: 0 })
  const [creating, setCreating] = useState(null)
  const [toast, setToast] = useState(null)

  const load = useCallback(() => {
    api.get('/purchase/debit-notes/', { params: { status: status || undefined, vendor: vendor || undefined, page } })
      .then(r => setData(r.data?.results ? r.data : { results: r.data || [], count: (r.data || []).length }))
      .catch(e => setToast(errorText(e)))
  }, [status, vendor, page])
  useEffect(() => { load() }, [load])

  const act = async (n, action, confirmText) => {
    if (!window.confirm(confirmText)) return
    try { await api.post(`/purchase/debit-notes/${n.id}/${action}/`); load() } catch (e) { setToast(errorText(e)) }
  }
  const save = async () => {
    try { await api.post('/purchase/debit-notes/', creating); setCreating(null); load() } catch (e) { setToast(errorText(e)) }
  }

  return (
    <div style={{ fontFamily: FONT }}>
      {toast && <Toast message={toast} onClose={() => setToast(null)} />}
      <PageHeader title="Debit Notes" subtitle="Money vendors owe back. Open notes are adjusted against their next bill.">
        <button style={primaryBtn} onClick={() => setCreating({ vendor: '', reason: 'SHORTAGE', note_date: today(), amount: '', tax_pct: '18', quantity: '0', source_ref: '', remarks: '' })}>+ New debit note</button>
      </PageHeader>
      <div style={{ display: 'flex', gap: 10, marginBottom: 14 }}>
        <select style={{ ...input, maxWidth: 180 }} value={status} onChange={e => { setStatus(e.target.value); setPage(1) }}>
          <option value="OPEN">Open</option><option value="ADJUSTED">Adjusted</option><option value="CANCELLED">Cancelled</option><option value="">All</option>
        </select>
        <select style={{ ...input, maxWidth: 280 }} value={vendor} onChange={e => { setVendor(e.target.value); setPage(1) }}>
          <option value="">All vendors</option>{vendors.map(v => <option key={v.id} value={v.id}>{v.name}</option>)}
        </select>
      </div>
      <div style={{ ...card, overflow: 'auto' }}>
        <table style={{ width: '100%', borderCollapse: 'collapse' }}>
          <thead><tr><th style={th}>Note</th><th style={th}>Date</th><th style={th}>Vendor</th><th style={th}>Reason</th><th style={th}>Source</th>
            <th style={{ ...th, textAlign: 'right' }}>Qty</th><th style={{ ...th, textAlign: 'right' }}>Total</th><th style={th}>Status</th><th style={th}>Adjusted in</th><th style={th} /></tr></thead>
          <tbody>
            {data.results.length === 0 ? <tr><td colSpan={10} style={{ ...td, textAlign: 'center', color: '#94a3b8', padding: 30 }}>No debit notes.</td></tr>
              : data.results.map(n => (
                <tr key={n.id}>
                  <td style={{ ...td, fontWeight: 700, color: PRIMARY }}>{n.note_number}</td><td style={td}>{dateIN(n.note_date)}</td>
                  <td style={td}>{n.vendor_name}</td><td style={td}>{n.reason_display}</td>
                  <td style={td}>{n.grn_number || n.source_ref || '—'}{n.part_no && <div style={{ fontSize: 11.5, color: '#94a3b8' }}>{n.part_no}</div>}</td>
                  <td style={{ ...td, textAlign: 'right' }}>{Number(n.quantity) ? qty(n.quantity) : '—'}</td>
                  <td style={{ ...td, textAlign: 'right', fontWeight: 600 }}>{money(n.total_amount)}</td>
                  <td style={td}><Pill value={n.status} />{n.goods_returned && <div style={{ fontSize: 11.5, color: '#15803d' }}>goods returned</div>}</td>
                  <td style={td}>{n.invoice_number || '—'}</td>
                  <td style={{ ...td, whiteSpace: 'nowrap' }}>
                    {n.reason === 'REJECTION' && !n.goods_returned && n.status !== 'CANCELLED' && (
                      <button style={{ ...outlineBtn, padding: '5px 10px' }} onClick={() => act(n, 'return-goods', `Send the ${qty(n.quantity)} rejected pieces back to ${n.vendor_name}? This takes them out of the rejected stock.`)}>Return goods</button>
                    )}{' '}
                    {n.status === 'OPEN' && isManager && <button style={{ ...dangerBtn, padding: '5px 10px' }} onClick={() => act(n, 'cancel', 'Cancel this debit note?')}>Cancel</button>}
                  </td>
                </tr>
              ))}
          </tbody>
        </table>
      </div>
      <Pager page={page} count={data.count} onChange={setPage} />
      {creating && (
        <Modal title="New debit note" onClose={() => setCreating(null)} width={560}>
          <Field label="Vendor *">
            <select style={input} value={creating.vendor} onChange={e => setCreating(c => ({ ...c, vendor: e.target.value }))}>
              <option value="">Choose…</option>{vendors.map(v => <option key={v.id} value={v.id}>{v.name}</option>)}
            </select>
          </Field>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
            <Field label="Reason"><select style={input} value={creating.reason} onChange={e => setCreating(c => ({ ...c, reason: e.target.value }))}>{REASONS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select></Field>
            <Field label="Date"><input style={input} type="date" value={creating.note_date} onChange={e => setCreating(c => ({ ...c, note_date: e.target.value }))} /></Field>
            <Field label="Amount before tax (₹) *"><input style={input} type="number" step="0.01" value={creating.amount} onChange={e => setCreating(c => ({ ...c, amount: e.target.value }))} /></Field>
            <Field label="GST %"><input style={input} type="number" step="0.01" value={creating.tax_pct} onChange={e => setCreating(c => ({ ...c, tax_pct: e.target.value }))} /></Field>
            <Field label="Quantity (if any)"><input style={input} type="number" step="0.001" value={creating.quantity} onChange={e => setCreating(c => ({ ...c, quantity: e.target.value }))} /></Field>
            <Field label="Source document"><input style={input} value={creating.source_ref} placeholder="e.g. JW receipt no." onChange={e => setCreating(c => ({ ...c, source_ref: e.target.value }))} /></Field>
          </div>
          <Field label="Remarks"><input style={input} value={creating.remarks} onChange={e => setCreating(c => ({ ...c, remarks: e.target.value }))} /></Field>
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
            <button style={outlineBtn} onClick={() => setCreating(null)}>Cancel</button><button style={primaryBtn} onClick={save}>Save</button>
          </div>
        </Modal>
      )}
    </div>
  )
}
