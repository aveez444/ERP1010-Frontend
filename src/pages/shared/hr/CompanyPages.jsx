// pages/shared/hr/CompanyPages.jsx — company assets, HR settings (work week, payroll & statutory, users & roles,
// audit log) and My profile. (HR V1 — announcements, letters and reports come in a later version.)
import { useEffect, useState } from 'react'
import api from '../../../api/axios'
import { ago, fmtDate, fmtDateTime, hr, inr, run, useHr, useLoad } from './hrCore'
import { Alert, Badge, Card, Check, Cols, EmployeePicker, Field, Icon, Input, KV, Modal, Page, PageBanner, Select, Spinner, Table, Tabs, Textarea } from './hrUI'
import { ic } from './hrIcons'

export function Assets() {
  const { can, lookups } = useHr()
  const manage = can('assets.manage')
  const [status, setStatus] = useState('')
  const { data, reload } = useLoad(() => hr.get('assets/', { status }), [status])
  const [edit, setEdit] = useState(null)
  const [give, setGive] = useState(null)
  return (
    <Page>
      <PageBanner title={manage ? 'Company assets' : 'Assets with me'} compact subtitle="Laptops, phones, SIMs, vehicles, tool kits — who has what. Unreturned assets show up in the full & final settlement."
        actions={manage && <button className="hr-btn hr-btn-white" onClick={() => setEdit({ asset_code: '', name: '', kind: 'LAPTOP', cost: 0 })}><Icon d={ic.plus} />Add asset</button>} />
      {manage && <div style={{ display: 'flex', gap: 6, marginBottom: 12, flexWrap: 'wrap' }}>{[['', 'All'], ['ASSIGNED', 'With employees'], ['IN_STOCK', 'In stock'], ['REPAIR', 'Repair'], ['LOST', 'Lost'], ['RETIRED', 'Retired']].map(([v, l]) => <button key={v} className={`hr-chip ${status === v ? 'hr-chip-on' : ''}`} onClick={() => setStatus(v)}>{l}</button>)}</div>}
      <Card padded={false}>
        <Table rows={data} onRow={manage ? setEdit : undefined} empty="No assets." columns={[
          { key: 'c', label: 'Code', render: a => <b>{a.asset_code}</b> }, { key: 'n', label: 'Asset', render: a => <span>{a.name}<span style={{ display: 'block', fontSize: 11.5, color: '#94a3b8' }}>{a.serial_number}</span></span> },
          { key: 'k', label: 'Kind', render: a => a.kind_label }, { key: 'w', label: 'With', render: a => a.assigned_name || '—' }, { key: 'since', label: 'Since', render: a => fmtDate(a.assigned_on) },
          { key: 'v', label: 'Cost', align: 'right', render: a => inr(a.cost) }, { key: 's', label: 'Status', render: a => <Badge status={a.status} label={a.status_label} small /> },
          manage && { key: 'x', label: '', render: a => (a.status === 'ASSIGNED' ? <button className="hr-btn hr-btn-outline hr-btn-sm" onClick={async ev => { ev.stopPropagation(); await run(hr.post(`assets/${a.id}/unassign/`, { condition: window.prompt('Condition on return?') || '' }), 'Returned.'); reload() }}>Take back</button>
            : a.status === 'IN_STOCK' ? <button className="hr-btn hr-btn-primary hr-btn-sm" onClick={ev => { ev.stopPropagation(); setGive(a) }}>Give</button> : null) },
        ].filter(Boolean)} />
      </Card>
      {edit && (
        <Modal open onClose={() => setEdit(null)} title={edit.id ? edit.name : 'New asset'} footer={<><button className="hr-btn hr-btn-outline" onClick={() => setEdit(null)}>Cancel</button><button className="hr-btn hr-btn-primary" onClick={async () => { if (edit.id) await run(hr.patch(`assets/${edit.id}/`, edit), 'Saved.'); else await run(hr.post('assets/', edit), 'Added.'); setEdit(null); reload() }}>Save</button></>}>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
            <Field label="Code"><Input value={edit.asset_code} onChange={v => setEdit(x => ({ ...x, asset_code: v }))} /></Field>
            <Field label="Kind"><Select value={edit.kind} onChange={v => setEdit(x => ({ ...x, kind: v }))} options={lookups?.choices?.asset_kind || []} /></Field>
            <Field label="Name / model" style={{ gridColumn: '1 / -1' }}><Input value={edit.name} onChange={v => setEdit(x => ({ ...x, name: v }))} /></Field>
            <Field label="Serial number"><Input value={edit.serial_number} onChange={v => setEdit(x => ({ ...x, serial_number: v }))} /></Field>
            <Field label="Cost (₹)"><Input type="number" value={edit.cost} onChange={v => setEdit(x => ({ ...x, cost: v }))} /></Field>
            <Field label="Bought on"><Input type="date" value={edit.purchase_date} onChange={v => setEdit(x => ({ ...x, purchase_date: v || null }))} /></Field>
          </div>
          {edit.history?.length > 0 && <div style={{ marginTop: 14 }}><p style={{ fontSize: 12, fontWeight: 700, color: '#475569' }}>History</p>{edit.history.map((h, i) => <p key={i} style={{ fontSize: 12.5, color: '#475569' }}>{h.date}: {h.action} — {h.employee}{h.condition ? ` (${h.condition})` : ''} · {h.by}</p>)}</div>}
        </Modal>
      )}
      {give && (
        <Modal open onClose={() => setGive(null)} title={`Give ${give.name}`} footer={<><button className="hr-btn hr-btn-outline" onClick={() => setGive(null)}>Cancel</button><button className="hr-btn hr-btn-primary" disabled={!give.to} onClick={async () => { await run(hr.post(`assets/${give.id}/assign/`, { employee: give.to }), 'Assigned.'); setGive(null); reload() }}>Assign</button></>}>
          <Field label="To"><EmployeePicker value={give.to} onChange={v => setGive(x => ({ ...x, to: v }))} allowEmpty={false} /></Field>
        </Modal>
      )}
    </Page>
  )
}

// ─────────────────────────────────────────────────────────────────────────────
const SETTING_GROUPS = [
  ['Work week & attendance', [
    ['week_off_days', 'Weekly off days', 'weekdays'], ['saturday_rule', 'Saturdays', 'select', [['NONE', 'All working'], ['ALL', 'All off'], ['2ND_4TH', '2nd & 4th off'], ['1ST_3RD', '1st & 3rd off'], ['ALTERNATE', '2nd, 4th & 5th off']]],
    ['full_day_hours', 'Hours for a full day', 'number'], ['half_day_hours', 'Hours for a half day', 'number'],
    ['attendance_geofence', 'Office staff must punch inside the office geofence', 'bool'], ['default_geofence_m', 'Default geofence radius (m)', 'number'],
    ['leave_year_start_month', 'Leave year starts in month (1 = January)', 'number']]],
  ['Payroll & statutory', [
    ['lop_basis', 'Per-day salary based on', 'select', [['CALENDAR', 'Calendar days of the month'], ['FIXED_30', 'Always 30 days'], ['WORKING', 'Working days']]],
    ['pf_enabled', 'Provident fund (PF)', 'bool'], ['pf_wage_ceiling', 'PF wage ceiling (₹)', 'number'], ['pf_on_full_wage', 'PF on full wage (no ceiling)', 'bool'],
    ['apply_50pct_wage_rule', 'Labour codes: 50% wage rule for PF & gratuity', 'bool'],
    ['esi_enabled', 'ESI', 'bool'], ['esi_wage_limit', 'ESI wage limit (₹)', 'number'], ['pt_enabled', 'Professional tax', 'bool'], ['pt_state', 'Default PT state', 'ptstate'],
    ['lwf_enabled', 'Labour welfare fund', 'bool'], ['lwf_employee', 'LWF employee (₹)', 'number'], ['lwf_employer', 'LWF employer (₹)', 'number'],
    ['tds_enabled', 'Deduct income tax (TDS)', 'bool'], ['default_tax_regime', 'Default tax regime', 'select', [['NEW', 'New'], ['OLD', 'Old']]],
    ['gratuity_in_ctc', 'Show gratuity provision (4.81%) inside CTC', 'bool'], ['gratuity_min_years', 'Gratuity after (years)', 'number'],
    ['company_pan', 'Company PAN', 'text'], ['company_tan', 'Company TAN', 'text'], ['pf_establishment_code', 'PF establishment code', 'text'], ['esi_employer_code', 'ESI employer code', 'text']]],
  ['Employee codes', [['employee_code_prefix', 'Employee code prefix', 'text']]],
]

export function Settings() {
  const { can, reloadMe } = useHr()
  const [tab, setTab] = useState(can('settings.manage') ? 'policy' : 'access')
  const { data: s, setData, loading } = useLoad(() => hr.get('settings/'), [])
  const [dirty, setDirty] = useState({})
  const save = async () => { setData(await run(hr.patch('settings/', dirty), 'Settings saved.')); setDirty({}) }
  const set = (k, v) => { setDirty(d => ({ ...d, [k]: v })); setData(x => ({ ...x, [k]: v })) }
  return (
    <Page>
      <PageBanner title="HR settings" compact subtitle="Company policy, statutory numbers, who can do what, and the audit log."
        actions={tab === 'policy' && Object.keys(dirty).length > 0 && <button className="hr-btn hr-btn-white" onClick={save}><Icon d={ic.check} />Save changes</button>} />
      {s && !s.setup_done && (
        <Alert tone="warn" title="HR is not set up yet" style={{ marginBottom: 14 }}>
          One click creates the leave policy, salary structures, shifts, holidays and competencies.
          <div style={{ marginTop: 8 }}><button className="hr-btn hr-btn-primary" onClick={async () => { await run(hr.post('setup/'), r => r.detail); reloadMe(); window.location.reload() }}>Set up HR now</button></div>
        </Alert>
      )}
      <Tabs value={tab} onChange={setTab} tabs={[can('settings.manage') && { value: 'policy', label: 'Policy & statutory' }, can('settings.manage') && { value: 'increments', label: 'Increment matrix' }, can('access.manage') && { value: 'access', label: 'Users & roles' }, can('settings.manage') && { value: 'audit', label: 'Audit log' }]} />
      {loading || !s ? <Spinner /> : (
        <>
          {tab === 'policy' && <div style={{ display: 'grid', gap: 16 }}>
            {SETTING_GROUPS.map(([title, fields]) => (
              <Card key={title} title={title}>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: 14 }}>
                  {fields.map(([k, label, type, opts]) => {
                    if (type === 'bool') return <Check key={k} checked={s[k]} onChange={v => set(k, v)} label={label} />
                    if (type === 'select') return <Field key={k} label={label}><Select value={s[k]} onChange={v => set(k, v)} options={opts} /></Field>
                    if (type === 'ptstate') return <Field key={k} label={label} hint="An office's own state is used when set"><Select value={s[k]} onChange={v => set(k, v)} options={(s.pt_states || []).map(p => [p.code, p.name])} /></Field>
                    if (type === 'weekdays') return (
                      <Field key={k} label={label}><div style={{ display: 'flex', gap: 4, flexWrap: 'wrap' }}>{['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((d, i) => {
                        const on = (s[k] || []).includes(i)
                        return <button key={d} type="button" className={`hr-chip ${on ? 'hr-chip-on' : ''}`} onClick={() => set(k, on ? s[k].filter(x => x !== i) : [...(s[k] || []), i])}>{d}</button>
                      })}</div></Field>
                    )
                    return <Field key={k} label={label}><Input type={type === 'number' ? 'number' : 'text'} value={s[k]} onChange={v => set(k, v)} /></Field>
                  })}
                </div>
              </Card>
            ))}
            <Alert tone="info">PF, ESI, professional-tax slabs and income-tax slabs are built in for FY 2025-26 / 2026-27. Rates change with each budget and state notification — have your CA check them once a year.</Alert>
          </div>}
          {tab === 'increments' && (
            <Card title="Increment matrix" subtitle="Suggested salary increase for each final rating — used by Calibration → Apply increments."
              actions={Object.keys(dirty).length > 0 && <button className="hr-btn hr-btn-primary hr-btn-sm" onClick={save}>Save</button>}>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(5, minmax(0, 1fr))', gap: 12, maxWidth: 600 }}>
                {['5', '4', '3', '2', '1'].map(r => <Field key={r} label={`Rating ${r}`}><Input type="number" value={s.increment_matrix?.[r]} onChange={v => set('increment_matrix', { ...s.increment_matrix, [r]: Number(v) })} /></Field>)}
              </div>
            </Card>
          )}
          {tab === 'access' && <AccessTab />}
          {tab === 'audit' && <AuditTab />}
        </>
      )}
    </Page>
  )
}

function AccessTab() {
  const { data, reload } = useLoad(() => hr.get('access/'), [])
  if (!data) return <Spinner />
  return (
    <Cols cols="2:1" gap={16}>
      <Card title="Logins and their HR role" padded={false}>
        <Table rows={data.users} rowKey={u => u.user} columns={[
          { key: 'n', label: 'Login', render: u => <span><b>{u.name}</b><span style={{ display: 'block', fontSize: 11.5, color: '#64748b' }}>{u.username}{u.employee_name ? ` · ${u.employee_name}` : ' · not linked to an employee'}</span></span> },
          { key: 'e', label: 'ERP role', render: u => u.erp_role },
          { key: 'r', label: 'HR role', render: u => <select className="hr-input" style={{ width: 210 }} value={u.role} onChange={async e => { await run(hr.post('access/', { user: u.user, role: e.target.value }), 'Role changed.'); reload() }}>{data.roles.map(r => <option key={r.code} value={r.code}>{r.label}</option>)}</select> },
          { key: 'l', label: 'Last sign-in', render: u => (u.last_login ? ago(u.last_login) : 'never') },
        ]} />
      </Card>
      <Card title="What each role can do">
        {data.roles.map(r => (
          <div key={r.code} style={{ padding: '8px 0', borderBottom: '1px solid #f1f5f9' }}>
            <b style={{ fontSize: 13 }}>{r.label}</b>
            <p style={{ fontSize: 12, color: '#64748b', marginTop: 3 }}>{r.capabilities.length ? r.capabilities.map(c => data.capabilities[c]).join(' · ') : 'Own records only (self-service).'}</p>
          </div>
        ))}
        <p style={{ fontSize: 12, color: '#64748b', marginTop: 10 }}>Anyone with people reporting to them also sees and approves for their team automatically.</p>
      </Card>
    </Cols>
  )
}

function AuditTab() {
  const [q, setQ] = useState('')
  const { data } = useLoad(() => hr.get('audit/', { q }), [q])
  return (
    <Card padded={false}>
      <div style={{ padding: 12, borderBottom: '1px solid #e2e8f0' }}><input className="hr-input" style={{ maxWidth: 320 }} placeholder="Search…" value={q} onChange={e => setQ(e.target.value)} /></div>
      <Table rows={data} dense columns={[{ key: 'at', label: 'When', render: a => fmtDateTime(a.at) }, { key: 'user', label: 'Who' }, { key: 'action', label: 'Action' }, { key: 'summary', label: 'What' }]} />
    </Card>
  )
}

// ─────────────────────────────────────────────────────────────────────────────
export function MyProfile() {
  const { employee, lookups, me } = useHr()
  const { data: p, setData } = useLoad(() => (employee ? hr.get('me/profile/') : Promise.resolve(null)), [employee?.id])
  const [f, setF] = useState(null)
  const [pw, setPw] = useState({ old_password: '', new_password: '' })
  useEffect(() => { if (p) setF({ phone: p.phone, alt_phone: p.alt_phone, personal_email: p.personal_email, current_address: p.current_address, permanent_address: p.permanent_address, city: p.city, pincode: p.pincode, emergency_name: p.emergency_name, emergency_relation: p.emergency_relation, emergency_phone: p.emergency_phone, blood_group: p.blood_group, marital_status: p.marital_status }) }, [p])
  return (
    <Page>
      <PageBanner title="My profile" compact subtitle={`${me?.full_name} · ${me?.username} · ${me?.role_label}`} />
      {!employee && <Alert tone="warn" style={{ marginBottom: 14 }}>Your login is not linked to an employee record, so there is no profile to show. Ask HR to link it.</Alert>}
      <Cols cols="2:1" gap={16}>
        <div style={{ display: 'grid', gap: 16, alignContent: 'start' }}>
          {p && f && (
            <Card title="Contact & personal details" subtitle="You can change these yourself. For name, bank or job details ask HR."
              actions={<button className="hr-btn hr-btn-primary hr-btn-sm" onClick={async () => setData(await run(hr.patch('me/profile/', f), 'Saved.'))}>Save</button>}>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 12 }}>
                <Field label="Mobile"><Input value={f.phone} onChange={v => setF(x => ({ ...x, phone: v }))} /></Field>
                <Field label="Other phone"><Input value={f.alt_phone} onChange={v => setF(x => ({ ...x, alt_phone: v }))} /></Field>
                <Field label="Personal e-mail"><Input value={f.personal_email} onChange={v => setF(x => ({ ...x, personal_email: v }))} /></Field>
                <Field label="Blood group"><Input value={f.blood_group} onChange={v => setF(x => ({ ...x, blood_group: v }))} /></Field>
                <Field label="Marital status"><Select value={f.marital_status} onChange={v => setF(x => ({ ...x, marital_status: v }))} placeholder="—" options={lookups?.choices?.marital || []} /></Field>
                <Field label="City"><Input value={f.city} onChange={v => setF(x => ({ ...x, city: v }))} /></Field>
              </div>
              <div style={{ display: 'grid', gap: 12, marginTop: 12 }}>
                <Field label="Current address"><Textarea rows={2} value={f.current_address} onChange={v => setF(x => ({ ...x, current_address: v }))} /></Field>
                <Field label="Permanent address"><Textarea rows={2} value={f.permanent_address} onChange={v => setF(x => ({ ...x, permanent_address: v }))} /></Field>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))', gap: 12 }}>
                  <Field label="Emergency contact"><Input value={f.emergency_name} onChange={v => setF(x => ({ ...x, emergency_name: v }))} /></Field>
                  <Field label="Relation"><Input value={f.emergency_relation} onChange={v => setF(x => ({ ...x, emergency_relation: v }))} /></Field>
                  <Field label="Their phone"><Input value={f.emergency_phone} onChange={v => setF(x => ({ ...x, emergency_phone: v }))} /></Field>
                </div>
              </div>
            </Card>
          )}
          {p && (
            <Card title="Job & statutory (from HR)">
              <KV items={[['Employee code', p.employee_code], ['Designation', p.designation_name], ['Department', p.department_name], ['Manager', p.manager_name], ['Joined', fmtDate(p.date_of_joining)],
                ['PAN', p.pan], ['UAN', p.uan], ['Bank', `${p.bank_name} ${p.bank_account}`], ['IFSC', p.bank_ifsc]]} />
            </Card>
          )}
        </div>
        <div style={{ display: 'grid', gap: 16, alignContent: 'start' }}>
          <Card title="Change password">
            <div style={{ display: 'grid', gap: 10 }}>
              <Field label="Current password"><Input type="password" value={pw.old_password} onChange={v => setPw(x => ({ ...x, old_password: v }))} /></Field>
              <Field label="New password" hint="At least 8 characters"><Input type="password" value={pw.new_password} onChange={v => setPw(x => ({ ...x, new_password: v }))} /></Field>
              <button className="hr-btn hr-btn-primary" disabled={pw.new_password.length < 8} onClick={async () => { await run(api.post('/accounts/change-password/', { current_password: pw.old_password, new_password: pw.new_password, confirm_password: pw.new_password }).then(r => r.data), 'Password changed.'); setPw({ old_password: '', new_password: '' }) }}>Change password</button>
            </div>
          </Card>
        </div>
      </Cols>
    </Page>
  )
}
