// pages/shared/finance/Collections.jsx
// Smart collections: who to chase first, reminders by WhatsApp / e-mail with a UPI link, interest on overdue bills, credit limits.
import { Fragment, useCallback, useEffect, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { inrShort } from './dashboardCore'
import { financeApi } from './financeApi'
import { BORDER, MUTED, PRIMARY, apiError, fmtAmt, fmtDate, fmtDateTime, financeBase, ic, todayISO, useAccess, useToast } from './financeCore'
import { Alert, AmountInput, Card, EmptyState, Field, Grid, Icon, Modal, Page, PageBanner, Spinner } from './financeUI'
import { Pill, Tabs, Tile } from './p2UI'

const TONES = [['friendly', 'Friendly'], ['firm', 'Firm'], ['final', 'Final']]

export default function Collections({ role = 'employee' }) {
  const navigate = useNavigate()
  const base = financeBase(role)
  const { can } = useAccess()
  const [toastNode, toast] = useToast()
  const [params, setParams] = useSearchParams()
  const tab = params.get('tab') || 'chase'
  const [data, setData] = useState(null)
  const load = useCallback(() => financeApi.collections().then(setData).catch(e => toast(apiError(e).message, 'error')), [toast])
  useEffect(() => { load() }, [load])
  return (
    <Page>
      {toastNode}
      <PageBanner title="Collections" compact subtitle="Who to chase first, ready-made reminders with a UPI link, interest on late payment and credit limits" />
      <Tabs value={tab} onChange={t => setParams({ tab: t })} tabs={[['chase', 'Who to chase', data?.customers?.length], ['interest', 'Interest on overdue'], ['limits', 'Credit limits']]} />
      {!data ? <Spinner /> : tab === 'chase' ? <Chase data={data} can={can} toast={toast} onChanged={load} navigate={navigate} base={base} />
        : tab === 'interest' ? <Interest can={can} toast={toast} navigate={navigate} base={base} onChanged={load} />
          : <Limits data={data} can={can} toast={toast} onChanged={load} />}
    </Page>
  )
}

function Chase({ data, can, toast, onChanged, navigate, base }) {
  const [remind, setRemind] = useState(null)
  const [log, setLog] = useState(null)
  const [history, setHistory] = useState({})
  const showHistory = async id => {
    if (history[id]) { setHistory(h => ({ ...h, [id]: null })); return }
    try { const rows = await financeApi.collectionHistory(id); setHistory(h => ({ ...h, [id]: rows })) } catch (e) { toast(apiError(e).message, 'error') }
  }
  return (
    <div style={{ display: 'grid', gap: 14, gridTemplateColumns: 'minmax(0, 1fr)' }}>
      <Grid min={180}>
        <Tile label="Overdue" value={inrShort(data.total_overdue)} tone={Number(data.total_overdue) ? 'bad' : 'good'} sub={`of ${inrShort(data.summary.total)} owed`} />
        <Tile label="Over 90 days" value={inrShort(data.summary.d90_plus)} tone={Number(data.summary.d90_plus) ? 'bad' : undefined} />
        <Tile label="Interest earned so far" value={inrShort(data.interest_accrued)} sub="if charged today" />
        <Tile label="Broken promises" value={data.broken_promises} tone={data.broken_promises ? 'warn' : 'good'} />
        <Tile label="Reminders this month" value={data.reminders_this_month} />
      </Grid>
      {!data.upi_ready && <Alert tone="info">Add your UPI ID in Finance Settings → Automation & AI so every reminder carries a tap-to-pay link and QR code.</Alert>}
      <Card title="Customers to chase" subtitle="Ranked by money overdue × how late × how reliably they usually pay" padded={false}>
        {data.customers.length === 0 ? <EmptyState title="Nobody owes you money" /> : (
          <div style={{ overflowX: 'auto' }}>
            <table className="fin-table">
              <thead><tr><th>Customer</th><th style={{ textAlign: 'right' }}>Owes</th><th style={{ textAlign: 'right' }}>Overdue</th><th>Oldest</th><th>How they pay</th><th>Last reminder</th><th /></tr></thead>
              <tbody>{data.customers.map(c => (
                <Fragment key={c.ledger_id}>
                  <tr className="fin-row">
                    <td><button className="fin-link" onClick={() => navigate(`${base}/ledgers/${c.ledger_id}`)}>{c.name}</button>
                      <div style={{ fontSize: 11, color: MUTED }}>{c.phone || 'no phone'} · {c.email || 'no e-mail'}</div>
                      {c.limit_used_pct !== null && <div style={{ fontSize: 11, color: c.limit_used_pct > 100 ? '#a51f1f' : MUTED }}>{c.limit_used_pct}% of credit limit</div>}</td>
                    <td className="fin-num">{fmtAmt(c.total)}</td>
                    <td className="fin-num" style={{ fontWeight: 700, color: Number(c.overdue) ? '#b42318' : undefined }}>{fmtAmt(c.overdue)}</td>
                    <td>{c.oldest_days ? `${c.oldest_days} days` : '—'}</td>
                    <td style={{ fontSize: 12 }}>{c.behaviour_text}</td>
                    <td style={{ fontSize: 12 }}>
                      {c.last_action ? <>{c.last_action.channel} · {fmtDate(c.last_action.at)}</> : <span style={{ color: MUTED }}>none</span>}
                      {c.promise_date && <div style={{ color: c.promise_broken ? '#a51f1f' : '#067647' }}>{c.promise_broken ? 'Promise broken' : 'Promised'}: {fmtDate(c.promise_date)}</div>}
                    </td>
                    <td style={{ whiteSpace: 'nowrap' }}>
                      {can('collections.manage') && Number(c.overdue) > 0 && <button className="fin-btn fin-btn-primary fin-btn-sm" onClick={() => setRemind(c)}>Remind</button>}{' '}
                      {can('collections.manage') && <button className="fin-btn fin-btn-ghost fin-btn-sm" onClick={() => setLog(c)}>Log call</button>}
                      <button className="fin-btn fin-btn-ghost fin-btn-sm" onClick={() => showHistory(c.ledger_id)}>{history[c.ledger_id] ? 'Hide' : 'History'}</button>
                    </td>
                  </tr>
                  {history[c.ledger_id] && (
                    <tr><td colSpan={7} style={{ background: '#f8fafc' }}>
                      {history[c.ledger_id].length === 0 ? <span style={{ fontSize: 12.5, color: MUTED }}>No reminders or calls logged yet.</span> : history[c.ledger_id].map(h => (
                        <div key={h.id} style={{ fontSize: 12.5, padding: '3px 0' }}><b>{h.channel}</b>{h.tone && ` (${h.tone})`} · {fmtDateTime(h.at)} · {h.by}{h.promise_date && ` · promised ${fmtDate(h.promise_date)}`} {h.status === 'FAILED' && <span style={{ color: '#a51f1f' }}>failed</span>}
                          {h.channel === 'Note' || h.channel === 'Phone call' ? <div style={{ color: MUTED }}>{h.message}</div> : null}</div>
                      ))}
                    </td></tr>
                  )}
                </Fragment>
              ))}</tbody>
            </table>
          </div>
        )}
      </Card>
      <RemindModal customer={remind} emailReady={data.email_ready} upiReady={data.upi_ready} onClose={() => setRemind(null)} toast={toast} onSent={() => { setRemind(null); onChanged() }} />
      <LogModal customer={log} onClose={() => setLog(null)} toast={toast} onSaved={() => { setLog(null); onChanged() }} />
    </div>
  )
}

function RemindModal({ customer, emailReady, upiReady, onClose, onSent, toast }) {
  const [tone, setTone] = useState('friendly')
  const [channel, setChannel] = useState('WHATSAPP')
  const [draft, setDraft] = useState(null)
  const [text, setText] = useState('')
  const [promise, setPromise] = useState('')
  const [qr, setQr] = useState(null)
  useEffect(() => { if (customer) { setTone(customer.suggested_tone); setChannel(customer.phone ? 'WHATSAPP' : 'EMAIL'); setPromise('') } }, [customer])
  useEffect(() => {
    if (!customer) return
    financeApi.reminderDraft(customer.ledger_id, tone, channel).then(d => { setDraft(d); setText(d.text) }).catch(e => toast(apiError(e).message, 'error'))
  }, [customer, tone, channel, toast])
  useEffect(() => {
    if (!customer || !upiReady || !draft?.amount) { setQr(null); return }
    let url
    financeApi.upiQr(customer.ledger_id, draft.amount).then(res => { url = URL.createObjectURL(res.data); setQr(url) }).catch(() => setQr(null))
    return () => { if (url) URL.revokeObjectURL(url) }
  }, [customer, upiReady, draft?.amount])
  if (!customer) return null
  const send = async () => {
    try {
      const r = await financeApi.sendReminder(customer.ledger_id, { channel, tone, text, subject: draft?.subject, promise_date: promise || null })
      if (r.link) window.open(r.link, '_blank', 'noopener')
      toast(r.message || 'Reminder logged', r.status === 'FAILED' ? 'error' : 'success')
      onSent()
    } catch (e) { toast(apiError(e).message, 'error') }
  }
  return (
    <Modal open title={`Remind ${customer.name}`} subtitle={`${inrShort(customer.overdue)} overdue · ${customer.behaviour_text}`} onClose={onClose} width={680}
      footer={<><button className="fin-btn fin-btn-outline" onClick={onClose}>Cancel</button><button className="fin-btn fin-btn-primary" disabled={!text.trim()} onClick={send}><Icon d={ic.send} size={14} /> {channel === 'EMAIL' ? (emailReady ? 'Send e-mail' : 'Open in e-mail app') : 'Open WhatsApp'}</button></>}>
      <div style={{ display: 'grid', gap: 12, gridTemplateColumns: 'minmax(0, 1fr)' }}>
        <div style={{ display: 'flex', gap: 16, flexWrap: 'wrap' }}>
          <div style={{ display: 'flex', gap: 6 }}>{TONES.map(([k, l]) => <button key={k} className={`fin-chip ${tone === k ? 'fin-chip-on' : ''}`} onClick={() => setTone(k)}>{l}{customer.suggested_tone === k ? ' ★' : ''}</button>)}</div>
          <div style={{ display: 'flex', gap: 6 }}>
            <button className={`fin-chip ${channel === 'WHATSAPP' ? 'fin-chip-on' : ''}`} onClick={() => setChannel('WHATSAPP')}>WhatsApp</button>
            <button className={`fin-chip ${channel === 'EMAIL' ? 'fin-chip-on' : ''}`} onClick={() => setChannel('EMAIL')}>E-mail</button>
          </div>
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: qr ? 'minmax(0, 1fr) 150px' : 'minmax(0, 1fr)', gap: 12 }}>
          <Field label="Message" hint="Edit freely before sending">
            <textarea className="fin-input" rows={13} value={text} onChange={e => setText(e.target.value)} style={{ fontSize: 12.5, lineHeight: 1.5 }} />
          </Field>
          {qr && <div style={{ textAlign: 'center', fontSize: 11.5, color: MUTED }}><img src={qr} alt="UPI payment QR code" style={{ width: 150, height: 150, border: `1px solid ${BORDER}`, borderRadius: 8 }} /><div>Scan to pay {inrShort(draft.amount)}</div><div>Attach this to the message</div></div>}
        </div>
        <Field label="Customer promised to pay by (optional)" style={{ maxWidth: 240 }}><input type="date" className="fin-input" min={todayISO()} value={promise} onChange={e => setPromise(e.target.value)} /></Field>
        {channel === 'EMAIL' && !customer.email && <Alert tone="warn">This customer has no e-mail address on its ledger.</Alert>}
        {channel === 'WHATSAPP' && !customer.phone && <Alert tone="warn">No phone number on the ledger — WhatsApp will ask you to pick the contact.</Alert>}
      </div>
    </Modal>
  )
}

function LogModal({ customer, onClose, onSaved, toast }) {
  const [note, setNote] = useState('')
  const [promise, setPromise] = useState('')
  const [channel, setChannel] = useState('CALL')
  useEffect(() => { if (customer) { setNote(''); setPromise(''); setChannel('CALL') } }, [customer])
  if (!customer) return null
  const save = async () => {
    try { await financeApi.logCollection(customer.ledger_id, { channel, note, promise_date: promise || null }); toast('Logged'); onSaved() } catch (e) { toast(apiError(e).message, 'error') }
  }
  return (
    <Modal open title={`Log contact with ${customer.name}`} onClose={onClose} width={480}
      footer={<><button className="fin-btn fin-btn-outline" onClick={onClose}>Cancel</button><button className="fin-btn fin-btn-primary" disabled={!note.trim()} onClick={save}>Save</button></>}>
      <div style={{ display: 'grid', gap: 12, gridTemplateColumns: 'minmax(0, 1fr)' }}>
        <div style={{ display: 'flex', gap: 6 }}>{[['CALL', 'Phone call'], ['LETTER', 'Letter'], ['NOTE', 'Note']].map(([k, l]) => <button key={k} className={`fin-chip ${channel === k ? 'fin-chip-on' : ''}`} onClick={() => setChannel(k)}>{l}</button>)}</div>
        <Field label="What was said"><textarea className="fin-input" rows={3} value={note} onChange={e => setNote(e.target.value)} placeholder="e.g. Spoke to accounts — cheque ready Friday" /></Field>
        <Field label="Promised to pay by"><input type="date" className="fin-input" value={promise} onChange={e => setPromise(e.target.value)} /></Field>
      </div>
    </Modal>
  )
}

function Interest({ can, toast, navigate, base, onChanged }) {
  const [asOf, setAsOf] = useState(todayISO())
  const [rate, setRate] = useState('')
  const [p, setP] = useState(null)
  const [pick, setPick] = useState({})
  const [results, setResults] = useState(null)
  const [busy, setBusy] = useState(false)
  const load = useCallback(() => {
    setP(null)
    financeApi.interestPreview({ as_of: asOf, rate: rate || undefined }).then(d => { setP(d); setPick(Object.fromEntries(d.parties.map(x => [x.ledger_id, true]))); if (!rate) setRate(String(Number(d.rate))) })
      .catch(e => toast(apiError(e).message, 'error'))
  }, [asOf, rate, toast])
  useEffect(() => { load() }, [asOf]) // eslint-disable-line react-hooks/exhaustive-deps
  const charge = async () => {
    setBusy(true)
    try {
      const r = await financeApi.chargeInterest({ as_of: asOf, rate, parties: Object.keys(pick).filter(k => pick[k]) })
      setResults(r.results); toast('Interest journals created'); load(); onChanged()
    } catch (e) { toast(apiError(e).message, 'error') } finally { setBusy(false) }
  }
  const chosen = p ? p.parties.filter(x => pick[x.ledger_id]) : []
  return (
    <div style={{ display: 'grid', gap: 14, gridTemplateColumns: 'minmax(0, 1fr)' }}>
      <Card>
        <div style={{ display: 'flex', gap: 12, alignItems: 'flex-end', flexWrap: 'wrap' }}>
          <Field label="Charge up to" style={{ width: 170 }}><input type="date" className="fin-input" value={asOf} max={todayISO()} onChange={e => setAsOf(e.target.value)} /></Field>
          <Field label="Rate (% a year)" style={{ width: 130 }}><input className="fin-input" inputMode="decimal" value={rate} onChange={e => setRate(e.target.value.replace(/[^\d.]/g, ''))} /></Field>
          <button className="fin-btn fin-btn-outline" onClick={load}><Icon d={ic.refresh} size={14} /> Work it out</button>
        </div>
        <p style={{ fontSize: 12, color: MUTED, margin: '10px 0 0' }}>Charged from the day after each bill fell due, never twice for the same days. Interest on late payment may attract GST at the rate of the original supply — confirm with your CA, and raise a Sales voucher instead if it does.</p>
      </Card>
      {results && <Card title="Created">{results.map(r => (
        <div key={r.voucher_id} style={{ fontSize: 13, padding: '3px 0' }}>{r.party}: ₹{fmtAmt(r.amount)} — {r.status === 'POSTED' ? <>posted <button className="fin-link" onClick={() => navigate(`${base}/vouchers/${r.voucher_id}`)}>{r.voucher_number}</button></> : r.status === 'PENDING_APPROVAL' ? 'waiting for approval' : `left as a draft${r.message ? `: ${r.message}` : ''}`}</div>
      ))}</Card>}
      {!p ? <Spinner /> : p.parties.length === 0 ? <Card><EmptyState title="No interest to charge" message="No overdue bills, or interest is already charged up to this date." /></Card> : (
        <Card title={`Interest at ${Number(p.rate)}% a year — ₹${fmtAmt(p.total)}`} padded={false}
          actions={can('collections.manage') && can('voucher.create') && <button className="fin-btn fin-btn-primary fin-btn-sm" disabled={busy || !chosen.length} onClick={charge}>{busy ? 'Working…' : `Charge ${chosen.length} customer(s)`}</button>}>
          <table className="fin-table">
            <thead><tr><th style={{ width: 30 }} /><th>Customer / bill</th><th>Due</th><th style={{ textAlign: 'right' }}>Pending</th><th>From</th><th style={{ textAlign: 'right' }}>Days</th><th style={{ textAlign: 'right' }}>Interest</th></tr></thead>
            <tbody>{p.parties.map(x => (
              <Fragment key={x.ledger_id}>
                <tr style={{ background: '#f8fafc' }}>
                  <td><input type="checkbox" aria-label={`Charge ${x.name}`} checked={!!pick[x.ledger_id]} onChange={e => setPick({ ...pick, [x.ledger_id]: e.target.checked })} /></td>
                  <td colSpan={5} style={{ fontWeight: 700 }}>{x.name}</td><td className="fin-num" style={{ fontWeight: 700 }}>{fmtAmt(x.total)}</td>
                </tr>
                {x.bills.map(bl => (
                  <tr key={x.ledger_id + bl.bill_reference}><td /><td style={{ paddingLeft: 24 }}>{bl.bill_reference}</td><td>{fmtDate(bl.due_date)}</td><td className="fin-num">{fmtAmt(bl.pending)}</td><td>{fmtDate(bl.from_date)}</td><td className="fin-num">{bl.days}</td><td className="fin-num">{fmtAmt(bl.amount)}</td></tr>
                ))}
              </Fragment>
            ))}</tbody>
          </table>
        </Card>
      )}
    </div>
  )
}

function Limits({ data, can, toast, onChanged }) {
  const [edit, setEdit] = useState({})
  const [settings, setSettings] = useState(null)
  useEffect(() => { financeApi.getSettings().then(setSettings).catch(() => {}) }, [])
  const save = async c => {
    try { await financeApi.setCreditLimit(c.ledger_id, edit[c.ledger_id] ?? ''); toast(`Limit saved for ${c.name}`); setEdit(e => ({ ...e, [c.ledger_id]: undefined })); onChanged() }
    catch (e) { toast(apiError(e).message, 'error') }
  }
  const mode = settings?.credit_limit_mode
  return (
    <div style={{ display: 'grid', gap: 14, gridTemplateColumns: 'minmax(0, 1fr)' }}>
      <Alert tone="info" title={`Credit limit check: ${mode === 'BLOCK' ? 'blocks the sale' : mode === 'OFF' ? 'switched off' : 'warns only'}`}>
        When a sale would take a customer above their limit the invoice screen {mode === 'BLOCK' ? 'refuses to post it' : 'shows a warning'}. Change this in Finance Settings → Automation & AI.
      </Alert>
      <Card title="Customers who owe money" padded={false}>
        <table className="fin-table">
          <thead><tr><th>Customer</th><th style={{ textAlign: 'right' }}>Owes today</th><th style={{ width: 200 }}>Credit limit</th><th>Used</th><th /></tr></thead>
          <tbody>{data.customers.map(c => {
            const val = edit[c.ledger_id] ?? (c.credit_limit ?? '')
            return (
              <tr key={c.ledger_id} className="fin-row">
                <td>{c.name}</td>
                <td className="fin-num">{fmtAmt(c.total)}</td>
                <td style={{ padding: 4 }}><AmountInput compact disabled={!can('collections.manage')} value={val} placeholder="No limit" onChange={v => setEdit(e => ({ ...e, [c.ledger_id]: v }))} /></td>
                <td>{c.limit_used_pct === null ? '—' : <span style={{ color: c.limit_used_pct > 100 ? '#a51f1f' : c.limit_used_pct > 80 ? '#8a5a00' : '#067647', fontWeight: 700 }}>{c.limit_used_pct}%</span>}</td>
                <td>{can('collections.manage') && edit[c.ledger_id] !== undefined && <button className="fin-btn fin-btn-primary fin-btn-sm" onClick={() => save(c)}>Save</button>}</td>
              </tr>
            )
          })}</tbody>
        </table>
      </Card>
    </div>
  )
}
