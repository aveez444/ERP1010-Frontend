// pages/shared/purchase/Bills.jsx — vendor bills: enter, three-way match, adjust debit notes, approve, mark paid.
import { useCallback, useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import api from '../../../api/axios'
import Toast from '../../../components/Toast'
import { useAuth } from '../../../auth/AuthContext'
import {
  FONT, PRIMARY, LABEL, money, dateIN, today, errorText, input, th, td, card, primaryBtn, outlineBtn, PageHeader, Pager, Row,
  Pill, Modal, Field, useVendors,
} from '../engineering/engUI'

export default function Bills({ role = 'employee' }) {
  const { id } = useParams()
  return id ? <BillDetail id={id} role={role} /> : <BillList role={role} />
}

function BillList({ role }) {
  const navigate = useNavigate()
  const [page, setPage] = useState(1)
  const [match, setMatch] = useState('')
  const [data, setData] = useState({ results: [], count: 0 })
  const [creating, setCreating] = useState(false)
  const [toast, setToast] = useState(null)
  const load = useCallback(() => {
    api.get('/purchase/vendor-invoices/', { params: { match_status: match || undefined, page } })
      .then(r => setData(r.data?.results ? r.data : { results: r.data || [], count: (r.data || []).length }))
      .catch(e => setToast(errorText(e)))
  }, [match, page])
  useEffect(() => { load() }, [load])
  return (
    <div style={{ fontFamily: FONT }}>
      {toast && <Toast message={toast} onClose={() => setToast(null)} />}
      <PageHeader title="Vendor Bills" subtitle="Check each bill against the GRN and PO, adjust open debit notes, then approve for payment.">
        <button style={primaryBtn} onClick={() => setCreating(true)}>+ Enter bill</button>
      </PageHeader>
      <div style={{ display: 'flex', gap: 10, marginBottom: 14 }}>
        <select style={{ ...input, maxWidth: 220 }} value={match} onChange={e => { setMatch(e.target.value); setPage(1) }}>
          <option value="">All</option><option value="PENDING">Not checked</option><option value="MATCHED">Matched</option>
          <option value="MISMATCH">Mismatch</option><option value="APPROVED">Approved</option>
        </select>
      </div>
      <div style={{ ...card, overflow: 'auto' }}>
        <table style={{ width: '100%', borderCollapse: 'collapse' }}>
          <thead><tr><th style={th}>Bill no.</th><th style={th}>Date</th><th style={th}>Vendor</th><th style={th}>PO / GRN</th>
            <th style={{ ...th, textAlign: 'right' }}>Bill total</th><th style={{ ...th, textAlign: 'right' }}>Debit notes</th>
            <th style={{ ...th, textAlign: 'right' }}>Net payable</th><th style={th}>Check</th><th style={th}>Payment</th><th style={th}>Due</th></tr></thead>
          <tbody>
            {data.results.length === 0 ? <tr><td colSpan={10} style={{ ...td, textAlign: 'center', color: '#94a3b8', padding: 30 }}>No bills.</td></tr>
              : data.results.map(b => (
                <Row key={b.id} onClick={() => navigate(`/${role}/purchase/bills/${b.id}`)}>
                  <td style={{ ...td, fontWeight: 700, color: PRIMARY }}>{b.invoice_number}</td><td style={td}>{dateIN(b.invoice_date)}</td>
                  <td style={td}>{b.vendor_name}</td><td style={td}>{b.po_number || '—'} / {b.grn_number || '—'}</td>
                  <td style={{ ...td, textAlign: 'right' }}>{money(b.total_amount)}</td>
                  <td style={{ ...td, textAlign: 'right', color: Number(b.debit_note_amount) ? '#b91c1c' : '#cbd5e1' }}>{Number(b.debit_note_amount) ? `− ${money(b.debit_note_amount)}` : '—'}</td>
                  <td style={{ ...td, textAlign: 'right', fontWeight: 700 }}>{money(b.net_payable)}</td>
                  <td style={td}><Pill value={b.match_status} /></td><td style={td}><Pill value={b.payment_status} /></td><td style={td}>{dateIN(b.due_date)}</td>
                </Row>
              ))}
          </tbody>
        </table>
      </div>
      <Pager page={page} count={data.count} onChange={setPage} />
      {creating && <NewBill onClose={() => setCreating(false)} onSaved={b => navigate(`/${role}/purchase/bills/${b.id}`)} onError={setToast} />}
    </div>
  )
}

function NewBill({ onClose, onSaved, onError }) {
  const vendors = useVendors()
  const [f, setF] = useState({ vendor: '', po: '', grn: '', invoice_number: '', invoice_date: today(), amount: '', tax_amount: '', total_amount: '' })
  const [pos, setPos] = useState([])
  const [grns, setGrns] = useState([])
  const set = patch => setF(x => ({ ...x, ...patch }))
  useEffect(() => {
    if (!f.vendor) { setPos([]); setGrns([]); return }
    api.get('/purchase/purchase-orders/', { params: { vendor: f.vendor, page_size: 200 } }).then(r => setPos(r.data?.results || r.data || [])).catch(() => {})
    api.get('/purchase/grns/', { params: { vendor: f.vendor, status: 'STOCK_UPDATED', page_size: 200 } }).then(r => setGrns(r.data?.results || r.data || [])).catch(() => {})
  }, [f.vendor])
  const total = (Number(f.amount || 0) + Number(f.tax_amount || 0)).toFixed(2)
  const save = async () => {
    try {
      const r = await api.post('/purchase/vendor-invoices/', { ...f, po: f.po || null, grn: f.grn || null, total_amount: f.total_amount || total })
      onSaved(r.data)
    } catch (e) { onError(errorText(e)) }
  }
  return (
    <Modal title="Enter vendor bill" onClose={onClose} width={620}>
      <Field label="Vendor *">
        <select style={input} value={f.vendor} onChange={e => set({ vendor: e.target.value, po: '', grn: '' })}>
          <option value="">Choose…</option>{vendors.map(v => <option key={v.id} value={v.id}>{v.name}</option>)}
        </select>
      </Field>
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
        <Field label="Against PO">
          <select style={input} value={f.po} onChange={e => set({ po: e.target.value })}><option value="">—</option>{pos.map(p => <option key={p.id} value={p.id}>{p.po_number}</option>)}</select>
        </Field>
        <Field label="Against GRN" hint="Used for the three-way match">
          <select style={input} value={f.grn} onChange={e => {
            const g = grns.find(x => x.id === e.target.value)
            set({ grn: e.target.value, po: g?.po || f.po })
          }}><option value="">—</option>{grns.map(g => <option key={g.id} value={g.id}>{g.grn_number} · {dateIN(g.received_date)}</option>)}</select>
        </Field>
        <Field label="Vendor's bill no. *"><input style={input} value={f.invoice_number} onChange={e => set({ invoice_number: e.target.value })} /></Field>
        <Field label="Bill date *"><input style={input} type="date" value={f.invoice_date} onChange={e => set({ invoice_date: e.target.value })} /></Field>
        <Field label="Amount before tax (₹) *"><input style={input} type="number" step="0.01" value={f.amount} onChange={e => set({ amount: e.target.value })} /></Field>
        <Field label="GST (₹)"><input style={input} type="number" step="0.01" value={f.tax_amount} onChange={e => set({ tax_amount: e.target.value })} /></Field>
      </div>
      <Field label="Bill total (₹)" hint={`Amount + GST = ${money(total)}`}><input style={input} type="number" step="0.01" placeholder={total} value={f.total_amount} onChange={e => set({ total_amount: e.target.value })} /></Field>
      <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
        <button style={outlineBtn} onClick={onClose}>Cancel</button><button style={primaryBtn} onClick={save}>Save bill</button>
      </div>
    </Modal>
  )
}

function BillDetail({ id, role }) {
  const navigate = useNavigate()
  const { user } = useAuth()
  const isManager = user?.role === 'manager'
  const [bill, setBill] = useState(null)
  const [match, setMatch] = useState(null)
  const [notes, setNotes] = useState([])
  const [toast, setToast] = useState(null)
  const load = useCallback(() => {
    api.get(`/purchase/vendor-invoices/${id}/`).then(r => setBill(r.data)).catch(e => setToast(errorText(e)))
    api.get(`/purchase/vendor-invoices/${id}/open-debit-notes/`).then(r => setNotes(r.data || [])).catch(() => {})
  }, [id])
  useEffect(() => { load() }, [load])

  const run = async (fn, okText) => {
    try { await fn(); if (okText) setToast(okText); load() } catch (e) { setToast(errorText(e)) }
  }
  if (!bill) return <div style={{ fontFamily: FONT, color: '#94a3b8' }}>Loading…</div>
  return (
    <div style={{ fontFamily: FONT }}>
      {toast && <Toast message={toast} onClose={() => setToast(null)} />}
      <PageHeader title={`Bill ${bill.invoice_number}`} subtitle={`${bill.vendor_name} · ${dateIN(bill.invoice_date)} · due ${dateIN(bill.due_date)}`}>
        <button style={outlineBtn} onClick={() => navigate(`/${role}/purchase/bills`)}>Back</button>
        <Pill value={bill.match_status} /><Pill value={bill.payment_status} />
        {bill.match_status !== 'APPROVED' && (
          <button style={outlineBtn} onClick={() => run(async () => { const r = await api.post(`/purchase/vendor-invoices/${id}/three-way-match/`); setMatch(r.data) })}>Run 3-way match</button>
        )}
        {bill.match_status === 'MATCHED' && isManager && (
          <button style={{ ...primaryBtn, background: '#15803d' }} onClick={() => run(() => api.post(`/purchase/vendor-invoices/${id}/approve/`), 'Bill approved for payment')}>Approve for payment</button>
        )}
        {bill.match_status === 'APPROVED' && bill.payment_status !== 'PAID' && isManager && (
          <button style={outlineBtn} onClick={() => run(() => api.patch(`/purchase/vendor-invoices/${id}/`, { payment_status: 'PAID' }), 'Marked as paid')}>Mark paid</button>
        )}
      </PageHeader>

      <div style={{ ...card, padding: 20, display: 'grid', gridTemplateColumns: 'repeat(5, 1fr)', gap: 12 }}>
        {[['Amount before tax', bill.amount], ['GST', bill.tax_amount], ['Bill total', bill.total_amount], ['Debit notes adjusted', -Number(bill.debit_note_amount || 0)], ['Net payable', bill.net_payable]].map(([l, v], i) => (
          <div key={l} style={{ padding: 12, borderRadius: 10, background: i === 4 ? PRIMARY : '#f8fafc' }}>
            <div style={{ fontSize: 11.5, color: i === 4 ? '#cbd5e1' : LABEL }}>{l}</div>
            <div style={{ fontSize: 17, fontWeight: 700, color: i === 4 ? '#fff' : PRIMARY }}>{money(v)}</div>
          </div>
        ))}
      </div>

      {(match || bill.mismatch_notes) && (
        <div style={{ ...card, padding: 16, border: `1px solid ${(match?.matched ?? bill.match_status === 'MATCHED') ? '#bbf7d0' : '#fecaca'}` }}>
          {match && <div style={{ fontSize: 13, marginBottom: 6 }}>Expected from GRN × PO price: <b>{money(match.expected_amount)}</b> + GST <b>{money(match.expected_tax)}</b></div>}
          {(match?.discrepancies || (bill.mismatch_notes ? bill.mismatch_notes.split('\n') : [])).map((d, i) => <div key={i} style={{ color: '#b91c1c', fontSize: 13 }}>• {d}</div>)}
          {match?.matched && <div style={{ color: '#15803d', fontWeight: 600, fontSize: 13 }}>Bill matches the goods received.</div>}
        </div>
      )}

      <div style={{ ...card, overflow: 'auto' }}>
        <div style={{ padding: '14px 18px', fontWeight: 700, color: PRIMARY }}>Open debit notes for {bill.vendor_name}</div>
        <table style={{ width: '100%', borderCollapse: 'collapse' }}>
          <thead><tr><th style={th}>Note</th><th style={th}>Reason</th><th style={th}>Source</th><th style={{ ...th, textAlign: 'right' }}>Amount</th><th style={th} /></tr></thead>
          <tbody>{notes.length === 0 ? <tr><td colSpan={5} style={{ ...td, textAlign: 'center', color: '#94a3b8', padding: 20 }}>None open.</td></tr>
            : notes.map(n => (
              <tr key={n.id}>
                <td style={{ ...td, fontWeight: 700 }}>{n.note_number}</td><td style={td}>{n.reason_display}</td><td style={td}>{n.grn_number || n.source_ref || '—'} {n.part_no && `· ${n.part_no}`}</td>
                <td style={{ ...td, textAlign: 'right' }}>{money(n.total_amount)}</td>
                <td style={td}>{bill.payment_status !== 'PAID' && (
                  <button style={{ ...outlineBtn, padding: '5px 10px' }} onClick={() => run(() => api.post(`/purchase/vendor-invoices/${id}/adjust-debit-note/`, { debit_note: n.id }), `${n.note_number} adjusted`)}>Adjust in this bill</button>
                )}</td>
              </tr>
            ))}</tbody>
        </table>
      </div>
    </div>
  )
}
