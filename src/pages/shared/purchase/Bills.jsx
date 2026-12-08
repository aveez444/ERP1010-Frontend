// pages/shared/purchase/Bills.jsx — vendor bills: enter, three-way match, adjust debit notes, approve, mark paid.
import { useCallback, useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import api from '../../../api/axios'
import Toast from '../../../components/Toast'
import { useAuth } from '../../../auth/AuthContext'
import {
  PRIMARY, money, dateIN, today, errorText, input, useVendors,
  Page, PageBanner, Card, FilterBar, Btn, ic, Table, Row, EmptyRow, Pager, Pill, Modal, Field, Notice, Stat, Loading,
} from '../erpUI'

const MATCH_TABS = [['', 'All'], ['PENDING', 'Not checked'], ['MATCHED', 'Matched'], ['MISMATCH', 'Mismatch'], ['APPROVED', 'Approved']]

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
    <Page>
      {toast && <Toast message={toast} onClose={() => setToast(null)} />}
      <PageBanner
        eyebrow="Purchase · Payables"
        title="Vendor Bills"
        subtitle="Check each bill against the GRN and PO, adjust open debit notes, then approve for payment."
        actions={<Btn variant="white" icon={ic.plus} onClick={() => setCreating(true)}>Enter bill</Btn>}
      />
      <Card>
        <FilterBar tabs={MATCH_TABS} value={match} onChange={v => { setMatch(v); setPage(1) }} />
        <Table head={<><th>Bill no.</th><th>Date</th><th>Vendor</th><th>PO / GRN</th>
          <th style={{ textAlign: 'right' }}>Bill total</th><th style={{ textAlign: 'right' }}>Debit notes</th>
          <th style={{ textAlign: 'right' }}>Net payable</th><th>Check</th><th>Payment</th><th>Due</th></>}>
          {data.results.length === 0 ? <EmptyRow cols={10} text="No bills." hint="Use Enter bill to record a vendor's invoice." />
            : data.results.map(b => (
              <Row key={b.id} onClick={() => navigate(`/${role}/purchase/bills/${b.id}`)}>
                <td style={{ fontWeight: 700, color: PRIMARY }}>{b.invoice_number}</td><td>{dateIN(b.invoice_date)}</td>
                <td>{b.vendor_name}</td><td>{b.po_number || '—'} / {b.grn_number || '—'}</td>
                <td className="erp-num" style={{ textAlign: 'right' }}>{money(b.total_amount)}</td>
                <td className="erp-num" style={{ textAlign: 'right', color: Number(b.debit_note_amount) ? '#dc2626' : '#cbd5e1' }}>{Number(b.debit_note_amount) ? `− ${money(b.debit_note_amount)}` : '—'}</td>
                <td className="erp-num" style={{ textAlign: 'right', fontWeight: 700 }}>{money(b.net_payable)}</td>
                <td><Pill value={b.match_status} /></td><td><Pill value={b.payment_status} /></td><td>{dateIN(b.due_date)}</td>
              </Row>
            ))}
        </Table>
        <Pager page={page} count={data.count} onChange={setPage} />
      </Card>
      {creating && <NewBill onClose={() => setCreating(false)} onSaved={b => navigate(`/${role}/purchase/bills/${b.id}`)} onError={setToast} />}
    </Page>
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
      <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8, borderTop: '1px solid #f1f5f9', paddingTop: 16, marginTop: 4 }}>
        <Btn onClick={onClose}>Cancel</Btn><Btn variant="primary" icon={ic.save} onClick={save}>Save bill</Btn>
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
  if (!bill) return <Loading />
  const matched = match?.matched ?? bill.match_status === 'MATCHED'
  return (
    <Page>
      {toast && <Toast message={toast} onClose={() => setToast(null)} />}
      <PageBanner
        eyebrow="Purchase · Vendor bill"
        title={<>{`Bill ${bill.invoice_number}`}<Pill value={bill.match_status} /><Pill value={bill.payment_status} /></>}
        subtitle={`${bill.vendor_name} · ${dateIN(bill.invoice_date)} · due ${dateIN(bill.due_date)}`}
        actions={<>
          <Btn variant="glass" icon={ic.back} onClick={() => navigate(`/${role}/purchase/bills`)}>Back</Btn>
          {bill.match_status !== 'APPROVED' && (
            <Btn variant="white" icon={ic.scale} onClick={() => run(async () => { const r = await api.post(`/purchase/vendor-invoices/${id}/three-way-match/`); setMatch(r.data) })}>Run 3-way match</Btn>
          )}
          {bill.match_status === 'MATCHED' && isManager && (
            <Btn variant="success" icon={ic.check} onClick={() => run(() => api.post(`/purchase/vendor-invoices/${id}/approve/`), 'Bill approved for payment')}>Approve for payment</Btn>
          )}
          {bill.match_status === 'APPROVED' && bill.payment_status !== 'PAID' && isManager && (
            <Btn variant="white" icon={ic.rupee} onClick={() => run(() => api.patch(`/purchase/vendor-invoices/${id}/`, { payment_status: 'PAID' }), 'Marked as paid')}>Mark paid</Btn>
          )}
        </>}
      />

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))', gap: 14, marginBottom: 20 }}>
        <Stat label="Amount before tax" value={money(bill.amount)} />
        <Stat label="GST" value={money(bill.tax_amount)} />
        <Stat label="Bill total" value={money(bill.total_amount)} />
        <Stat label="Debit notes adjusted" value={money(-Number(bill.debit_note_amount || 0))} tone={Number(bill.debit_note_amount) ? 'bad' : undefined} />
        <Stat label="Net payable" value={money(bill.net_payable)} highlight />
      </div>

      {(match || bill.mismatch_notes) && (
        <Notice tone={matched ? 'green' : 'red'}>
          {match && <div style={{ marginBottom: 6, color: '#334155' }}>Expected from GRN × PO price: <b>{money(match.expected_amount)}</b> + GST <b>{money(match.expected_tax)}</b></div>}
          {(match?.discrepancies || (bill.mismatch_notes ? bill.mismatch_notes.split('\n') : [])).map((d, i) => <div key={i} style={{ color: '#b91c1c' }}>• {d}</div>)}
          {match?.matched && <div style={{ color: '#15803d', fontWeight: 600 }}>Bill matches the goods received.</div>}
        </Notice>
      )}

      <Card title={`Open debit notes for ${bill.vendor_name}`} subtitle="Adjust a note to reduce what is paid on this bill.">
        <Table head={<><th>Note</th><th>Reason</th><th>Source</th><th style={{ textAlign: 'right' }}>Amount</th><th /></>}>
          {notes.length === 0 ? <EmptyRow cols={5} text="None open." />
            : notes.map(n => (
              <Row key={n.id}>
                <td style={{ fontWeight: 700, color: PRIMARY }}>{n.note_number}</td><td>{n.reason_display}</td><td>{n.grn_number || n.source_ref || '—'} {n.part_no && `· ${n.part_no}`}</td>
                <td className="erp-num" style={{ textAlign: 'right' }}>{money(n.total_amount)}</td>
                <td style={{ textAlign: 'right' }}>{bill.payment_status !== 'PAID' && (
                  <Btn small onClick={() => run(() => api.post(`/purchase/vendor-invoices/${id}/adjust-debit-note/`, { debit_note: n.id }), `${n.note_number} adjusted`)}>Adjust in this bill</Btn>
                )}</td>
              </Row>
            ))}
        </Table>
      </Card>
    </Page>
  )
}
