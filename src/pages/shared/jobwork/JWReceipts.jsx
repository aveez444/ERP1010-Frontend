// pages/shared/jobwork/JWReceipts.jsx — goods received back, and checking the job worker's bill against them.
import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import api from '../../../api/axios'
import Toast from '../../../components/Toast'
import { FONT, PRIMARY, card, dateIN, errorText, input, money, outlineBtn, primaryBtn, qty, td, th, today, Field, Modal, PageHeader, Pager, Pill, Row } from '../engineering/engUI'
import { num, useJobWorkers } from './jwUI'

export default function JWReceipts({ role = 'employee' }) {
  const navigate = useNavigate()
  const vendors = useJobWorkers()
  const [vendor, setVendor] = useState('')
  const [unbilled, setUnbilled] = useState(false)
  const [search, setSearch] = useState('')
  const [page, setPage] = useState(1)
  const [data, setData] = useState({ results: [], count: 0 })
  const [sel, setSel] = useState({})
  const [bill, setBill] = useState(false)
  const [result, setResult] = useState(null)
  const [toast, setToast] = useState(null)
  const load = () => api.get('/jobwork/receipts/', { params: { vendor: vendor || undefined, unbilled: unbilled ? 'true' : undefined, search: search || undefined, page } })
    .then(r => setData(r.data?.results ? r.data : { results: r.data || [], count: (r.data || []).length }))
    .catch(e => setToast(errorText(e)))
  useEffect(() => { const t = setTimeout(load, 250); return () => clearTimeout(t) }, [vendor, unbilled, search, page])

  const chosen = data.results.filter(r => sel[r.id])
  const vendorsChosen = [...new Set(chosen.map(r => r.vendor))]
  const toggle = r => setSel(s => ({ ...s, [r.id]: !s[r.id] }))

  return (
    <div style={{ fontFamily: FONT }}>
      {toast && <Toast message={toast} onClose={() => setToast(null)} />}
      <PageHeader title="Job-Work Receipts & Bills" subtitle="Tick the receipts a job worker's bill covers, then record the bill: it is checked against good pieces × rate.">
        <button style={primaryBtn} disabled={!chosen.length || vendorsChosen.length > 1} onClick={() => setBill(true)}
          title={vendorsChosen.length > 1 ? 'Choose receipts of one job worker' : ''}>
          Record bill{chosen.length ? ` (${chosen.length})` : ''}
        </button>
      </PageHeader>
      <div style={{ display: 'flex', gap: 10, marginBottom: 14, flexWrap: 'wrap', alignItems: 'center' }}>
        <select style={{ ...input, maxWidth: 260 }} value={vendor} onChange={e => { setVendor(e.target.value); setPage(1); setSel({}) }}>
          <option value="">All job workers</option>{vendors.filter(v => v.vendor_type === 'SUBCONTRACTOR').map(v => <option key={v.id} value={v.id}>{v.name}</option>)}
        </select>
        <input style={{ ...input, maxWidth: 280 }} placeholder="Receipt, order, their DC no…" value={search} onChange={e => { setSearch(e.target.value); setPage(1) }} />
        <label style={{ fontSize: 13, display: 'flex', gap: 6, alignItems: 'center' }}><input type="checkbox" checked={unbilled} onChange={e => { setUnbilled(e.target.checked); setPage(1) }} /> Not yet billed only</label>
      </div>
      <div style={{ ...card, overflow: 'auto' }}>
        <table style={{ width: '100%', borderCollapse: 'collapse' }}>
          <thead><tr><th style={th} /><th style={th}>Receipt</th><th style={th}>Date</th><th style={th}>Job worker</th><th style={th}>Order</th><th style={th}>Their DC</th>
            <th style={{ ...th, textAlign: 'right' }}>Good</th><th style={{ ...th, textAlign: 'right' }}>Charges</th><th style={{ ...th, textAlign: 'right' }}>GST</th><th style={th}>Debit notes</th><th style={th}>Bill</th></tr></thead>
          <tbody>
            {data.results.length === 0 ? <tr><td colSpan={11} style={{ ...td, textAlign: 'center', color: '#94a3b8', padding: 30 }}>No receipts.</td></tr>
              : data.results.map(r => (
                <Row key={r.id} onClick={() => navigate(`/${role}/jobwork/orders/${r.order}`)}>
                  <td style={td} onClick={e => e.stopPropagation()}>{!r.bill && num(r.charge_amount) > 0 && <input type="checkbox" checked={!!sel[r.id]} onChange={() => toggle(r)} />}</td>
                  <td style={{ ...td, fontWeight: 700, color: PRIMARY }}>{r.receipt_number}</td><td style={td}>{dateIN(r.receipt_date)}</td><td style={td}>{r.vendor_name}</td>
                  <td style={td}>{r.jwo_number}<div style={{ fontSize: 11, color: '#94a3b8', fontFamily: 'monospace' }}>{r.output_part_no}</div></td>
                  <td style={td}>{r.vendor_challan_number || '—'}</td><td style={{ ...td, textAlign: 'right' }}>{qty(r.good_total)}</td>
                  <td style={{ ...td, textAlign: 'right' }}>{money(r.charge_amount)}</td><td style={{ ...td, textAlign: 'right' }}>{money(r.tax_amount)}</td>
                  <td style={td}>{r.lines.filter(l => l.debit_note_number).map(l => l.debit_note_number).join(', ') || '—'}</td>
                  <td style={td}>{r.bill_number || (num(r.charge_amount) > 0 ? <Pill value="UNPAID" label="NOT BILLED" /> : '—')}</td>
                </Row>
              ))}
          </tbody>
        </table>
      </div>
      <Pager page={page} count={data.count} onChange={setPage} />
      {bill && <BillModal receipts={chosen} onClose={() => setBill(false)} onDone={res => { setBill(false); setSel({}); setResult(res); load() }} />}
      {result && (
        <Modal title={`Bill ${result.invoice_number} recorded`} onClose={() => setResult(null)}>
          <div style={{ marginBottom: 10 }}><Pill value={result.match_status} /></div>
          <table style={{ width: '100%', fontSize: 13 }}><tbody>
            <tr><td>Expected (good pieces × rate)</td><td style={{ textAlign: 'right' }}>{money(result.expected_amount)} + GST {money(result.expected_tax)}</td></tr>
            <tr><td>Bill total</td><td style={{ textAlign: 'right' }}>{money(result.invoice_amount)}</td></tr>
          </tbody></table>
          {result.discrepancies?.length > 0 && <ul style={{ color: '#b91c1c', fontSize: 13 }}>{result.discrepancies.map((x, i) => <li key={i}>{x}</li>)}</ul>}
          <p style={{ fontSize: 12.5, color: '#64748b' }}>Open debit notes of this job worker (spoiled pieces) can be adjusted on the bill under Purchase → Vendor Bills.</p>
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
            <button style={outlineBtn} onClick={() => setResult(null)}>Close</button>
            <button style={primaryBtn} onClick={() => navigate(`/${role}/purchase/bills/${result.invoice_id}`)}>Open bill</button>
          </div>
        </Modal>
      )}
    </div>
  )
}

function BillModal({ receipts, onClose, onDone }) {
  const expC = receipts.reduce((s, r) => s + num(r.charge_amount), 0)
  const expT = receipts.reduce((s, r) => s + num(r.tax_amount), 0)
  const [f, setF] = useState({ invoice_number: '', invoice_date: today(), amount: expC.toFixed(2), tax_amount: expT.toFixed(2) })
  const [err, setErr] = useState('')
  const [busy, setBusy] = useState(false)
  const save = async () => {
    setBusy(true); setErr('')
    try {
      const r = await api.post('/jobwork/bills/', { vendor: receipts[0].vendor, receipts: receipts.map(r => r.id), ...f })
      onDone(r.data)
    } catch (e) { setErr(errorText(e)) } finally { setBusy(false) }
  }
  return (
    <Modal title={`Bill from ${receipts[0].vendor_name}`} onClose={onClose}>
      <div style={{ fontSize: 13, color: '#475569', marginBottom: 12 }}>
        Covers {receipts.map(r => r.receipt_number).join(', ')}. Expected <b>{money(expC)}</b> + GST <b>{money(expT)}</b>. Enter the figures printed on their bill.
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
        <Field label="Their bill no. *"><input style={input} value={f.invoice_number} onChange={e => setF({ ...f, invoice_number: e.target.value })} /></Field>
        <Field label="Bill date"><input type="date" style={input} value={f.invoice_date} onChange={e => setF({ ...f, invoice_date: e.target.value })} /></Field>
        <Field label="Amount before GST (₹)"><input type="number" style={input} value={f.amount} onChange={e => setF({ ...f, amount: e.target.value })} /></Field>
        <Field label="GST (₹)"><input type="number" style={input} value={f.tax_amount} onChange={e => setF({ ...f, tax_amount: e.target.value })} /></Field>
      </div>
      {err && <div style={{ color: '#b91c1c', fontSize: 13, marginBottom: 10 }}>{err}</div>}
      <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
        <button style={outlineBtn} onClick={onClose}>Cancel</button><button style={primaryBtn} disabled={busy} onClick={save}>{busy ? 'Saving…' : 'Record & check'}</button>
      </div>
    </Modal>
  )
}
