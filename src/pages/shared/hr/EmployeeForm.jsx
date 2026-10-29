// pages/shared/hr/EmployeeForm.jsx — add or edit an employee (job, personal, statutory & bank, salary with live
// CTC break-up, and a login for self-service).
import { useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { PRIMARY, errMsg, hr, inr, toast, todayISO, useHr } from './hrCore'
import { Alert, Card, Check, Cols, EmployeePicker, Field, Icon, Input, Page, PageBanner, Select, Spinner, Table, Textarea } from './hrUI'
import { ic } from './hrIcons'

const EMPTY = {
  first_name: '', middle_name: '', last_name: '', gender: '', date_of_birth: '', marital_status: '', blood_group: '',
  work_email: '', personal_email: '', phone: '', alt_phone: '', current_address: '', permanent_address: '', city: '', state: '', pincode: '',
  employee_code: '', department: '', designation: '', grade: '', location: '', reporting_manager: '', shift: '',
  employment_type: 'PROBATION', work_mode: 'OFFICE', punch_rule: 'AUTO', status: '', date_of_joining: todayISO(), probation_end_date: '', confirmation_date: '', contract_end_date: '', notice_period_days: 30,
  pan: '', aadhaar: '', uan: '', pf_number: '', esi_number: '', pf_applicable: true, esi_applicable: true, pt_applicable: true, tax_regime: 'NEW',
  payment_mode: 'BANK', bank_name: '', bank_account: '', bank_ifsc: '', emergency_name: '', emergency_relation: '', emergency_phone: '',
}

export function SalaryBreakup({ lines, gross }) {
  if (!lines) return null
  const earn = lines.filter(l => l.kind === 'EARNING' || l.kind === 'REIMBURSEMENT')
  const emp = lines.filter(l => l.kind === 'EMPLOYER')
  const total = lines.reduce((s, l) => s + Number(l.monthly), 0)
  return (
    <Table dense rows={[...earn, { code: '_g', name: 'Gross pay', monthly: gross, annual: Number(gross) * 12, strong: true }, ...emp, { code: '_t', name: 'Cost to company', monthly: total, annual: total * 12, strong: true }]}
      rowKey={r => r.code} columns={[
        { key: 'name', label: 'Component', render: r => (r.strong ? <b>{r.name}</b> : <span style={{ color: r.kind === 'EMPLOYER' ? '#7B1FA2' : undefined }}>{r.name}{r.kind === 'EMPLOYER' ? ' (employer)' : ''}</span>) },
        { key: 'monthly', label: 'Monthly', align: 'right', render: r => (r.strong ? <b>{inr(r.monthly)}</b> : inr(r.monthly)) },
        { key: 'annual', label: 'Yearly', align: 'right', render: r => (r.strong ? <b>{inr(r.annual)}</b> : inr(r.annual)) },
      ]} />
  )
}

export function CtcCalculator({ ctc, structure, employee, onChange }) {
  const { lookups } = useHr()
  const [res, setRes] = useState(null)
  useEffect(() => {
    if (!Number(ctc)) { setRes(null); return }
    const t = setTimeout(() => hr.post('salary/preview/', { ctc_annual: ctc, structure, employee }).then(setRes).catch(() => setRes(null)), 300)
    return () => clearTimeout(t)
  }, [ctc, structure, employee])
  return (
    <div style={{ display: 'grid', gap: 12 }}>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 12 }}>
        <Field label="Annual CTC (₹)"><Input type="number" value={ctc} onChange={v => onChange({ ctc_annual: v, structure })} /></Field>
        <Field label="Salary structure"><select className="hr-input" value={structure || ''} onChange={e => onChange({ ctc_annual: ctc, structure: e.target.value })}>
          {(lookups?.structures || []).map(s => <option key={s.id} value={s.id}>{s.name}{s.is_default ? ' (default)' : ''}</option>)}
        </select></Field>
      </div>
      {res && <>
        <SalaryBreakup lines={res.lines} gross={res.gross_monthly} />
        {res.warnings?.map((w, i) => <Alert key={i} tone="info">{w}</Alert>)}
      </>}
    </div>
  )
}

const PUNCH_HINT = {
  AUTO: 'Office staff punch inside the office; field, hybrid and remote staff can punch from anywhere.',
  OFFICE: 'Must be inside the office area (GPS) to punch.',
  ANYWHERE: 'Can punch from home or a client site — the location is still recorded.',
  DISABLED: 'No punch button — HR or the biometric machine records attendance.',
}

export default function EmployeeForm() {
  const { id } = useParams()
  const { base, lookups, can, reloadLookups } = useHr()
  const navigate = useNavigate()
  const [f, setF] = useState(EMPTY)
  const [loading, setLoading] = useState(!!id)
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState(null)
  const [salary, setSalary] = useState({ ctc_annual: '', structure: '' })
  const [login, setLogin] = useState({ make: true, username: '', password: '' })

  useEffect(() => {
    if (!id) return
    hr.get(`employees/${id}/`).then(d => {
      const x = { ...EMPTY }
      Object.keys(EMPTY).forEach(k => { x[k] = d[k] ?? EMPTY[k] })
      setF(x)
    }).catch(e => setErr(errMsg(e))).finally(() => setLoading(false))
  }, [id])
  useEffect(() => {
    if (!salary.structure && lookups?.structures?.length) setSalary(s => ({ ...s, structure: (lookups.structures.find(x => x.is_default) || lookups.structures[0]).id }))
  }, [lookups, salary.structure])
  useEffect(() => {
    if (!id && f.first_name && !login.touched) setLogin(l => ({ ...l, username: `${f.first_name}.${f.last_name || ''}`.toLowerCase().replace(/[^a-z.]/g, '').replace(/\.$/, '') }))
  }, [f.first_name, f.last_name, id, login.touched])

  const set = k => v => setF(x => ({ ...x, [k]: v }))
  const save = async () => {
    setBusy(true)
    setErr(null)
    try {
      const body = { ...f }
      const NULLABLE = ['department', 'designation', 'grade', 'location', 'reporting_manager', 'shift', 'date_of_birth', 'probation_end_date', 'confirmation_date', 'contract_end_date']
      Object.keys(body).forEach(k => { if (body[k] === '' && NULLABLE.includes(k)) body[k] = null })
      if (!body.status) delete body.status
      if (!body.employee_code) delete body.employee_code
      let emp
      if (id) {
        emp = await hr.patch(`employees/${id}/`, body)
      } else {
        if (salary.ctc_annual) Object.assign(body, { ctc_annual: salary.ctc_annual, structure: salary.structure })
        if (login.make && login.username) body.login = { username: login.username, password: login.password }
        emp = await hr.post('employees/', body)
      }
      toast(id ? 'Saved.' : `${emp.full_name} added as ${emp.employee_code}.`)
      reloadLookups()
      navigate(`${base}/people/${emp.id}`)
    } catch (e) { setErr(errMsg(e)) } finally { setBusy(false) }
  }
  if (loading) return <Page><Spinner /></Page>
  const opt = k => lookups?.choices?.[k] || []
  return (
    <Page>
      <PageBanner title={id ? `Edit ${f.first_name} ${f.last_name}` : 'Add an employee'} compact
        subtitle={id ? 'Changes to department, designation, location or manager are saved in the job history automatically.' : 'The employee code is given automatically unless you type one. A joining checklist is created.'}
        actions={<><button className="hr-btn hr-btn-glass" onClick={() => navigate(-1)}>Cancel</button><button className="hr-btn hr-btn-white" disabled={busy || !f.first_name || !f.date_of_joining} onClick={save}><Icon d={ic.check} />{busy ? 'Saving…' : 'Save'}</button></>} />
      {err && <Alert style={{ marginBottom: 14 }}>{err}</Alert>}
      <Cols cols="1:1" gap={16}>
        <div style={{ display: 'grid', gap: 16, alignContent: 'start' }}>
          <Card title="Person">
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: 12 }}>
              <Field label="First name" required><Input value={f.first_name} onChange={set('first_name')} /></Field>
              <Field label="Middle name"><Input value={f.middle_name} onChange={set('middle_name')} /></Field>
              <Field label="Last name"><Input value={f.last_name} onChange={set('last_name')} /></Field>
              <Field label="Gender"><Select value={f.gender} onChange={set('gender')} placeholder="—" options={opt('gender')} /></Field>
              <Field label="Date of birth"><Input type="date" value={f.date_of_birth} onChange={set('date_of_birth')} /></Field>
              <Field label="Marital status"><Select value={f.marital_status} onChange={set('marital_status')} placeholder="—" options={opt('marital')} /></Field>
              <Field label="Blood group"><Input value={f.blood_group} onChange={set('blood_group')} /></Field>
            </div>
          </Card>
          <Card title="Contact">
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 12 }}>
              <Field label="Work e-mail"><Input type="email" value={f.work_email} onChange={set('work_email')} /></Field>
              <Field label="Personal e-mail"><Input type="email" value={f.personal_email} onChange={set('personal_email')} /></Field>
              <Field label="Mobile"><Input value={f.phone} onChange={set('phone')} /></Field>
              <Field label="Other phone"><Input value={f.alt_phone} onChange={set('alt_phone')} /></Field>
            </div>
            <div style={{ display: 'grid', gap: 12, marginTop: 12 }}>
              <Field label="Current address"><Textarea rows={2} value={f.current_address} onChange={set('current_address')} /></Field>
              <Field label="Permanent address"><Textarea rows={2} value={f.permanent_address} onChange={set('permanent_address')} /></Field>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))', gap: 12 }}>
                <Field label="City"><Input value={f.city} onChange={set('city')} /></Field>
                <Field label="State"><Select value={f.state} onChange={set('state')} placeholder="—" options={(lookups?.states || []).map(s => [s.code, s.name])} /></Field>
                <Field label="PIN code"><Input value={f.pincode} onChange={set('pincode')} /></Field>
              </div>
            </div>
          </Card>
          <Card title="Emergency contact">
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: 12 }}>
              <Field label="Name"><Input value={f.emergency_name} onChange={set('emergency_name')} /></Field>
              <Field label="Relation"><Input value={f.emergency_relation} onChange={set('emergency_relation')} /></Field>
              <Field label="Phone"><Input value={f.emergency_phone} onChange={set('emergency_phone')} /></Field>
            </div>
          </Card>
        </div>
        <div style={{ display: 'grid', gap: 16, alignContent: 'start' }}>
          <Card title="Job">
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))', gap: 12 }}>
              <Field label="Employee code" hint={id ? '' : 'Leave empty for the next number'}><Input value={f.employee_code} onChange={set('employee_code')} /></Field>
              <Field label="Joining date" required><Input type="date" value={f.date_of_joining} onChange={set('date_of_joining')} /></Field>
              <Field label="Department"><Select value={f.department} onChange={set('department')} placeholder="—" options={lookups?.departments || []} /></Field>
              <Field label="Designation"><Select value={f.designation} onChange={set('designation')} placeholder="—" options={lookups?.designations || []} /></Field>
              <Field label="Grade"><Select value={f.grade} onChange={v => { set('grade')(v); const g = lookups?.grades?.find(x => String(x.id) === String(v)); if (g) set('notice_period_days')(g.notice_days) }} placeholder="—" options={lookups?.grades || []} /></Field>
              <Field label="Work location"><Select value={f.location} onChange={set('location')} placeholder="—" options={lookups?.locations || []} /></Field>
              <Field label="Reports to"><EmployeePicker value={f.reporting_manager} onChange={set('reporting_manager')} filter={e => String(e.id) !== String(id)} /></Field>
              <Field label="Shift"><Select value={f.shift} onChange={set('shift')} placeholder="—" options={lookups?.shifts || []} /></Field>
              <Field label="Employment type"><Select value={f.employment_type} onChange={set('employment_type')} options={opt('employment_type')} /></Field>
              <Field label="Work mode" hint="Field = sales / service staff (no late marks)"><Select value={f.work_mode} onChange={set('work_mode')} options={opt('work_mode')} /></Field>
              <Field label="Punch in / out from" hint={PUNCH_HINT[f.punch_rule || 'AUTO']}><Select value={f.punch_rule || 'AUTO'} onChange={set('punch_rule')} options={opt('punch_rule')} /></Field>
              <Field label="Probation ends"><Input type="date" value={f.probation_end_date} onChange={set('probation_end_date')} /></Field>
              <Field label="Notice period (days)"><Input type="number" value={f.notice_period_days} onChange={set('notice_period_days')} /></Field>
              {id && <Field label="Status"><Select value={f.status} onChange={set('status')} options={opt('status')} /></Field>}
              {f.employment_type === 'FIXED_TERM' || f.employment_type === 'CONTRACT' ? <Field label="Contract ends"><Input type="date" value={f.contract_end_date} onChange={set('contract_end_date')} /></Field> : null}
            </div>
          </Card>
          <Card title="Statutory & bank" subtitle="Used for PF, ESI, professional tax, TDS and the salary bank file">
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))', gap: 12 }}>
              <Field label="PAN"><Input value={f.pan} onChange={v => set('pan')(v.toUpperCase())} placeholder="ABCDE1234F" /></Field>
              <Field label="Aadhaar"><Input value={f.aadhaar} onChange={set('aadhaar')} /></Field>
              <Field label="UAN (PF)"><Input value={f.uan} onChange={set('uan')} /></Field>
              <Field label="ESI number"><Input value={f.esi_number} onChange={set('esi_number')} /></Field>
              <Field label="Tax regime"><Select value={f.tax_regime} onChange={set('tax_regime')} options={opt('regime')} /></Field>
              <Field label="Paid by"><Select value={f.payment_mode} onChange={set('payment_mode')} options={opt('payment_mode')} /></Field>
              <Field label="Bank"><Input value={f.bank_name} onChange={set('bank_name')} /></Field>
              <Field label="Account number"><Input value={f.bank_account} onChange={set('bank_account')} /></Field>
              <Field label="IFSC"><Input value={f.bank_ifsc} onChange={v => set('bank_ifsc')(v.toUpperCase())} /></Field>
            </div>
            <div style={{ display: 'flex', gap: 18, flexWrap: 'wrap', marginTop: 12 }}>
              <Check checked={f.pf_applicable} onChange={set('pf_applicable')} label="PF applies" />
              <Check checked={f.esi_applicable} onChange={set('esi_applicable')} label="ESI applies (if gross ≤ ₹21,000)" />
              <Check checked={f.pt_applicable} onChange={set('pt_applicable')} label="Professional tax applies" />
            </div>
          </Card>
          {!id && can('payroll.run') && (
            <Card title="Salary" subtitle="Optional — can be set later from the profile">
              <CtcCalculator ctc={salary.ctc_annual} structure={salary.structure} onChange={v => setSalary(s => ({ ...s, ...v }))} />
            </Card>
          )}
          {!id && (
            <Card title="Self-service login" subtitle="So they can punch in, apply leave, see payslips and goals">
              <Check checked={login.make} onChange={v => setLogin(l => ({ ...l, make: v }))} label="Create a login now" />
              {login.make && (
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))', gap: 12, marginTop: 12 }}>
                  <Field label="Username"><Input value={login.username} onChange={v => setLogin(l => ({ ...l, username: v, touched: true }))} /></Field>
                  <Field label="First password" hint="At least 8 characters — ask them to change it"><Input value={login.password} onChange={v => setLogin(l => ({ ...l, password: v }))} /></Field>
                </div>
              )}
            </Card>
          )}
        </div>
      </Cols>
      <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, marginTop: 16 }}>
        <button className="hr-btn hr-btn-outline" onClick={() => navigate(-1)}>Cancel</button>
        <button className="hr-btn hr-btn-primary" style={{ background: PRIMARY }} disabled={busy || !f.first_name || !f.date_of_joining} onClick={save}>{busy ? 'Saving…' : 'Save employee'}</button>
      </div>
    </Page>
  )
}
