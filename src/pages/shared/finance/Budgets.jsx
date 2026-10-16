// pages/shared/finance/Budgets.jsx
// Plan income and spending month by month, then compare with what really happened.
import { useCallback, useEffect, useMemo, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { financeApi } from './financeApi'
import { BORDER, MUTED, PRIMARY, apiError, exportExcel, fmtAmt, financeBase, ic, useAccess, useLedgers, useToast } from './financeCore'
import { Alert, Card, EmptyState, Field, Grid, Icon, LedgerPicker, Modal, Page, PageBanner, Spinner } from './financeUI'

const n = v => Number(v || 0)
const short = v => {
  const a = Math.abs(n(v))
  const s = n(v) < 0 ? '−' : ''
  if (a >= 1e7) return `${s}${(a / 1e7).toFixed(2)} Cr`
  if (a >= 1e5) return `${s}${(a / 1e5).toFixed(2)} L`
  return `${s}${fmtAmt(a).replace(/\.00$/, '')}`
}
const STATUS = {
  favourable: ['On track', '#067647', '#ecfdf3'], watch: ['Slightly over', '#8a5a00', '#fff8e8'], over: ['Over budget', '#a51f1f', '#fdf0f0'],
  short_watch: ['Slightly below target', '#8a5a00', '#fff8e8'], short: ['Below target', '#a51f1f', '#fdf0f0'], no_budget: ['No budget', '#64748b', '#f1f5f9'],
}

export default function Budgets({ role = 'employee' }) {
  const navigate = useNavigate()
  const base = financeBase(role)
  const [params, setParams] = useSearchParams()
  const { can } = useAccess()
  const [toastNode, toast] = useToast()
  const [list, setList] = useState(null)
  const [years, setYears] = useState([])
  const [creating, setCreating] = useState(false)
  const id = params.get('budget')
  const view = params.get('view') || 'report'

  const load = useCallback(() => Promise.all([financeApi.budgets(), financeApi.financialYears()])
    .then(([b, y]) => { setList(b); setYears(y); if (!id && b.length) setParams({ budget: b[0].id, view: 'report' }, { replace: true }) })
    .catch(e => toast(apiError(e).message, 'error')), [id, setParams, toast])
  useEffect(() => { load() }, [load])

  if (!list) return <Page><Spinner /></Page>
  const budget = list.find(b => b.id === id)
  return (
    <Page>
      {toastNode}
      <PageBanner title="Budgets" subtitle="Plan every month, then see at a glance where you are over or under"
        actions={can('budgets.manage') && <button className="fin-btn" style={{ background: '#fff', color: PRIMARY, fontWeight: 700 }} onClick={() => setCreating(true)}><Icon d={ic.plus} size={14} color={PRIMARY} /> New budget</button>} compact />
      {list.length === 0 ? (
        <Card><EmptyState title="No budgets yet" message="Create a budget for the year, then fill it — or copy last year's actuals with a percentage increase."
          action={can('budgets.manage') && <button className="fin-btn fin-btn-primary" onClick={() => setCreating(true)}>Create the first budget</button>} /></Card>
      ) : (
        <>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 14, alignItems: 'center' }}>
            {list.map(b => (
              <button key={b.id} className={`fin-chip ${b.id === id ? 'fin-chip-on' : ''}`} onClick={() => setParams({ budget: b.id, view })}>
                {b.name} · {b.financial_year_name}{b.cost_centre_name ? ` · ${b.cost_centre_name}` : ''}
              </button>
            ))}
            <span style={{ flex: 1 }} />
            {budget && ['report', 'edit'].map(v => (
              <button key={v} className={`fin-chip ${view === v ? 'fin-chip-on' : ''}`} onClick={() => setParams({ budget: id, view: v })}>{v === 'report' ? 'Budget vs actual' : 'Edit amounts'}</button>
            ))}
          </div>
          {budget && view === 'report' && <Report budget={budget} navigate={navigate} base={base} toast={toast} />}
          {budget && view === 'edit' && <Editor budget={budget} canEdit={can('budgets.manage')} toast={toast} onSaved={load} />}
        </>
      )}
      <CreateModal open={creating} years={years} onClose={() => setCreating(false)}
        onCreated={b => { setCreating(false); toast('Budget created — now add the amounts'); load().then(() => setParams({ budget: b.id, view: 'edit' })) }} />
    </Page>
  )
}

function CreateModal({ open, years, onClose, onCreated }) {
  const [f, setF] = useState({ name: 'Company budget', financial_year: '', cost_centre: '' })
  const [ccs, setCcs] = useState([])
  const [err, setErr] = useState(null)
  useEffect(() => { if (open) { financeApi.costCentres().then(setCcs).catch(() => {}); setF(p => ({ ...p, financial_year: p.financial_year || years[0]?.id || '' })) } }, [open, years])
  const save = () => financeApi.saveBudget(null, { ...f, cost_centre: f.cost_centre || null }).then(onCreated).catch(e => setErr(apiError(e).message))
  return (
    <Modal open={open} title="New budget" onClose={onClose} footer={<><button className="fin-btn fin-btn-outline" onClick={onClose}>Cancel</button><button className="fin-btn fin-btn-primary" disabled={!f.name || !f.financial_year} onClick={save}>Create</button></>}>
      <div style={{ display: 'grid', gap: 12 }}>
        {err && <Alert>{err}</Alert>}
        <Field label="Name" required><input className="fin-input" value={f.name} onChange={e => setF({ ...f, name: e.target.value })} /></Field>
        <Field label="Financial year" required>
          <select className="fin-input" value={f.financial_year} onChange={e => setF({ ...f, financial_year: e.target.value })}>{years.map(y => <option key={y.id} value={y.id}>{y.name}</option>)}</select>
        </Field>
        <Field label="Cost centre" hint="Leave blank for the whole company">
          <select className="fin-input" value={f.cost_centre} onChange={e => setF({ ...f, cost_centre: e.target.value })}><option value="">Whole company</option>{ccs.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}</select>
        </Field>
      </div>
    </Modal>
  )
}

/* ─────────────── Budget vs actual ─────────────── */
function Report({ budget, navigate, base, toast }) {
  const [upto, setUpto] = useState('')
  const [r, setR] = useState(null)
  useEffect(() => { setR(null); financeApi.budgetReport(budget.id, upto).then(setR).catch(e => toast(apiError(e).message, 'error')) }, [budget.id, upto, toast])
  if (!r) return <Spinner />
  if (!r.rows.length) return <Card><EmptyState title="This budget has no amounts yet" message="Open “Edit amounts” to fill it." /></Card>
  const exp = r.rows.filter(x => x.nature === 'EXPENSE')
  const inc = r.rows.filter(x => x.nature === 'INCOME')
  const sum = (rows, k) => rows.reduce((a, x) => a + n(x[k]), 0)
  const tiles = [
    ['Income — budget to date', sum(inc, 'budget_ytd')], ['Income — actual', sum(inc, 'actual_ytd')],
    ['Spending — budget to date', sum(exp, 'budget_ytd')], ['Spending — actual', sum(exp, 'actual_ytd')],
  ]
  const exportIt = () => exportExcel(`Budget vs actual — ${r.budget.name}`, `Up to ${r.upto_label}`,
    [{ key: 'ledger', label: 'Ledger' }, { key: 'group', label: 'Group' }, { key: 'budget_ytd', label: 'Budget to date', type: 'amount' },
      { key: 'actual_ytd', label: 'Actual to date', type: 'amount' }, { key: 'variance_ytd', label: 'Variance (+ good)', type: 'amount' }, { key: 'budget_year', label: 'Full-year budget', type: 'amount' }],
    r.rows).catch(e => toast(apiError(e).message, 'error'))
  return (
    <div style={{ display: 'grid', gap: 14, gridTemplateColumns: 'minmax(0, 1fr)' }}>
      <Grid min={200}>{tiles.map(([label, v]) => (
        <div key={label} style={{ background: '#fff', border: `1px solid ${BORDER}`, borderRadius: 12, padding: '14px 16px' }}>
          <div style={{ fontSize: 11, fontWeight: 700, color: MUTED, textTransform: 'uppercase', letterSpacing: '.05em' }}>{label}</div>
          <div style={{ fontSize: 22, fontWeight: 800, marginTop: 4 }}>₹{short(v)}</div>
        </div>))}</Grid>
      {r.over_budget.length > 0 && <Alert tone="warn" title={`${r.over_budget.length} spending head(s) are more than 10% over budget`}>{r.over_budget.map(x => x.ledger).join(', ')}</Alert>}
      {r.rows.some(x => x.status === 'short') && <Alert tone="info" title="Income below target">{r.rows.filter(x => x.status === 'short').map(x => x.ledger).join(', ')}</Alert>}
      <Card title={`Budget vs actual — up to ${r.upto_label}`} subtitle={`${r.budget.financial_year}${r.budget.cost_centre ? ` · ${r.budget.cost_centre}` : ' · whole company'}`}
        actions={<>
          <select className="fin-input" aria-label="Up to month" style={{ width: 150 }} value={upto === '' ? r.upto_month : upto} onChange={e => setUpto(e.target.value)}>
            {r.months.map((m, i) => <option key={m} value={i}>Up to {m}</option>)}
          </select>
          <button className="fin-btn fin-btn-outline fin-btn-sm" onClick={exportIt}><Icon d={ic.download} size={13} /> Excel</button>
        </>} padded={false}>
        <div style={{ overflowX: 'auto' }}>
          <table className="fin-table">
            <thead><tr><th>Ledger</th><th style={{ textAlign: 'right' }}>Budget to date</th><th style={{ textAlign: 'right' }}>Actual</th><th style={{ width: 200 }}>Used</th><th style={{ textAlign: 'right' }}>Variance</th><th>Status</th><th style={{ textAlign: 'right' }}>Year budget</th></tr></thead>
            <tbody>
              {[['Income', inc], ['Spending', exp], ['Other', r.rows.filter(x => !['INCOME', 'EXPENSE'].includes(x.nature))]].filter(([, rows]) => rows.length).map(([title, rows]) => (
                <FragmentRows key={title} title={title} rows={rows} navigate={navigate} base={base} />
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  )
}

function FragmentRows({ title, rows, navigate, base }) {
  return (
    <>
      <tr><td colSpan={7} style={{ background: '#f8fafc', fontWeight: 700, color: PRIMARY, fontSize: 12, textTransform: 'uppercase', letterSpacing: '.05em' }}>{title}</td></tr>
      {rows.map(x => {
        const [label, color, bg] = STATUS[x.status]
        const pct = x.used_pct === null ? 0 : Math.min(x.used_pct, 150)
        const barColor = ['over', 'short'].includes(x.status) ? '#d03b3b' : ['watch', 'short_watch'].includes(x.status) ? '#fab219' : '#2a78d6'
        return (
          <tr key={x.ledger_id} className="fin-row">
            <td><button className="fin-link" onClick={() => navigate(`${base}/ledgers/${x.ledger_id}`)}>{x.ledger}</button><div style={{ fontSize: 11, color: MUTED }}>{x.group}</div></td>
            <td className="fin-num">{fmtAmt(x.budget_ytd)}</td>
            <td className="fin-num" style={{ fontWeight: 600 }}>{fmtAmt(x.actual_ytd)}</td>
            <td>
              <div style={{ height: 8, background: '#f1f5f9', borderRadius: 4, position: 'relative' }} title={x.used_pct === null ? 'No budget' : `${x.used_pct}% used`}>
                <div style={{ width: `${(pct / 150) * 100}%`, height: '100%', background: barColor, borderRadius: 4 }} />
                <div style={{ position: 'absolute', left: `${(100 / 150) * 100}%`, top: -3, bottom: -3, width: 2, background: '#52514e' }} />
              </div>
              <div style={{ fontSize: 11, color: MUTED, marginTop: 2 }}>{x.used_pct === null ? '—' : `${x.used_pct}%`}</div>
            </td>
            <td className="fin-num" style={{ color: n(x.variance_ytd) >= 0 ? '#067647' : '#a51f1f', fontWeight: 600 }}>{n(x.variance_ytd) >= 0 ? '+' : '−'}{fmtAmt(Math.abs(n(x.variance_ytd)))}</td>
            <td><span style={{ fontSize: 11, fontWeight: 700, color, background: bg, padding: '2px 8px', borderRadius: 10, whiteSpace: 'nowrap' }}>{label}</span></td>
            <td className="fin-num" style={{ color: MUTED }}>{fmtAmt(x.budget_year)}</td>
          </tr>
        )
      })}
    </>
  )
}

/* ─────────────── Editor ─────────────── */
function Editor({ budget, canEdit, toast, onSaved }) {
  const { ledgers } = useLedgers()
  const [months, setMonths] = useState([])
  const [rows, setRows] = useState(null)
  const [adding, setAdding] = useState('')
  const [uplift, setUplift] = useState('10')
  const [busy, setBusy] = useState(false)
  useEffect(() => {
    financeApi.budgetLines(budget.id).then(d => { setMonths(d.months); setRows(d.lines.map(l => ({ ...l, amounts: (l.amounts || []).map(a => String(a)) }))) })
      .catch(e => toast(apiError(e).message, 'error'))
  }, [budget.id, toast])
  const byId = useMemo(() => Object.fromEntries(ledgers.map(l => [l.id, l])), [ledgers])
  if (!rows) return <Spinner />
  const setCell = (i, m, v) => setRows(rs => rs.map((r, j) => (j === i ? { ...r, amounts: r.amounts.map((a, k) => (k === m ? v : a)) } : r)))
  const spread = i => {
    const total = window.prompt('Annual amount to spread equally over 12 months', String(rows[i].amounts.reduce((a, x) => a + n(x), 0)))
    if (total === null) return
    const each = Math.round(n(total) / 12)
    setRows(rs => rs.map((r, j) => (j === i ? { ...r, amounts: Array.from({ length: 12 }, (_, k) => String(k === 11 ? n(total) - each * 11 : each)) } : r)))
  }
  const add = id => {
    if (!id || rows.some(r => r.ledger === id)) return
    const l = byId[id]
    setRows(rs => [...rs, { ledger: id, ledger_name: l.name, group: l.group_name, nature: l.nature, amounts: Array(12).fill('') }])
    setAdding('')
  }
  const copyLastYear = async () => {
    try {
      const s = await financeApi.budgetSuggest(budget.id, uplift)
      if (!s.length) { toast('No income or expense in the previous year to copy', 'error'); return }
      setRows(s.map(x => ({ ledger: x.ledger, ledger_name: byId[x.ledger]?.name || 'Ledger', group: byId[x.ledger]?.group_name || '', nature: byId[x.ledger]?.nature, amounts: x.amounts })))
      toast(`Filled from last year's actuals + ${uplift}% — review and save`)
    } catch (e) { toast(apiError(e).message, 'error') }
  }
  const save = async () => {
    setBusy(true)
    try { await financeApi.saveBudgetLines(budget.id, rows.map(r => ({ ledger: r.ledger, amounts: r.amounts.map(a => n(a)) }))); toast('Budget saved'); onSaved() }
    catch (e) { toast(apiError(e).message, 'error') } finally { setBusy(false) }
  }
  const colTotal = m => rows.reduce((a, r) => a + (r.nature === 'INCOME' ? 0 : n(r.amounts[m])), 0)
  return (
    <Card title={`Monthly amounts — ${budget.name}`} subtitle="Type amounts in rupees. Income and expense ledgers; capital purchases can be budgeted on asset ledgers too."
      actions={canEdit && <>
        <input className="fin-input" aria-label="Increase percent" style={{ width: 70 }} value={uplift} onChange={e => setUplift(e.target.value)} />
        <button className="fin-btn fin-btn-outline fin-btn-sm" onClick={copyLastYear}>Copy last year + %</button>
        <button className="fin-btn fin-btn-primary fin-btn-sm" disabled={busy} onClick={save}><Icon d={ic.check} size={13} /> {busy ? 'Saving…' : 'Save budget'}</button>
      </>} padded={false}>
      <div style={{ overflowX: 'auto' }}>
        <table className="fin-table" style={{ minWidth: 1400 }}>
          <thead><tr><th style={{ minWidth: 200 }}>Ledger</th>{months.map(m => <th key={m} style={{ textAlign: 'right' }}>{m}</th>)}<th style={{ textAlign: 'right' }}>Year</th><th /></tr></thead>
          <tbody>
            {rows.map((r, i) => (
              <tr key={r.ledger}>
                <td><div style={{ fontWeight: 600, fontSize: 12.5 }}>{r.ledger_name}</div><div style={{ fontSize: 11, color: r.nature === 'INCOME' ? '#067647' : MUTED }}>{r.nature === 'INCOME' ? 'Income' : r.group}</div></td>
                {r.amounts.map((a, m) => (
                  <td key={m} style={{ padding: 3 }}><input className="fin-input fin-num" disabled={!canEdit} value={a} inputMode="decimal" aria-label={`${r.ledger_name} ${months[m]}`}
                    onChange={e => setCell(i, m, e.target.value.replace(/[^\d.]/g, ''))} style={{ padding: '6px 6px', fontSize: 12, textAlign: 'right', minWidth: 78 }} /></td>
                ))}
                <td className="fin-num" style={{ fontWeight: 700 }}>{short(r.amounts.reduce((x, y) => x + n(y), 0))}</td>
                <td style={{ whiteSpace: 'nowrap' }}>{canEdit && <>
                  <button className="fin-link" style={{ fontSize: 11.5 }} onClick={() => spread(i)}>Spread</button>{' '}
                  <button className="fin-btn fin-btn-ghost" onClick={() => setRows(rs => rs.filter((_, j) => j !== i))} aria-label={`Remove ${r.ledger_name}`}><Icon d={ic.trash} size={13} /></button>
                </>}</td>
              </tr>
            ))}
          </tbody>
          <tfoot><tr><td>Total spending</td>{months.map((m, k) => <td key={m} className="fin-num">{short(colTotal(k))}</td>)}<td className="fin-num">{short(months.reduce((a, _, k) => a + colTotal(k), 0))}</td><td /></tr></tfoot>
        </table>
      </div>
      {canEdit && (
        <div style={{ padding: '12px 20px', display: 'flex', gap: 10, alignItems: 'center', maxWidth: 520 }}>
          <span style={{ fontSize: 13, color: MUTED, whiteSpace: 'nowrap' }}>Add ledger:</span>
          <LedgerPicker compact ledgers={ledgers} value={adding} onChange={add} filter={l => ['INCOME', 'EXPENSE', 'ASSET'].includes(l.nature) && !['BANK', 'CASH', 'CUSTOMER'].includes(l.kind)} />
        </div>
      )}
    </Card>
  )
}
