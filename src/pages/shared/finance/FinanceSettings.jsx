// pages/shared/finance/FinanceSettings.jsx
// Setup wizard, general settings, financial years & period locks, approval rules, cost centres, audit log.
import { useCallback, useEffect, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { INDIAN_STATES } from '../../../constants/indianStates'
import { financeApi } from './financeApi'
import {
  BORDER, MUTED, PRIMARY, VOUCHER_TYPES, apiError, fmtAmt, fmtDate, fmtDateTime, financeBase, fyStartISO, ic, useAccess, useLedgers, useToast,
} from './financeCore'
import { ApprovalLevels, Backups, CompanyDetails, Currencies, ImportData, UsersRoles } from './SettingsExtra'
import { AutomationSettings } from './SettingsP2'
import { Branches, PhoneAndGroup, Tags } from './SettingsP3'
import {
  Alert, AmountInput, Card, EmptyState, Field, Grid, Icon, LedgerPicker, Page, PageBanner, Pagination, Spinner, StatusBadge,
} from './financeUI'

const TABS = [
  { key: 'general', label: 'General' },
  { key: 'company', label: 'Company details' },
  { key: 'automation', label: 'Automation & AI' },
  { key: 'branches', label: 'Branches & GSTINs' },
  { key: 'tags', label: 'Analysis tags' },
  { key: 'phone', label: 'Phone & group' },
  { key: 'years', label: 'Financial years & periods' },
  { key: 'approvals', label: 'Approval rules' },
  { key: 'users', label: 'Users & roles' },
  { key: 'currencies', label: 'Currencies' },
  { key: 'cost-centres', label: 'Cost centres' },
  { key: 'import', label: 'Import data' },
  { key: 'backups', label: 'Backups' },
  { key: 'audit', label: 'Audit log' },
]

/* ─────────────── Setup ─────────────── */
function SetupWizard({ isManager, onDone }) {
  const [form, setForm] = useState({ company_state: '', company_gstin: '', books_beginning: fyStartISO() })
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState(null)
  const run = async () => {
    setBusy(true)
    setError(null)
    try { await financeApi.runSetup(form); onDone() }
    catch (e) { setError(apiError(e).message) }
    finally { setBusy(false) }
  }
  return (
    <Card title="Set up Finance for this company" subtitle="Takes a few seconds. You can change these later.">
      <div style={{ display: 'grid', gap: 16, maxWidth: 760 }}>
        <ul style={{ margin: 0, paddingLeft: 18, fontSize: 13.5, color: '#334155', lineHeight: 1.7 }}>
          <li>Creates the standard 28 account groups (Tally structure) and tax, cash, round-off and P&amp;L ledgers</li>
          <li>Opens the financial year and its 12 monthly periods</li>
          <li>Turns on approval for journals, payments ≥ ₹50,000 and expenses ≥ ₹10,000</li>
        </ul>
        {error && <Alert>{error}</Alert>}
        {!isManager && <Alert tone="info">Only a manager can run setup.</Alert>}
        <Grid min={220}>
          <Field label="Company GST state" required hint="Decides CGST+SGST vs IGST on invoices">
            <select id="setup-state" className="fin-input" value={form.company_state} onChange={e => setForm(f => ({ ...f, company_state: e.target.value }))}>
              <option value="">Select state…</option>
              {INDIAN_STATES.map(s => <option key={s.code} value={s.name}>{s.name}</option>)}
            </select>
          </Field>
          <Field label="Company GSTIN">
            <input id="setup-gstin" className="fin-input" maxLength={15} value={form.company_gstin} onChange={e => setForm(f => ({ ...f, company_gstin: e.target.value.toUpperCase() }))} />
          </Field>
          <Field label="Books begin from" hint="Opening balances are as on this date">
            <input id="setup-books" type="date" className="fin-input" value={form.books_beginning} onChange={e => setForm(f => ({ ...f, books_beginning: e.target.value }))} />
          </Field>
        </Grid>
        <div>
          <button className="fin-btn fin-btn-primary" disabled={!isManager || busy || !form.company_state} onClick={run}>
            <Icon d={ic.check} size={15} /> {busy ? 'Setting up…' : 'Set up Finance'}
          </button>
        </div>
      </div>
    </Card>
  )
}

/* ─────────────── General ─────────────── */
const TAX_FIELDS = [
  ['input_cgst_ledger', 'Input CGST'], ['input_sgst_ledger', 'Input SGST'], ['input_igst_ledger', 'Input IGST'],
  ['output_cgst_ledger', 'Output CGST'], ['output_sgst_ledger', 'Output SGST'], ['output_igst_ledger', 'Output IGST'],
  ['tds_payable_ledger', 'TDS payable'], ['round_off_ledger', 'Round off'],
]

function General({ settings, isManager, onSaved, toast }) {
  const { ledgers } = useLedgers()
  const [form, setForm] = useState(settings)
  const [busy, setBusy] = useState(false)
  useEffect(() => setForm(settings), [settings])
  const set = (k, v) => setForm(f => ({ ...f, [k]: v }))
  const save = async () => {
    setBusy(true)
    try {
      const payload = { company_state: form.company_state, company_gstin: form.company_gstin, cash_payment_limit: form.cash_payment_limit || 0, cash_receipt_limit: form.cash_receipt_limit || 0, block_negative_cash: form.block_negative_cash }
      TAX_FIELDS.forEach(([k]) => { payload[k] = form[k] || null })
      onSaved(await financeApi.updateSettings(payload))
      toast('Settings saved')
    } catch (e) { toast(apiError(e).message, 'error') }
    finally { setBusy(false) }
  }
  return (
    <div style={{ display: 'grid', gap: 14 }}>
      <Card title="Company" subtitle={`Books begin ${fmtDate(settings.books_beginning)}`}>
        <Grid min={220}>
          <Field label="GST state">
            <select id="gen-state" className="fin-input" disabled={!isManager} value={form.company_state} onChange={e => set('company_state', e.target.value)}>
              <option value="">Select state…</option>
              {INDIAN_STATES.map(s => <option key={s.code} value={s.name}>{s.name}</option>)}
            </select>
          </Field>
          <Field label="GSTIN"><input id="gen-gstin" className="fin-input" disabled={!isManager} maxLength={15} value={form.company_gstin} onChange={e => set('company_gstin', e.target.value.toUpperCase())} /></Field>
        </Grid>
      </Card>
      <Card title="Cash controls" subtitle="Income-tax rules limit cash transactions — confirm the current limits with your CA">
        <Grid min={220}>
          <Field label="Cash paid to one party per day — maximum" hint="0 turns the check off"><AmountInput id="gen-cash-pay" disabled={!isManager} value={form.cash_payment_limit} onChange={v => set('cash_payment_limit', v)} /></Field>
          <Field label="Cash received from one party per day — must stay below" hint="0 turns the check off"><AmountInput id="gen-cash-rcv" disabled={!isManager} value={form.cash_receipt_limit} onChange={v => set('cash_receipt_limit', v)} /></Field>
        </Grid>
        <label style={{ display: 'flex', gap: 8, alignItems: 'center', fontSize: 13, marginTop: 12 }}>
          <input id="gen-neg-cash" type="checkbox" disabled={!isManager} checked={!!form.block_negative_cash} onChange={e => set('block_negative_cash', e.target.checked)} />
          Block vouchers that would make a cash balance negative
        </label>
      </Card>
      <Card title="Default ledgers" subtitle="Used automatically by Purchase, Sales, Expense and note vouchers">
        <Grid min={240}>
          {TAX_FIELDS.map(([k, label]) => (
            <Field key={k} label={label}>
              <LedgerPicker id={`gen-${k}`} disabled={!isManager} ledgers={ledgers} value={form[k]} onChange={id => set(k, id)}
                filter={k === 'round_off_ledger' ? l => ['INCOME', 'EXPENSE'].includes(l.nature) : l => l.kind === 'TAX'} />
            </Field>
          ))}
        </Grid>
      </Card>
      {isManager && <div><button className="fin-btn fin-btn-primary" disabled={busy} onClick={save}><Icon d={ic.check} size={14} /> {busy ? 'Saving…' : 'Save settings'}</button></div>}
    </div>
  )
}

/* ─────────────── Years & periods ─────────────── */
function Years({ isManager, toast }) {
  const [years, setYears] = useState(null)
  const [busy, setBusy] = useState(null)
  const load = useCallback(() => financeApi.financialYears().then(setYears).catch(e => toast(apiError(e).message, 'error')), [toast])
  useEffect(() => { load() }, [load])
  const act = async (key, fn, msg, confirmText) => {
    if (confirmText && !window.confirm(confirmText)) return
    setBusy(key)
    try { await fn(); toast(msg); await load() } catch (e) { toast(apiError(e).message, 'error') } finally { setBusy(null) }
  }
  if (!years) return <Spinner />
  const latest = years[0]
  return (
    <div style={{ display: 'grid', gap: 14 }}>
      {isManager && latest && (
        <div>
          <button className="fin-btn fin-btn-outline" disabled={busy === 'new'} onClick={() => {
            const next = new Date(`${latest.end_date}T00:00:00`); next.setDate(next.getDate() + 1)
            act('new', () => financeApi.createFinancialYear(next.toLocaleDateString('en-CA')), 'Financial year created')
          }}><Icon d={ic.plus} size={14} /> Open next financial year</button>
        </div>
      )}
      {years.map(fy => (
        <Card key={fy.id} padded={false} title={`FY ${fy.name}`}
          subtitle={`${fmtDate(fy.start_date)} – ${fmtDate(fy.end_date)} · ${fy.voucher_count} posted vouchers${fy.is_closed ? ` · closed by ${fy.closed_by_name || '—'}` : ''}`}
          actions={isManager && (fy.is_closed
            ? <button className="fin-btn fin-btn-outline fin-btn-sm" disabled={!!busy} onClick={() => act(fy.id, () => financeApi.reopenFinancialYear(fy.id), `FY ${fy.name} reopened`, `Reopen FY ${fy.name}? Periods stay closed until you reopen them.`)}><Icon d={ic.unlock} size={13} /> Reopen year</button>
            : <button className="fin-btn fin-btn-danger fin-btn-sm" disabled={!!busy} onClick={() => act(fy.id, () => financeApi.closeFinancialYear(fy.id), `FY ${fy.name} closed`, `Close FY ${fy.name}? All its months will be locked and the next year opened.`)}><Icon d={ic.lock} size={13} /> Close year</button>)}>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(150px, 1fr))', gap: 1, background: BORDER }}>
            {fy.periods.map(p => (
              <div key={p.id} style={{ background: '#fff', padding: '11px 14px', display: 'grid', gap: 6 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <strong style={{ fontSize: 13 }}>{p.name}</strong>
                  {p.status === 'CLOSED' ? <Icon d={ic.lock} size={13} color="#dc2626" /> : <Icon d={ic.unlock} size={13} color="#0a9e6e" />}
                </div>
                {isManager && !fy.is_closed ? (
                  p.status === 'OPEN'
                    ? <button className="fin-link" style={{ fontSize: 12, color: '#dc2626' }} disabled={!!busy} onClick={() => act(p.id, () => financeApi.closePeriod(p.id), `${p.name} closed`)}>Close month</button>
                    : <button className="fin-link" style={{ fontSize: 12 }} disabled={!!busy} onClick={() => act(p.id, () => financeApi.reopenPeriod(p.id), `${p.name} reopened`)}>Reopen</button>
                ) : <span style={{ fontSize: 12, color: MUTED }}>{p.status === 'CLOSED' ? 'Closed' : 'Open'}</span>}
              </div>
            ))}
          </div>
        </Card>
      ))}
    </div>
  )
}

/* ─────────────── Approval rules ─────────────── */
function Approvals({ isManager, toast }) {
  const [rules, setRules] = useState(null)
  useEffect(() => { financeApi.approvalRules().then(setRules).catch(e => toast(apiError(e).message, 'error')) }, [toast])
  const save = async (rule, patch) => {
    try {
      const updated = await financeApi.updateApprovalRule(rule.id, patch)
      setRules(rs => rs.map(r => (r.id === rule.id ? updated : r)))
      toast(`${VOUCHER_TYPES[rule.voucher_type]?.label} rule saved`)
    } catch (e) { toast(apiError(e).message, 'error') }
  }
  if (!rules) return <Spinner />
  return (
    <Card title="Who approves what" subtitle="Step 1 is any approver. Add a second or third step for big amounts — each step must be a different person, and nobody can approve their own voucher." padded={false}>
      <table className="fin-table">
        <thead><tr><th>Voucher type</th><th>Approval</th><th style={{ width: 200 }}>Step 1 from (₹)</th><th>Meaning</th><th>Further steps (second approver …)</th></tr></thead>
        <tbody>
          {rules.map(r => (
            <tr key={r.id} className="fin-row">
              <td style={{ fontWeight: 600 }}>{r.voucher_type_label}</td>
              <td>
                <label style={{ display: 'flex', gap: 8, alignItems: 'center', fontSize: 13 }}>
                  <input type="checkbox" aria-label={`Approval for ${r.voucher_type_label}`} disabled={!isManager} checked={r.is_active} onChange={e => save(r, { is_active: e.target.checked })} />
                  {r.is_active ? 'On' : 'Off'}
                </label>
              </td>
              <td><AmountInput compact aria-label={`Threshold for ${r.voucher_type_label}`} disabled={!isManager || !r.is_active} value={r.min_amount} onChange={v => v !== r.min_amount && save(r, { min_amount: v || '0' })} /></td>
              <td style={{ color: MUTED, fontSize: 12.5 }}>{!r.is_active ? 'Posts immediately' : Number(r.min_amount) === 0 ? 'Every voucher needs approval' : `Needs approval from ₹${fmtAmt(r.min_amount)}`}</td>
              <td>{r.is_active ? <ApprovalLevels rule={r} canEdit={isManager} toast={toast} /> : <span style={{ color: MUTED, fontSize: 12 }}>—</span>}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </Card>
  )
}

/* ─────────────── Cost centres ─────────────── */
function CostCentres({ toast }) {
  const [list, setList] = useState(null)
  const [name, setName] = useState('')
  const load = useCallback(() => financeApi.costCentres().then(setList).catch(e => toast(apiError(e).message, 'error')), [toast])
  useEffect(() => { load() }, [load])
  const add = async () => {
    if (!name.trim()) return
    try { await financeApi.createCostCentre({ name: name.trim() }); setName(''); toast('Cost centre added'); load() }
    catch (e) { toast(apiError(e).message, 'error') }
  }
  if (!list) return <Spinner />
  return (
    <Card title="Cost centres" subtitle="Departments, plants or divisions to split expenses by. The column appears on vouchers once you add one." padded={false}>
      <div style={{ display: 'flex', gap: 10, padding: '14px 20px', borderBottom: `1px solid ${BORDER}` }}>
        <input id="cc-name" className="fin-input" style={{ maxWidth: 320 }} placeholder="e.g. Plant 2, Sales, Admin" value={name} onChange={e => setName(e.target.value)} onKeyDown={e => { if (e.key === 'Enter') add() }} />
        <button className="fin-btn fin-btn-primary" onClick={add} disabled={!name.trim()}><Icon d={ic.plus} size={14} /> Add</button>
      </div>
      {list.length === 0 ? <EmptyState title="No cost centres yet" /> : (
        <table className="fin-table">
          <thead><tr><th>Code</th><th>Name</th><th>Status</th><th /></tr></thead>
          <tbody>{list.map(c => (
            <tr key={c.id} className="fin-row">
              <td style={{ color: MUTED }}>{c.code}</td><td style={{ fontWeight: 600 }}>{c.name}</td>
              <td>{c.is_active ? 'Active' : 'Inactive'}</td>
              <td style={{ textAlign: 'right' }}>
                <button className="fin-link" style={{ fontSize: 12.5 }} onClick={() => financeApi.updateCostCentre(c.id, { is_active: !c.is_active }).then(load).catch(e => toast(apiError(e).message, 'error'))}>
                  {c.is_active ? 'Deactivate' : 'Activate'}
                </button>
              </td>
            </tr>
          ))}</tbody>
        </table>
      )}
    </Card>
  )
}

/* ─────────────── Audit log ─────────────── */
function AuditLog({ toast, base }) {
  const navigate = useNavigate()
  const [page, setPage] = useState(1)
  const [data, setData] = useState(null)
  useEffect(() => { financeApi.auditLog({ page }).then(setData).catch(e => toast(apiError(e).message, 'error')) }, [page, toast])
  if (!data) return <Spinner />
  return (
    <Card title="Audit log" subtitle="Every finance action is recorded permanently and cannot be edited or deleted" padded={false}>
      <div style={{ overflowX: 'auto' }}>
        <table className="fin-table">
          <thead><tr><th>When</th><th>User</th><th>Action</th><th>Record</th><th>Details</th></tr></thead>
          <tbody>{(data.results || []).map(a => (
            <tr key={a.id} className={`fin-row ${a.entity_type === 'Voucher' ? 'fin-row-click' : ''}`} onClick={() => a.entity_type === 'Voucher' && a.action !== 'DELETE' && navigate(`${base}/vouchers/${a.entity_id}`)}>
              <td style={{ whiteSpace: 'nowrap' }}>{fmtDateTime(a.created_at)}</td>
              <td>{a.user_name || 'System'}</td>
              <td><StatusBadge status={{ POST: 'POSTED', APPROVE: 'POSTED', REJECT: 'REJECTED', CANCEL: 'CANCELLED', SUBMIT: 'PENDING_APPROVAL' }[a.action] || 'DRAFT'} label={a.action.charAt(0) + a.action.slice(1).toLowerCase()} /></td>
              <td><span style={{ color: MUTED, fontSize: 12 }}>{a.entity_type}</span><div style={{ fontWeight: 600 }}>{a.entity_label}</div></td>
              <td style={{ color: MUTED, fontSize: 12.5, maxWidth: 320 }}>{[a.details?.amount && `₹${fmtAmt(a.details.amount)}`, a.details?.reason && `“${a.details.reason}”`, a.details?.reversal && `reversal ${a.details.reversal}`].filter(Boolean).join(' · ') || '—'}</td>
            </tr>
          ))}</tbody>
        </table>
      </div>
      <Pagination page={page} count={data.count} onPage={setPage} />
    </Card>
  )
}

/* ─────────────── Page ─────────────── */
export default function FinanceSettings({ role = 'employee' }) {
  const base = financeBase(role)
  const { can } = useAccess()
  const isManager = can('settings.manage')
  const [params, setParams] = useSearchParams()
  const tab = params.get('tab') || 'general'
  const [settings, setSettings] = useState(null)
  const [error, setError] = useState(null)
  const [toastNode, toast] = useToast()

  const load = useCallback(() => financeApi.getSettings().then(setSettings).catch(e => setError(apiError(e).message)), [])
  useEffect(() => { load() }, [load])

  if (error) return <Page><Alert>{error}</Alert></Page>
  if (!settings) return <Page><Spinner /></Page>

  return (
    <Page>
      {toastNode}
      <PageBanner title="Finance Settings" subtitle="Company tax details, year-end locks, approvals and controls" compact />
      {!settings.is_initialized ? <SetupWizard isManager={isManager} onDone={() => { toast('Finance is set up'); load() }} /> : (
        <>
          <div role="tablist" style={{ display: 'flex', gap: 2, borderBottom: `1px solid ${BORDER}`, marginBottom: 16, overflowX: 'auto', background: '#fff', borderRadius: '10px 10px 0 0', padding: '0 8px' }}>
            {TABS.map(t => (
              <button key={t.key} role="tab" aria-selected={tab === t.key} className={`fin-tab ${tab === t.key ? 'fin-tab-active' : ''}`} onClick={() => setParams({ tab: t.key })}>{t.label}</button>
            ))}
          </div>
          {!isManager && <div style={{ marginBottom: 14 }}><Alert tone="info">You can view settings. Your role cannot change them.</Alert></div>}
          {tab === 'general' && <General settings={settings} isManager={isManager} onSaved={setSettings} toast={toast} />}
          {tab === 'company' && <CompanyDetails settings={settings} canEdit={isManager} onSaved={setSettings} toast={toast} />}
          {tab === 'automation' && <AutomationSettings settings={settings} canEdit={can('settings.manage')} onSaved={setSettings} toast={toast} />}
          {tab === 'branches' && <Branches canEdit={isManager} toast={toast} />}
          {tab === 'tags' && <Tags canEdit={can('masters.manage')} toast={toast} />}
          {tab === 'phone' && <PhoneAndGroup canEdit={isManager} toast={toast} />}
          {tab === 'users' && <UsersRoles canManage={can('users.manage')} toast={toast} />}
          {tab === 'currencies' && <Currencies canEdit={can('masters.manage')} canRevalue={can('voucher.approve')} toast={toast} />}
          {tab === 'import' && <ImportData canImport={can('data.import')} toast={toast} />}
          {tab === 'backups' && <Backups canBackup={can('data.backup')} toast={toast} />}
          {tab === 'years' && <Years isManager={can('periods.close')} toast={toast} />}
          {tab === 'approvals' && <Approvals isManager={isManager} toast={toast} />}
          {tab === 'cost-centres' && <CostCentres toast={toast} />}
          {tab === 'audit' && <AuditLog toast={toast} base={base} />}
        </>
      )}
      <p style={{ marginTop: 18, fontSize: 12, color: MUTED }}>Current financial year: <strong style={{ color: PRIMARY }}>{settings.current_financial_year?.name || 'none — open one under Financial years'}</strong></p>
    </Page>
  )
}
