// pages/shared/finance/RecurringEntries.jsx
// Vouchers that repeat (rent, salaries, EMIs, AMC) and accruals that reverse themselves next month.
import { useCallback, useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { financeApi } from './financeApi'
import { CR, DR, MUTED, PRIMARY, VOUCHER_TYPES, apiError, fmtAmt, fmtDate, financeBase, ic, toPaise, todayISO, useAccess, useLedgers, useToast } from './financeCore'
import { Alert, AmountInput, Card, EmptyState, Field, Grid, Icon, LedgerPicker, Modal, Page, PageBanner, Spinner, TypeBadge } from './financeUI'

const FREQ = { WEEKLY: 'Every week', MONTHLY: 'Every month', QUARTERLY: 'Every quarter', HALF_YEARLY: 'Every six months', YEARLY: 'Every year' }
const blank = () => ({ name: '', voucher_type: 'PAYMENT', frequency: 'MONTHLY', day_of_month: 1, start_date: todayISO(), end_date: '', narration: '',
  auto_post: true, reverse_next_period: false, lines: [{ ledger: '', side: 'DR', amount: '' }, { ledger: '', side: 'CR', amount: '' }] })

export default function RecurringEntries({ role = 'employee' }) {
  const navigate = useNavigate()
  const base = financeBase(role)
  const { can } = useAccess()
  const [toastNode, toast] = useToast()
  const [list, setList] = useState(null)
  const [upcoming, setUpcoming] = useState([])
  const [edit, setEdit] = useState(null)
  const [busy, setBusy] = useState(false)
  const [lastRun, setLastRun] = useState(null)
  const allowed = can('schedules.manage')

  const load = useCallback(() => Promise.all([financeApi.recurring(), financeApi.upcomingRecurring(60)])
    .then(([l, u]) => { setList(l); setUpcoming(u) }).catch(e => toast(apiError(e).message, 'error')), [toast])
  useEffect(() => { load() }, [load])

  const runNow = async () => {
    setBusy(true)
    try { const r = await financeApi.runRecurring(); setLastRun(r); toast(`${r.generated.length} created · ${r.reversed.length} reversed${r.failed.length ? ` · ${r.failed.length} need attention` : ''}`); load() }
    catch (e) { toast(apiError(e).message, 'error') } finally { setBusy(false) }
  }

  if (!list) return <Page><Spinner /></Page>
  return (
    <Page>
      {toastNode}
      <PageBanner title="Recurring & auto-reversing entries" subtitle="Set it once — rent, salaries, EMIs and month-end provisions post themselves on time"
        actions={allowed && <>
          <button className="fin-btn fin-btn-outline" style={{ background: 'rgba(255,255,255,.12)', color: '#fff', borderColor: 'rgba(255,255,255,.3)' }} disabled={busy} onClick={runNow}><Icon d={ic.refresh} size={14} /> Run what is due now</button>
          <button className="fin-btn fin-btn-primary" style={{ background: '#fff', color: PRIMARY }} onClick={() => setEdit(blank())}><Icon d={ic.plus} size={14} color={PRIMARY} /> New recurring entry</button>
        </>} compact />

      {lastRun?.failed?.length > 0 && (
        <div style={{ marginBottom: 14 }}><Alert tone="warn" title="Some entries could not post">
          <ul style={{ margin: 0, paddingLeft: 18 }}>{lastRun.failed.map((f, i) => <li key={i}>{f.schedule} ({fmtDate(f.date)}): {f.message}</li>)}</ul>
        </Alert></div>
      )}

      <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 2fr) minmax(280px, 1fr)', gap: 14, alignItems: 'start' }} className="rec-grid">
        <style>{'@media (max-width: 1050px) { .rec-grid { grid-template-columns: minmax(0,1fr) !important; } }'}</style>
        <Card title="Schedules" subtitle="They run automatically every hour while the app is open, and when the dashboard is opened" padded={false}>
          {list.length === 0 ? <EmptyState title="No recurring entries yet" message="Create one here, or open any posted voucher and choose “Make recurring”." /> : (
            <div style={{ overflowX: 'auto' }}>
              <table className="fin-table">
                <thead><tr><th>Name</th><th>Type</th><th>Repeats</th><th style={{ textAlign: 'right' }}>Amount</th><th>Next</th><th>Last run</th><th /></tr></thead>
                <tbody>{list.map(s => (
                  <tr key={s.id} className="fin-row" style={{ opacity: s.is_active ? 1 : 0.55 }}>
                    <td><div style={{ fontWeight: 600 }}>{s.name}</div>
                      <div style={{ fontSize: 11.5, color: MUTED }}>{s.auto_post ? 'Posts automatically' : 'Creates a draft'}{s.reverse_next_period ? ' · reverses next month' : ''}{s.end_date ? ` · until ${fmtDate(s.end_date)}` : ''}</div></td>
                    <td><TypeBadge type={s.voucher_type} /></td>
                    <td style={{ fontSize: 12.5 }}>{FREQ[s.frequency]}{s.frequency !== 'WEEKLY' ? ` · day ${s.day_of_month === 31 ? 'last' : s.day_of_month}` : ''}</td>
                    <td className="fin-num" style={{ fontWeight: 600 }}>{fmtAmt(s.amount)}</td>
                    <td style={{ whiteSpace: 'nowrap' }}>{s.is_active ? fmtDate(s.next_run_date) : 'Stopped'}</td>
                    <td style={{ fontSize: 12 }}>{s.last_run ? <>
                      <span style={{ color: s.last_run.status === 'FAILED' ? '#dc2626' : '#067647', fontWeight: 600 }}>{s.last_run.status === 'FAILED' ? 'Failed' : s.last_run.status === 'POSTED' ? 'Posted' : s.last_run.status === 'PENDING_APPROVAL' ? 'Awaiting approval' : 'Draft'}</span>
                      {s.last_run.voucher_id && <> · <button className="fin-link" style={{ fontSize: 12 }} onClick={() => navigate(`${base}/vouchers/${s.last_run.voucher_id}`)}>{fmtDate(s.last_run.date)}</button></>}
                      {s.last_run.status === 'FAILED' && <div style={{ color: MUTED }}>{s.last_run.message}</div>}
                    </> : <span style={{ color: MUTED }}>Not yet · {s.run_count} runs</span>}</td>
                    <td style={{ textAlign: 'right', whiteSpace: 'nowrap' }}>{allowed && <>
                      <button className="fin-btn fin-btn-ghost fin-btn-sm" onClick={() => setEdit({ ...s, end_date: s.end_date || '' })} aria-label={`Edit ${s.name}`}><Icon d={ic.edit} size={14} /></button>
                      <button className="fin-btn fin-btn-ghost fin-btn-sm" onClick={() => financeApi.saveRecurring(s.id, { is_active: !s.is_active }).then(load)}>{s.is_active ? 'Pause' : 'Resume'}</button>
                    </>}</td>
                  </tr>
                ))}</tbody>
              </table>
            </div>
          )}
        </Card>
        <Card title="Coming up" subtitle="Next 60 days" padded={false}>
          {upcoming.length === 0 ? <EmptyState title="Nothing due" /> : (
            <ul style={{ listStyle: 'none', margin: 0, padding: 0 }}>{upcoming.slice(0, 20).map((u, i) => (
              <li key={i} style={{ display: 'flex', justifyContent: 'space-between', gap: 10, padding: '10px 18px', borderBottom: '1px solid #f1f5f9' }}>
                <span><span style={{ fontSize: 11.5, color: MUTED, display: 'block' }}>{fmtDate(u.date)}</span>
                  <span style={{ fontSize: 13, fontWeight: 600 }}>{u.name}</span>{u.kind === 'reversal' && <span className="fin-kbd" style={{ marginLeft: 6 }}>reversal</span>}</span>
                <span className="fin-num" style={{ fontWeight: 600, alignSelf: 'center' }}>{fmtAmt(u.amount)}</span>
              </li>))}</ul>
          )}
        </Card>
      </div>
      <Editor value={edit} onClose={() => setEdit(null)} onSaved={() => { setEdit(null); toast('Recurring entry saved'); load() }} onDelete={id => financeApi.deleteRecurring(id).then(() => { setEdit(null); load() })} />
    </Page>
  )
}

function Editor({ value, onClose, onSaved, onDelete }) {
  const { ledgers } = useLedgers()
  const [f, setF] = useState(value)
  const [err, setErr] = useState(null)
  const [busy, setBusy] = useState(false)
  useEffect(() => { setF(value); setErr(null) }, [value])
  const totals = useMemo(() => (f?.lines || []).reduce((a, l) => ({ ...a, [l.side]: a[l.side] + toPaise(l.amount) }), { DR: 0, CR: 0 }), [f])
  if (!f) return null
  const set = patch => setF(p => ({ ...p, ...patch }))
  const setLine = (i, patch) => set({ lines: f.lines.map((l, j) => (j === i ? { ...l, ...patch } : l)) })
  const save = async () => {
    setBusy(true)
    setErr(null)
    try {
      const payload = { ...f, end_date: f.end_date || null, lines: f.lines.filter(l => l.ledger && toPaise(l.amount) > 0) }
      await financeApi.saveRecurring(f.id, payload)
      onSaved()
    } catch (e) { setErr(apiError(e).message) } finally { setBusy(false) }
  }
  return (
    <Modal open title={f.id ? `Edit “${f.name}”` : 'New recurring entry'} width={780} onClose={onClose}
      footer={<>
        {f.id && <button className="fin-btn fin-btn-danger" style={{ marginRight: 'auto' }} onClick={() => window.confirm('Delete this schedule? Vouchers already posted stay.') && onDelete(f.id)}>Delete</button>}
        <button className="fin-btn fin-btn-outline" onClick={onClose}>Cancel</button>
        <button className="fin-btn fin-btn-primary" disabled={busy || totals.DR !== totals.CR || !totals.DR || !f.name} onClick={save}>{busy ? 'Saving…' : 'Save'}</button>
      </>}>
      <div style={{ display: 'grid', gap: 14, gridTemplateColumns: 'minmax(0, 1fr)' }}>
        {err && <Alert>{err}</Alert>}
        <Grid min={180}>
          <Field label="Name" required><input className="fin-input" value={f.name} onChange={e => set({ name: e.target.value })} placeholder="e.g. Factory rent" autoFocus /></Field>
          <Field label="Voucher type">
            <select className="fin-input" value={f.voucher_type} onChange={e => set({ voucher_type: e.target.value })}>
              {['PAYMENT', 'RECEIPT', 'JOURNAL', 'CONTRA', 'SALES', 'PURCHASE', 'EXPENSE'].map(t => <option key={t} value={t}>{VOUCHER_TYPES[t].label}</option>)}
            </select>
          </Field>
          <Field label="Repeats">
            <select className="fin-input" value={f.frequency} onChange={e => set({ frequency: e.target.value })}>{Object.entries(FREQ).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select>
          </Field>
          {f.frequency !== 'WEEKLY' && (
            <Field label="On day" hint="31 = last day of the month">
              <input type="number" min={1} max={31} className="fin-input" value={f.day_of_month} onChange={e => set({ day_of_month: Number(e.target.value) })} />
            </Field>
          )}
          <Field label="Starting from" required><input type="date" className="fin-input" value={f.start_date} onChange={e => set({ start_date: e.target.value })} /></Field>
          <Field label="Stop after (optional)"><input type="date" className="fin-input" value={f.end_date} onChange={e => set({ end_date: e.target.value })} /></Field>
        </Grid>
        <Field label="Narration"><input className="fin-input" value={f.narration} onChange={e => set({ narration: e.target.value })} placeholder="Being monthly rent for the factory" /></Field>
        <div>
          <table style={{ width: '100%', borderCollapse: 'collapse' }}>
            <thead><tr><th style={{ width: 80, textAlign: 'left', fontSize: 11, color: MUTED }}>Dr / Cr</th><th style={{ textAlign: 'left', fontSize: 11, color: MUTED }}>Ledger</th><th style={{ width: 160, textAlign: 'right', fontSize: 11, color: MUTED }}>Amount</th><th style={{ width: 36 }} /></tr></thead>
            <tbody>{f.lines.map((l, i) => (
              <tr key={i}>
                <td style={{ padding: 3 }}><select className="fin-input" value={l.side} onChange={e => setLine(i, { side: e.target.value })} style={{ padding: '7px 6px', color: l.side === 'DR' ? DR : CR, fontWeight: 700 }}><option value="DR">Dr</option><option value="CR">Cr</option></select></td>
                <td style={{ padding: 3 }}><LedgerPicker compact ledgers={ledgers} value={l.ledger} onChange={id => setLine(i, { ledger: id })} /></td>
                <td style={{ padding: 3 }}><AmountInput compact value={l.amount} onChange={v => setLine(i, { amount: v })} /></td>
                <td><button className="fin-btn fin-btn-ghost" disabled={f.lines.length <= 2} onClick={() => set({ lines: f.lines.filter((_, j) => j !== i) })}><Icon d={ic.trash} size={13} /></button></td>
              </tr>
            ))}</tbody>
          </table>
          <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 8, fontSize: 12.5 }}>
            <button className="fin-link" onClick={() => set({ lines: [...f.lines, { ledger: '', side: totals.DR > totals.CR ? 'CR' : 'DR', amount: Math.abs(totals.DR - totals.CR) ? String(Math.abs(totals.DR - totals.CR) / 100) : '' }] })}>+ Add line</button>
            <span style={{ color: totals.DR === totals.CR && totals.DR ? '#067647' : '#dc2626', fontWeight: 600 }}>Dr {fmtAmt(totals.DR / 100)} · Cr {fmtAmt(totals.CR / 100)}</span>
          </div>
        </div>
        <label style={{ display: 'flex', gap: 8, fontSize: 13 }}><input type="checkbox" checked={f.auto_post} onChange={e => set({ auto_post: e.target.checked })} /> Post automatically (untick to create a draft someone checks first)</label>
        <label style={{ display: 'flex', gap: 8, fontSize: 13 }}><input type="checkbox" checked={f.reverse_next_period} onChange={e => set({ reverse_next_period: e.target.checked })} /> Reverse on the 1st of the next month (for provisions and accruals)</label>
        <p style={{ margin: 0, fontSize: 12, color: MUTED }}>Approval rules, amount limits and closed months apply exactly as if someone typed the voucher. If a run cannot post it stays as a draft and shows here.</p>
      </div>
    </Modal>
  )
}
