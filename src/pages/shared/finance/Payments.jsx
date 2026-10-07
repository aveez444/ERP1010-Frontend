// pages/shared/finance/Payments.jsx
// Cheques & bank payments: pay suppliers in one run (one payment voucher each + the bank's bulk-upload file),
// the cheque register with printing on the bank's leaf, cheque books, the cheque layout and the bank file layout.
import { Fragment, useCallback, useEffect, useMemo, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { financeApi, saveBlob } from './financeApi'
import { BORDER, MUTED, PRIMARY, apiError, fmtAmt, fmtDate, financeBase, ic, todayISO, useAccess, useToast } from './financeCore'
import { Alert, Card, EmptyState, Field, Grid, Icon, Modal, Page, PageBanner, ReasonModal, Spinner } from './financeUI'
import { Pill, Tabs, Tile } from './p2UI'

const STATUS_PILL = {
  ISSUED: ['Issued', '#1c5cab', '#eef5fd'], PRINTED: ['Printed', '#1c5cab', '#eef5fd'], CLEARED: ['Cleared', '#067647', '#ecfdf3'],
  CANCELLED: ['Cancelled', '#64748b', '#f1f5f9'], SPOILT: ['Spoilt leaf', '#8a5a00', '#fff8e8'],
  READY: ['Ready', '#1c5cab', '#eef5fd'], PROBLEM: ['Bank details missing', '#a51f1f', '#fdf0f0'], ERROR: ['Not made', '#a51f1f', '#fdf0f0'],
  POSTED: ['Posted', '#067647', '#ecfdf3'], PENDING_APPROVAL: ['Waiting approval', '#8a5a00', '#fff8e8'],
  DRAFT: ['Draft', '#475569', '#f1f5f9'], CREATED: ['Vouchers made', '#1c5cab', '#eef5fd'], EXPORTED: ['File downloaded', '#067647', '#ecfdf3'], DONE: ['Paid', '#067647', '#ecfdf3'],
}
const P = ({ s }) => { const [l, c, b] = STATUS_PILL[s] || [s, '#475569', '#f1f5f9']; return <Pill color={c} bg={b}>{l}</Pill> }

/* ─────────────── Print a cheque on the bank's leaf ─────────────── */
const esc = t => String(t ?? '').replace(/[&<>"]/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[ch]))
export function printCheque(data, { sample = false } = {}) {
  const L = data.layout
  const f = L.fields
  const at = (k, inner, extra = '') => `<div style="position:absolute;left:${f[k].x}mm;top:${f[k].y}mm;${extra}">${inner}</div>`
  const boxes = data.date_digits.split('').map((ch, i) => `<span style="position:absolute;left:${i * f.date.box_mm}mm;width:${f.date.box_mm}mm;text-align:center">${ch}</span>`).join('')
  const html = `<!doctype html><html><head><meta charset="utf-8"><title>Cheque ${esc(data.number)}</title><style>
    @page { size: ${L.width_mm}mm ${L.height_mm}mm; margin: 0 }
    html, body { margin: 0; padding: 0 }
    body { width: ${L.width_mm}mm; height: ${L.height_mm}mm; position: relative; font-family: Arial, sans-serif; font-size: ${L.font_size}pt; color: #000 }
    ${sample ? '.leaf { outline: 0.3mm dashed #888 } .hint { position:absolute; left:4mm; bottom:3mm; font-size:8pt; color:#888 }' : ''}
  </style></head><body><div class="leaf" style="position:absolute;inset:0">
    ${L.print_ac_payee ? at('ac_payee', '<div style="transform:rotate(-30deg);border-top:0.4mm solid #000;border-bottom:0.4mm solid #000;padding:0.6mm 2mm;font-size:9pt;font-weight:bold">A/c Payee</div>') : ''}
    ${at('date', boxes, `width:${f.date.box_mm * 8}mm;height:6mm;letter-spacing:0`)}
    ${at('payee', `<b>${esc(data.payee)}</b>`, `width:${f.payee.w}mm;white-space:nowrap;overflow:hidden`)}
    ${at('words1', esc(data.words1), `width:${f.words1.w}mm;white-space:nowrap;overflow:hidden`)}
    ${at('words2', esc(data.words2), `width:${f.words2.w}mm;white-space:nowrap;overflow:hidden`)}
    ${at('amount', `<b>${esc(data.amount_figures)}</b>`)}
    ${at('signatory', `<span style="font-size:9pt">For ${esc(data.company)}</span>`)}
    ${sample ? '<div class="hint">Test print on plain paper — hold it against a cheque leaf to check the positions</div>' : ''}
  </div><script>window.onload = () => { window.print(); setTimeout(() => window.close(), 300) }</script></body></html>`
  const w = window.open('', '_blank', 'width=900,height=500')
  if (!w) return false
  w.document.write(html)
  w.document.close()
  return true
}

/* ─────────────── Pay suppliers (payment run) ─────────────── */
function PayRun({ banks, toast, onCreated }) {
  const [dueBy, setDueBy] = useState(() => { const d = new Date(); d.setDate(d.getDate() + 7); return d.toLocaleDateString('en-CA') })
  const [d, setD] = useState(null)
  const [pick, setPick] = useState({})
  const [bank, setBank] = useState('')
  const [mode, setMode] = useState('NEFT')
  const [date, setDate] = useState(todayISO())
  const [busy, setBusy] = useState(false)
  useEffect(() => { setD(null); financeApi.payableBills(dueBy).then(r => { setD(r); setPick({}) }).catch(e => toast(apiError(e).message, 'error')) }, [dueBy, toast])
  useEffect(() => { if (!bank && banks[0]) setBank(banks[0].id) }, [banks, bank])
  const key = (p, b) => `${p.ledger_id}|${b.bill_reference}`
  const chosen = useMemo(() => Object.entries(pick).filter(([, v]) => v !== undefined && Number(v) > 0), [pick])
  const total = chosen.reduce((a, [, v]) => a + Number(v), 0)
  const pickDue = () => {
    const next = {}
    d.parties.forEach(p => { if (!p.bank_problems.length) p.bills.forEach(b => { if (b.is_due && !Number(b.in_draft_batch)) next[key(p, b)] = String(b.pending) }) })
    setPick(next)
  }
  const create = async () => {
    setBusy(true)
    try {
      const items = chosen.map(([k, amount]) => { const [party, ...ref] = k.split('|'); return { party, bill_reference: ref.join('|'), amount } })
      const r = await financeApi.createPaymentBatch({ bank, mode, payment_date: date, items })
      toast(`${r.number} made — check it, then make the vouchers`)
      onCreated(r.id)
    } catch (e) { toast(apiError(e).message, 'error') } finally { setBusy(false) }
  }
  if (!d) return <Spinner />
  return (
    <div style={{ display: 'grid', gap: 14, gridTemplateColumns: 'minmax(0, 1fr)' }}>
      <Card>
        <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap', alignItems: 'flex-end' }}>
          <Field label="Bills due by" style={{ width: 170 }}><input type="date" className="fin-input" value={dueBy} onChange={e => setDueBy(e.target.value)} /></Field>
          <button className="fin-btn fin-btn-outline" onClick={pickDue}>Tick everything due</button>
          {d.hold_mode !== 'OFF' && <span style={{ fontSize: 12.5, color: MUTED }}>GST-credit hold is {d.hold_mode === 'HOLD' ? 'blocking' : 'warning on'} payments — the amount to hold back is shown per supplier.</span>}
        </div>
      </Card>
      {d.parties.length === 0 ? <Card><EmptyState title="Nothing to pay" message="No supplier bills are outstanding." /></Card> : (
        <Card padded={false}>
          <div style={{ overflowX: 'auto' }}>
            <table className="fin-table">
              <thead><tr><th style={{ width: 34 }} /><th>Supplier / bill</th><th>Due</th><th style={{ textAlign: 'right' }}>Pending</th><th style={{ textAlign: 'right', width: 150 }}>Pay now</th></tr></thead>
              <tbody>{d.parties.map(p => (
                <Fragment key={p.ledger_id}>
                  <tr style={{ background: '#f8fafc' }}>
                    <td />
                    <td colSpan={2}><b>{p.name}</b> {p.is_msme && <Pill color="#6941c6" bg="#f4f3ff">MSME · 45 days</Pill>}
                      <div style={{ fontSize: 12, color: p.bank_problems.length ? '#a51f1f' : MUTED }}>
                        {p.bank_problems.length ? `Cannot pay by bank: ${p.bank_problems.join(', ')} — add them on the ledger` : `${p.bank_name || 'Bank'} · A/c ${p.account_number} · ${p.ifsc}`}
                        {Number(p.gst_hold) > 0 && <span style={{ color: '#8a5a00' }}> · hold back ₹{fmtAmt(p.gst_hold)} (GST credit at risk)</span>}
                      </div></td>
                    <td className="fin-num"><b>{fmtAmt(p.total)}</b></td><td />
                  </tr>
                  {p.bills.map(b => {
                    const k = key(p, b)
                    const on = pick[k] !== undefined
                    return (
                      <tr key={k} className="fin-row">
                        <td><input type="checkbox" aria-label={`Pay ${b.bill_reference}`} disabled={!!p.bank_problems.length} checked={on}
                          onChange={e => setPick(x => ({ ...x, [k]: e.target.checked ? String(b.pending) : undefined }))} /></td>
                        <td style={{ paddingLeft: 24 }}>{b.bill_reference} <span style={{ color: MUTED, fontSize: 12 }}>· {fmtDate(b.bill_date)}</span>
                          {Number(b.in_draft_batch) > 0 && <> <Pill>in a draft run</Pill></>}</td>
                        <td style={{ fontSize: 12.5, color: b.msme_late || b.days_overdue > 0 ? '#b42318' : undefined }}>
                          {fmtDate(b.due)}{b.msme_late && ' · MSME limit passed'}</td>
                        <td className="fin-num">{fmtAmt(b.pending)}</td>
                        <td>{on && <input className="fin-input fin-num" inputMode="decimal" value={pick[k]} onChange={e => setPick(x => ({ ...x, [k]: e.target.value }))} style={{ padding: '6px 8px' }} />}</td>
                      </tr>
                    )
                  })}
                </Fragment>
              ))}</tbody>
            </table>
          </div>
        </Card>
      )}
      {chosen.length > 0 && (
        <Card title={`Pay ${chosen.length} bill(s) — ₹${fmtAmt(total)}`}>
          <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap', alignItems: 'flex-end' }}>
            <Field label="From bank" style={{ width: 220 }}><select className="fin-input" value={bank} onChange={e => setBank(e.target.value)}>{banks.map(b => <option key={b.id} value={b.id}>{b.name}</option>)}</select></Field>
            <Field label="Mode" style={{ width: 120 }}><select className="fin-input" value={mode} onChange={e => setMode(e.target.value)}><option>NEFT</option><option>RTGS</option><option>IMPS</option></select></Field>
            <Field label="Payment date" style={{ width: 170 }}><input type="date" className="fin-input" value={date} onChange={e => setDate(e.target.value)} /></Field>
            <button className="fin-btn fin-btn-primary" disabled={busy || !bank} onClick={create}>{busy ? 'Making…' : 'Make payment run'}</button>
          </div>
        </Card>
      )}
    </div>
  )
}

/* ─────────────── Payment runs ─────────────── */
function Runs({ openId, toast, onVoucher }) {
  const [rows, setRows] = useState(null)
  const [open, setOpen] = useState(openId || null)
  const [busy, setBusy] = useState(false)
  const load = useCallback(() => financeApi.paymentBatches().then(setRows).catch(e => toast(apiError(e).message, 'error')), [toast])
  useEffect(() => { load() }, [load])
  const act = async (b, act) => {
    setBusy(true)
    try {
      if (act === 'file') {
        const res = await financeApi.paymentBatchFile(b.id)
        saveBlob(res, `${b.number}.csv`)
        const skipped = Number(res.headers?.['x-skipped'] || 0)
        toast(skipped ? `File saved. ${skipped} payment(s) are not in it yet (not posted).` : 'Bank file saved — upload it in your net banking')
      } else if (act === 'delete') {
        await financeApi.deletePaymentBatch(b.id)
        toast('Deleted')
      } else {
        const r = await financeApi.paymentBatchAction(b.id, act)
        if (act === 'vouchers') toast(r.problems ? `${r.posted} posted, ${r.problems} need attention` : `${r.posted} payment(s) posted`)
      }
      load()
    } catch (e) { toast(apiError(e).message, 'error') } finally { setBusy(false) }
  }
  if (!rows) return <Spinner />
  if (!rows.length) return <Card><EmptyState title="No payment runs yet" message="Pick bills under Pay suppliers to make the first one." /></Card>
  return (
    <div style={{ display: 'grid', gap: 12, gridTemplateColumns: 'minmax(0, 1fr)' }}>
      {rows.map(b => (
        <Card key={b.id} title={`${b.number} · ${b.mode} from ${b.bank}`} subtitle={`${fmtDate(b.payment_date)} · ${b.lines.length} bill(s) · ₹${fmtAmt(b.total)}`}
          actions={<>
            <P s={b.status} />
            <button className="fin-btn fin-btn-ghost fin-btn-sm" onClick={() => setOpen(o => (o === b.id ? null : b.id))}>{open === b.id ? 'Hide' : 'Details'}</button>
            {b.status === 'DRAFT' && <><button className="fin-btn fin-btn-danger fin-btn-sm" disabled={busy} onClick={() => window.confirm(`Delete ${b.number}?`) && act(b, 'delete')}>Delete</button>
              <button className="fin-btn fin-btn-primary fin-btn-sm" disabled={busy} onClick={() => act(b, 'vouchers')}>Make payment vouchers</button></>}
            {['CREATED', 'EXPORTED'].includes(b.status) && <button className="fin-btn fin-btn-primary fin-btn-sm" disabled={busy || !b.posted} onClick={() => act(b, 'file')}><Icon d={ic.download} size={14} /> Bank upload file</button>}
            {b.status === 'EXPORTED' && <button className="fin-btn fin-btn-outline fin-btn-sm" disabled={busy} onClick={() => act(b, 'done')}>Mark paid</button>}
          </>} padded={open === b.id ? false : true}>
          {open === b.id ? (
            <div style={{ overflowX: 'auto' }}>
              <table className="fin-table">
                <thead><tr><th>Supplier</th><th>Bill</th><th>Account</th><th style={{ textAlign: 'right' }}>Amount</th><th>Status</th><th>Voucher</th></tr></thead>
                <tbody>{b.lines.map(l => (
                  <tr key={l.id} className="fin-row"><td>{l.party}</td><td>{l.bill_reference || 'on account'}</td><td style={{ fontSize: 12 }}>{l.account_number} · {l.ifsc}</td>
                    <td className="fin-num">{fmtAmt(l.amount)}</td><td><P s={l.status} />{l.message && <div style={{ fontSize: 11.5, color: '#a51f1f' }}>{l.message}</div>}</td>
                    <td>{l.voucher_id && <button className="fin-link" onClick={() => onVoucher(l.voucher_id)}>{l.voucher_number || 'open'}</button>}</td></tr>
                ))}</tbody>
              </table>
            </div>
          ) : (
            <p style={{ margin: 0, fontSize: 13, color: MUTED }}>
              {b.status === 'DRAFT' && 'Next: make the payment vouchers (approval rules apply as usual).'}
              {b.status === 'CREATED' && `${b.posted} of ${b.lines.length} posted. Download the bank upload file and upload it in net banking.`}
              {b.status === 'EXPORTED' && 'File downloaded. Mark it paid once the bank confirms. Bank reconciliation will match the payments automatically.'}
              {b.status === 'DONE' && 'Paid.'}
            </p>
          )}
        </Card>
      ))}
    </div>
  )
}

/* ─────────────── Cheque register ─────────────── */
function Register({ data, reload, canEdit, toast, onVoucher, company }) {
  const [bank, setBank] = useState('')
  const [issue, setIssue] = useState(null)
  const [cancel, setCancel] = useState(null)
  const [vouchers, setVouchers] = useState(null)
  const rows = data.rows.filter(r => !bank || r.bank_id === bank)
  const print = async c => {
    try {
      const d = await financeApi.chequePrint(c.id)
      if (!printCheque({ ...d, company: d.company || company })) { toast('Allow pop-ups for this site to print cheques.', 'error'); return }
      await financeApi.chequeAction(c.id, 'printed')
      reload()
    } catch (e) { toast(apiError(e).message, 'error') }
  }
  const openIssue = async () => {
    setIssue({ voucher: '', number: '' })
    try {
      const r = await financeApi.vouchers({ voucher_type: 'PAYMENT', status: 'POSTED,PENDING_APPROVAL,DRAFT', page_size: 50 })
      const used = new Set(data.rows.filter(x => !['CANCELLED', 'SPOILT'].includes(x.status)).map(x => x.voucher_id))
      setVouchers((r.results || r).filter(v => !used.has(v.id)))
    } catch { setVouchers([]) }
  }
  const doIssue = async () => {
    try {
      const d = await financeApi.issueCheque({ voucher: issue.voucher, number: issue.number || undefined })
      toast(`Cheque ${d.number} recorded`)
      setIssue(null)
      reload()
      if (window.confirm(`Print cheque ${d.number} now?`)) print(d)
    } catch (e) { toast(apiError(e).message, 'error') }
  }
  return (
    <div style={{ display: 'grid', gap: 14, gridTemplateColumns: 'minmax(0, 1fr)' }}>
      <Card>
        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'flex-end' }}>
          <Field label="Bank" style={{ width: 220 }}><select className="fin-input" value={bank} onChange={e => setBank(e.target.value)}><option value="">All banks</option>{data.banks.map(b => <option key={b.id} value={b.id}>{b.name}</option>)}</select></Field>
          {canEdit && <button className="fin-btn fin-btn-primary" onClick={openIssue}><Icon d={ic.plus} size={14} /> Write a cheque</button>}
          {bank && canEdit && <button className="fin-btn fin-btn-outline" onClick={async () => {
            try { saveBlob(await financeApi.positivePay({ bank, from_date: todayISO().slice(0, 8) + '01', to_date: todayISO() }), 'positive_pay.csv') } catch (e) { toast(apiError(e).message, 'error') }
          }}><Icon d={ic.download} size={14} /> Positive-pay file (this month)</button>}
        </div>
      </Card>
      <Card padded={false}>
        {rows.length === 0 ? <EmptyState title="No cheques yet" message="Add your cheque book under Cheque books, then write a cheque against a payment voucher." /> : (
          <div style={{ overflowX: 'auto' }}>
            <table className="fin-table">
              <thead><tr><th>Cheque no.</th><th>Date</th><th>Bank</th><th>Payee</th><th style={{ textAlign: 'right' }}>Amount</th><th>Status</th><th>Voucher</th><th /></tr></thead>
              <tbody>{rows.map(c => (
                <tr key={c.id} className="fin-row">
                  <td><b>{c.number}</b></td><td>{fmtDate(c.cheque_date)}</td><td style={{ fontSize: 12.5 }}>{c.bank}</td><td>{c.payee}</td>
                  <td className="fin-num">{Number(c.amount) ? fmtAmt(c.amount) : ''}</td>
                  <td><P s={c.status} />{c.stale && <> <Pill color="#a51f1f" bg="#fdf0f0">over 3 months</Pill></>}{c.note && <div style={{ fontSize: 11.5, color: MUTED }}>{c.note}</div>}</td>
                  <td>{c.voucher_id && <button className="fin-link" onClick={() => onVoucher(c.voucher_id)}>{c.voucher_number || 'draft'}</button>}</td>
                  <td style={{ whiteSpace: 'nowrap' }}>{canEdit && ['ISSUED', 'PRINTED'].includes(c.status) && <>
                    <button className="fin-btn fin-btn-ghost fin-btn-sm" onClick={() => print(c)}><Icon d={ic.printer} size={14} /> {c.print_count ? 'Reprint' : 'Print'}</button>
                    <button className="fin-btn fin-btn-ghost fin-btn-sm" onClick={() => setCancel(c)}>Cancel</button>
                  </>}</td>
                </tr>
              ))}</tbody>
            </table>
          </div>
        )}
      </Card>
      <Modal open={!!issue} title="Write a cheque" subtitle="Against a payment voucher paid from a bank" onClose={() => setIssue(null)}
        footer={<><button className="fin-btn fin-btn-outline" onClick={() => setIssue(null)}>Cancel</button><button className="fin-btn fin-btn-primary" disabled={!issue?.voucher} onClick={doIssue}>Record cheque</button></>}>
        {issue && (!vouchers ? <Spinner /> : (
          <div style={{ display: 'grid', gap: 12 }}>
            <Field label="Payment voucher" required>
              <select className="fin-input" value={issue.voucher} onChange={e => setIssue(i => ({ ...i, voucher: e.target.value }))}>
                <option value="">Choose…</option>
                {vouchers.map(v => <option key={v.id} value={v.id}>{v.voucher_number || 'Draft'} · {fmtDate(v.voucher_date)} · {v.party_name || v.particulars} · ₹{fmtAmt(v.amount)}</option>)}
              </select>
            </Field>
            <Field label="Cheque number" hint="Blank = the next unused leaf of the cheque book"><input className="fin-input" value={issue.number} onChange={e => setIssue(i => ({ ...i, number: e.target.value.replace(/\D/g, '') }))} /></Field>
          </div>
        ))}
      </Modal>
      <ReasonModal open={!!cancel} title={`Cancel cheque ${cancel?.number}`} subtitle="The payment voucher stays as it is — cancel it separately if the payment itself is not happening."
        confirmLabel="Cancel cheque" danger onClose={() => setCancel(null)}
        onConfirm={async reason => { try { await financeApi.chequeAction(cancel.id, 'cancel', { reason }); toast('Cheque cancelled'); setCancel(null); reload() } catch (e) { toast(apiError(e).message, 'error') } }} />
    </div>
  )
}

/* ─────────────── Cheque books & layout ─────────────── */
function Books({ data, reload, canEdit, toast, company }) {
  const [bank, setBank] = useState(data.banks[0]?.id || '')
  const [book, setBook] = useState({ first_number: '', last_number: '' })
  const [spoilt, setSpoilt] = useState({ number: '', reason: '' })
  const [layout, setLayout] = useState(null)
  const b = data.banks.find(x => x.id === bank)
  useEffect(() => { if (bank) financeApi.chequeLayout(bank).then(setLayout).catch(() => {}) }, [bank])
  const setF = (k, axis, v) => setLayout(l => ({ ...l, fields: { ...l.fields, [k]: { ...l.fields[k], [axis]: v } } }))
  const run = async (fn, msg) => { try { await fn(); toast(msg); reload() } catch (e) { toast(apiError(e).message, 'error') } }
  const sample = { number: '000000', payee: 'Shree Krishna Fabricators Pvt Ltd', amount_figures: '**1,23,456.00/-',
    words1: 'Rupees One Lakh Twenty Three Thousand Four Hundred', words2: 'Fifty Six Only', date_digits: new Date().toLocaleDateString('en-GB').replace(/\//g, ''), company }
  const scale = 3.2
  if (!data.banks.length) return <Card><EmptyState title="No bank ledgers" message="Create a bank ledger first." /></Card>
  return (
    <div style={{ display: 'grid', gap: 14, gridTemplateColumns: 'minmax(0, 1fr)' }}>
      <Card><Field label="Bank" style={{ maxWidth: 280 }}><select className="fin-input" value={bank} onChange={e => setBank(e.target.value)}>{data.banks.map(x => <option key={x.id} value={x.id}>{x.name}</option>)}</select></Field></Card>
      <Grid min={320}>
        <Card title="Cheque books" subtitle={b?.next_number ? `Next leaf: ${b.next_number}` : 'No unused leaves'}>
          <div style={{ display: 'grid', gap: 10 }}>
            {(b?.books || []).map(x => (
              <div key={x.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', border: `1px solid ${BORDER}`, borderRadius: 10, padding: '8px 12px', fontSize: 13 }}>
                <span><b>{x.first} – {x.last}</b> · {x.left} of {x.leaves} left {!x.is_active && <Pill>put away</Pill>}</span>
                {canEdit && <button className="fin-btn fin-btn-ghost fin-btn-sm" onClick={() => run(() => financeApi.setChequeBook({ id: x.id, is_active: !x.is_active }), 'Saved')}>{x.is_active ? 'Put away' : 'Use again'}</button>}
              </div>
            ))}
            {canEdit && (
              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'flex-end' }}>
                <Field label="First leaf no." style={{ width: 120 }}><input className="fin-input" value={book.first_number} onChange={e => setBook(x => ({ ...x, first_number: e.target.value.replace(/\D/g, '') }))} /></Field>
                <Field label="Last leaf no." style={{ width: 120 }}><input className="fin-input" value={book.last_number} onChange={e => setBook(x => ({ ...x, last_number: e.target.value.replace(/\D/g, '') }))} /></Field>
                <button className="fin-btn fin-btn-outline" disabled={!book.first_number || !book.last_number} onClick={() => run(() => financeApi.addChequeBook({ bank, ...book }), 'Cheque book added').then(() => setBook({ first_number: '', last_number: '' }))}>Add book</button>
              </div>
            )}
            {canEdit && (
              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'flex-end', borderTop: `1px solid ${BORDER}`, paddingTop: 10 }}>
                <Field label="Spoilt leaf no." style={{ width: 120 }}><input className="fin-input" value={spoilt.number} onChange={e => setSpoilt(x => ({ ...x, number: e.target.value.replace(/\D/g, '') }))} /></Field>
                <Field label="Why" style={{ flex: 1, minWidth: 140 }}><input className="fin-input" value={spoilt.reason} onChange={e => setSpoilt(x => ({ ...x, reason: e.target.value }))} placeholder="torn / mis-printed" /></Field>
                <button className="fin-btn fin-btn-outline" disabled={!spoilt.number} onClick={() => run(() => financeApi.spoiltCheque({ bank, ...spoilt }), 'Recorded').then(() => setSpoilt({ number: '', reason: '' }))}>Record</button>
              </div>
            )}
          </div>
        </Card>
        <Card title="Cheque layout" subtitle="Millimetres from the top-left corner of the leaf"
          actions={layout && <>
            <button className="fin-btn fin-btn-outline fin-btn-sm" onClick={() => printCheque({ ...sample, layout }, { sample: true })}><Icon d={ic.printer} size={14} /> Test print</button>
            {canEdit && <button className="fin-btn fin-btn-primary fin-btn-sm" onClick={() => run(async () => setLayout(await financeApi.saveChequeLayout(bank, layout)), 'Layout saved')}>Save</button>}
          </>}>
          {!layout ? <Spinner /> : (
            <div style={{ display: 'grid', gap: 12 }}>
              <div style={{ overflowX: 'auto' }}>
                <div style={{ position: 'relative', width: layout.width_mm * scale, height: layout.height_mm * scale, background: 'linear-gradient(135deg, #f0f7ff, #fdfbf3)', border: `1px solid ${BORDER}`, borderRadius: 4, fontSize: 10.5 }}>
                  {Object.entries(layout.fields).map(([k, f]) => (
                    <span key={k} style={{ position: 'absolute', left: f.x * scale, top: f.y * scale, color: PRIMARY, whiteSpace: 'nowrap', fontWeight: 600 }}>
                      {k === 'date' ? sample.date_digits.split('').join(' ') : k === 'payee' ? sample.payee : k === 'words1' ? sample.words1 : k === 'words2' ? sample.words2 : k === 'amount' ? sample.amount_figures : k === 'ac_payee' ? (layout.print_ac_payee ? '‖ A/c Payee ‖' : '') : `For ${company}`}
                    </span>
                  ))}
                </div>
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: 'minmax(120px, 1.4fr) 80px 80px', gap: 6, alignItems: 'center', fontSize: 12.5 }}>
                <b>Field</b><b>Across</b><b>Down</b>
                {Object.entries(layout.fields).map(([k, f]) => (
                  <Fragment key={k}>
                    <span>{f.label}</span>
                    <input className="fin-input fin-num" disabled={!canEdit} style={{ padding: '5px 7px' }} value={f.x} onChange={e => setF(k, 'x', e.target.value)} />
                    <input className="fin-input fin-num" disabled={!canEdit} style={{ padding: '5px 7px' }} value={f.y} onChange={e => setF(k, 'y', e.target.value)} />
                  </Fragment>
                ))}
              </div>
              <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'flex-end' }}>
                <Field label="Leaf width mm" style={{ width: 110 }}><input className="fin-input fin-num" disabled={!canEdit} value={layout.width_mm} onChange={e => setLayout(l => ({ ...l, width_mm: e.target.value }))} /></Field>
                <Field label="Height mm" style={{ width: 100 }}><input className="fin-input fin-num" disabled={!canEdit} value={layout.height_mm} onChange={e => setLayout(l => ({ ...l, height_mm: e.target.value }))} /></Field>
                <Field label="Text size pt" style={{ width: 100 }}><input className="fin-input fin-num" disabled={!canEdit} value={layout.font_size} onChange={e => setLayout(l => ({ ...l, font_size: e.target.value }))} /></Field>
                <label style={{ display: 'flex', gap: 6, alignItems: 'center', fontSize: 13, paddingBottom: 8 }}><input type="checkbox" disabled={!canEdit} checked={layout.print_ac_payee} onChange={e => setLayout(l => ({ ...l, print_ac_payee: e.target.checked }))} /> Print "A/c Payee"</label>
              </div>
              <p style={{ margin: 0, fontSize: 12, color: MUTED }}>Standard Indian (CTS-2010) cheques are 203 × 92 mm. Print a test page on plain paper, hold it behind a leaf against the light and move fields by a millimetre or two until they sit on the lines. In the print window choose "Actual size" (no scaling).</p>
            </div>
          )}
        </Card>
      </Grid>
    </div>
  )
}

/* ─────────────── Bank file layout ─────────────── */
function FileLayout({ banks, canEdit, toast }) {
  const [bank, setBank] = useState(banks[0]?.id || '')
  const [f, setF] = useState(null)
  useEffect(() => { if (bank) financeApi.bankFileFormat(bank).then(setF).catch(() => {}) }, [bank])
  const move = (i, dir) => setF(x => { const c = [...x.columns]; const j = i + dir; if (j < 0 || j >= c.length) return x; [c[i], c[j]] = [c[j], c[i]]; return { ...x, columns: c } })
  const save = async () => { try { setF({ ...f, ...(await financeApi.saveBankFileFormat(bank, f)) }); toast('Layout saved') } catch (e) { toast(apiError(e).message, 'error') } }
  if (!banks.length) return <Card><EmptyState title="No bank ledgers" /></Card>
  return (
    <Card title="Bank upload file layout" subtitle="The columns your net banking's bulk-payment upload expects"
      actions={<><select className="fin-input" style={{ width: 200 }} value={bank} onChange={e => setBank(e.target.value)}>{banks.map(b => <option key={b.id} value={b.id}>{b.name}</option>)}</select>
        {canEdit && f && <button className="fin-btn fin-btn-primary fin-btn-sm" onClick={save}>Save</button>}</>}>
      {!f ? <Spinner /> : (
        <div style={{ display: 'grid', gap: 14 }}>
          <Alert tone="info">Every bank's corporate net banking has a "bulk upload" or "file upload" page with a sample file. Start from a layout below, make the columns match the bank's sample, and send the first file as a small test payment.</Alert>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            {Object.entries(f.presets).map(([k, p]) => (
              <button key={k} className={`fin-chip ${f.preset === k ? 'fin-chip-on' : ''}`} disabled={!canEdit} onClick={() => setF(x => ({ ...x, preset: k, columns: p.columns, header_row: p.header }))}>{p.label}</button>
            ))}
          </div>
          <div style={{ display: 'grid', gap: 6 }}>
            {f.columns.map((c, i) => (
              <div key={`${c}-${i}`} style={{ display: 'flex', gap: 8, alignItems: 'center', border: `1px solid ${BORDER}`, borderRadius: 8, padding: '6px 10px', fontSize: 13 }}>
                <span style={{ width: 28, color: MUTED }}>{i + 1}</span>
                <select className="fin-input" disabled={!canEdit} style={{ padding: '5px 8px', flex: 1 }} value={c} onChange={e => setF(x => ({ ...x, preset: 'CUSTOM', columns: x.columns.map((y, n) => (n === i ? e.target.value : y)) }))}>
                  {Object.entries(f.fields).map(([k, label]) => <option key={k} value={k}>{label}</option>)}
                </select>
                {canEdit && <>
                  <button className="fin-btn fin-btn-ghost fin-btn-sm" onClick={() => move(i, -1)} aria-label="Move up">↑</button>
                  <button className="fin-btn fin-btn-ghost fin-btn-sm" onClick={() => move(i, 1)} aria-label="Move down">↓</button>
                  <button className="fin-btn fin-btn-ghost fin-btn-sm" onClick={() => setF(x => ({ ...x, preset: 'CUSTOM', columns: x.columns.filter((_, n) => n !== i) }))} aria-label="Remove"><Icon d={ic.x} size={13} /></button>
                </>}
              </div>
            ))}
            {canEdit && <div><button className="fin-btn fin-btn-outline fin-btn-sm" onClick={() => setF(x => ({ ...x, preset: 'CUSTOM', columns: [...x.columns, 'blank'] }))}><Icon d={ic.plus} size={14} /> Add column</button></div>}
          </div>
          <Grid min={170}>
            <Field label="Separator"><select className="fin-input" disabled={!canEdit} value={f.delimiter} onChange={e => setF(x => ({ ...x, delimiter: e.target.value }))}>{[[',', 'Comma ,'], [';', 'Semicolon ;'], ['|', 'Pipe |'], ['~', 'Tilde ~'], ['\t', 'Tab']].map(([v, l]) => <option key={l} value={v}>{l}</option>)}</select></Field>
            <Field label="Date format"><select className="fin-input" disabled={!canEdit} value={f.date_format} onChange={e => setF(x => ({ ...x, date_format: e.target.value }))}>{[['%d/%m/%Y', '31/12/2026'], ['%d-%m-%Y', '31-12-2026'], ['%Y-%m-%d', '2026-12-31'], ['%d%m%Y', '31122026'], ['%d-%b-%Y', '31-Dec-2026']].map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select></Field>
            <Field label="File type"><select className="fin-input" disabled={!canEdit} value={f.extension} onChange={e => setF(x => ({ ...x, extension: e.target.value }))}><option value="csv">.csv</option><option value="txt">.txt</option></select></Field>
            <label style={{ display: 'flex', gap: 8, alignItems: 'center', fontSize: 13 }}><input type="checkbox" disabled={!canEdit} checked={f.header_row} onChange={e => setF(x => ({ ...x, header_row: e.target.checked }))} /> First row has headings</label>
          </Grid>
        </div>
      )}
    </Card>
  )
}

export default function Payments({ role = 'employee' }) {
  const navigate = useNavigate()
  const base = financeBase(role)
  const { can } = useAccess()
  const [params, setParams] = useSearchParams()
  const tab = params.get('tab') || 'pay'
  const [toastNode, toast] = useToast()
  const [data, setData] = useState(null)
  const [company, setCompany] = useState('')
  const [justMade, setJustMade] = useState(null)
  const load = useCallback(() => financeApi.cheques().then(setData).catch(e => toast(apiError(e).message, 'error')), [toast])
  useEffect(() => { load(); financeApi.getSettings().then(s => setCompany(s.legal_name || '')).catch(() => {}) }, [load])
  const canEdit = can('payments.manage')
  const onVoucher = id => navigate(`${base}/vouchers/${id}`)
  if (!data) return <Page><Spinner /></Page>
  const open = data.rows.filter(r => ['ISSUED', 'PRINTED'].includes(r.status))
  return (
    <Page>
      {toastNode}
      <PageBanner title="Cheques & bank payments" compact subtitle="Pay many suppliers at once with your bank's upload file, and print cheques on your own leaves" />
      {!canEdit && <div style={{ marginBottom: 14 }}><Alert tone="info">You can look at cheques and payment runs. Your role cannot make them.</Alert></div>}
      <Grid min={180} style={{ marginBottom: 14 }}>
        <Tile label="Cheques not yet cleared" value={open.length} sub={`₹${fmtAmt(open.reduce((a, r) => a + Number(r.amount), 0))}`} />
        <Tile label="Older than 3 months" value={open.filter(r => r.stale).length} tone={open.some(r => r.stale) ? 'warn' : 'good'} sub="stale — check with the payee" />
        <Tile label="Unused leaves" value={data.banks.reduce((a, b) => a + b.books.filter(x => x.is_active).reduce((s, x) => s + x.left, 0), 0)} />
      </Grid>
      <Tabs value={tab} onChange={k => setParams({ tab: k })} tabs={[['pay', 'Pay suppliers'], ['runs', 'Payment runs'], ['cheques', 'Cheque register', open.length], ['books', 'Cheque books & layout'], ['file', 'Bank file layout']]} />
      {tab === 'pay' && (canEdit ? <PayRun banks={data.banks} toast={toast} onCreated={id => { setJustMade(id); setParams({ tab: 'runs' }) }} /> : <Card><EmptyState title="Your role cannot pay suppliers" /></Card>)}
      {tab === 'runs' && <Runs openId={justMade} toast={toast} onVoucher={onVoucher} />}
      {tab === 'cheques' && <Register data={data} reload={load} canEdit={canEdit} toast={toast} onVoucher={onVoucher} company={company} />}
      {tab === 'books' && <Books data={data} reload={load} canEdit={canEdit} toast={toast} company={company} />}
      {tab === 'file' && <FileLayout banks={data.banks} canEdit={canEdit} toast={toast} />}
    </Page>
  )
}
