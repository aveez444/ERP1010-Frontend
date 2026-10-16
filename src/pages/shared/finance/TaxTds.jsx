// pages/shared/finance/TaxTds.jsx
// TDS we deduct and TCS we collect: what is due, depositing it, quarterly return data and certificates.
import { useCallback, useEffect, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { financeApi, saveBlob } from './financeApi'
import { BORDER, MUTED, PRIMARY, apiError, fmtAmt, fmtDate, financeBase, fyStartISO, ic, todayISO, useAccess, useLedgers, useToast } from './financeCore'
import { Alert, AmountInput, Card, EmptyState, Field, Grid, Icon, LedgerPicker, Modal, Page, PageBanner, Spinner } from './financeUI'

const TABS = [['pending', 'To deposit'], ['entries', 'Deductions'], ['challans', 'Challans paid'], ['return', 'Quarterly return'], ['sections', 'Sections & rates']]
const currentQuarter = () => { const m = new Date().getMonth() + 1; return m >= 4 && m <= 6 ? 1 : m <= 9 && m >= 7 ? 2 : m >= 10 ? 3 : 4 }

export default function TaxTds({ role = 'employee' }) {
  const navigate = useNavigate()
  const base = financeBase(role)
  const [params, setParams] = useSearchParams()
  const tab = params.get('tab') || 'pending'
  const nature = params.get('nature') || 'TDS'
  const { can } = useAccess()
  const [toastNode, toast] = useToast()
  const set = patch => setParams({ tab, nature, ...patch })
  return (
    <Page>
      {toastNode}
      <PageBanner title={nature === 'TDS' ? 'TDS — tax deducted at source' : 'TCS — tax collected at source'}
        subtitle={nature === 'TDS' ? 'Deducted automatically when bills are posted · deposit by the 7th · file 26Q every quarter' : 'Collected on specified sales · deposit by the 7th · file 27EQ every quarter'}
        actions={<div style={{ display: 'flex', gap: 6 }}>{['TDS', 'TCS'].map(n => <button key={n} className={`fin-chip ${nature === n ? 'fin-chip-on' : ''}`} style={nature === n ? { background: '#fff', color: PRIMARY, borderColor: '#fff' } : { background: 'transparent', color: '#fff', borderColor: 'rgba(255,255,255,.4)' }} onClick={() => set({ nature: n })}>{n}</button>)}</div>} compact />
      <div role="tablist" style={{ display: 'flex', gap: 2, borderBottom: `1px solid ${BORDER}`, marginBottom: 14, overflowX: 'auto', background: '#fff', borderRadius: '10px 10px 0 0', padding: '0 8px' }}>
        {TABS.map(([k, l]) => <button key={k} role="tab" aria-selected={tab === k} className={`fin-tab ${tab === k ? 'fin-tab-active' : ''}`} onClick={() => set({ tab: k })}>{l}</button>)}
      </div>
      {tab === 'pending' && <Pending nature={nature} can={can} toast={toast} navigate={navigate} base={base} />}
      {tab === 'entries' && <Entries nature={nature} toast={toast} navigate={navigate} base={base} />}
      {tab === 'challans' && <Challans nature={nature} toast={toast} navigate={navigate} base={base} />}
      {tab === 'return' && <QuarterReturn nature={nature} toast={toast} />}
      {tab === 'sections' && <Sections nature={nature} can={can} toast={toast} />}
    </Page>
  )
}

function Pending({ nature, can, toast, navigate, base }) {
  const [rows, setRows] = useState(null)
  const [untracked, setUntracked] = useState([])
  const [paying, setPaying] = useState(null)
  const fetchBackfill = () => financeApi.tdsBackfill().then(r => { toast(`${r.linked} linked${r.still_missing ? ` · ${r.still_missing} still need a section on the supplier ledger` : ''}`); load() }).catch(e => toast(apiError(e).message, 'error'))
  const load = useCallback(() => Promise.all([financeApi.tds('pending', { nature }), financeApi.tds('untracked')])
    .then(([p, u]) => { setRows(p); setUntracked(u) }).catch(e => toast(apiError(e).message, 'error')), [nature, toast])
  useEffect(() => { setRows(null); load() }, [load])
  if (!rows) return <Spinner />
  return (
    <div style={{ display: 'grid', gap: 14, gridTemplateColumns: 'minmax(0, 1fr)' }}>
      {untracked.length > 0 && nature === 'TDS' && (
        <Alert tone="warn" title={`${untracked.length} voucher(s) credit TDS without a section`}>
          {can('tax.manage') && <div style={{ marginBottom: 6 }}><button className="fin-btn fin-btn-outline fin-btn-sm" onClick={() => fetchBackfill()}>Link them now (uses each supplier's default section)</button></div>}
          They will be missing from the return. Open each and set the party's TDS section: {untracked.slice(0, 8).map((u, i) => <span key={u.voucher_id}>{i ? ', ' : ''}<button className="fin-link" onClick={() => navigate(`${base}/vouchers/${u.voucher_id}`)}>{u.voucher_number}</button></span>)}{untracked.length > 8 ? ` and ${untracked.length - 8} more` : ''}
        </Alert>
      )}
      <Card title={`${nature} waiting to be deposited`} subtitle="Due on the 7th of the next month (30 April for March). Late deposit costs 1.5% interest a month or part of a month." padded={false}>
        {rows.length === 0 ? <EmptyState title="Nothing pending — all deposited" /> : (
          <table className="fin-table">
            <thead><tr><th>Month</th><th>Sections</th><th>Entries</th><th>Due date</th><th style={{ textAlign: 'right' }}>Tax</th><th style={{ textAlign: 'right' }}>Interest if paid today</th><th /></tr></thead>
            <tbody>{rows.map(r => (
              <tr key={r.label} className="fin-row">
                <td style={{ fontWeight: 600 }}>{r.label}</td>
                <td style={{ fontSize: 12.5 }}>{Object.entries(r.by_section).map(([k, v]) => `${k} ₹${fmtAmt(v)}`).join(' · ')}</td>
                <td>{r.entries}</td>
                <td style={{ color: r.overdue ? '#a51f1f' : undefined, fontWeight: r.overdue ? 700 : 400 }}>{fmtDate(r.due_date)}{r.overdue ? ` · ${r.days_late} days late` : ''}</td>
                <td className="fin-num" style={{ fontWeight: 700 }}>{fmtAmt(r.tax)}</td>
                <td className="fin-num" style={{ color: Number(r.interest_if_paid_today) ? '#a51f1f' : MUTED }}>{fmtAmt(r.interest_if_paid_today)}</td>
                <td style={{ textAlign: 'right' }}>{can('tax.manage') && <button className="fin-btn fin-btn-primary fin-btn-sm" onClick={() => setPaying(r)}>Record deposit</button>}</td>
              </tr>
            ))}</tbody>
          </table>
        )}
      </Card>
      <ChallanModal row={paying} nature={nature} onClose={() => setPaying(null)} onDone={r => { setPaying(null); toast(`Challan recorded · ₹${fmtAmt(r.total)}${Number(r.interest) ? ` incl. interest ₹${fmtAmt(r.interest)}` : ''}`); load() }} />
    </div>
  )
}

function ChallanModal({ row, nature, onClose, onDone }) {
  const { ledgers } = useLedgers()
  const [f, setF] = useState({})
  const [err, setErr] = useState(null)
  const [busy, setBusy] = useState(false)
  useEffect(() => { if (row) { setErr(null); setF({ deposit_date: todayISO(), challan_number: '', bsr_code: '', late_fee: '', bank_ledger: '', interest_ledger: '', make_voucher: true }) } }, [row])
  if (!row) return null
  const go = async () => {
    setBusy(true)
    setErr(null)
    try {
      onDone(await financeApi.createChallan({ nature, month: row.month.slice(0, 7), deposit_date: f.deposit_date, challan_number: f.challan_number, bsr_code: f.bsr_code,
        late_fee: f.late_fee || 0, bank_ledger: f.make_voucher ? f.bank_ledger : null, interest_ledger: f.interest_ledger || null }))
    } catch (e) { setErr(apiError(e).message) } finally { setBusy(false) }
  }
  return (
    <Modal open title={`Deposit ${nature} for ${row.label}`} subtitle={`₹${fmtAmt(row.tax)} from ${row.entries} deduction(s)`} onClose={onClose} width={620}
      footer={<><button className="fin-btn fin-btn-outline" onClick={onClose}>Cancel</button><button className="fin-btn fin-btn-primary" disabled={busy || (f.make_voucher && !f.bank_ledger)} onClick={go}>{busy ? 'Saving…' : 'Record challan'}</button></>}>
      <div style={{ display: 'grid', gap: 12 }}>
        {err && <Alert>{err}</Alert>}
        <Grid min={170}>
          <Field label="Deposit date" required><input type="date" className="fin-input" value={f.deposit_date} onChange={e => setF({ ...f, deposit_date: e.target.value })} /></Field>
          <Field label="Challan serial no."><input className="fin-input" value={f.challan_number} onChange={e => setF({ ...f, challan_number: e.target.value })} /></Field>
          <Field label="BSR code"><input className="fin-input" value={f.bsr_code} onChange={e => setF({ ...f, bsr_code: e.target.value })} maxLength={7} /></Field>
          <Field label="Late fee (234E)"><AmountInput value={f.late_fee} onChange={v => setF({ ...f, late_fee: v })} /></Field>
        </Grid>
        <label style={{ display: 'flex', gap: 8, fontSize: 13 }}><input type="checkbox" checked={f.make_voucher} onChange={e => setF({ ...f, make_voucher: e.target.checked })} /> Also post the Payment voucher (Dr {nature} Payable, Cr bank)</label>
        {f.make_voucher && (
          <Grid min={220}>
            <Field label="Paid from bank" required><LedgerPicker ledgers={ledgers} value={f.bank_ledger} onChange={id => setF({ ...f, bank_ledger: id })} filter={l => l.kind === 'BANK'} /></Field>
            <Field label="Interest / fee ledger" hint="Needed only if late"><LedgerPicker ledgers={ledgers} value={f.interest_ledger} onChange={id => setF({ ...f, interest_ledger: id })} filter={l => l.nature === 'EXPENSE'} /></Field>
          </Grid>
        )}
        <p style={{ margin: 0, fontSize: 12, color: MUTED }}>Interest is worked out automatically at 1.5% per month (or part) from each deduction date to the deposit date if you pay after the due date.</p>
      </div>
    </Modal>
  )
}

function Entries({ nature, toast, navigate, base }) {
  const [from, setFrom] = useState(fyStartISO())
  const [rows, setRows] = useState(null)
  useEffect(() => { setRows(null); financeApi.tds('entries', { nature, from }).then(setRows).catch(e => toast(apiError(e).message, 'error')) }, [nature, from, toast])
  return (
    <Card title={`${nature} ${nature === 'TDS' ? 'deducted' : 'collected'}`} subtitle="Recorded automatically when each voucher posts" padded={false}
      actions={<input type="date" className="fin-input" aria-label="From" value={from} onChange={e => setFrom(e.target.value)} style={{ width: 160 }} />}>
      {!rows ? <Spinner /> : rows.length === 0 ? <EmptyState title="Nothing recorded yet" message="Turn on “Deduct TDS” on a purchase or expense and choose the section — it is recorded here when posted." /> : (
        <div style={{ overflowX: 'auto' }}>
          <table className="fin-table">
            <thead><tr><th>Date</th><th>Party</th><th>PAN</th><th>Section</th><th style={{ textAlign: 'right' }}>Paid / credited</th><th>Rate</th><th style={{ textAlign: 'right' }}>{nature}</th><th>Voucher</th><th>Deposited</th></tr></thead>
            <tbody>{rows.map(e => (
              <tr key={e.id} className="fin-row" style={{ opacity: e.is_cancelled ? 0.5 : 1 }}>
                <td>{fmtDate(e.date)}</td><td style={{ fontWeight: 600 }}>{e.party}</td><td style={{ fontSize: 12, color: e.pan ? undefined : '#a51f1f' }}>{e.pan || 'No PAN'}</td>
                <td>{e.section}</td><td className="fin-num">{fmtAmt(e.base_amount)}</td><td>{Number(e.rate)}%</td><td className="fin-num" style={{ fontWeight: 700 }}>{fmtAmt(e.amount)}</td>
                <td><button className="fin-link" style={{ fontSize: 12.5 }} onClick={() => navigate(`${base}/vouchers/${e.voucher_id}`)}>{e.voucher_number}</button></td>
                <td>{e.is_cancelled ? 'Cancelled' : e.deposited ? `✓ ${e.challan || ''}` : <span style={{ color: '#b45309' }}>Pending</span>}</td>
              </tr>
            ))}</tbody>
          </table>
        </div>
      )}
    </Card>
  )
}

function Challans({ nature, toast, navigate, base }) {
  const [rows, setRows] = useState(null)
  useEffect(() => { setRows(null); financeApi.tds('challans', { nature }).then(setRows).catch(e => toast(apiError(e).message, 'error')) }, [nature, toast])
  return (
    <Card title="Challans deposited" padded={false}>
      {!rows ? <Spinner /> : rows.length === 0 ? <EmptyState title="No challans yet" /> : (
        <table className="fin-table">
          <thead><tr><th>For month</th><th>Deposited</th><th>Challan / BSR</th><th style={{ textAlign: 'right' }}>Tax</th><th style={{ textAlign: 'right' }}>Interest</th><th style={{ textAlign: 'right' }}>Fee</th><th style={{ textAlign: 'right' }}>Total</th><th>Voucher</th></tr></thead>
          <tbody>{rows.map(c => (
            <tr key={c.id} className="fin-row">
              <td style={{ fontWeight: 600 }}>{fmtDate(c.month).slice(3)}</td><td>{fmtDate(c.deposit_date)}</td><td>{c.challan_number || '—'} / {c.bsr_code || '—'}</td>
              <td className="fin-num">{fmtAmt(c.tax)}</td><td className="fin-num">{fmtAmt(c.interest)}</td><td className="fin-num">{fmtAmt(c.late_fee)}</td><td className="fin-num" style={{ fontWeight: 700 }}>{fmtAmt(c.total)}</td>
              <td>{c.voucher_id ? <button className="fin-link" style={{ fontSize: 12.5 }} onClick={() => navigate(`${base}/vouchers/${c.voucher_id}`)}>{c.voucher_number || 'Awaiting approval'}</button> : '—'}</td>
            </tr>
          ))}</tbody>
        </table>
      )}
    </Card>
  )
}

function QuarterReturn({ nature, toast }) {
  const fyYear = Number(fyStartISO().slice(0, 4))
  const [fy, setFy] = useState(fyYear)
  const [q, setQ] = useState(currentQuarter())
  const [d, setD] = useState(null)
  const [cert, setCert] = useState(null)
  useEffect(() => { setD(null); financeApi.tds('return', { nature, fy, quarter: q }).then(setD).catch(e => toast(apiError(e).message, 'error')) }, [nature, fy, q, toast])
  const parties = d ? [...new Map(d.rows.map(r => [r.name, r])).values()] : []
  return (
    <div style={{ display: 'grid', gap: 14, gridTemplateColumns: 'minmax(0, 1fr)' }}>
      <Card title={`Form ${d?.form || ''} data — Q${q} of FY ${fy}-${String(fy + 1).slice(2)}`} subtitle={d ? `${fmtDate(d.from)} to ${fmtDate(d.to)} · due ${fmtDate(d.due_date)}` : ''}
        actions={<>
          <select className="fin-input" aria-label="Financial year" style={{ width: 120 }} value={fy} onChange={e => setFy(Number(e.target.value))}>{[fyYear, fyYear - 1, fyYear - 2].map(y => <option key={y} value={y}>FY {y}-{String(y + 1).slice(2)}</option>)}</select>
          <select className="fin-input" aria-label="Quarter" style={{ width: 90 }} value={q} onChange={e => setQ(Number(e.target.value))}>{[1, 2, 3, 4].map(x => <option key={x} value={x}>Q{x}</option>)}</select>
          <button className="fin-btn fin-btn-primary fin-btn-sm" disabled={!d?.rows.length} onClick={() => financeApi.tdsReturnXlsx({ nature, fy, quarter: q }).then(r => saveBlob(r, `${d.form}-Q${q}.xlsx`))}><Icon d={ic.download} size={13} /> Excel for the RPU</button>
        </>} padded={false}>
        {!d ? <Spinner /> : (
          <>
            {d.warnings.length > 0 && <div style={{ padding: '12px 20px 0' }}><Alert tone="warn">{d.warnings.join(' ')}</Alert></div>}
            {d.rows.length === 0 ? <EmptyState title="No deductions in this quarter" /> : (
              <div style={{ overflowX: 'auto' }}>
                <table className="fin-table">
                  <thead><tr><th>Code</th><th>PAN</th><th>Deductee</th><th>Section</th><th>Date</th><th style={{ textAlign: 'right' }}>Amount</th><th>Rate</th><th style={{ textAlign: 'right' }}>Tax</th><th>BSR / challan</th></tr></thead>
                  <tbody>{d.rows.map((r, i) => (
                    <tr key={i} className="fin-row"><td>{r.deductee_code}</td><td style={{ fontSize: 12 }}>{r.pan}</td><td style={{ fontWeight: 600 }}>{r.name}</td><td>{r.section}</td><td>{fmtDate(r.date_of_payment)}</td>
                      <td className="fin-num">{fmtAmt(r.amount_paid)}</td><td>{Number(r.rate)}%</td><td className="fin-num" style={{ fontWeight: 700 }}>{fmtAmt(r.tax_deducted)}</td>
                      <td style={{ fontSize: 12, color: r.deposited ? undefined : '#a51f1f' }}>{r.deposited ? `${r.challan_bsr} · ${fmtDate(r.challan_date)} · ${r.challan_serial}` : 'Not deposited'}</td></tr>
                  ))}</tbody>
                  <tfoot><tr><td colSpan={7}>Total</td><td className="fin-num">{fmtAmt(d.total_tax)}</td><td /></tr></tfoot>
                </table>
              </div>
            )}
          </>
        )}
      </Card>
      {parties.length > 0 && (
        <Card title={`Certificate data (Form ${nature === 'TDS' ? '16A' : '27D'})`} subtitle="The signed certificate is downloaded from TRACES after filing; this is the data to check it against">
          <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>{parties.map(p => <button key={p.name} className="fin-chip" onClick={() => setCert(d.rows.filter(r => r.name === p.name))}>{p.name}</button>)}</div>
          {cert && (
            <div style={{ marginTop: 12, border: `1px solid ${BORDER}`, borderRadius: 10, padding: 14 }}>
              <strong>{cert[0].name}</strong> · PAN {cert[0].pan} · Q{q}
              <table className="fin-table" style={{ marginTop: 8 }}><thead><tr><th>Date</th><th>Section</th><th style={{ textAlign: 'right' }}>Amount</th><th style={{ textAlign: 'right' }}>Tax</th><th>Challan</th></tr></thead>
                <tbody>{cert.map((r, i) => <tr key={i}><td>{fmtDate(r.date_of_payment)}</td><td>{r.section}</td><td className="fin-num">{fmtAmt(r.amount_paid)}</td><td className="fin-num">{fmtAmt(r.tax_deducted)}</td><td>{r.challan_serial || '—'}</td></tr>)}</tbody></table>
            </div>
          )}
        </Card>
      )}
    </div>
  )
}

function Sections({ nature, can, toast }) {
  const { ledgers } = useLedgers()
  const [rows, setRows] = useState(null)
  const load = useCallback(() => financeApi.tdsSections().then(setRows).catch(e => toast(apiError(e).message, 'error')), [toast])
  useEffect(() => { load() }, [load])
  const save = (s, patch) => financeApi.saveTdsSection(s.id, patch).then(() => { toast(`${s.code} saved`); load() }).catch(e => toast(apiError(e).message, 'error'))
  if (!rows) return <Spinner />
  const list = rows.filter(r => r.nature === nature)
  const edit = can('tax.manage')
  const num = (s, k, w = 80) => <input className="fin-input fin-num" disabled={!edit} defaultValue={Number(s[k])} style={{ width: w, padding: '5px 7px', textAlign: 'right' }} onBlur={e => Number(e.target.value) !== Number(s[k]) && save(s, { [k]: e.target.value || 0 })} aria-label={`${s.code} ${k}`} />
  return (
    <Card title={`${nature} sections`} subtitle="Starting values follow the FY 2025-26 rates. Rates change with every Budget — your CA should confirm them." padded={false}>
      <div style={{ overflowX: 'auto' }}>
        <table className="fin-table">
          <thead><tr><th>Section</th><th>Nature of payment</th><th>Company %</th><th>Others %</th><th>No PAN %</th><th>Per bill limit</th><th>Yearly limit</th><th>Payable ledger</th><th>On</th></tr></thead>
          <tbody>{list.map(s => (
            <tr key={s.id} className="fin-row">
              <td style={{ fontWeight: 700 }}>{s.code}</td><td style={{ fontSize: 12.5 }}>{s.description}</td>
              <td>{num(s, 'rate_company', 64)}</td><td>{num(s, 'rate_individual', 64)}</td><td>{num(s, 'rate_no_pan', 64)}</td>
              <td>{num(s, 'threshold_single', 100)}</td><td>{num(s, 'threshold_annual', 110)}</td>
              <td style={{ minWidth: 190 }}><LedgerPicker compact disabled={!edit} ledgers={ledgers} value={s.payable_ledger} filter={l => l.kind === 'TAX'} onChange={id => save(s, { payable_ledger: id })} /></td>
              <td><input type="checkbox" disabled={!edit} checked={s.is_active} onChange={e => save(s, { is_active: e.target.checked })} aria-label={`${s.code} active`} /></td>
            </tr>
          ))}</tbody>
        </table>
      </div>
      <p style={{ margin: 0, padding: '10px 20px', fontSize: 12, color: MUTED }}>Set the default section on each supplier's ledger (TDS tab) — the purchase screen then works out the deduction by itself, including the yearly limit and the higher rate when there is no PAN.</p>
    </Card>
  )
}
