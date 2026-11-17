// pages/shared/hr/EmployeeProfile.jsx — one person, everything: job & history, personal & statutory, attendance,
// leave, salary, goals & reviews, documents, assets, joining / exit checklist, flight risk. (HR V1)
import { useEffect, useRef, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { ATT, HEALTH_COLOR, HEALTH_LABEL, PRIMARY, decimal, fmtDate, fmtTime, hr, inr, run, todayISO, useHr, useLoad } from './hrCore'
import { CtcCalculator, SalaryBreakup } from './EmployeeForm'
import { Alert, Avatar, Badge, Card, Cols, Empty, EmployeePicker, Field, Grid, Icon, Input, KV, Modal, Page, Pill, Progress, Select, Spinner, Table, Tabs, Textarea } from './hrUI'
import { ic } from './hrIcons'
import { ApplyLeaveModal } from './hrWidgets'
import banner from '../../../assets/dashboard-banner.png'

export default function EmployeeProfile() {
  const { id } = useParams()
  const { base, can, isManager, employee: me, lookups, reloadLookups } = useHr()
  const navigate = useNavigate()
  const { data: e, loading, error, reload } = useLoad(() => hr.get(`employees/${id}/`), [id])
  const { data: o, reload: reloadO } = useLoad(() => hr.get(`employees/${id}/overview/`), [id])
  const [tab, setTab] = useState('overview')
  const [modal, setModal] = useState(null)
  const photoRef = useRef(null)
  const refresh = () => { reload(); reloadO() }
  if (loading && !e) return <Page><Spinner /></Page>
  if (error) return <Page><Alert>{error}</Alert></Page>
  const self = me?.id === e.id
  const hrm = can('employee.manage')

  const uploadPhoto = async file => {
    const fd = new FormData()
    fd.append('photo', file)
    await run(hr.post(`employees/${id}/photo/`, fd), 'Photo updated.')
    refresh()
  }

  return (
    <Page>
      {/* Same banner as Enquiries / Quotations: company image under a dark overlay */}
      <div style={{
        backgroundImage: `linear-gradient(120deg, rgba(11,30,45,0.88), rgba(11,30,45,0.55)), url(${banner})`,
        backgroundSize: 'cover', backgroundPosition: 'center', borderRadius: 16, padding: '28px 32px',
        color: '#fff', marginBottom: 16, boxShadow: '0 6px 24px rgba(11,30,45,0.18)',
      }}>
        <div style={{ display: 'flex', gap: 18, alignItems: 'center', flexWrap: 'wrap' }}>
          <div style={{ position: 'relative' }}>
            <Avatar name={e.full_name} photo={e.photo_url} size={84} color="#2b5876" />
            {(hrm || self) && <>
              <button type="button" onClick={() => photoRef.current.click()} title="Change photo" style={{ position: 'absolute', right: -2, bottom: -2, width: 28, height: 28, borderRadius: 14, border: '2px solid #fff', background: '#12b76a', color: '#fff', cursor: 'pointer', display: 'grid', placeItems: 'center' }}><Icon d={ic.camera} size={14} /></button>
              <input ref={photoRef} type="file" accept="image/*" hidden onChange={ev => ev.target.files[0] && uploadPhoto(ev.target.files[0])} />
            </>}
          </div>
          <div style={{ flex: 1, minWidth: 220 }}>
            <div style={{ display: 'flex', gap: 10, alignItems: 'center', flexWrap: 'wrap' }}>
              <h1 style={{ fontSize: 24, fontWeight: 800 }}>{e.full_name}</h1>
              <Badge status={e.status} label={e.status_label} />
              {e.work_mode === 'FIELD' && <Pill color="#fff" bg="rgba(192,132,252,.35)">Field staff</Pill>}
              {e.punch_rule && e.punch_rule !== 'AUTO' && <Pill color="#fff" bg="rgba(255,255,255,.18)">Punch: {e.punch_rule_label}</Pill>}
            </div>
            <p style={{ color: '#cbd5e1', fontSize: 14, marginTop: 4 }}>{e.designation_name || 'No designation'}{e.department_name ? ` · ${e.department_name}` : ''}{e.location_name ? ` · ${e.location_name}` : ''}</p>
            <div style={{ display: 'flex', gap: 16, flexWrap: 'wrap', marginTop: 10, fontSize: 12.5, color: '#e2e8f0' }}>
              <span>{e.employee_code}</span>
              <span>Joined {fmtDate(e.date_of_joining)}</span>
              {e.manager_name && <span>Reports to <button className="hr-link" style={{ color: '#93c5fd' }} onClick={() => navigate(`${base}/people/${e.reporting_manager}`)}>{e.manager_name}</button></span>}
              {e.work_email && <a href={`mailto:${e.work_email}`} style={{ color: '#93c5fd' }}>{e.work_email}</a>}
              {e.phone && <a href={`tel:${e.phone}`} style={{ color: '#93c5fd' }}>{e.phone}</a>}
            </div>
          </div>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            {hrm && <button className="hr-btn hr-btn-white hr-btn-sm" onClick={() => navigate(`${base}/people/${id}/edit`)}><Icon d={ic.edit} size={14} />Edit</button>}
            {hrm && <button className="hr-btn hr-btn-glass hr-btn-sm" onClick={() => setModal('job')}>Promote / transfer</button>}
            {hrm && e.employment_type === 'PROBATION' && <button className="hr-btn hr-btn-glass hr-btn-sm" onClick={() => setModal('confirm')}>Confirm</button>}
            {hrm && <button className="hr-btn hr-btn-glass hr-btn-sm" onClick={() => setModal('login')}>{e.username ? 'Login' : 'Link / create login'}</button>}
            {(hrm || isManager) && e.status === 'ACTIVE' && !self && <button className="hr-btn hr-btn-glass hr-btn-sm" onClick={() => setModal('exit')}>Record resignation</button>}
          </div>
        </div>
      </div>

      <Tabs value={tab} onChange={setTab} tabs={[
        { value: 'overview', label: 'Overview' }, { value: 'personal', label: 'Personal & statutory' },
        o?.attendance && { value: 'attendance', label: 'Attendance' }, o?.balances && { value: 'leave', label: 'Leave' },
        o?.salary && { value: 'pay', label: 'Salary' }, o?.goals && { value: 'performance', label: 'Goals & reviews' },
        o?.documents && { value: 'documents', label: 'Documents', count: o.documents.length },
        { value: 'assets', label: 'Assets' },
        o?.checklist?.length > 0 && { value: 'checklist', label: 'Joining / exit' },
      ]} />

      {!o && <Spinner />}
      {o && tab === 'overview' && (
        <Cols cols="2:1" gap={16}>
          <div style={{ display: 'grid', gap: 16, alignContent: 'start' }}>
            <Card title="Job">
              <KV items={[['Designation', e.designation_name], ['Department', e.department_name], ['Grade', e.grade_code], ['Location', e.location_name],
                ['Reports to', e.manager_name], ['Shift', e.shift_name], ['Employment type', lookups?.choices?.employment_type?.find(c => c[0] === e.employment_type)?.[1]],
                ['Work mode', lookups?.choices?.work_mode?.find(c => c[0] === e.work_mode)?.[1]], ['Punch in / out', e.punch_rule_label], ['Joined', fmtDate(e.date_of_joining)],
                ['Probation ends', e.probation_end_date ? fmtDate(e.probation_end_date) : ''], ['Confirmed', e.confirmation_date ? fmtDate(e.confirmation_date) : ''],
                ['Notice period', `${e.notice_period_days} days`], e.date_of_exit && ['Last working day', fmtDate(e.date_of_exit)]]} />
            </Card>
            {o.separation && (
              <Alert tone="warn" title={`${o.separation.kind_label} — ${o.separation.status_label}`}>
                Submitted {fmtDate(o.separation.submitted_on)} · last working day {fmtDate(o.separation.last_working_day)} · reason: {o.separation.reason_label}
              </Alert>
            )}
            {e.reportees?.length > 0 && (
              <Card title={`Team (${e.reportees.length} direct)`}>
                <Grid min={200} gap={8}>
                  {e.reportees.map(r => (
                    <div key={r.id} onClick={() => navigate(`${base}/people/${r.id}`)} style={{ display: 'flex', gap: 10, alignItems: 'center', padding: 8, border: '1px solid #eef2f6', borderRadius: 10, cursor: 'pointer' }}>
                      <Avatar name={r.name} size={30} /><span><b style={{ fontSize: 13 }}>{r.name}</b><span style={{ display: 'block', fontSize: 11.5, color: '#64748b' }}>{r.designation}</span></span>
                    </div>
                  ))}
                </Grid>
              </Card>
            )}
            <Card title="Job history" subtitle="Every change, with who made it">
              {o.events.length === 0 && <p style={{ fontSize: 13, color: '#64748b' }}>No history yet.</p>}
              <div style={{ position: 'relative', paddingLeft: 18 }}>
                {o.events.length > 0 && <div style={{ position: 'absolute', left: 5, top: 4, bottom: 4, width: 2, background: '#e2e8f0' }} />}
                {o.events.map(ev => (
                  <div key={ev.id} style={{ position: 'relative', paddingBottom: 14 }}>
                    <span style={{ position: 'absolute', left: -17, top: 3, width: 10, height: 10, borderRadius: 5, background: ev.kind === 'SEPARATED' ? '#dc2626' : ev.kind === 'INCREMENT' ? '#2E9E4A' : PRIMARY, border: '2px solid #fff' }} />
                    <div style={{ fontSize: 13, fontWeight: 700 }}>{ev.kind_label} <span style={{ fontWeight: 400, color: '#64748b' }}>· {fmtDate(ev.effective_date)}</span></div>
                    <div style={{ fontSize: 12.5, color: '#475569', marginTop: 2 }}>
                      {ev.kind === 'INCREMENT' ? `CTC ${inr(ev.details.from)} → ${inr(ev.details.to)}${ev.details.pct ? ` (${Number(ev.details.pct) >= 0 ? '+' : ''}${Number(ev.details.pct).toFixed(1)}%)` : ''}` : Object.entries(ev.details || {}).map(([k, v]) => (typeof v === 'object' && v ? `${k.replace(/_/g, ' ')}: ${v.from || '—'} → ${v.to || '—'}` : `${k.replace(/_/g, ' ')}: ${v}`)).join(' · ')}
                    </div>
                    {ev.note && <div style={{ fontSize: 12.5, color: '#64748b', fontStyle: 'italic' }}>{ev.note}</div>}
                    {ev.by && <div style={{ fontSize: 11, color: '#94a3b8' }}>by {ev.by}</div>}
                  </div>
                ))}
              </div>
            </Card>
          </div>
          <div style={{ display: 'grid', gap: 16, alignContent: 'start' }}>
            {o.risk && (
              <Card title="Flight risk" subtitle="Signals HR already has">
                <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                  <div style={{ fontSize: 32, fontWeight: 800, color: o.risk.level === 'HIGH' ? '#C2185B' : o.risk.level === 'MEDIUM' ? '#E8710A' : '#2E9E4A' }}>{o.risk.score}</div>
                  <Badge status={o.risk.level} label={`${o.risk.level.toLowerCase()} risk`} />
                </div>
                <ul style={{ margin: '10px 0 0', paddingLeft: 18, fontSize: 12.5, color: '#475569', display: 'grid', gap: 4 }}>
                  {o.risk.reasons.length ? o.risk.reasons.map((r, i) => <li key={i}>{r}</li>) : <li>No warning signs.</li>}
                </ul>
              </Card>
            )}
            {o.balances && (
              <Card title="Leave balance">
                {o.balances.filter(b => b.applicable && (Number(b.credited) || Number(b.balance))).map(b => (
                  <div key={b.leave_type} style={{ display: 'flex', justifyContent: 'space-between', padding: '5px 0', fontSize: 13 }}>
                    <span><span style={{ display: 'inline-block', width: 8, height: 8, borderRadius: 4, background: b.color, marginRight: 7 }} />{b.name}</span><b>{decimal(b.balance)}</b>
                  </div>
                ))}
              </Card>
            )}
            {o.kudos?.length > 0 && (
              <Card title="Kudos">
                {o.kudos.slice(0, 4).map(k => <div key={k.id} style={{ fontSize: 12.5, padding: '6px 0', borderBottom: '1px solid #f1f5f9' }}><b style={{ color: '#7c3aed' }}>{k.badge_label || 'Kudos'}</b> from {k.giver_name}<div style={{ color: '#475569' }}>{k.message}</div></div>)}
              </Card>
            )}
          </div>
        </Cols>
      )}

      {o && tab === 'personal' && (
        <Cols cols="1:1" gap={16}>
          <Card title="Personal">
            <KV items={[['Gender', lookups?.choices?.gender?.find(c => c[0] === e.gender)?.[1]], ['Date of birth', fmtDate(e.date_of_birth)], ['Marital status', e.marital_status],
              ['Blood group', e.blood_group], ['Personal e-mail', e.personal_email], ['Mobile', e.phone], ['Current address', e.current_address], ['Permanent address', e.permanent_address],
              ['City', e.city], ['Emergency contact', e.emergency_name ? `${e.emergency_name} (${e.emergency_relation}) ${e.emergency_phone}` : '']]} />
          </Card>
          <Card title="Statutory & bank" subtitle={e.sensitive_masked ? 'Numbers are partly hidden — only HR and payroll see them in full.' : undefined}>
            <KV items={[['PAN', e.pan], ['Aadhaar', e.aadhaar], ['UAN', e.uan], ['ESI number', e.esi_number], ['Tax regime', e.tax_regime === 'OLD' ? 'Old regime' : 'New regime'],
              ['PF / ESI / PT', [e.pf_applicable && 'PF', e.esi_applicable && 'ESI', e.pt_applicable && 'PT'].filter(Boolean).join(' · ')],
              ['Paid by', e.payment_mode], ['Bank', e.bank_name], ['Account', e.bank_account], ['IFSC', e.bank_ifsc]]} />
          </Card>
        </Cols>
      )}

      {o && tab === 'attendance' && <AttendanceStrip rows={o.attendance} />}

      {o && tab === 'leave' && (
        <Card title="Leave balances" actions={(hrm || isManager || self) && <button className="hr-btn hr-btn-primary hr-btn-sm" onClick={() => setModal('leave')}><Icon d={ic.plus} size={14} />Apply leave{!self ? ' for them' : ''}</button>}>
          <Table rows={o.balances.filter(b => b.applicable)} rowKey={b => b.leave_type} columns={[
            { key: 'name', label: 'Leave type', render: b => <span><span style={{ display: 'inline-block', width: 9, height: 9, borderRadius: 5, background: b.color, marginRight: 8 }} />{b.name}</span> },
            { key: 'credited', label: 'Credited', align: 'right', render: b => decimal(b.credited) }, { key: 'taken', label: 'Taken', align: 'right', render: b => decimal(b.taken) },
            { key: 'pending', label: 'Waiting', align: 'right', render: b => decimal(b.pending) },
            { key: 'balance', label: 'Balance', align: 'right', render: b => <b>{b.unlimited ? '∞' : decimal(b.balance)}</b> },
          ]} />
        </Card>
      )}

      {o && tab === 'pay' && (
        <div style={{ display: 'grid', gap: 16 }}>
          {o.salary.length === 0 && <Card><Empty title="No salary set yet" action={can('payroll.run') && <button className="hr-btn hr-btn-primary" onClick={() => setModal('salary')}>Set salary</button>} /></Card>}
          {o.salary.map((s, i) => (
            <Card key={s.id} title={`${inr(s.ctc_annual)} a year${i === 0 ? ' (current)' : ''}`}
              subtitle={`${s.reason_label} · from ${fmtDate(s.effective_from)} · ${s.structure_name}${s.increment_pct ? ` · +${s.increment_pct}%` : ''}${s.by ? ` · by ${s.by}` : ''}`}
              actions={i === 0 && can('payroll.run') && <button className="hr-btn hr-btn-primary hr-btn-sm" onClick={() => setModal('salary')}>Revise salary</button>}>
              {i === 0 ? <SalaryBreakup lines={s.breakup} gross={s.gross_monthly} /> : <p style={{ fontSize: 13, color: '#64748b' }}>Gross {inr(s.gross_monthly)} / month{s.note ? ` · ${s.note}` : ''}</p>}
            </Card>
          ))}
        </div>
      )}

      {o && tab === 'performance' && (
        <Cols cols="2:1" gap={16}>
          <Card title="Goals" padded={false}>
            <Table rows={o.goals} onRow={g => navigate(`${base}/performance${self ? '' : '/team'}?goal=${g.id}`)} empty="No goals." columns={[
              { key: 'title', label: 'Goal', render: g => <span><b>{g.title}</b><span style={{ display: 'block', fontSize: 11.5, color: '#64748b' }}>{g.cycle_name} · weight {Number(g.weight)}%</span></span> },
              { key: 'p', label: 'Progress', render: g => <div style={{ minWidth: 120 }}><Progress value={Math.min(100, g.progress)} color={HEALTH_COLOR[g.health]} /><span style={{ fontSize: 11.5, color: HEALTH_COLOR[g.health], fontWeight: 700 }}>{Number(g.progress).toFixed(0)}% · {HEALTH_LABEL[g.health]}</span></div> },
            ]} />
          </Card>
          <Card title="Reviews">
            {o.appraisals.length === 0 && <p style={{ fontSize: 13, color: '#64748b' }}>No reviews yet.</p>}
            {o.appraisals.map(a => (
              <div key={a.id} onClick={() => navigate(`${base}/performance/reviews/${a.id}`)} style={{ padding: '10px 0', borderBottom: '1px solid #f1f5f9', cursor: 'pointer' }}>
                <b style={{ fontSize: 13 }}>{a.cycle_name}</b>
                <div style={{ display: 'flex', gap: 8, alignItems: 'center', marginTop: 4 }}><Badge status={a.status} label={a.status_label} small />{a.final_rating && <Pill color="#92400e" bg="#fef3c7">★ {a.final_rating}</Pill>}</div>
              </div>
            ))}
          </Card>
        </Cols>
      )}

      {o && tab === 'documents' && <Documents id={id} docs={o.documents} onChange={reloadO} canVerify={hrm} />}

      {o && tab === 'assets' && (
        <Card title="Company assets with them" padded={false}>
          <Table rows={o.assets} empty="No assets." columns={[{ key: 'asset_code', label: 'Code' }, { key: 'name', label: 'Asset' }, { key: 'kind_label', label: 'Kind' }, { key: 'on', label: 'Since', render: a => fmtDate(a.assigned_on) }]} />
        </Card>
      )}

      {o && tab === 'checklist' && <Checklist tasks={o.checklist} onChange={reloadO} />}

      <JobModal open={modal === 'job'} e={e} onClose={() => setModal(null)} onDone={() => { refresh(); reloadLookups() }} lookups={lookups} />
      <ConfirmModal open={modal === 'confirm'} e={e} onClose={() => setModal(null)} onDone={refresh} />
      <LoginModal open={modal === 'login'} e={e} onClose={() => setModal(null)} onDone={refresh} />
      <ExitModal open={modal === 'exit'} e={e} onClose={() => setModal(null)} onDone={refresh} lookups={lookups} />
      <SalaryModal open={modal === 'salary'} e={e} current={o?.salary?.[0]} onClose={() => setModal(null)} onDone={reloadO} lookups={lookups} />
      <ApplyLeaveModal open={modal === 'leave'} employee={e.id} onClose={() => setModal(null)} onDone={reloadO} />
    </Page>
  )
}

function AttendanceStrip({ rows }) {
  return (
    <Card title="Last 5 weeks" subtitle="Hover a day for details">
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, minmax(0, 1fr))', gap: 6, maxWidth: 640 }}>
        {['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map(d => <div key={d} style={{ fontSize: 11, color: '#64748b', textAlign: 'center', fontWeight: 600 }}>{d}</div>)}
        {rows.length > 0 && Array.from({ length: (new Date(`${rows[0].date}T00:00`).getDay() + 6) % 7 }).map((_, i) => <div key={`b${i}`} />)}
        {rows.map(r => {
          const s = ATT[r.status] || ATT.A
          return (
            <div key={r.date} title={`${fmtDate(r.date)} — ${r.status_label}${r.first_in ? ` · in ${fmtTime(r.first_in)}` : ''}${r.last_out ? ` · out ${fmtTime(r.last_out)}` : ''}${r.remarks ? ` · ${r.remarks}` : ''}`}
              style={{ background: s.bg, color: s.color, borderRadius: 8, padding: '8px 4px', textAlign: 'center', border: `1px solid ${s.color}22` }}>
              <div style={{ fontSize: 13, fontWeight: 700 }}>{new Date(`${r.date}T00:00`).getDate()}</div>
              <div style={{ fontSize: 10.5, fontWeight: 700 }}>{r.status}</div>
            </div>
          )
        })}
      </div>
      <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap', marginTop: 14 }}>
        {Object.entries(ATT).filter(([k]) => k !== 'NJ').map(([k, v]) => <span key={k} style={{ fontSize: 11.5, color: v.color, fontWeight: 600 }}><span style={{ display: 'inline-block', width: 9, height: 9, borderRadius: 3, background: v.bg, border: `1px solid ${v.color}`, marginRight: 4 }} />{k} {v.label}</span>)}
      </div>
    </Card>
  )
}

function Documents({ id, docs, onChange, canVerify }) {
  const { lookups } = useHr()
  const [f, setF] = useState({ kind: 'ID_PROOF', title: '', expiry_date: '' })
  const [file, setFile] = useState(null)
  const upload = async () => {
    const fd = new FormData()
    Object.entries(f).forEach(([k, v]) => v && fd.append(k, v))
    fd.append('file', file)
    await run(hr.post(`employees/${id}/documents/`, fd), 'Uploaded.')
    setFile(null)
    setF({ kind: 'ID_PROOF', title: '', expiry_date: '' })
    onChange()
  }
  return (
    <Cols cols="2:1" gap={16}>
      <Card title="Documents" padded={false}>
        <Table rows={docs} empty="No documents yet." columns={[
          { key: 'title', label: 'Document', render: d => <a className="hr-link" href={d.file_url} target="_blank" rel="noreferrer">{d.title}</a> },
          { key: 'kind_label', label: 'Kind' }, { key: 'exp', label: 'Expires', render: d => (d.expiry_date ? fmtDate(d.expiry_date) : '—') },
          { key: 'v', label: 'Verified', render: d => (d.verified ? <Pill color="#067647" bg="#ecfdf3">Verified</Pill> : canVerify ? <button className="hr-btn hr-btn-outline hr-btn-sm" onClick={async () => { await run(hr.patch(`documents/${d.id}/`, { verified: true }), 'Verified.'); onChange() }}>Verify</button> : 'No') },
          { key: 'by', label: 'Uploaded', render: d => `${fmtDate(d.uploaded_at)} · ${d.uploaded_by_name}` },
        ]} />
      </Card>
      <Card title="Upload">
        <div style={{ display: 'grid', gap: 12 }}>
          <Field label="Kind"><Select value={f.kind} onChange={v => setF(x => ({ ...x, kind: v }))} options={lookups?.choices?.document || []} /></Field>
          <Field label="Title"><Input value={f.title} onChange={v => setF(x => ({ ...x, title: v }))} placeholder="e.g. PAN card" /></Field>
          <Field label="Expiry date" hint="Passport, visa, licence…"><Input type="date" value={f.expiry_date} onChange={v => setF(x => ({ ...x, expiry_date: v }))} /></Field>
          <Field label="File"><input type="file" className="hr-input" onChange={ev => setFile(ev.target.files[0])} /></Field>
          <button className="hr-btn hr-btn-primary" disabled={!file} onClick={upload}><Icon d={ic.upload} />Upload</button>
        </div>
      </Card>
    </Cols>
  )
}

export function Checklist({ tasks, onChange }) {
  const groups = { ONBOARDING: 'Joining checklist', OFFBOARDING: 'Exit checklist' }
  return (
    <div style={{ display: 'grid', gap: 16 }}>
      {Object.entries(groups).map(([k, label]) => {
        const list = tasks.filter(t => t.kind === k)
        if (!list.length) return null
        const done = list.filter(t => t.done).length
        return (
          <Card key={k} title={label} subtitle={`${done} of ${list.length} done`}>
            <div style={{ marginBottom: 12 }}><Progress value={done} max={list.length} color="#2E9E4A" /></div>
            {list.map(t => (
              <div key={t.id} style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '8px 0', borderBottom: '1px solid #f1f5f9' }}>
                <input type="checkbox" checked={t.done} style={{ width: 17, height: 17, accentColor: '#2E9E4A' }}
                  onChange={async ev => { await run(hr.post('checklist/', { id: t.id, done: ev.target.checked })); onChange() }} />
                <span style={{ flex: 1, fontSize: 13.5, textDecoration: t.done ? 'line-through' : 'none', color: t.done ? '#94a3b8' : '#0f172a' }}>{t.title}</span>
                <Pill>{t.owner_label}</Pill>
                <span style={{ fontSize: 12, color: !t.done && t.due_date && t.due_date < todayISO() ? '#b42318' : '#64748b', minWidth: 70, textAlign: 'right' }}>{t.done ? `✓ ${t.done_by_name}` : fmtDate(t.due_date, { noYear: true })}</span>
              </div>
            ))}
          </Card>
        )
      })}
    </div>
  )
}

function JobModal({ open, e, onClose, onDone, lookups }) {
  const [f, setF] = useState({})
  useEffect(() => {
    if (open) setF({ department: e.department || '', designation: e.designation || '', grade: e.grade || '', location: e.location || '', reporting_manager: e.reporting_manager || '', work_mode: e.work_mode, effective_date: todayISO(), note: '', kind: '' })
  }, [open, e])
  if (!open || !f.effective_date) return null
  const set = k => v => setF(x => ({ ...x, [k]: v }))
  return (
    <Modal open onClose={onClose} title="Promote, transfer or change manager" subtitle="Saved in the job history; the employee is notified."
      footer={<><button className="hr-btn hr-btn-outline" onClick={onClose}>Cancel</button><button className="hr-btn hr-btn-primary" onClick={async () => { await run(hr.post(`employees/${e.id}/job/`, f), 'Job details updated.'); onDone(); onClose() }}>Save change</button></>}>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 12 }}>
        <Field label="Type of change"><Select value={f.kind} onChange={set('kind')} placeholder="Work it out for me" options={[['PROMOTED', 'Promotion'], ['TRANSFERRED', 'Transfer'], ['REDESIGNATED', 'Designation change'], ['MANAGER_CHANGE', 'Manager change']]} /></Field>
        <Field label="Effective from"><Input type="date" value={f.effective_date} onChange={set('effective_date')} /></Field>
        <Field label="Department"><Select value={f.department} onChange={set('department')} placeholder="—" options={lookups?.departments || []} /></Field>
        <Field label="Designation"><Select value={f.designation} onChange={set('designation')} placeholder="—" options={lookups?.designations || []} /></Field>
        <Field label="Grade"><Select value={f.grade} onChange={set('grade')} placeholder="—" options={lookups?.grades || []} /></Field>
        <Field label="Location"><Select value={f.location} onChange={set('location')} placeholder="—" options={lookups?.locations || []} /></Field>
        <Field label="Reports to"><EmployeePicker value={f.reporting_manager} onChange={set('reporting_manager')} filter={x => x.id !== e.id} /></Field>
        <Field label="Work mode"><Select value={f.work_mode} onChange={set('work_mode')} options={lookups?.choices?.work_mode || []} /></Field>
      </div>
      <Field label="Note" style={{ marginTop: 12 }}><Textarea rows={2} value={f.note} onChange={set('note')} /></Field>
      <p style={{ fontSize: 12.5, color: '#64748b', marginTop: 10 }}>For a pay change with the promotion, use Salary → Revise salary.</p>
    </Modal>
  )
}

function ConfirmModal({ open, e, onClose, onDone }) {
  const [d, setD] = useState(todayISO())
  const [note, setNote] = useState('')
  return (
    <Modal open={open} onClose={onClose} title={`Confirm ${e.first_name}'s employment`}
      footer={<><button className="hr-btn hr-btn-outline" onClick={onClose}>Cancel</button><button className="hr-btn hr-btn-success" onClick={async () => { await run(hr.post(`employees/${e.id}/confirm/`, { date: d, note }), 'Confirmed.'); onDone(); onClose() }}>Confirm</button></>}>
      <div style={{ display: 'grid', gap: 12 }}>
        <Field label="Confirmed from"><Input type="date" value={d} onChange={setD} /></Field>
        <Field label="Message to the employee"><Textarea rows={2} value={note} onChange={setNote} /></Field>
      </div>
    </Modal>
  )
}

function LoginModal({ open, e, onClose, onDone }) {
  const [u, setU] = useState('')
  const [p, setP] = useState('')
  // In the ERP the person usually has a login already: link it instead of making a second one
  const [mode, setMode] = useState('link')
  const [linkTo, setLinkTo] = useState('')
  const [logins, setLogins] = useState(null)
  useEffect(() => {
    if (!open || e.username) return
    hr.get('logins/').then(rows => setLogins(rows.filter(r => !r.employee && r.active))).catch(() => setLogins([]))
  }, [open, e.username])
  const linking = !e.username && mode === 'link'
  const submit = async () => {
    const body = e.username ? { reset: true, password: p } : linking ? { link_user: Number(linkTo) } : { username: u, password: p }
    await run(hr.post(`employees/${e.id}/login/`, body), r => r.detail)
    onDone()
    onClose()
  }
  return (
    <Modal open={open} onClose={onClose} title={e.username ? `Login: ${e.username}` : 'Login for this employee'}
      footer={<>
        {e.username && <button className="hr-btn hr-btn-danger" style={{ marginRight: 'auto' }} onClick={async () => { await run(hr.del(`employees/${e.id}/login/`), r => r.detail); onDone(); onClose() }}>Switch login on / off</button>}
        <button className="hr-btn hr-btn-outline" onClick={onClose}>Cancel</button>
        <button className="hr-btn hr-btn-primary" disabled={linking ? !linkTo : (p.length < 8 || (!e.username && !u))} onClick={submit}>
          {e.username ? 'Reset password' : linking ? 'Link login' : 'Create login'}</button></>}>
      <div style={{ display: 'grid', gap: 12 }}>
        {!e.username && (
          <div style={{ display: 'flex', gap: 8 }}>
            <button type="button" className={`hr-btn hr-btn-sm ${mode === 'link' ? 'hr-btn-primary' : 'hr-btn-outline'}`} onClick={() => setMode('link')}>Link an existing ERP login</button>
            <button type="button" className={`hr-btn hr-btn-sm ${mode === 'create' ? 'hr-btn-primary' : 'hr-btn-outline'}`} onClick={() => setMode('create')}>Create a new login</button>
          </div>
        )}
        {linking ? (
          <Field label="ERP login" hint={logins && !logins.length ? 'Every ERP login is already linked to an employee.' : 'Logins of this company that are not linked to an employee yet.'}>
            <Select value={linkTo} onChange={setLinkTo} placeholder={logins ? 'Choose a login…' : 'Loading…'}
              options={(logins || []).map(r => [r.user_id, `${r.name} (${r.username}) · ${r.erp_role}`])} />
          </Field>
        ) : <>
          {!e.username && <Field label="Username"><Input value={u} onChange={setU} placeholder={`${e.first_name}.${e.last_name}`.toLowerCase()} /></Field>}
          <Field label={e.username ? 'New password' : 'Password'} hint="At least 8 characters. Share it privately and ask them to change it."><Input value={p} onChange={setP} /></Field>
        </>}
      </div>
    </Modal>
  )
}

function ExitModal({ open, e, onClose, onDone, lookups }) {
  const [f, setF] = useState({ kind: 'RESIGNATION', reason_category: 'BETTER_OPPORTUNITY', reason: '', submitted_on: todayISO() })
  return (
    <Modal open={open} onClose={onClose} title={`Record resignation / exit — ${e.full_name}`}
      footer={<><button className="hr-btn hr-btn-outline" onClick={onClose}>Cancel</button><button className="hr-btn hr-btn-danger" onClick={async () => { await run(hr.post('exits/', { ...f, employee: e.id }), 'Recorded. Approve it under People → Resignations.'); onDone(); onClose() }}>Record</button></>}>
      <div style={{ display: 'grid', gap: 12 }}>
        <Field label="Type"><Select value={f.kind} onChange={v => setF(x => ({ ...x, kind: v }))} options={lookups?.choices?.separation_kind || []} /></Field>
        <Field label="Main reason"><Select value={f.reason_category} onChange={v => setF(x => ({ ...x, reason_category: v }))} options={lookups?.choices?.separation_reason || []} /></Field>
        <Field label="Submitted on"><Input type="date" value={f.submitted_on} onChange={v => setF(x => ({ ...x, submitted_on: v }))} /></Field>
        <Field label="Details"><Textarea rows={3} value={f.reason} onChange={v => setF(x => ({ ...x, reason: v }))} /></Field>
      </div>
    </Modal>
  )
}

function SalaryModal({ open, e, current, onClose, onDone }) {
  const [s, setS] = useState(null)
  useEffect(() => {
    if (open) setS({ ctc_annual: current?.ctc_annual ? Number(current.ctc_annual) : '', structure: current?.structure || '', effective_from: todayISO(), reason: current ? 'INCREMENT' : 'JOINING', note: '' })
  }, [open, current])
  if (!open || !s) return null
  const inc = current && s.ctc_annual ? ((Number(s.ctc_annual) - Number(current.ctc_annual)) / Number(current.ctc_annual)) * 100 : null
  return (
    <Modal open onClose={onClose} title={current ? 'Revise salary' : 'Set salary'} width={680}
      footer={<><button className="hr-btn hr-btn-outline" onClick={onClose}>Cancel</button><button className="hr-btn hr-btn-primary" disabled={!s.ctc_annual} onClick={async () => { await run(hr.post(`employees/${e.id}/salary/`, s), 'Salary saved.'); onDone(); onClose() }}>Save</button></>}>
      <div style={{ display: 'grid', gap: 12 }}>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))', gap: 12 }}>
          <Field label="Effective from"><Input type="date" value={s.effective_from} onChange={v => setS(x => ({ ...x, effective_from: v }))} /></Field>
          <Field label="Reason"><Select value={s.reason} onChange={v => setS(x => ({ ...x, reason: v }))} options={[['JOINING', 'Joining'], ['INCREMENT', 'Annual increment'], ['PROMOTION', 'Promotion'], ['CONFIRMATION', 'Confirmation'], ['MARKET', 'Market correction'], ['CORRECTION', 'Correction']]} /></Field>
        </div>
        {inc !== null && <Alert tone={inc >= 0 ? 'info' : 'warn'}>{inc >= 0 ? '+' : ''}{inc.toFixed(1)}% compared with the current {inr(current.ctc_annual)}.</Alert>}
        <CtcCalculator ctc={s.ctc_annual} structure={s.structure} employee={e.id} onChange={v => setS(x => ({ ...x, ...v }))} />
        <Field label="Note"><Input value={s.note} onChange={v => setS(x => ({ ...x, note: v }))} /></Field>
        <p style={{ fontSize: 12.5, color: '#64748b' }}>The new salary applies from the effective date.</p>
      </div>
    </Modal>
  )
}
