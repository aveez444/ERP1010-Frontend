// pages/shared/finance/BankReconciliation.jsx
// Import a bank statement, let the system pair it with the books, fix the rest by hand, and print the BRS.
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { financeApi } from './financeApi'
import { BORDER, CR, DR, MUTED, PRIMARY, apiError, fmtAmt, fmtDate, financeBase, ic, todayISO, useAccess, useLedgers, useToast } from './financeCore'
import { Alert, Card, EmptyState, Field, Grid, Icon, LedgerPicker, Modal, Page, PageBanner, Spinner, TypeBadge } from './financeUI'

const TABS = [['reconcile', 'Reconcile'], ['brs', 'Reconciliation statement (BRS)'], ['rules', 'Bank rules'], ['statements', 'Imported statements']]
const STATUS_TONE = { UNMATCHED: ['#b45309', '#fffbeb'], MATCHED: ['#067647', '#ecfdf3'], IGNORED: ['#64748b', '#f1f5f9'] }

const Money = ({ v, tone }) => <span className="fin-num" style={{ fontWeight: 600, color: tone }}>{Number(v) ? fmtAmt(v) : ''}</span>

export default function BankReconciliation({ role = 'employee' }) {
  const navigate = useNavigate()
  const base = financeBase(role)
  const [params, setParams] = useSearchParams()
  const { can } = useAccess()
  const [toastNode, toast] = useToast()
  const [banks, setBanks] = useState(null)
  const [error, setError] = useState(null)
  const bankId = params.get('bank') || ''
  const tab = params.get('tab') || 'reconcile'
  const setQ = patch => setParams(p => { const n = new URLSearchParams(p); Object.entries(patch).forEach(([k, v]) => (v ? n.set(k, v) : n.delete(k))); return n }, { replace: true })

  const loadBanks = useCallback(() => financeApi.bankSummary().then(b => {
    setBanks(b)
    if (!bankId && b.length) setQ({ bank: b[0].id })
  }).catch(e => setError(apiError(e).message)), [bankId]) // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { loadBanks() }, [loadBanks])

  if (error) return <Page><Alert>{error}</Alert></Page>
  if (!banks) return <Page><Spinner label="Loading bank accounts…" /></Page>
  const bank = banks.find(b => b.id === bankId)

  return (
    <Page>
      {toastNode}
      <PageBanner title="Bank reconciliation" subtitle="Match your bank statement with the books — the system does most of it for you" compact />
      {banks.length === 0 ? (
        <Card><EmptyState title="No bank accounts yet" message="Create a ledger under Bank Accounts first." /></Card>
      ) : (
        <>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(230px, 1fr))', gap: 10, marginBottom: 14 }}>
            {banks.map(b => (
              <button key={b.id} type="button" onClick={() => setQ({ bank: b.id })} className="fin-row"
                style={{ textAlign: 'left', padding: '12px 14px', borderRadius: 12, cursor: 'pointer', fontFamily: 'inherit',
                  border: `1.5px solid ${b.id === bankId ? PRIMARY : BORDER}`, background: b.id === bankId ? '#f1f5fb' : '#fff' }}>
                <div style={{ fontWeight: 700, color: PRIMARY, fontSize: 13.5 }}>{b.name}</div>
                <div style={{ fontSize: 11.5, color: MUTED, marginTop: 2 }}>{b.account_number || 'Bank account'}</div>
                <div style={{ display: 'flex', gap: 10, marginTop: 8, fontSize: 12, flexWrap: 'wrap' }}>
                  <span style={{ color: b.unmatched_lines ? '#b45309' : '#067647', fontWeight: 600 }}>{b.unmatched_lines} to match</span>
                  <span style={{ color: MUTED }}>{b.uncleared_entries} uncleared in books</span>
                </div>
                <div style={{ fontSize: 11.5, color: MUTED, marginTop: 4 }}>Reconciled up to {b.reconciled_upto ? fmtDate(b.reconciled_upto) : '— never'}</div>
              </button>
            ))}
          </div>
          {bank && (
            <>
              <div role="tablist" style={{ display: 'flex', gap: 2, borderBottom: `1px solid ${BORDER}`, marginBottom: 14, overflowX: 'auto', background: '#fff', borderRadius: '10px 10px 0 0', padding: '0 8px' }}>
                {TABS.map(([k, label]) => <button key={k} role="tab" aria-selected={tab === k} className={`fin-tab ${tab === k ? 'fin-tab-active' : ''}`} onClick={() => setQ({ tab: k })}>{label}</button>)}
              </div>
              {tab === 'reconcile' && <Reconcile bank={bank} can={can} toast={toast} onChanged={loadBanks} navigate={navigate} base={base} />}
              {tab === 'brs' && <Brs bank={bank} navigate={navigate} base={base} toast={toast} />}
              {tab === 'rules' && <Rules can={can} toast={toast} />}
              {tab === 'statements' && <Statements bank={bank} can={can} toast={toast} onChanged={loadBanks} />}
            </>
          )}
        </>
      )}
    </Page>
  )
}

/* ─────────────── Reconcile ─────────────── */
function Reconcile({ bank, can, toast, onChanged, navigate, base }) {
  const [filter, setFilter] = useState('UNMATCHED')
  const [data, setData] = useState(null)
  const [selected, setSelected] = useState(null)
  const [picked, setPicked] = useState(new Set())
  const [busy, setBusy] = useState(false)
  const [booking, setBooking] = useState(null)
  const fileRef = useRef(null)
  const allowed = can('banking.reconcile')

  const load = useCallback(() => financeApi.bankWorkspace(bank.id, filter === 'ALL' ? {} : { status: filter })
    .then(d => { setData(d); setPicked(new Set()) }).catch(e => toast(apiError(e).message, 'error')), [bank.id, filter, toast])
  useEffect(() => { setSelected(null); load() }, [load])

  const act = async (fn, msg) => {
    setBusy(true)
    try { const r = await fn(); if (msg) toast(typeof msg === 'function' ? msg(r) : msg); await load(); onChanged() }
    catch (e) { toast(apiError(e).message, 'error') }
    finally { setBusy(false) }
  }
  const upload = file => file && act(() => financeApi.importStatement(bank.id, file),
    r => `${r.lines} new line(s) imported${r.duplicates_skipped ? `, ${r.duplicates_skipped} already there` : ''} · ${r.auto_matched} matched automatically`)

  const pickedTotal = useMemo(() => (data?.uncleared || []).filter(e => picked.has(e.id)).reduce((a, e) => a + Number(e.debit) - Number(e.credit), 0), [data, picked])
  if (!data) return <Spinner />
  const lineAmount = l => Number(l.deposit) - Number(l.withdrawal)

  return (
    <div style={{ display: 'grid', gap: 14, gridTemplateColumns: 'minmax(0, 1fr)' }}>
      <Card>
        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between' }}>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            <input ref={fileRef} type="file" accept=".csv,.xlsx,.xlsm,.txt" hidden onChange={e => { upload(e.target.files?.[0]); e.target.value = '' }} />
            <button className="fin-btn fin-btn-primary" disabled={!allowed || busy} onClick={() => fileRef.current?.click()}><Icon d={ic.download} size={14} /> Import statement (CSV / Excel)</button>
            <button className="fin-btn fin-btn-outline" disabled={!allowed || busy} onClick={() => act(() => financeApi.autoMatch(bank.id), r => `${r.matched} line(s) matched`)}><Icon d={ic.refresh} size={14} /> Auto-match again</button>
          </div>
          <div style={{ display: 'flex', gap: 6 }}>
            {['UNMATCHED', 'MATCHED', 'IGNORED', 'ALL'].map(s => (
              <button key={s} className={`fin-chip ${filter === s ? 'fin-chip-on' : ''}`} onClick={() => setFilter(s)}>
                {s === 'ALL' ? 'All' : s.charAt(0) + s.slice(1).toLowerCase()}{s !== 'ALL' && <span className="fin-count">{data.counts[s]}</span>}
              </button>
            ))}
          </div>
        </div>
        <p style={{ margin: '10px 0 0', fontSize: 12, color: MUTED }}>
          Download the statement from net banking as Excel or CSV. Columns are recognised automatically (HDFC, ICICI, SBI, Axis, Kotak and most others). Re-importing the same file never duplicates lines.
        </p>
      </Card>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 520px), 1fr))', gap: 14, alignItems: 'start' }}>
        <Card title="Bank statement" subtitle={`${data.lines.length} line(s) shown`} padded={false} style={{ minWidth: 0 }}>
          {data.lines.length === 0 ? <EmptyState title={filter === 'UNMATCHED' ? 'Nothing left to match' : 'No statement lines'} message="Import a statement to start." /> : (
            <div style={{ maxHeight: 620, overflow: 'auto' }}>
              <table className="fin-table">
                <thead><tr><th>Date</th><th>Narration</th><th style={{ textAlign: 'right' }}>Out</th><th style={{ textAlign: 'right' }}>In</th><th /></tr></thead>
                <tbody>
                  {data.lines.map(l => {
                    const [c, bg] = STATUS_TONE[l.status]
                    const open = selected?.id === l.id
                    return (
                      <tr key={l.id} className="fin-row fin-row-click" onClick={() => setSelected(open ? null : l)} style={{ background: open ? '#eef5fd' : undefined }}>
                        <td style={{ whiteSpace: 'nowrap' }}>{fmtDate(l.txn_date)}</td>
                        <td style={{ maxWidth: 260 }}>
                          <div style={{ fontSize: 12.5, overflow: 'hidden', textOverflow: 'ellipsis' }}>{l.description || '—'}</div>
                          <div style={{ fontSize: 11, color: MUTED }}>{l.reference}{l.matched.length ? ` · ${l.matched.map(m => m.voucher_number).join(', ')}` : ''}</div>
                        </td>
                        <td style={{ textAlign: 'right' }}><Money v={l.withdrawal} tone={CR} /></td>
                        <td style={{ textAlign: 'right' }}><Money v={l.deposit} tone={DR} /></td>
                        <td><span style={{ fontSize: 10.5, fontWeight: 700, color: c, background: bg, padding: '2px 7px', borderRadius: 10 }}>{l.status.toLowerCase()}</span></td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          )}
        </Card>

        <div style={{ display: 'grid', gap: 14, gridTemplateColumns: 'minmax(0, 1fr)', minWidth: 0 }}>
          {selected && (
            <LinePanel key={selected.id} line={selected} bank={bank} allowed={allowed} busy={busy} picked={picked} pickedTotal={pickedTotal}
              lineAmount={lineAmount(selected)} navigate={navigate} base={base}
              onMatch={ids => act(() => financeApi.lineAction(selected.id, 'match', { entry_ids: ids }), 'Matched').then(() => setSelected(null))}
              onUnmatch={() => act(() => financeApi.lineAction(selected.id, 'unmatch'), 'Unmatched').then(() => setSelected(null))}
              onIgnore={ignore => act(() => financeApi.lineAction(selected.id, ignore ? 'ignore' : 'restore'), ignore ? 'Line ignored' : 'Line restored').then(() => setSelected(null))}
              onBook={() => setBooking(selected)} />
          )}
          <Card style={{ minWidth: 0 }} title="In the books, not yet cleared by the bank" subtitle={`${data.uncleared_count} entr${data.uncleared_count === 1 ? 'y' : 'ies'} · tick to match by hand, or type the bank date`} padded={false}>
            {data.uncleared.length === 0 ? <EmptyState title="Everything in the books is cleared" /> : (
              <div style={{ maxHeight: 520, overflow: 'auto' }}>
                <table className="fin-table">
                  <thead><tr><th /><th>Date</th><th>Voucher</th><th style={{ textAlign: 'right' }}>Deposit</th><th style={{ textAlign: 'right' }}>Withdrawal</th><th>Bank date</th></tr></thead>
                  <tbody>
                    {data.uncleared.map(e => (
                      <tr key={e.id} className="fin-row">
                        <td><input type="checkbox" aria-label={`Select ${e.voucher_number}`} disabled={!selected || !allowed} checked={picked.has(e.id)}
                          onChange={() => setPicked(p => { const n = new Set(p); n.has(e.id) ? n.delete(e.id) : n.add(e.id); return n })} /></td>
                        <td style={{ whiteSpace: 'nowrap' }}>{fmtDate(e.date)}</td>
                        <td style={{ maxWidth: 220 }}>
                          <button className="fin-link" style={{ fontSize: 12.5 }} onClick={() => navigate(`${base}/vouchers/${e.voucher_id}`)}>{e.voucher_number}</button>
                          <div style={{ fontSize: 11, color: MUTED, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{e.party || e.narration}{e.instrument ? ` · ${e.instrument}` : ''}</div>
                        </td>
                        <td style={{ textAlign: 'right' }}><Money v={e.debit} tone={DR} /></td>
                        <td style={{ textAlign: 'right' }}><Money v={e.credit} tone={CR} /></td>
                        <td><input type="date" className="fin-input" aria-label={`Bank date for ${e.voucher_number}`} disabled={!allowed} style={{ padding: '5px 6px', fontSize: 12, width: 132 }}
                          onChange={ev => ev.target.value && act(() => financeApi.setBankDate(e.id, ev.target.value), `${e.voucher_number} cleared on ${fmtDate(ev.target.value)}`)} /></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </Card>
        </div>
      </div>
      <BookModal line={booking} onClose={() => setBooking(null)} onDone={msg => { setBooking(null); setSelected(null); toast(msg); load(); onChanged() }} />
    </div>
  )
}

function LinePanel({ line, allowed, busy, picked, pickedTotal, lineAmount, onMatch, onUnmatch, onIgnore, onBook, navigate, base }) {
  const [sug, setSug] = useState(null)
  useEffect(() => { if (line.status === 'UNMATCHED') financeApi.lineSuggestions(line.id).then(setSug).catch(() => setSug({ suggestions: [] })) }, [line])
  const diff = Math.round((lineAmount - pickedTotal) * 100) / 100
  return (
    <Card title={`${fmtDate(line.txn_date)} · ${lineAmount > 0 ? 'Money in' : 'Money out'} ₹${fmtAmt(Math.abs(lineAmount))}`} subtitle={line.description}
      style={{ borderColor: '#93c5fd', boxShadow: '0 6px 20px rgba(30,136,229,.12)' }}>
      {line.status === 'MATCHED' ? (
        <div style={{ display: 'flex', justifyContent: 'space-between', gap: 10, alignItems: 'center', flexWrap: 'wrap' }}>
          <span style={{ fontSize: 13 }}>Matched with {line.matched.map(m => (
            <button key={m.entry_id} className="fin-link" onClick={() => navigate(`${base}/vouchers/${m.voucher_id}`)}>{m.voucher_number} </button>))}
            <span style={{ color: MUTED }}>({line.matched[0]?.method === 'AUTO' ? `auto, ${line.matched[0].confidence}% sure` : 'by hand'})</span></span>
          <button className="fin-btn fin-btn-outline fin-btn-sm" disabled={!allowed || busy} onClick={onUnmatch}>Unmatch</button>
        </div>
      ) : line.status === 'IGNORED' ? (
        <button className="fin-btn fin-btn-outline fin-btn-sm" disabled={!allowed || busy} onClick={() => onIgnore(false)}>Restore line</button>
      ) : (
        <div style={{ display: 'grid', gap: 12 }}>
          <div>
            <p style={{ margin: '0 0 6px', fontSize: 11.5, fontWeight: 700, color: MUTED, textTransform: 'uppercase' }}>Suggested matches</p>
            {!sug ? <Spinner size={16} /> : sug.suggestions.length === 0 ? <p style={{ margin: 0, fontSize: 13, color: MUTED }}>No book entry has this exact amount. If it is not in the books yet, book it below.</p> : (
              <div style={{ display: 'grid', gap: 6 }}>
                {sug.suggestions.map(s => (
                  <div key={s.entry_id} style={{ display: 'flex', gap: 10, alignItems: 'center', justifyContent: 'space-between', padding: '8px 10px', border: `1px solid ${BORDER}`, borderRadius: 9 }}>
                    <div style={{ minWidth: 0 }}>
                      <div style={{ fontSize: 13, fontWeight: 600 }}><TypeBadge type={s.voucher_type} /> {s.voucher_number} · {fmtDate(s.date)}</div>
                      <div style={{ fontSize: 11.5, color: MUTED }}>{s.party || s.narration}{s.instrument ? ` · ${s.instrument}` : ''}</div>
                    </div>
                    <span style={{ fontSize: 11, fontWeight: 700, color: s.score >= 90 ? '#067647' : '#b45309', whiteSpace: 'nowrap' }}>{Math.min(s.score, 100)}% sure</span>
                    <button className="fin-btn fin-btn-success fin-btn-sm" disabled={!allowed || busy} onClick={() => onMatch([s.entry_id])}>Match</button>
                  </div>
                ))}
              </div>
            )}
          </div>
          {picked.size > 0 && (
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10, padding: '8px 10px', background: diff === 0 ? '#ecfdf3' : '#fffbeb', borderRadius: 9, fontSize: 13 }}>
              <span>{picked.size} ticked · ₹{fmtAmt(Math.abs(pickedTotal))} {diff === 0 ? '— matches exactly' : `— ₹${fmtAmt(Math.abs(diff))} still to find`}</span>
              <button className="fin-btn fin-btn-success fin-btn-sm" disabled={!allowed || busy || diff !== 0} onClick={() => onMatch([...picked])}>Match ticked</button>
            </div>
          )}
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            <button className="fin-btn fin-btn-primary fin-btn-sm" disabled={!allowed || busy} onClick={onBook}><Icon d={ic.plus} size={13} /> Not in books — book it</button>
            <button className="fin-btn fin-btn-ghost fin-btn-sm" disabled={!allowed || busy} onClick={() => onIgnore(true)}>Ignore line</button>
          </div>
          {sug?.rule && <p style={{ margin: 0, fontSize: 12, color: MUTED }}>Bank rule “{sug.rule.name}” suggests {sug.rule.ledger_name}.</p>}
        </div>
      )}
    </Card>
  )
}

function BookModal({ line, onClose, onDone }) {
  const { ledgers } = useLedgers()
  const [ledger, setLedger] = useState('')
  const [narration, setNarration] = useState('')
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState(null)
  useEffect(() => {
    if (!line) return
    setErr(null)
    setNarration(line.description || '')
    financeApi.lineSuggestions(line.id).then(s => { if (s.rule) { setLedger(s.rule.ledger); if (s.rule.narration) setNarration(s.rule.narration) } }).catch(() => {})
  }, [line])
  if (!line) return null
  const amount = Number(line.deposit) - Number(line.withdrawal)
  const save = async () => {
    setBusy(true)
    setErr(null)
    try {
      const r = await financeApi.lineAction(line.id, 'book', { ledger, narration })
      onDone(r.status === 'POSTED' ? `Booked ${r.voucher_number} and matched` : 'Voucher created — waiting for approval, it will match once posted')
    } catch (e) { setErr(apiError(e).message) } finally { setBusy(false) }
  }
  return (
    <Modal open title={`Book ${amount > 0 ? 'money received' : 'money paid'} ₹${fmtAmt(Math.abs(amount))}`} subtitle={`${fmtDate(line.txn_date)} · ${line.description}`} onClose={onClose}
      footer={<><button className="fin-btn fin-btn-outline" onClick={onClose}>Cancel</button><button className="fin-btn fin-btn-primary" disabled={!ledger || busy} onClick={save}>{busy ? 'Posting…' : `Post ${amount > 0 ? 'receipt' : 'payment'}`}</button></>}>
      <div style={{ display: 'grid', gap: 12 }}>
        {err && <Alert>{err}</Alert>}
        <Field label={amount > 0 ? 'Received from / income ledger' : 'Paid to / expense ledger'} required hint="Bank charges, interest, a customer or supplier …">
          <LedgerPicker ledgers={ledgers} value={ledger} onChange={setLedger} filter={l => l.id !== line.bank_ledger} autoFocus />
        </Field>
        <Field label="Narration"><input className="fin-input" value={narration} onChange={e => setNarration(e.target.value)} /></Field>
        <p style={{ margin: 0, fontSize: 12, color: MUTED }}>A {amount > 0 ? 'Receipt' : 'Payment'} voucher is posted on the bank date and ticked off against this line. Approval rules still apply.</p>
      </div>
    </Modal>
  )
}

/* ─────────────── BRS ─────────────── */
function Brs({ bank, navigate, base, toast }) {
  const [asOf, setAsOf] = useState(todayISO())
  const [r, setR] = useState(null)
  useEffect(() => { setR(null); financeApi.brs({ bank_ledger: bank.id, as_of: asOf }).then(setR).catch(e => toast(apiError(e).message, 'error')) }, [bank.id, asOf, toast])
  if (!r) return <Spinner />
  const Section = ({ title, rows, sign, total, entries = true }) => (
    <>
      <tr style={{ background: '#f8fafc' }}><td colSpan={3} style={{ fontWeight: 700, color: PRIMARY }}>{sign} {title}</td><td className="fin-num" style={{ fontWeight: 700 }}>{fmtAmt(total)}</td></tr>
      {rows.map(x => (
        <tr key={x.entry_id || x.line_id} className="fin-row">
          <td style={{ paddingLeft: 28, whiteSpace: 'nowrap' }}>{fmtDate(x.date)}</td>
          <td>{entries ? <button className="fin-link" style={{ fontSize: 12.5 }} onClick={() => navigate(`${base}/vouchers/${x.voucher_id}`)}>{x.voucher_number}</button> : x.reference}</td>
          <td style={{ fontSize: 12.5, color: MUTED }}>{entries ? `${x.party || x.narration}${x.instrument ? ` · ${x.instrument}` : ''} · ${x.days} days` : x.description}</td>
          <td className="fin-num">{fmtAmt(x.amount)}</td>
        </tr>
      ))}
    </>
  )
  const diff = r.difference === null ? null : Number(r.difference)
  return (
    <Card title={`Bank Reconciliation Statement — ${r.bank_ledger.name}`} subtitle={`As on ${fmtDate(r.as_of)}${r.reconciled_upto ? ` · reconciled up to ${fmtDate(r.reconciled_upto)}` : ''}`}
      actions={<><input type="date" className="fin-input" aria-label="As on" value={asOf} onChange={e => setAsOf(e.target.value)} style={{ width: 160 }} />
        <button className="fin-btn fin-btn-outline fin-btn-sm" onClick={() => window.print()}><Icon d={ic.printer} size={13} /> Print</button></>} padded={false}>
      <table className="fin-table">
        <tbody>
          <tr><td colSpan={3} style={{ fontWeight: 700 }}>Balance as per books</td><td className="fin-num" style={{ fontWeight: 700 }}>{fmtAmt(r.balance_as_per_books)}</td></tr>
          <Section title="Cheques issued but not yet presented" rows={r.cheques_not_presented} sign="Add:" total={r.total_cheques_not_presented} />
          <Section title="Deposits not yet credited by the bank" rows={r.deposits_not_credited} sign="Less:" total={r.total_deposits_not_credited} />
          <Section title="Credits in the bank, not in the books" rows={r.credits_in_bank_only} sign="Add:" total={r.total_credits_in_bank_only} entries={false} />
          <Section title="Debits in the bank, not in the books" rows={r.debits_in_bank_only} sign="Less:" total={r.total_debits_in_bank_only} entries={false} />
        </tbody>
        <tfoot>
          <tr><td colSpan={3}>Balance as per bank (worked out)</td><td className="fin-num">{fmtAmt(r.balance_as_per_bank)}</td></tr>
          {r.statement_balance !== null && <tr><td colSpan={3}>Balance on the imported statement ({fmtDate(r.statement_balance_date)})</td><td className="fin-num">{fmtAmt(r.statement_balance)}</td></tr>}
        </tfoot>
      </table>
      {diff !== null && (
        <div style={{ padding: '12px 20px' }}>
          {Math.abs(diff) < 0.01 ? <Alert tone="success" title="Reconciled">Books and bank agree once the items above are accounted for.</Alert>
            : <Alert tone="warn" title={`Difference of ₹${fmtAmt(Math.abs(diff))}`}>Something is still missing — usually an opening balance, a statement line not imported, or an entry dated after the statement.</Alert>}
        </div>
      )}
    </Card>
  )
}

/* ─────────────── Rules ─────────────── */
function Rules({ can, toast }) {
  const { ledgers } = useLedgers()
  const [rules, setRules] = useState(null)
  const [form, setForm] = useState({ name: '', contains: '', direction: 'OUT', ledger: '', narration: '' })
  const load = useCallback(() => financeApi.bankRules().then(setRules).catch(e => toast(apiError(e).message, 'error')), [toast])
  useEffect(() => { load() }, [load])
  const allowed = can('banking.reconcile')
  const add = async () => {
    try { await financeApi.saveBankRule(null, { ...form, name: form.name || form.contains }); setForm({ name: '', contains: '', direction: 'OUT', ledger: '', narration: '' }); toast('Rule added'); load() }
    catch (e) { toast(apiError(e).message, 'error') }
  }
  if (!rules) return <Spinner />
  return (
    <Card title="Bank rules" subtitle="When a statement narration contains the text, the system suggests the ledger — e.g. “CHRG” → Bank Charges, “INT CR” → Interest Received" padded={false}>
      {allowed && (
        <div style={{ padding: '14px 20px', borderBottom: `1px solid ${BORDER}` }}>
          <Grid min={170}>
            <Field label="Narration contains" required><input className="fin-input" value={form.contains} onChange={e => setForm(f => ({ ...f, contains: e.target.value }))} placeholder="e.g. CHRG" /></Field>
            <Field label="Direction">
              <select className="fin-input" value={form.direction} onChange={e => setForm(f => ({ ...f, direction: e.target.value }))}>
                <option value="OUT">Money out</option><option value="IN">Money in</option><option value="ANY">Either</option>
              </select>
            </Field>
            <Field label="Book to ledger" required><LedgerPicker ledgers={ledgers} value={form.ledger} onChange={id => setForm(f => ({ ...f, ledger: id }))} filter={l => l.kind !== 'BANK'} /></Field>
            <Field label="Narration to use"><input className="fin-input" value={form.narration} onChange={e => setForm(f => ({ ...f, narration: e.target.value }))} /></Field>
          </Grid>
          <button className="fin-btn fin-btn-primary" style={{ marginTop: 10 }} disabled={!form.contains || !form.ledger} onClick={add}><Icon d={ic.plus} size={13} /> Add rule</button>
        </div>
      )}
      {rules.length === 0 ? <EmptyState title="No rules yet" /> : (
        <table className="fin-table">
          <thead><tr><th>If narration contains</th><th>Direction</th><th>Book to</th><th>Used</th><th /></tr></thead>
          <tbody>{rules.map(r => (
            <tr key={r.id} className="fin-row">
              <td style={{ fontWeight: 600 }}>“{r.contains}”</td><td>{{ IN: 'Money in', OUT: 'Money out', ANY: 'Either' }[r.direction]}</td>
              <td>{r.ledger_name}</td><td>{r.times_used}×</td>
              <td style={{ textAlign: 'right' }}>{allowed && <button className="fin-link" style={{ color: '#dc2626', fontSize: 12.5 }} onClick={() => financeApi.deleteBankRule(r.id).then(load)}>Delete</button>}</td>
            </tr>
          ))}</tbody>
        </table>
      )}
    </Card>
  )
}

function Statements({ bank, can, toast, onChanged }) {
  const [data, setData] = useState(null)
  const load = useCallback(() => financeApi.bankWorkspace(bank.id, { status: 'IGNORED' }).then(setData).catch(e => toast(apiError(e).message, 'error')), [bank.id, toast])
  useEffect(() => { load() }, [load])
  if (!data) return <Spinner />
  return (
    <Card title="Imported statements" padded={false}>
      {data.statements.length === 0 ? <EmptyState title="No statements imported yet" /> : (
        <table className="fin-table">
          <thead><tr><th>File</th><th>Period</th><th>Lines</th><th style={{ textAlign: 'right' }}>Closing balance</th><th>Imported</th><th /></tr></thead>
          <tbody>{data.statements.map(s => (
            <tr key={s.id} className="fin-row">
              <td style={{ fontWeight: 600 }}>{s.file_name}</td><td>{fmtDate(s.period_from)} – {fmtDate(s.period_to)}</td><td>{s.lines}</td>
              <td className="fin-num">{s.closing_balance !== null ? fmtAmt(s.closing_balance) : '—'}</td><td>{fmtDate(s.uploaded_at?.slice(0, 10))}</td>
              <td style={{ textAlign: 'right' }}>{can('banking.reconcile') && (
                <button className="fin-link" style={{ color: '#dc2626', fontSize: 12.5 }} onClick={() => {
                  if (!window.confirm('Remove this statement? Only possible when none of its lines are matched.')) return
                  financeApi.deleteStatement(s.id).then(() => { toast('Statement removed'); load(); onChanged() }).catch(e => toast(apiError(e).message, 'error'))
                }}>Remove</button>)}</td>
            </tr>
          ))}</tbody>
        </table>
      )}
    </Card>
  )
}
