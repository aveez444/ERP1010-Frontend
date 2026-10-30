// pages/shared/hr/hrWidgets.jsx — pieces used on several pages: GPS punch card, apply-leave form, kudos form, approvals inbox,
// and the "link my login" card for ERP logins that have no employee record yet.
import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { ATT, PRIMARY, decimal, fmtDate, fmtTime, getPosition, hm, hr, run, todayISO, useHr } from './hrCore'
import { Alert, Card, Check, EmployeePicker, Field, Icon, Input, Modal, Page, PageBanner, Select, Spinner, Textarea } from './hrUI'
import { ic } from './hrIcons'

export function PunchCard({ att, onDone, compact }) {
  const [busy, setBusy] = useState(false)
  const [msg, setMsg] = useState(null)
  const [now, setNow] = useState(new Date())
  useEffect(() => { const t = setInterval(() => setNow(new Date()), 30000); return () => clearInterval(t) }, [])
  const inNow = att?.punched_in
  const punch = async () => {
    setBusy(true)
    setMsg(null)
    let pos = null
    try {
      pos = await getPosition({ timeout: 12000 })
    } catch (e) {
      if (att?.punch_rule === 'OFFICE') { setMsg({ tone: 'error', text: e.message }); setBusy(false); return }
    }
    try {
      const r = await hr.post('attendance/punch/', { kind: inNow ? 'OUT' : 'IN', lat: pos?.lat, lng: pos?.lng, accuracy: pos?.accuracy,
        mobile: /Mobi|Android/i.test(navigator.userAgent) ? 1 : 0 })
      setMsg({ tone: 'success', text: r.detail })
      onDone?.()
    } catch (e) {
      setMsg({ tone: 'error', text: e.response?.data?.detail || 'Could not punch. Try again.' })
    } finally {
      setBusy(false)
    }
  }
  const s = att?.status ? ATT[att.status] : null
  const worked = att?.first_in ? Math.round(((att.last_out && !inNow ? new Date(att.last_out) : now) - new Date(att.first_in)) / 60000) : 0
  return (
    <div style={{ background: `linear-gradient(135deg, ${PRIMARY}, #1d4a6e)`, color: '#fff', borderRadius: 14, padding: compact ? 16 : 20, position: 'relative', overflow: 'hidden' }}>
      <div style={{ position: 'absolute', right: -30, top: -30, width: 140, height: 140, borderRadius: '50%', background: 'rgba(255,255,255,.06)' }} />
      <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12, alignItems: 'flex-start', flexWrap: 'wrap' }}>
        <div>
          <p style={{ fontSize: 12, color: '#93c5fd', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '.08em' }}>
            {now.toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'short' })}
          </p>
          <p style={{ fontSize: 30, fontWeight: 800, margin: '4px 0 2px', fontVariantNumeric: 'tabular-nums' }}>{now.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })}</p>
          <p style={{ fontSize: 13, color: '#cbd5e1' }}>
            {att?.first_in ? <>In at <b style={{ color: '#fff' }}>{fmtTime(att.first_in)}</b>{att.last_out && !inNow ? <> · out at <b style={{ color: '#fff' }}>{fmtTime(att.last_out)}</b></> : ''} · {hm(worked)} worked</> : 'You have not punched in today.'}
          </p>
          {att?.late_minutes > 0 && <p style={{ fontSize: 12, color: '#fcd34d', marginTop: 3 }}>Late by {att.late_minutes} min</p>}
          {att?.office && <p style={{ fontSize: 12, color: '#94a3b8', marginTop: 6, display: 'flex', alignItems: 'center', gap: 5 }}><Icon d={ic.pin} size={13} />{att.office.name}{att.shift ? ` · ${att.shift}` : ''}</p>}
          {att?.punch_rule_text && <p style={{ fontSize: 12, color: att.punch_rule === 'DISABLED' ? '#fcd34d' : '#bfdbfe', marginTop: 4 }}>{att.punch_rule_text}</p>}
        </div>
        <div style={{ textAlign: 'right' }}>
          {s && <span style={{ display: 'inline-block', background: 'rgba(255,255,255,.14)', borderRadius: 20, padding: '3px 10px', fontSize: 12, fontWeight: 600, marginBottom: 10 }}>{s.label}</span>}
          {att?.punch_rule !== 'DISABLED' && <div>
            <button type="button" onClick={punch} disabled={busy} className="hr-btn hr-btn-lg"
              style={{ background: inNow ? '#fff' : '#12b76a', color: inNow ? PRIMARY : '#fff', minWidth: 150, boxShadow: '0 6px 18px rgba(0,0,0,.25)' }}>
              <Icon d={ic.clock} size={18} />{busy ? 'Reading GPS…' : inNow ? 'Punch out' : 'Punch in'}
            </button>
          </div>}
        </div>
      </div>
      {msg && <div style={{ marginTop: 12 }}><Alert tone={msg.tone}>{msg.text}</Alert></div>}
    </div>
  )
}

export function ApplyLeaveModal({ open, onClose, onDone, employee, defaultType }) {
  const { lookups, can, isManager, employee: me } = useHr()
  const [f, setF] = useState({})
  const [preview, setPreview] = useState(null)
  const [busy, setBusy] = useState(false)
  const [file, setFile] = useState(null)
  const forOther = employee && me && String(employee) !== String(me.id)
  useEffect(() => {
    if (open) { setF({ leave_type: defaultType || '', start_date: todayISO(), end_date: todayISO(), half: '', reason: '', employee: employee || '' }); setFile(null); setPreview(null) }
  }, [open, employee, defaultType])
  useEffect(() => {
    if (!open || !f.leave_type || !f.start_date) return
    const t = setTimeout(() => hr.post('leave/requests/preview/', { ...f, end_date: f.half ? f.start_date : f.end_date }).then(setPreview).catch(() => setPreview(null)), 250)
    return () => clearTimeout(t)
  }, [open, f])
  const set = k => v => setF(x => ({ ...x, [k]: v }))
  const lt = lookups?.leave_types?.find(x => String(x.id) === String(f.leave_type))
  const submit = async () => {
    setBusy(true)
    try {
      const fd = new FormData()
      Object.entries({ ...f, end_date: f.half ? f.start_date : f.end_date }).forEach(([k, v]) => { if (v !== '' && v !== undefined && v !== null) fd.append(k, v) })
      if (file) fd.append('attachment', file)
      await run(hr.post('leave/requests/', fd), forOther ? 'Leave recorded.' : 'Leave request sent to your manager.')
      onDone?.()
      onClose()
    } catch { /* toast shown */ } finally { setBusy(false) }
  }
  return (
    <Modal open={open} onClose={onClose} title={forOther ? 'Apply leave for an employee' : 'Apply for leave'} width={560}
      footer={<><button className="hr-btn hr-btn-outline" onClick={onClose}>Cancel</button>
        <button className="hr-btn hr-btn-primary" disabled={busy || !f.leave_type || !preview || Number(preview.days) <= 0} onClick={submit}>{busy ? 'Sending…' : forOther ? 'Save' : 'Send request'}</button></>}>
      <div style={{ display: 'grid', gap: 14 }}>
        {(can('leave.manage') || isManager) && !employee && (
          <Field label="For" hint="Leave empty for yourself"><EmployeePicker value={f.employee} onChange={set('employee')} placeholder="Myself" /></Field>
        )}
        <Field label="Leave type" required>
          <Select value={f.leave_type} onChange={set('leave_type')} placeholder="Choose…" options={(lookups?.leave_types || []).map(x => [x.id, `${x.name}${x.is_paid ? '' : ' (unpaid)'}`])} />
        </Field>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: 12 }}>
          <Field label="From" required><Input type="date" value={f.start_date} onChange={v => setF(x => ({ ...x, start_date: v, end_date: x.end_date < v ? v : x.end_date }))} /></Field>
          {!f.half && <Field label="To" required><Input type="date" value={f.end_date} min={f.start_date} onChange={set('end_date')} /></Field>}
          {lt?.allow_half_day !== false && (
            <Field label="Half day?"><Select value={f.half} onChange={set('half')} options={[['', 'Full day(s)'], ['FIRST', 'First half'], ['SECOND', 'Second half']]} /></Field>
          )}
        </div>
        {preview && (
          <div style={{ background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: 10, padding: '10px 12px', fontSize: 13 }}>
            <b style={{ color: PRIMARY }}>{decimal(preview.days)} day(s)</b> of leave
            {preview.skipped?.length > 0 && <span style={{ color: '#64748b' }}> — {preview.skipped.length} week off / holiday day(s) not counted</span>}
            {preview.team_away?.length > 0 && (
              <div style={{ marginTop: 6, color: '#92400e' }}>Also away from your team: {preview.team_away.map(t => `${t.name} (${fmtDate(t.from, { noYear: true })}–${fmtDate(t.to, { noYear: true })})`).join(', ')}</div>
            )}
          </div>
        )}
        <Field label="Reason"><Textarea value={f.reason} onChange={set('reason')} rows={2} placeholder="A short note for your manager" /></Field>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 12 }}>
          <Field label="Work handed over to"><EmployeePicker value={f.handover_to} onChange={set('handover_to')} placeholder="Optional" /></Field>
          <Field label="Reachable on"><Input value={f.contact_during_leave} onChange={set('contact_during_leave')} placeholder="Phone (optional)" /></Field>
        </div>
        <Field label="Document" hint="Medical certificate etc. (needed for long sick leave)"><input type="file" className="hr-input" onChange={e => setFile(e.target.files[0])} /></Field>
        {forOther && <Check checked={f.approve} onChange={set('approve')} label="Approve straight away" />}
      </div>
    </Modal>
  )
}

export function KudosModal({ open, onClose, onDone, to }) {
  const { lookups, employee } = useHr()
  const [f, setF] = useState({ receiver: to || '', badge: 'TEAM_PLAYER', message: '', kind: 'KUDOS' })
  useEffect(() => { if (open) setF({ receiver: to || '', badge: 'TEAM_PLAYER', message: '', kind: 'KUDOS' }) }, [open, to])
  const badges = (lookups?.choices?.badge || []).filter(b => b[0])
  return (
    <Modal open={open} onClose={onClose} title="Appreciate a colleague" subtitle="Kudos are public on the wall and shown to their manager."
      footer={<><button className="hr-btn hr-btn-outline" onClick={onClose}>Cancel</button>
        <button className="hr-btn hr-btn-primary" disabled={!f.receiver || !f.message.trim()} onClick={async () => { await run(hr.post('performance/feedback/', f), 'Kudos sent!'); onDone?.(); onClose() }}>Send kudos</button></>}>
      <div style={{ display: 'grid', gap: 14 }}>
        <Field label="Who" required><EmployeePicker value={f.receiver} onChange={v => setF(x => ({ ...x, receiver: v }))} filter={e => e.id !== employee?.id} allowEmpty={false} /></Field>
        <Field label="Badge">
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
            {badges.map(([v, l]) => <button key={v} type="button" className={`hr-chip ${f.badge === v ? 'hr-chip-on' : ''}`} onClick={() => setF(x => ({ ...x, badge: v }))}>{l}</button>)}
          </div>
        </Field>
        <Field label="Message" required><Textarea value={f.message} onChange={v => setF(x => ({ ...x, message: v }))} rows={3} placeholder="What did they do that made a difference?" /></Field>
        <Check checked={f.kind === 'FEEDBACK'} onChange={v => setF(x => ({ ...x, kind: v ? 'FEEDBACK' : 'KUDOS', is_private: v }))} label="Private feedback instead (only they and their manager see it)" />
      </div>
    </Modal>
  )
}

const APPROVAL_LINKS = {
  leave: ['Leave requests', 'leave/approvals'], regularisation: ['Attendance corrections', 'attendance/team?tab=regularisations'],
  goals: ['Goals to approve', 'performance/team?status=PENDING'],
  reviews: ['Reviews to write', 'performance/reviews'], feedback_requests: ['360° feedback asked of you', 'performance/feedback?box=requests'],
  loans: ['Loan requests', 'payroll/loans'], exits: ['Resignations', 'exits'],
}

export function ApprovalsInbox({ approvals }) {
  const { base } = useHr()
  const navigate = useNavigate()
  const rows = Object.entries(approvals || {}).filter(([k, v]) => v > 0 && APPROVAL_LINKS[k])
  if (!rows.length) return <p style={{ fontSize: 13, color: '#64748b', padding: '6px 0' }}>Nothing waiting for you. 🎉</p>
  return (
    <div style={{ display: 'grid', gap: 8 }}>
      {rows.map(([k, v]) => (
        <button key={k} type="button" onClick={() => navigate(`${base}/${APPROVAL_LINKS[k][1]}`)} className="hr-card-hover"
          style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10, padding: '10px 12px', border: '1px solid #e2e8f0', borderRadius: 10, background: '#fff', cursor: 'pointer', fontFamily: 'inherit' }}>
          <span style={{ fontSize: 13.5, fontWeight: 600, color: '#0f172a' }}>{APPROVAL_LINKS[k][0]}</span>
          <span style={{ display: 'flex', alignItems: 'center', gap: 8 }}><span style={{ background: '#fee4e2', color: '#b42318', fontWeight: 700, fontSize: 12, borderRadius: 10, padding: '2px 9px' }}>{v}</span><Icon d={ic.chevR} size={14} /></span>
        </button>
      ))}
    </div>
  )
}

/**
 * In the ERP every person has a login before HR starts, so a login can be without an employee record.
 * HR staff can connect themselves here ("this employee is me" or "create my record"); everybody else is told to ask HR.
 */
export function LinkMyselfCard() {
  const { can, lookups, me, reloadMe, reloadLookups } = useHr()
  const free = (lookups?.employees || []).filter(e => !e.has_login)
  const [mode, setMode] = useState(null)
  const [pick, setPick] = useState('')
  const [first, ...rest] = (me?.full_name || '').split(' ')
  const [f, setF] = useState({ first_name: first || '', last_name: rest.join(' '), date_of_joining: todayISO(), department: '', designation: '' })
  const [busy, setBusy] = useState(false)
  const chosen = mode || (free.length ? 'pick' : 'create')
  const save = async () => {
    setBusy(true)
    try {
      await run(hr.post('me/setup/', chosen === 'pick' ? { employee: pick } : { create: f }), r => r.detail)
      reloadLookups()
      reloadMe()
    } catch { /* message shown by run() */ } finally { setBusy(false) }
  }
  if (!can('employee.manage')) {
    return (
      <Card title="Your login is not linked to an employee record yet">
        <p style={{ fontSize: 13.5, color: '#334155', lineHeight: 1.6 }}>
          Your attendance, leave, payslips and goals appear here once HR links your ERP login to your employee record
          (HR: <b>People → your record → Login → Link an ERP login</b>). Holidays, kudos and approvals still work.
        </p>
      </Card>
    )
  }
  return (
    <Card title="Set up your own HR record" subtitle="Your ERP login is not linked to an employee yet — do it once and My HR, attendance, leave, pay and goals fill in.">
      <div style={{ display: 'flex', gap: 8, marginBottom: 14, flexWrap: 'wrap' }}>
        <button type="button" className={`hr-btn hr-btn-sm ${chosen === 'pick' ? 'hr-btn-primary' : 'hr-btn-outline'}`} disabled={!free.length} onClick={() => setMode('pick')}>I am already an employee in the list</button>
        <button type="button" className={`hr-btn hr-btn-sm ${chosen === 'create' ? 'hr-btn-primary' : 'hr-btn-outline'}`} onClick={() => setMode('create')}>Create my employee record</button>
      </div>
      {chosen === 'pick' ? (
        <Field label="Which employee are you?" hint="Only employees without a login are listed.">
          <Select value={pick} onChange={setPick} placeholder="Choose…" options={free.map(e => [e.id, `${e.name} · ${e.code}${e.designation ? ` · ${e.designation}` : ''}`])} />
        </Field>
      ) : (
        <div style={{ display: 'grid', gap: 12, gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))' }}>
          <Field label="First name" required><Input value={f.first_name} onChange={v => setF(x => ({ ...x, first_name: v }))} /></Field>
          <Field label="Last name"><Input value={f.last_name} onChange={v => setF(x => ({ ...x, last_name: v }))} /></Field>
          <Field label="Joined on" required><Input type="date" value={f.date_of_joining} onChange={v => setF(x => ({ ...x, date_of_joining: v }))} /></Field>
          <Field label="Department"><Select value={f.department} onChange={v => setF(x => ({ ...x, department: v }))} placeholder="—" options={(lookups?.departments || []).map(d => [d.id, d.name])} /></Field>
          <Field label="Designation"><Select value={f.designation} onChange={v => setF(x => ({ ...x, designation: v }))} placeholder="—" options={(lookups?.designations || []).map(d => [d.id, d.name])} /></Field>
        </div>
      )}
      <div style={{ marginTop: 14 }}>
        <button type="button" className="hr-btn hr-btn-primary" disabled={busy || (chosen === 'pick' ? !pick : !f.first_name || !f.date_of_joining)} onClick={save}>
          {busy ? 'Saving…' : chosen === 'pick' ? 'Link me to this employee' : 'Create my record'}
        </button>
      </div>
    </Card>
  )
}

/** Wraps pages that are about "my" record (attendance, leave, pay, profile): without an employee record they would only spin. */
export function NeedsEmployee({ title, children }) {
  const { me, employee } = useHr()
  if (!me) return <Page><Spinner /></Page>
  if (employee) return children
  return (
    <Page>
      <PageBanner title={title} compact />
      <LinkMyselfCard />
    </Page>
  )
}

// Who may open the HR-staff pages — the same rules as the HR menu (hrNav.jsx). Typing the address of a page that is not
// in your menu used to leave the page spinning or blank; it now says so.
const PAGE_RULES = {
  dashboard: h => h.canAny('employee.view_all', 'reports.view') || h.isManager,
  addEmployee: h => h.can('employee.manage'),
  joining: h => h.canAny('employee.manage', 'employee.view_all'),
  exits: h => h.can('employee.manage') || h.isManager,
  organisation: h => h.can('org.manage'),
  teamAttendance: h => h.isManager || h.can('attendance.view_all'),
  punchRules: h => h.canAny('employee.manage', 'attendance.manage'),
  leaveApprovals: h => h.isManager || h.canAny('leave.view_all', 'leave.approve_all'),
  leaveSetup: h => h.can('leave.manage'),
  payroll: h => h.can('payroll.view'),
  teamPerformance: h => h.isManager || h.can('performance.view_all'),
  settings: h => h.canAny('settings.manage', 'access.manage'),
}

export function HrGate({ rule, title, children }) {
  const h = useHr()
  if (!h.me) return <Page><Spinner /></Page>
  if (PAGE_RULES[rule](h)) return children
  return (
    <Page>
      <PageBanner title={title} compact />
      <Card title="You do not have access to this page">
        <p style={{ fontSize: 13.5, color: '#334155', lineHeight: 1.6 }}>
          This page is for HR, payroll or line managers. If you need it, ask your HR administrator to give your login an HR role
          (HR settings → Users &amp; roles).
        </p>
      </Card>
    </Page>
  )
}
