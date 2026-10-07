// pages/shared/finance/FinanceLink.jsx
// Small pieces other ERP modules show on their own pages:
//   <FinancePostingCard type="SALES_INVOICE" id={invoice.id} role={role} />   → "Accounts: SAL/26-27/00012 · ₹40,000 unpaid"
//   <PayAdvanceButton po={po} onDone={reload} />                   → pay a PO advance from a bank account
//   <FinanceStatusPill row={useFinanceStatus('CUSTOMER_RECEIPT', ids)[id]} />   → one status word in a table
// Plain inline styles, because Finance's own stylesheet is not loaded on other modules' pages.
import { useCallback, useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import api from '../../../api/axios'
import { financeApi } from './financeApi'

const PRIMARY = '#122C41'
const BORDER = '#e2e8f0'
const MUTED = '#64748b'
const FONT = "'Inter', 'Segoe UI', sans-serif"
const fmt = n => new Intl.NumberFormat('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(Number(n || 0))
const errText = e => {
  const d = e?.response?.data
  return (typeof d?.detail === 'string' && d.detail) || d?.error || (Array.isArray(d?.errors) && d.errors[0]) || 'Something went wrong.'
}

const TONE = {
  SUBMITTED: { color: '#067647', bg: '#ecfdf3', border: '#abefc6' },
  DRAFT: { color: '#b54708', bg: '#fffaeb', border: '#fedf89' },
  FAILED: { color: '#a51f1f', bg: '#fdf0f0', border: '#f5c2c2' },
  WAITING: { color: '#475569', bg: '#f8fafc', border: BORDER },
  CANCELLED: { color: '#475569', bg: '#f8fafc', border: BORDER },
}

function describe(d) {
  if (d.status === 'SUBMITTED') {
    if (d.voucher_status === 'PENDING_APPROVAL') return 'Sent to Finance — waiting for approval'
    if (d.pending === null || d.pending === undefined) return `Posted as ${d.voucher_number}`
    return Number(d.pending) > 0
      ? `Posted as ${d.voucher_number} · ₹${fmt(d.pending)} still unpaid${Number(d.paid) > 0 ? ` (₹${fmt(d.paid)} ${d.doc_type === 'VENDOR_BILL' ? 'paid' : 'received'})` : ''}`
      : `Posted as ${d.voucher_number} · fully settled`
  }
  if (d.status === 'DRAFT') return 'Saved in Finance as a draft — the accountant will post it'
  if (d.status === 'WAITING') return 'Waiting — Finance is not set up yet'
  if (d.status === 'CANCELLED') return 'Cancelled — the entry was reversed in the books'
  return 'Not in the books yet — Finance has been told why'
}

/** Where this ERP document stands in the books. Renders nothing until the document has been sent to Finance. */
export function FinancePostingCard({ type, id, role, refreshKey, style }) {
  const navigate = useNavigate()
  const [d, setD] = useState(null)
  useEffect(() => {
    if (!id) return undefined
    let alive = true
    financeApi.erpStatus(type, id).then(r => { if (alive) setD(r.documents?.[id] || null) }).catch(() => { if (alive) setD(null) })
    return () => { alive = false }
  }, [type, id, refreshKey])
  if (!d) return null
  const t = TONE[d.status] || TONE.FAILED
  const r = role === 'manager' ? 'manager' : 'employee'
  return (
    <div style={{ display: 'flex', gap: 12, alignItems: 'center', flexWrap: 'wrap', padding: '10px 14px', borderRadius: 10,
      border: `1px solid ${t.border}`, background: t.bg, fontFamily: FONT, fontSize: 13, ...style }}>
      <span style={{ fontWeight: 800, fontSize: 11, letterSpacing: '.05em', textTransform: 'uppercase', color: t.color }}>Accounts</span>
      <span style={{ color: '#0f172a', flex: '1 1 260px', minWidth: 0 }}>
        {describe(d)}
        {d.status !== 'SUBMITTED' && d.error && <span style={{ display: 'block', color: MUTED, fontSize: 12, marginTop: 2 }}>{d.error}</span>}
      </span>
      {d.can_open && (
        <button type="button" onClick={() => navigate(d.voucher_id ? `/${r}/finance/vouchers/${d.voucher_id}` : `/${r}/finance/erp-link`)}
          style={{ border: `1px solid ${t.border}`, background: '#fff', color: PRIMARY, borderRadius: 8, padding: '5px 12px', fontWeight: 600,
            fontSize: 12.5, cursor: 'pointer', fontFamily: FONT }}>
          {d.voucher_id ? 'Open voucher' : 'Open in Finance'}
        </button>
      )}
    </div>
  )
}

/** "Pay advance" on an approved purchase order: books a Payment voucher (Dr vendor advance, Cr bank). */
export function PayAdvanceButton({ po, onDone, buttonStyle }) {
  const [open, setOpen] = useState(false)
  const [banks, setBanks] = useState(null)
  const [form, setForm] = useState({ bank_ledger_id: '', advance_amount: '', payment_mode: 'NEFT', reference_number: '' })
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [advances, setAdvances] = useState([])
  const loadAdvances = useCallback(() => {
    if (!po?.id) return
    financeApi.erpStatus('PO_ADVANCE', po.id).then(r => setAdvances(r.documents?.[po.id] || [])).catch(() => setAdvances([]))
  }, [po?.id])
  useEffect(() => { loadAdvances() }, [loadAdvances])
  const show = () => {
    setOpen(true)
    setError('')
    setForm(f => ({ ...f, advance_amount: Number(po.advance_amount) > 0 && !advances.length ? String(po.advance_amount) : f.advance_amount }))
    financeApi.erpBankAccounts().then(r => {
      setBanks(r)
      setForm(f => ({ ...f, bank_ledger_id: f.bank_ledger_id || r.accounts.find(a => a.kind === 'BANK')?.id || '' }))
    }).catch(e => setError(errText(e)))
  }
  const pay = async () => {
    setSaving(true)
    setError('')
    try {
      const { data } = await api.post(`/purchase/purchase-orders/${po.id}/pay-advance/`, form)
      setOpen(false)
      loadAdvances()
      onDone?.(data)
      alert(data.message)
    } catch (e) { setError(errText(e)) } finally { setSaving(false) }
  }
  const paid = advances.filter(a => a.status === 'SUBMITTED').reduce((s, a) => s + Number(a.amount), 0)
  const allowed = !['DRAFT', 'PENDING_APPROVAL', 'CANCELLED'].includes(po?.status)
  const input = { width: '100%', boxSizing: 'border-box', border: `1px solid ${BORDER}`, borderRadius: 8, padding: '8px 10px', fontSize: 13.5, fontFamily: FONT }
  const label = { fontSize: 12, fontWeight: 600, color: '#334155', display: 'grid', gap: 4 }
  return (
    <>
      <button type="button" disabled={!allowed} onClick={show} title={allowed ? 'Pay an advance to the vendor from a bank account' : 'Approve the PO first'}
        style={{ border: `1.5px solid ${PRIMARY}`, background: '#fff', color: PRIMARY, borderRadius: 8, padding: '8px 14px', fontWeight: 600,
          fontSize: 13, cursor: allowed ? 'pointer' : 'not-allowed', opacity: allowed ? 1 : 0.5, fontFamily: FONT, ...buttonStyle }}>
        Pay advance{paid > 0 ? ` (₹${fmt(paid)} paid)` : ''}
      </button>
      {open && (
        <div role="dialog" aria-modal="true" aria-label="Pay advance" onClick={() => setOpen(false)}
          style={{ position: 'fixed', inset: 0, background: 'rgba(15,23,42,.45)', display: 'grid', placeItems: 'center', zIndex: 1000, padding: 16 }}>
          <div onClick={e => e.stopPropagation()} style={{ background: '#fff', borderRadius: 14, width: 'min(460px, 100%)', padding: 22, fontFamily: FONT, display: 'grid', gap: 14 }}>
            <div>
              <h3 style={{ margin: 0, color: PRIMARY, fontSize: 17 }}>Pay advance — {po.po_number}</h3>
              <p style={{ margin: '4px 0 0', color: MUTED, fontSize: 12.5 }}>
                Books a payment in Finance: the vendor's account shows the advance, the bank goes down. Large payments wait for Finance approval.
              </p>
            </div>
            {banks && !banks.finance_ready && <div style={{ color: '#a51f1f', fontSize: 13 }}>Finance is not set up yet — ask your accountant to finish Finance setup first.</div>}
            {banks && banks.finance_ready && !banks.can_pay && <div style={{ color: '#a51f1f', fontSize: 13 }}>Your Finance role cannot make payments. Ask your Finance administrator.</div>}
            <label style={label}>Paid from
              <select style={input} value={form.bank_ledger_id} onChange={e => setForm({ ...form, bank_ledger_id: e.target.value })}>
                <option value="">Choose bank / cash account</option>
                {(banks?.accounts || []).map(a => <option key={a.id} value={a.id}>{a.name}{a.kind === 'CASH' ? ' (cash)' : ''}</option>)}
              </select>
            </label>
            <div style={{ display: 'grid', gap: 12, gridTemplateColumns: '1fr 1fr' }}>
              <label style={label}>Amount (₹)
                <input style={input} inputMode="decimal" value={form.advance_amount} onChange={e => setForm({ ...form, advance_amount: e.target.value })} />
              </label>
              <label style={label}>Mode
                <select style={input} value={form.payment_mode} onChange={e => setForm({ ...form, payment_mode: e.target.value })}>
                  {['NEFT', 'RTGS', 'IMPS', 'UPI', 'CHEQUE', 'CASH'].map(m => <option key={m}>{m}</option>)}
                </select>
              </label>
            </div>
            <label style={label}>UTR / cheque no.
              <input style={input} value={form.reference_number} onChange={e => setForm({ ...form, reference_number: e.target.value })} />
            </label>
            {advances.length > 0 && (
              <div style={{ fontSize: 12.5, color: MUTED }}>
                Earlier advances: {advances.map(a => `₹${fmt(a.amount)} ${a.voucher_number ? `(${a.voucher_number})` : `(${a.voucher_status_label || a.status_label})`}`).join(', ')}
              </div>
            )}
            {error && <div style={{ color: '#a51f1f', fontSize: 13 }}>{error}</div>}
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
              <button type="button" onClick={() => setOpen(false)} style={{ border: `1px solid ${BORDER}`, background: '#fff', borderRadius: 8, padding: '8px 14px', cursor: 'pointer', fontFamily: FONT }}>Close</button>
              <button type="button" disabled={saving || !form.bank_ledger_id || !(Number(form.advance_amount) > 0)} onClick={pay}
                style={{ border: 'none', background: PRIMARY, color: '#fff', borderRadius: 8, padding: '8px 16px', fontWeight: 600, cursor: 'pointer', fontFamily: FONT,
                  opacity: saving || !form.bank_ledger_id || !(Number(form.advance_amount) > 0) ? 0.6 : 1 }}>
                {saving ? 'Booking…' : 'Pay & book'}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  )
}

/** One-word Finance status for a table cell; hover shows the detail. */
export function FinanceStatusPill({ row }) {
  if (!row) return <span style={{ color: '#9ca3af' }}>—</span>
  const t = TONE[row.status] || TONE.FAILED
  const word = { SUBMITTED: row.voucher_number || 'Awaiting approval', DRAFT: 'Draft', WAITING: 'Waiting', CANCELLED: 'Cancelled' }[row.status] || 'Not posted'
  return (
    <span title={row.status === 'SUBMITTED' ? describe(row) : (row.error || describe(row))}
      style={{ fontSize: 11.5, fontWeight: 700, color: t.color, background: t.bg, border: `1px solid ${t.border}`, padding: '2px 8px', borderRadius: 10, whiteSpace: 'nowrap' }}>
      {word}
    </span>
  )
}
