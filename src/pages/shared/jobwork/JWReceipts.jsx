// pages/shared/jobwork/JWReceipts.jsx — goods received back, and checking the job worker's bill against them.
import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import api from '../../../api/axios'
import Toast from '../../../components/Toast'
import { PRIMARY, dateIN, errorText, input, money, qty, today, Field, Modal, Page, PageBanner, Card, Toolbar, Check, Btn, ic, Table, Row, EmptyRow, Pager, Pill, Notice } from '../erpUI'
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
    <Page>
      {toast && <Toast message={toast} onClose={() => setToast(null)} />}
      <PageBanner
        eyebrow="Job Work · Receipts & bills"
        title="Job-Work Receipts & Bills"
        subtitle="Tick the receipts a job worker's bill covers, then record the bill: it is checked against good pieces × rate."
        actions={
          <Btn variant="white" icon={ic.file} disabled={!chosen.length || vendorsChosen.length > 1} onClick={() => setBill(true)}
            title={vendorsChosen.length > 1 ? 'Choose receipts of one job worker' : ''}>
            Record bill{chosen.length ? ` (${chosen.length})` : ''}
          </Btn>
        }
      />
      <Card>
        <Toolbar>
          <select style={{ ...input, width: 240 }} value={vendor} onChange={e => { setVendor(e.target.value); setPage(1); setSel({}) }}>
            <option value="">All job workers</option>{vendors.filter(v => v.vendor_type === 'SUBCONTRACTOR').map(v => <option key={v.id} value={v.id}>{v.name}</option>)}
          </select>
          <input style={{ ...input, width: 260 }} placeholder="Receipt, order, their DC no…" value={search} onChange={e => { setSearch(e.target.value); setPage(1) }} />
          <Check checked={unbilled} onChange={e => { setUnbilled(e.target.checked); setPage(1) }}>Not yet billed only</Check>
        </Toolbar>
        <Table head={<><th /><th>Receipt</th><th>Date</th><th>Job worker</th><th>Order</th><th>Their DC</th>
          <th style={{ textAlign: 'right' }}>Good</th><th style={{ textAlign: 'right' }}>Charges</th><th style={{ textAlign: 'right' }}>GST</th><th>Debit notes</th><th>Bill</th></>}>
          {data.results.length === 0 ? <EmptyRow cols={11} text="No receipts." />
            : data.results.map(r => (
              <Row key={r.id} onClick={() => navigate(`/${role}/jobwork/orders/${r.order}`)}>
                <td onClick={e => e.stopPropagation()}>{!r.bill && num(r.charge_amount) > 0 && <input type="checkbox" style={{ width: 16, height: 16, accentColor: PRIMARY, cursor: 'pointer' }} checked={!!sel[r.id]} onChange={() => toggle(r)} />}</td>
                <td style={{ fontWeight: 700, color: PRIMARY }}>{r.receipt_number}</td><td>{dateIN(r.receipt_date)}</td><td>{r.vendor_name}</td>
                <td>{r.jwo_number}<div style={{ fontSize: 11, color: '#94a3b8', fontFamily: 'monospace' }}>{r.output_part_no}</div></td>
                <td>{r.vendor_challan_number || '—'}</td><td className="erp-num" style={{ textAlign: 'right' }}>{qty(r.good_total)}</td>
                <td className="erp-num" style={{ textAlign: 'right' }}>{money(r.charge_amount)}</td><td className="erp-num" style={{ textAlign: 'right' }}>{money(r.tax_amount)}</td>
                <td>{r.lines.filter(l => l.debit_note_number).map(l => l.debit_note_number).join(', ') || '—'}</td>
                <td>{r.bill_number || (num(r.charge_amount) > 0 ? <Pill value="UNPAID" label="Not billed" /> : '—')}</td>
              </Row>
            ))}
        </Table>
        <Pager page={page} count={data.count} onChange={setPage} />
      </Card>
      {bill && <BillModal receipts={chosen} onClose={() => setBill(false)} onDone={res => { setBill(false); setSel({}); setResult(res); load() }} />}
      {result && (
        <Modal title={`Bill ${result.invoice_number} recorded`} onClose={() => setResult(null)}>
          <div style={{ marginBottom: 14 }}><Pill value={result.match_status} /></div>
          <div style={{ border: '1px solid #e2e8f0', borderRadius: 10, overflow: 'hidden', marginBottom: 14, fontSize: 13 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', padding: '10px 14px', borderBottom: '1px solid #f1f5f9' }}><span style={{ color: '#64748b' }}>Expected (good pieces × rate)</span><b className="erp-num">{money(result.expected_amount)} + GST {money(result.expected_tax)}</b></div>
            <div style={{ display: 'flex', justifyContent: 'space-between', padding: '10px 14px', background: '#f8fafc' }}><span style={{ color: '#64748b' }}>Bill total</span><b className="erp-num" style={{ color: PRIMARY }}>{money(result.invoice_amount)}</b></div>
          </div>
          {result.discrepancies?.length > 0 && <Notice tone="red">{result.discrepancies.map((x, i) => <div key={i}>• {x}</div>)}</Notice>}
          <p style={{ fontSize: 12.5, color: '#64748b', margin: '0 0 16px' }}>Open debit notes of this job worker (spoiled pieces) can be adjusted on the bill under Purchase → Vendor Bills.</p>
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8, borderTop: '1px solid #f1f5f9', paddingTop: 16 }}>
            <Btn onClick={() => setResult(null)}>Close</Btn>
            <Btn variant="primary" icon={ic.file} onClick={() => navigate(`/${role}/purchase/bills/${result.invoice_id}`)}>Open bill</Btn>
          </div>
        </Modal>
      )}
    </Page>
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
      <div style={{ fontSize: 13, color: '#475569', marginBottom: 16, background: '#f8fafc', borderRadius: 10, padding: '10px 14px', lineHeight: 1.6 }}>
        Covers {receipts.map(r => r.receipt_number).join(', ')}. Expected <b>{money(expC)}</b> + GST <b>{money(expT)}</b>. Enter the figures printed on their bill.
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
        <Field label="Their bill no. *"><input style={input} value={f.invoice_number} onChange={e => setF({ ...f, invoice_number: e.target.value })} /></Field>
        <Field label="Bill date"><input type="date" style={input} value={f.invoice_date} onChange={e => setF({ ...f, invoice_date: e.target.value })} /></Field>
        <Field label="Amount before GST (₹)"><input type="number" style={input} value={f.amount} onChange={e => setF({ ...f, amount: e.target.value })} /></Field>
        <Field label="GST (₹)"><input type="number" style={input} value={f.tax_amount} onChange={e => setF({ ...f, tax_amount: e.target.value })} /></Field>
      </div>
      {err && <div style={{ color: '#dc2626', fontSize: 13, marginBottom: 10 }}>{err}</div>}
      <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8, borderTop: '1px solid #f1f5f9', paddingTop: 16 }}>
        <Btn onClick={onClose}>Cancel</Btn><Btn variant="primary" icon={ic.check} disabled={busy} onClick={save}>{busy ? 'Saving…' : 'Record & check'}</Btn>
      </div>
    </Modal>
  )
}
