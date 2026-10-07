// pages/shared/finance/SettingsExtra.jsx
// Phase 1 settings screens, used as tabs by FinanceSettings.jsx:
// company details · users & roles · approval levels · currencies & revaluation · import · backups.
import { useCallback, useEffect, useRef, useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { financeApi, saveBlob } from './financeApi'
import { BORDER, MUTED, PRIMARY, VOUCHER_TYPES, apiError, fmtAmt, fmtDate, fmtDateTime, ic, refreshAccess, todayISO, useLedgers } from './financeCore'
import { Alert, AmountInput, Card, EmptyState, Field, Grid, Icon, LedgerPicker, Modal, Spinner } from './financeUI'

/* ─────────────── Company details (e-invoice, e-way bill, returns) ─────────────── */
export function CompanyDetails({ settings, canEdit, onSaved, toast }) {
  const { ledgers } = useLedgers()
  const [f, setF] = useState(settings)
  useEffect(() => setF(settings), [settings])
  const set = (k, v) => setF(x => ({ ...x, [k]: v }))
  const save = () => financeApi.updateSettings({
    legal_name: f.legal_name, address_line1: f.address_line1, address_line2: f.address_line2, city: f.city, pincode: f.pincode,
    phone: f.phone, email: f.email, pan: (f.pan || '').toUpperCase(), tan: (f.tan || '').toUpperCase(),
    tcs_payable_ledger: f.tcs_payable_ledger || null, forex_gain_loss_ledger: f.forex_gain_loss_ledger || null,
  }).then(s => { onSaved(s); toast('Company details saved') }).catch(e => toast(apiError(e).message, 'error'))
  const input = (k, label, extra = {}) => <Field label={label} hint={extra.hint}><input className="fin-input" disabled={!canEdit} value={f[k] || ''} maxLength={extra.max} onChange={e => set(k, e.target.value)} /></Field>
  return (
    <div style={{ display: 'grid', gap: 14, gridTemplateColumns: 'minmax(0, 1fr)' }}>
      <Card title="Company details" subtitle="Printed on e-invoices and e-way bills, and used in GST and TDS returns">
        <Grid min={220}>
          {input('legal_name', 'Legal name (as on GST certificate)')}
          {input('address_line1', 'Address line 1')}
          {input('address_line2', 'Address line 2')}
          {input('city', 'City')}
          {input('pincode', 'PIN code', { max: 6 })}
          {input('phone', 'Phone')}
          {input('email', 'Email')}
          {input('pan', 'PAN', { max: 10 })}
          {input('tan', 'TAN', { max: 10, hint: 'Needed for TDS returns' })}
        </Grid>
      </Card>
      <Card title="More default ledgers">
        <Grid min={240}>
          <Field label="TCS payable"><LedgerPicker disabled={!canEdit} ledgers={ledgers} value={f.tcs_payable_ledger} onChange={id => set('tcs_payable_ledger', id)} filter={l => l.kind === 'TAX'} /></Field>
          <Field label="Foreign exchange gain / loss"><LedgerPicker disabled={!canEdit} ledgers={ledgers} value={f.forex_gain_loss_ledger} onChange={id => set('forex_gain_loss_ledger', id)} filter={l => ['INCOME', 'EXPENSE'].includes(l.nature)} /></Field>
        </Grid>
      </Card>
      {canEdit && <div><button className="fin-btn fin-btn-primary" onClick={save}><Icon d={ic.check} size={14} /> Save company details</button></div>}
    </div>
  )
}

/* ─────────────── Users & roles ─────────────── */
export function UsersRoles({ canManage, toast }) {
  const [members, setMembers] = useState(null)
  const [roles, setRoles] = useState([])
  const [caps, setCaps] = useState({})
  const [sod, setSod] = useState(null)
  const [adding, setAdding] = useState(false)
  const [roleEdit, setRoleEdit] = useState(null)
  const [limits, setLimits] = useState(null)
  const load = useCallback(() => Promise.all([financeApi.members(), financeApi.roles(), financeApi.myAccess(), financeApi.sod().catch(() => null)])
    .then(([m, r, me, s]) => { setMembers(m); setRoles(r); setCaps(me.all_capabilities || {}); setSod(s) })
    .catch(e => toast(apiError(e).message, 'error')), [toast])
  useEffect(() => { load() }, [load])
  const update = (m, patch, msg) => financeApi.updateMember(m.user_id, patch).then(() => { toast(msg || 'Saved'); refreshAccess(); load() }).catch(e => toast(apiError(e).message, 'error'))
  if (!members) return <Spinner />
  return (
    <div style={{ display: 'grid', gap: 14, gridTemplateColumns: 'minmax(0, 1fr)' }}>
      <Card title="People" subtitle="Each person has one role. Limits stop someone posting or approving above an amount." padded={false}
        actions={canManage && <button className="fin-btn fin-btn-primary fin-btn-sm" onClick={() => setAdding(true)}><Icon d={ic.plus} size={13} /> Add person</button>}>
        <div style={{ overflowX: 'auto' }}><table className="fin-table" style={{ minWidth: 820 }}>
          <thead><tr><th>Person</th><th>Role</th><th>Can post up to</th><th>Can approve up to</th><th>Last login</th><th>Access until</th><th>Login</th><th /></tr></thead>
          <tbody>{members.map(m => {
            const conflicts = sod?.people.find(p => p.user_id === m.user_id)?.conflicts || []
            return (
              <tr key={m.user_id} className="fin-row" style={{ opacity: m.is_active ? 1 : 0.5 }}>
                <td><div style={{ fontWeight: 600 }}>{m.name}</div><div style={{ fontSize: 11.5, color: MUTED }}>{m.username}{conflicts.length ? ` · ${conflicts.length} duty conflict${conflicts.length > 1 ? 's' : ''}` : ''}</div></td>
                <td><select className="fin-input" disabled={!canManage} value={m.role_id} onChange={e => update(m, { role: e.target.value }, 'Role changed')} style={{ padding: '6px 8px', minWidth: 160 }}>
                  {roles.map(r => <option key={r.id} value={r.id}>{r.name}</option>)}</select></td>
                <td>{m.max_voucher_amount ? `₹${fmtAmt(m.max_voucher_amount)}` : 'No limit'}</td>
                <td>{m.max_approval_amount ? `₹${fmtAmt(m.max_approval_amount)}` : 'No limit'}</td>
                <td style={{ fontSize: 12.5 }}>{m.last_login ? fmtDateTime(m.last_login) : 'Never'}</td>
                <td style={{ fontSize: 12.5, color: m.access_expired ? '#a51f1f' : undefined }}>{m.access_until ? `${m.access_expired ? 'Ended ' : ''}${fmtDate(m.access_until)}` : 'No end'}</td>
                <td>{canManage ? <label style={{ fontSize: 12.5, display: 'flex', gap: 6 }}><input type="checkbox" checked={m.is_active} onChange={e => update(m, { is_active: e.target.checked })} /> {m.is_active ? 'On' : 'Off'}</label> : (m.is_active ? 'On' : 'Off')}</td>
                <td>{canManage && <button className="fin-link" style={{ fontSize: 12.5 }} onClick={() => setLimits(m)}>Limits</button>}</td>
              </tr>
            )
          })}</tbody>
        </table></div>
      </Card>

      <Card title="Roles" subtitle="What each role may do. The six built-in roles cover most companies; make your own for anything special." padded={false}
        actions={canManage && <button className="fin-btn fin-btn-outline fin-btn-sm" onClick={() => setRoleEdit({ name: '', description: '', capabilities: ['voucher.create', 'reports.view'] })}><Icon d={ic.plus} size={13} /> New role</button>}>
        <div style={{ overflowX: 'auto' }}>
          <table className="fin-table" style={{ minWidth: 900 }}>
            <thead><tr><th>Role</th>{Object.keys(caps).map(c => <th key={c} style={{ fontSize: 9.5, whiteSpace: 'normal', minWidth: 60 }} title={caps[c]}>{c.replace('.', ' ')}</th>)}<th /></tr></thead>
            <tbody>{roles.map(r => (
              <tr key={r.id} className="fin-row">
                <td><div style={{ fontWeight: 600 }}>{r.name}</div><div style={{ fontSize: 11, color: MUTED }}>{r.member_count} people</div></td>
                {Object.keys(caps).map(c => <td key={c} style={{ textAlign: 'center', color: r.capabilities.includes(c) ? '#067647' : '#cbd5e1', fontWeight: 800 }}>{r.capabilities.includes(c) ? '✓' : '·'}</td>)}
                <td>{canManage && <button className="fin-btn fin-btn-ghost fin-btn-sm" onClick={() => setRoleEdit(r)}><Icon d={ic.edit} size={13} /></button>}</td>
              </tr>
            ))}</tbody>
          </table>
        </div>
      </Card>

      {sod && (
        <Card title="Segregation of duties" subtitle="No single person should be able to both do something and approve or hide it">
          {sod.people.every(p => !p.conflicts.length) && !sod.events.length ? <Alert tone="success">No conflicts found.</Alert> : (
            <div style={{ display: 'grid', gap: 10 }}>
              {sod.people.filter(p => p.conflicts.length).map(p => (
                <div key={p.user_id} style={{ fontSize: 13 }}><strong>{p.name}</strong> ({p.role}): <span style={{ color: '#8a5a00' }}>{p.conflicts.join('; ')}</span></div>
              ))}
              {sod.events.length > 0 && <Alert tone="warn" title="It actually happened"><ul style={{ margin: 0, paddingLeft: 18 }}>{sod.events.slice(0, 10).map((e, i) => <li key={i}>{e.text}</li>)}</ul></Alert>}
              <p style={{ margin: 0, fontSize: 12, color: MUTED }}>In a small team some overlap is normal — then make sure a second person reviews the Guardian findings and the audit log every month.</p>
            </div>
          )}
        </Card>
      )}

      <AddPerson open={adding} roles={roles} onClose={() => setAdding(false)} onDone={() => { setAdding(false); toast('Person added'); load() }} />
      <RoleEditor value={roleEdit} caps={caps} onClose={() => setRoleEdit(null)} onDone={() => { setRoleEdit(null); toast('Role saved'); refreshAccess(); load() }} />
      <LimitsModal member={limits} onClose={() => setLimits(null)} onSave={patch => { update(limits, patch, 'Limits saved'); setLimits(null) }} />
    </div>
  )
}

function AddPerson({ open, roles, onClose, onDone }) {
  const [f, setF] = useState({ username: '', full_name: '', email: '', password: '', role: '' })
  const [err, setErr] = useState(null)
  useEffect(() => { if (open) { setErr(null); setF({ username: '', full_name: '', email: '', password: '', role: roles.find(r => r.name === 'Accountant')?.id || '' }) } }, [open, roles])
  return (
    <Modal open={open} title="Add a person" subtitle="They log in with your company code, this username and password" onClose={onClose}
      footer={<><button className="fin-btn fin-btn-outline" onClick={onClose}>Cancel</button><button className="fin-btn fin-btn-primary" disabled={!f.username || f.password.length < 8 || !f.role} onClick={() => financeApi.addMember(f).then(onDone).catch(e => setErr(apiError(e).message))}>Add</button></>}>
      <div style={{ display: 'grid', gap: 12 }}>
        {err && <Alert>{err}</Alert>}
        <Grid min={200}>
          <Field label="Full name"><input className="fin-input" value={f.full_name} onChange={e => setF({ ...f, full_name: e.target.value })} /></Field>
          <Field label="Username" required><input className="fin-input" value={f.username} onChange={e => setF({ ...f, username: e.target.value.trim() })} autoComplete="off" /></Field>
          <Field label="Email"><input className="fin-input" value={f.email} onChange={e => setF({ ...f, email: e.target.value })} /></Field>
          <Field label="First password" required hint="At least 8 characters — ask them to change it"><input type="password" className="fin-input" value={f.password} onChange={e => setF({ ...f, password: e.target.value })} autoComplete="new-password" /></Field>
          <Field label="Role" required><select className="fin-input" value={f.role} onChange={e => setF({ ...f, role: e.target.value })}>{roles.map(r => <option key={r.id} value={r.id}>{r.name}</option>)}</select></Field>
        </Grid>
      </div>
    </Modal>
  )
}

function RoleEditor({ value, caps, onClose, onDone }) {
  const [f, setF] = useState(value)
  const [err, setErr] = useState(null)
  useEffect(() => { setF(value); setErr(null) }, [value])
  if (!f) return null
  const toggle = c => setF(x => ({ ...x, capabilities: x.capabilities.includes(c) ? x.capabilities.filter(y => y !== c) : [...x.capabilities, c] }))
  const save = () => (f.id ? financeApi.updateRole(f.id, { name: f.name, description: f.description, capabilities: f.capabilities }) : financeApi.createRole(f)).then(onDone).catch(e => setErr(apiError(e).message))
  return (
    <Modal open title={f.id ? `Role: ${f.name}` : 'New role'} width={620} onClose={onClose}
      footer={<>
        {f.id && !f.is_system && <button className="fin-btn fin-btn-danger" style={{ marginRight: 'auto' }} onClick={() => financeApi.deleteRole(f.id).then(onDone).catch(e => setErr(apiError(e).message))}>Delete role</button>}
        <button className="fin-btn fin-btn-outline" onClick={onClose}>Cancel</button><button className="fin-btn fin-btn-primary" disabled={!f.name} onClick={save}>Save</button>
      </>}>
      <div style={{ display: 'grid', gap: 12 }}>
        {err && <Alert>{err}</Alert>}
        {f.is_system && <Alert tone="info">Built-in role — you can change what it may do, but not delete it.</Alert>}
        <Grid min={220}>
          <Field label="Name" required><input className="fin-input" value={f.name} disabled={f.is_system} onChange={e => setF({ ...f, name: e.target.value })} /></Field>
          <Field label="Description"><input className="fin-input" value={f.description} onChange={e => setF({ ...f, description: e.target.value })} /></Field>
        </Grid>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))', gap: 6 }}>
          {Object.entries(caps).map(([c, label]) => (
            <label key={c} style={{ display: 'flex', gap: 8, fontSize: 13, padding: '6px 8px', border: `1px solid ${BORDER}`, borderRadius: 8, background: f.capabilities.includes(c) ? '#f1f5fb' : '#fff' }}>
              <input type="checkbox" checked={f.capabilities.includes(c)} onChange={() => toggle(c)} /> {label}
            </label>
          ))}
        </div>
      </div>
    </Modal>
  )
}

function LimitsModal({ member, onClose, onSave }) {
  const [f, setF] = useState({})
  useEffect(() => { if (member) setF({ max_voucher_amount: member.max_voucher_amount || '', max_approval_amount: member.max_approval_amount || '', allowed_voucher_types: member.allowed_voucher_types || [], access_until: member.access_until || '' }) }, [member])
  if (!member) return null
  const types = f.allowed_voucher_types || []
  return (
    <Modal open title={`Limits for ${member.name}`} onClose={onClose}
      footer={<><button className="fin-btn fin-btn-outline" onClick={onClose}>Cancel</button><button className="fin-btn fin-btn-primary" onClick={() => onSave({ max_voucher_amount: f.max_voucher_amount || null, max_approval_amount: f.max_approval_amount || null, allowed_voucher_types: types, access_until: f.access_until || null })}>Save</button></>}>
      <div style={{ display: 'grid', gap: 12 }}>
        <Grid min={200}>
          <Field label="Can post vouchers up to (₹)" hint="Blank = no limit"><AmountInput value={f.max_voucher_amount} onChange={v => setF({ ...f, max_voucher_amount: v })} /></Field>
          <Field label="Can approve up to (₹)" hint="Blank = no limit"><AmountInput value={f.max_approval_amount} onChange={v => setF({ ...f, max_approval_amount: v })} /></Field>
          <Field label="Access until" hint="For auditors, consultants and temporary staff — blank = no end date"><input type="date" className="fin-input" value={f.access_until} onChange={e => setF({ ...f, access_until: e.target.value })} /></Field>
        </Grid>
        <Field label="Voucher types allowed" hint="None ticked = all types">
          <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>{Object.entries(VOUCHER_TYPES).map(([k, v]) => (
            <button key={k} type="button" className={`fin-chip ${types.includes(k) ? 'fin-chip-on' : ''}`} onClick={() => setF({ ...f, allowed_voucher_types: types.includes(k) ? types.filter(x => x !== k) : [...types, k] })}>{v.label}</button>))}</div>
        </Field>
      </div>
    </Modal>
  )
}

/* ─────────────── Approval levels (second / third approver) ─────────────── */
export function ApprovalLevels({ rule, canEdit, toast }) {
  const [levels, setLevels] = useState(null)
  const [roles, setRoles] = useState([])
  const [members, setMembers] = useState([])
  useEffect(() => {
    Promise.all([financeApi.approvalLevels(rule.id), financeApi.roles(), financeApi.members()])
      .then(([l, r, m]) => { setLevels(l.map(x => ({ min_amount: x.min_amount, approver_role: x.approver_role || '', approver_user: x.approver_user || '' }))); setRoles(r); setMembers(m) })
      .catch(e => toast(apiError(e).message, 'error'))
  }, [rule.id, toast])
  if (!levels) return <Spinner size={16} />
  const save = next => financeApi.saveApprovalLevels(rule.id, next.map(l => ({ ...l, approver_role: l.approver_role || null, approver_user: l.approver_user || null })))
    .then(() => { setLevels(next); toast('Approval steps saved') }).catch(e => toast(apiError(e).message, 'error'))
  return (
    <div style={{ display: 'grid', gap: 6 }}>
      {levels.map((l, i) => (
        <div key={i} style={{ display: 'flex', gap: 6, alignItems: 'center', flexWrap: 'wrap', fontSize: 12.5 }}>
          <span style={{ fontWeight: 700, color: PRIMARY }}>Step {i + 2}</span> from ₹
          <input className="fin-input fin-num" disabled={!canEdit} style={{ width: 110, padding: '5px 7px' }} value={l.min_amount} onChange={e => setLevels(ls => ls.map((x, j) => (j === i ? { ...x, min_amount: e.target.value } : x)))} onBlur={() => save(levels)} aria-label={`Step ${i + 2} from amount`} />
          by
          <select className="fin-input" disabled={!canEdit} style={{ width: 150, padding: '5px 7px' }} value={l.approver_role} onChange={e => save(levels.map((x, j) => (j === i ? { ...x, approver_role: e.target.value } : x)))} aria-label="Approver role">
            <option value="">any approver</option>{roles.map(r => <option key={r.id} value={r.id}>{r.name}</option>)}</select>
          <select className="fin-input" disabled={!canEdit} style={{ width: 150, padding: '5px 7px' }} value={l.approver_user} onChange={e => save(levels.map((x, j) => (j === i ? { ...x, approver_user: e.target.value } : x)))} aria-label="Approver person">
            <option value="">or anyone in role</option>{members.map(m => <option key={m.user_id} value={m.user_id}>{m.name}</option>)}</select>
          {canEdit && <button className="fin-btn fin-btn-ghost" onClick={() => save(levels.filter((_, j) => j !== i))} aria-label="Remove step"><Icon d={ic.trash} size={13} /></button>}
        </div>
      ))}
      {canEdit && rule.is_active && <button className="fin-link" style={{ fontSize: 12.5, justifySelf: 'start' }} onClick={() => save([...levels, { min_amount: String(Math.max(Number(rule.min_amount) * 5, 100000)), approver_role: '', approver_user: '' }])}>+ Add another approval step</button>}
    </div>
  )
}

/* ─────────────── Currencies & revaluation ─────────────── */
export function Currencies({ canEdit, canRevalue, toast }) {
  const navigate = useNavigate()
  const base = useLocation().pathname.split('/finance/')[0] + '/finance'
  const [list, setList] = useState(null)
  const [rate, setRate] = useState({})
  const [asOf, setAsOf] = useState(todayISO())
  const [pv, setPv] = useState(null)
  const load = useCallback(() => financeApi.currencies().then(setList).catch(e => toast(apiError(e).message, 'error')), [toast])
  useEffect(() => { load() }, [load])
  useEffect(() => { financeApi.forex('revaluation', { as_of: asOf }).then(setPv).catch(() => setPv(null)) }, [asOf, list])
  const addRate = c => financeApi.addCurrencyRate(c.id, { rate_date: asOf, rate: rate[c.id] }).then(() => { toast(`${c.code} rate saved`); setRate(r => ({ ...r, [c.id]: '' })); load() }).catch(e => toast(apiError(e).message, 'error'))
  const revalue = () => financeApi.revalue({ as_of: asOf }).then(r => { toast(`Posted ${r.voucher_number} — reverses tomorrow`); load() }).catch(e => toast(apiError(e).message, 'error'))
  if (!list) return <Spinner />
  return (
    <div style={{ display: 'grid', gap: 14, gridTemplateColumns: 'minmax(0, 1fr)' }}>
      <Card title="Currencies & exchange rates" subtitle="Rupees per 1 unit. Set a customer, supplier or bank ledger's currency to keep its foreign balance." padded={false}
        actions={<input type="date" className="fin-input" aria-label="Rate date" value={asOf} onChange={e => setAsOf(e.target.value)} style={{ width: 160 }} />}>
        <table className="fin-table">
          <thead><tr><th>Currency</th><th>Latest rate</th><th>Set rate for {fmtDate(asOf)}</th><th>Active</th></tr></thead>
          <tbody>{list.map(c => (
            <tr key={c.id} className="fin-row">
              <td><strong>{c.code}</strong> <span style={{ color: MUTED }}>{c.name}</span>{c.is_base && <span className="fin-kbd" style={{ marginLeft: 6 }}>base</span>}</td>
              <td>{c.is_base ? '—' : c.latest_rate ? `₹${Number(c.latest_rate.rate)} on ${fmtDate(c.latest_rate.date)}` : <span style={{ color: '#b45309' }}>No rate yet</span>}</td>
              <td>{!c.is_base && canEdit && <span style={{ display: 'flex', gap: 6 }}>
                <input className="fin-input fin-num" style={{ width: 110, padding: '5px 7px' }} value={rate[c.id] || ''} placeholder="e.g. 83.25" onChange={e => setRate(r => ({ ...r, [c.id]: e.target.value }))} aria-label={`${c.code} rate`} />
                <button className="fin-btn fin-btn-outline fin-btn-sm" disabled={!Number(rate[c.id])} onClick={() => addRate(c)}>Save</button></span>}</td>
              <td>{!c.is_base && <input type="checkbox" disabled={!canEdit} checked={c.is_active} onChange={e => financeApi.saveCurrency(c.id, { is_active: e.target.checked }).then(load)} aria-label={`${c.code} active`} />}</td>
            </tr>
          ))}</tbody>
        </table>
      </Card>
      <Card title={`Month-end revaluation as on ${fmtDate(asOf)}`} subtitle="Restates foreign-currency balances at the closing rate. The journal reverses itself the next day."
        actions={canRevalue && <button className="fin-btn fin-btn-primary fin-btn-sm" disabled={!pv || !pv.rows.some(r => Number(r.difference))} onClick={revalue}>Post revaluation</button>} padded={false}>
        {!pv ? <Spinner /> : pv.rows.length === 0 ? <EmptyState title="No ledgers are kept in a foreign currency" message="Open a customer, supplier or bank ledger and choose its currency." /> : (
          <table className="fin-table">
            <thead><tr><th>Ledger</th><th>Currency</th><th style={{ textAlign: 'right' }}>Foreign balance</th><th style={{ textAlign: 'right' }}>In books (₹)</th><th>Closing rate</th><th style={{ textAlign: 'right' }}>Revalued (₹)</th><th style={{ textAlign: 'right' }}>Gain / (loss)</th></tr></thead>
            <tbody>{pv.rows.map(r => (
              <tr key={r.ledger_id} className="fin-row fin-row-click" onClick={() => navigate(`${base}/ledgers/${r.ledger_id}`)}>
                <td style={{ fontWeight: 600 }}>{r.ledger}</td><td>{r.currency}</td><td className="fin-num">{fmtAmt(r.fc_balance)}</td><td className="fin-num">{fmtAmt(r.inr_balance)}</td>
                <td>{r.rate ? Number(r.rate) : <span style={{ color: '#b45309' }}>{r.note}</span>}</td><td className="fin-num">{r.revalued !== null ? fmtAmt(r.revalued) : '—'}</td>
                <td className="fin-num" style={{ fontWeight: 700, color: Number(r.difference) >= 0 ? '#067647' : '#a51f1f' }}>{Number(r.difference) ? fmtAmt(r.difference) : '—'}</td>
              </tr>
            ))}</tbody>
            <tfoot><tr><td colSpan={6}>Net unrealised gain / (loss)</td><td className="fin-num">{fmtAmt(pv.net_gain)}</td></tr></tfoot>
          </table>
        )}
      </Card>
    </div>
  )
}

/* ─────────────── Import ─────────────── */
export function ImportData({ canImport, toast }) {
  const [jobs, setJobs] = useState(null)
  const [source, setSource] = useState('TALLY_XML')
  const [busy, setBusy] = useState(false)
  const fileRef = useRef(null)
  const load = useCallback(() => financeApi.imports().then(setJobs).catch(e => toast(apiError(e).message, 'error')), [toast])
  useEffect(() => { load() }, [load])
  const upload = async f => {
    if (!f) return
    setBusy(true)
    try { await financeApi.startImport(source, f); toast('File read — check the preview, then import'); load() } catch (e) { toast(apiError(e).message, 'error') } finally { setBusy(false) }
  }
  const commit = async j => {
    if (!window.confirm('Import now? Ledgers are created and vouchers are posted.')) return
    setBusy(true)
    try { const r = await financeApi.commitImport(j.id); toast(`Imported: ${Object.entries(r.summary.created || {}).map(([k, v]) => `${v} ${k}`).join(', ') || 'nothing new'}`); load() }
    catch (e) { toast(apiError(e).message, 'error') } finally { setBusy(false) }
  }
  if (!jobs) return <Spinner />
  return (
    <div style={{ display: 'grid', gap: 14, gridTemplateColumns: 'minmax(0, 1fr)' }}>
      <Card title="Import from Tally or Excel" subtitle="Nothing is saved until you check the preview and press Import">
        <div style={{ display: 'grid', gap: 12 }}>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            {[['TALLY_XML', 'Tally XML (masters + day book)'], ['EXCEL_LEDGERS', 'Excel — ledgers'], ['EXCEL_VOUCHERS', 'Excel — vouchers']].map(([k, l]) => (
              <button key={k} className={`fin-chip ${source === k ? 'fin-chip-on' : ''}`} onClick={() => setSource(k)}>{l}</button>))}
          </div>
          {source === 'TALLY_XML' ? (
            <ol style={{ margin: 0, paddingLeft: 18, fontSize: 13, color: '#334155', lineHeight: 1.7 }}>
              <li>In Tally Prime: <strong>Alt+E (Export)</strong> → <strong>Masters</strong> → format <strong>XML (Data Interchange)</strong> → Export.</li>
              <li>Then <strong>Alt+E</strong> → <strong>Transactions</strong> → <strong>Day Book</strong> for the period → XML → Export.</li>
              <li>Upload the masters file first, import it, then upload the day-book file.</li>
            </ol>
          ) : (
            <p style={{ margin: 0, fontSize: 13 }}>Download the template, fill it, and upload it. <button className="fin-link" onClick={() => financeApi.importTemplate(source === 'EXCEL_LEDGERS' ? 'ledgers' : 'vouchers').then(r => saveBlob(r, 'template.xlsx'))}>Download the {source === 'EXCEL_LEDGERS' ? 'ledgers' : 'vouchers'} template</button></p>
          )}
          <input ref={fileRef} type="file" accept={source === 'TALLY_XML' ? '.xml' : '.xlsx'} hidden onChange={e => { upload(e.target.files?.[0]); e.target.value = '' }} />
          <div><button className="fin-btn fin-btn-primary" disabled={!canImport || busy} onClick={() => fileRef.current?.click()}><Icon d={ic.download} size={14} /> {busy ? 'Working…' : 'Choose file'}</button></div>
        </div>
      </Card>
      {jobs.map(j => (
        <Card key={j.id} title={`${j.source_label} · ${j.file_name}`} subtitle={`${fmtDateTime(j.created_at)} · ${j.status === 'PREVIEW' ? 'Preview — not imported yet' : j.status === 'COMPLETED' ? 'Imported' : 'Could not read'}`}
          actions={j.status === 'PREVIEW' && canImport && <button className="fin-btn fin-btn-success fin-btn-sm" disabled={busy} onClick={() => commit(j)}><Icon d={ic.check} size={13} /> Import now</button>}>
          {j.status === 'COMPLETED' && j.summary.created && <Alert tone="success">Created {Object.entries(j.summary.created).map(([k, v]) => `${v} ${k}`).join(', ') || 'nothing new'}{j.summary.failed ? ` · ${j.summary.failed} failed (listed below)` : ''}.</Alert>}
          {j.status === 'PREVIEW' && (
            <Grid min={150}>
              {[['New groups', j.summary.groups_new], ['New ledgers', j.summary.ledgers_new], ['Existing ledgers (kept)', j.summary.ledgers_existing], ['Vouchers', j.summary.vouchers], ['Already imported', j.summary.duplicates_skipped]].map(([l, v]) => (
                <div key={l} style={{ border: `1px solid ${BORDER}`, borderRadius: 10, padding: '10px 12px' }}><div style={{ fontSize: 11, color: MUTED, fontWeight: 700, textTransform: 'uppercase' }}>{l}</div><div style={{ fontSize: 20, fontWeight: 800 }}>{v ?? 0}</div></div>
              ))}
            </Grid>
          )}
          {j.status === 'PREVIEW' && j.summary.years_to_open?.length > 0 && <p style={{ fontSize: 12.5, color: MUTED }}>Financial years {j.summary.years_to_open.join(', ')} will be opened automatically.</p>}
          {j.problems?.length > 0 && (
            <details style={{ marginTop: 10 }} open={j.problems.length < 8}><summary style={{ cursor: 'pointer', fontSize: 13, fontWeight: 600, color: '#8a5a00' }}>{j.problems.length} note(s)</summary>
              <ul style={{ margin: '6px 0 0', paddingLeft: 18, fontSize: 12.5, color: '#475569', maxHeight: 220, overflowY: 'auto' }}>{j.problems.map((p, i) => <li key={i}>{p}</li>)}</ul>
            </details>
          )}
        </Card>
      ))}
    </div>
  )
}

/* ─────────────── Backups ─────────────── */
export function Backups({ canBackup, toast }) {
  const [d, setD] = useState(null)
  const [busy, setBusy] = useState(false)
  const [denied, setDenied] = useState('')
  const load = useCallback(() => financeApi.backups().then(setD).catch(e => {
    if (e?.response?.status === 403) setDenied(apiError(e).message)
    else toast(apiError(e).message, 'error')
  }), [toast])
  useEffect(() => { if (canBackup) load() }, [load, canBackup])
  if (!canBackup) return <Alert tone="info">Only people whose role includes backups can see this page.</Alert>
  if (denied) return <Alert tone="info" title="Backups are taken for the whole ERP">{denied}</Alert>
  if (!d) return <Spinner />
  const size = b => (b > 1048576 ? `${(b / 1048576).toFixed(1)} MB` : `${Math.round(b / 1024)} KB`)
  return (
    <div style={{ display: 'grid', gap: 14, gridTemplateColumns: 'minmax(0, 1fr)' }}>
      <Card title="Backups" subtitle={`Database: ${d.engine === 'sqlite' ? 'SQLite (single file)' : 'PostgreSQL'} · saved in ${d.folder} · newest ${d.keep} kept`}
        actions={<button className="fin-btn fin-btn-primary fin-btn-sm" disabled={busy} onClick={() => { setBusy(true); financeApi.createBackup().then(() => { toast('Backup taken'); load() }).catch(e => toast(apiError(e).message, 'error')).finally(() => setBusy(false)) }}><Icon d={ic.download} size={13} /> Back up now</button>} padded={false}>
        {d.backups.length === 0 ? <EmptyState title="No backups yet" message="One is taken automatically every 24 hours while the app runs." /> : (
          <table className="fin-table">
            <thead><tr><th>File</th><th>Taken</th><th>Type</th><th>Size</th><th /></tr></thead>
            <tbody>{d.backups.map(b => (
              <tr key={b.name} className="fin-row"><td style={{ fontWeight: 600, fontSize: 12.5 }}>{b.name}</td><td>{fmtDateTime(b.created_at)}</td><td>{b.kind === 'auto' ? 'Automatic' : 'Manual'}</td><td>{size(b.size)}</td>
                <td style={{ textAlign: 'right' }}><button className="fin-link" style={{ fontSize: 12.5 }} onClick={() => financeApi.downloadBackup(b.name).then(r => saveBlob(r, b.name))}>Download</button></td></tr>
            ))}</tbody>
          </table>
        )}
      </Card>
      <Card title="Restoring a backup">
        <ol style={{ margin: 0, paddingLeft: 18, fontSize: 13, lineHeight: 1.8, color: '#334155' }}>
          <li>A backup holds the whole ERP database (every module and company), so restoring it rolls the whole ERP back.</li>
          <li>Stop the ERP server, then restore the <code>.pgdump</code> file from the .zip into an empty PostgreSQL database with <code>pg_restore</code>.</li>
          <li>Copy the .zip's <code>media</code> folder over the server's media folder, point the ERP at that database and start it again.</li>
        </ol>
        <p style={{ margin: '10px 0 0', fontSize: 12.5, color: MUTED }}>Keep a copy of the backups folder somewhere else too (OneDrive, Google Drive or a USB disk) — a backup on the same computer does not help if the disk fails.</p>
      </Card>
      {d.engine === 'sqlite' && (
        <Card title="Moving to PostgreSQL (for many users)">
          <p style={{ margin: '0 0 8px', fontSize: 13 }}>SQLite is right for one or two people. For a team, move to PostgreSQL — all data comes across and the SQLite file is kept as a fallback:</p>
          <ol style={{ margin: 0, paddingLeft: 18, fontSize: 13, lineHeight: 1.8 }}>
            <li>Install PostgreSQL and create an empty database called <code>apocorp_finance</code>.</li>
            <li>Create <code>backend\.env</code> containing <code>DB_NAME=apocorp_finance</code>, <code>DB_USER=postgres</code>, <code>DB_PASSWORD=…</code>, <code>DB_HOST=localhost</code>.</li>
            <li>Close the app, then run <code>venv\Scripts\python manage.py move_to_postgres</code> in the backend folder.</li>
            <li>Start the app again.</li>
          </ol>
        </Card>
      )}
    </div>
  )
}
