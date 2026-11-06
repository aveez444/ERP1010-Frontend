// pages/shared/hr/Lifecycle.jsx — joining & exit checklists, resignations (People section, HR V1).
import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { PRIMARY, fmtDate, hr, run, useHr, useLoad } from './hrCore'
import { Checklist } from './EmployeeProfile'
import { Avatar, Badge, Card, Check, Cols, Drawer, Empty, Field, Input, KV, Page, PageBanner, Progress, Spinner, Table } from './hrUI'

export function Onboarding() {
  const { base } = useHr()
  const navigate = useNavigate()
  const { data, loading } = useLoad(() => hr.get('onboarding/'), [])
  const [sel, setSel] = useState(null)
  const { data: tasks, reload } = useLoad(() => (sel ? hr.get('checklist/', { employee: sel.employee }) : Promise.resolve(null)), [sel?.employee])
  const Row = ({ r, kind }) => (
    <div onClick={() => setSel(r)} className="hr-card-hover" style={{ display: 'flex', gap: 12, alignItems: 'center', padding: 12, border: '1px solid #e2e8f0', borderRadius: 12, cursor: 'pointer', background: sel?.employee === r.employee ? '#eff6ff' : '#fff' }}>
      <Avatar name={r.name} size={36} />
      <div style={{ flex: 1, minWidth: 0 }}>
        <b style={{ fontSize: 13.5 }}>{r.name}</b><div style={{ fontSize: 12, color: '#64748b' }}>{r.designation} · {kind === 'join' ? 'joins' : 'leaves'} {fmtDate(r.date)}</div>
        <div style={{ marginTop: 6 }}><Progress value={r.done} max={r.total || 1} color={r.overdue ? '#E8710A' : '#2E9E4A'} height={6} /></div>
      </div>
      <div style={{ textAlign: 'right', fontSize: 12 }}><b>{r.done}/{r.total}</b>{r.overdue > 0 && <div style={{ color: '#b42318' }}>{r.overdue} overdue</div>}</div>
    </div>
  )
  return (
    <Page>
      <PageBanner title="Joining & exits" compact subtitle="Checklists so nothing is forgotten — documents, laptop, ID card, PF nomination … and the exit clearance." />
      {loading ? <Spinner /> : (
        <Cols cols="1:1" gap={16}>
          <div style={{ display: 'grid', gap: 16, alignContent: 'start' }}>
            <Card title="Joining" subtitle={`${data.joiners.length} recent / upcoming joiner(s)`}><div style={{ display: 'grid', gap: 8 }}>{data.joiners.map(r => <Row key={r.employee} r={r} kind="join" />)}{!data.joiners.length && <Empty title="No joiners" />}</div></Card>
            <Card title="Leaving" subtitle={`${data.leavers.length} serving notice`}><div style={{ display: 'grid', gap: 8 }}>{data.leavers.map(r => <Row key={r.employee} r={r} kind="leave" />)}{!data.leavers.length && <Empty title="Nobody is leaving" />}</div></Card>
          </div>
          <div>
            {sel ? <>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}><h3 style={{ color: PRIMARY }}>{sel.name}</h3><button className="hr-btn hr-btn-outline hr-btn-sm" onClick={() => navigate(`${base}/people/${sel.employee}`)}>Open profile</button></div>
              {tasks ? <Checklist tasks={tasks} onChange={reload} /> : <Spinner />}
            </> : <Card><Empty title="Pick a person" message="Their checklist opens here." /></Card>}
          </div>
        </Cols>
      )}
    </Page>
  )
}

export function Exits() {
  const { can, base } = useHr()
  const navigate = useNavigate()
  const [status, setStatus] = useState('')
  const { data, reload } = useLoad(() => hr.get('exits/', { status }), [status])
  const [sel, setSel] = useState(null)
  const hrm = can('employee.manage')
  return (
    <Page>
      <PageBanner title="Resignations & exits" compact subtitle="Manager accepts → HR approves (notice starts) → exit checklist → final settlement → exit completed (login switched off)." />
      <Card padded={false}>
        <div style={{ padding: 12, borderBottom: '1px solid #e2e8f0', display: 'flex', gap: 6, flexWrap: 'wrap' }}>
          {[['', 'All'], ['SUBMITTED', 'Waiting for manager'], ['MANAGER_APPROVED', 'Waiting for HR'], ['APPROVED', 'Serving notice'], ['COMPLETED', 'Completed'], ['WITHDRAWN', 'Withdrawn']].map(([v, l]) => <button key={v} className={`hr-chip ${status === v ? 'hr-chip-on' : ''}`} onClick={() => setStatus(v)}>{l}</button>)}
        </div>
        <Table rows={data} onRow={setSel} empty="No resignations." columns={[
          { key: 'e', label: 'Employee', render: s => <span><b>{s.employee_name}</b><span style={{ display: 'block', fontSize: 11.5, color: '#64748b' }}>{s.designation}</span></span> },
          { key: 'k', label: 'Type', render: s => s.kind_label }, { key: 'r', label: 'Reason', render: s => s.reason_label },
          { key: 'sub', label: 'Submitted', render: s => fmtDate(s.submitted_on) }, { key: 'lwd', label: 'Last day', render: s => fmtDate(s.last_working_day) },
          { key: 'c', label: 'Checklist', render: s => (s.checklist_done.total ? `${s.checklist_done.done}/${s.checklist_done.total}` : '—') },
          { key: 's', label: 'Status', render: s => <Badge status={s.status} label={s.status_label} small /> },
        ]} />
      </Card>
      {sel && (
        <Drawer open onClose={() => setSel(null)} title={sel.employee_name} subtitle={`${sel.kind_label} · ${sel.status_label}`}
          footer={<>
            {(hrm ? ['SUBMITTED', 'MANAGER_APPROVED'] : ['SUBMITTED']).includes(sel.status) && <>
              <button className="hr-btn hr-btn-danger" onClick={async () => { const note = window.prompt('Note for the employee?'); if (note !== null) { const r = await run(hr.post(`exits/${sel.id}/decide/`, { approve: false, note }), 'Not accepted.'); setSel(r); reload() } }}>Not accept</button>
              <button className="hr-btn hr-btn-success" onClick={async () => { const r = await run(hr.post(`exits/${sel.id}/decide/`, { approve: true, last_working_day: sel.last_working_day, notice_waived: sel.notice_waived }), hrm ? 'Approved — notice period started, exit checklist created.' : 'Accepted — sent to HR.'); setSel(r); reload() }}>{hrm ? 'Approve' : 'Accept'}</button>
            </>}
            {sel.status === 'APPROVED' && hrm && <>
              <button className="hr-btn hr-btn-outline" onClick={() => navigate(`${base}/payroll/settlements`)}>Full & final</button>
              <button className="hr-btn hr-btn-primary" onClick={async () => { const r = await run(hr.post(`exits/${sel.id}/complete/`, { exit_interview: sel.exit_interview, rehire_eligible: sel.rehire_eligible }), 'Exit completed — login switched off.'); setSel(r); reload() }}>Complete exit</button>
            </>}
            {!['COMPLETED', 'WITHDRAWN', 'REJECTED'].includes(sel.status) && <button className="hr-btn hr-btn-ghost" onClick={async () => { const r = await run(hr.post(`exits/${sel.id}/withdraw/`), 'Withdrawn.'); setSel(r); reload() }}>Withdrawn</button>}
          </>}>
          <div style={{ display: 'grid', gap: 14 }}>
            <KV items={[['Reason', sel.reason_label], ['Submitted', fmtDate(sel.submitted_on)], ['Notice period', `${sel.notice_days} days`], ['Requested last day', fmtDate(sel.requested_lwd)]]} />
            {sel.reason && <p style={{ fontSize: 13.5, color: '#334155' }}>{sel.reason}</p>}
            {['SUBMITTED', 'MANAGER_APPROVED', 'APPROVED'].includes(sel.status) && (
              <>
                <Field label="Last working day"><Input type="date" value={sel.last_working_day} onChange={v => setSel(x => ({ ...x, last_working_day: v }))} /></Field>
                <Check checked={sel.notice_waived} onChange={v => setSel(x => ({ ...x, notice_waived: v }))} label="Waive the notice shortfall (no recovery in F&F)" />
              </>
            )}
            {sel.status === 'APPROVED' && hrm && (
              <Card title="Exit interview">
                {[['why', 'Main reason for leaving'], ['liked', 'What they liked'], ['improve', 'What we could do better'], ['would_rejoin', 'Would they come back?']].map(([k, l]) => (
                  <Field key={k} label={l} style={{ marginBottom: 10 }}><Input value={sel.exit_interview?.[k]} onChange={v => setSel(x => ({ ...x, exit_interview: { ...(x.exit_interview || {}), [k]: v } }))} /></Field>
                ))}
                <Check checked={sel.rehire_eligible} onChange={v => setSel(x => ({ ...x, rehire_eligible: v }))} label="Eligible to be re-hired" />
              </Card>
            )}
            {sel.status === 'COMPLETED' && sel.exit_interview && Object.keys(sel.exit_interview).length > 0 && <KV cols={1} items={Object.entries(sel.exit_interview)} />}
          </div>
        </Drawer>
      )}
    </Page>
  )
}
