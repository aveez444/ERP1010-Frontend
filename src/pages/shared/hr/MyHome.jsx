// pages/shared/hr/MyHome.jsx — employee self-service home ("My HR"): punch, this month, leave balances, goals, payslip,
// review status, holidays, kudos — plus the approvals inbox and team-today for managers. (HR V1)
import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { ATT, HEALTH_COLOR, HEALTH_LABEL, PRIMARY, decimal, fmtDate, hr, inr, useHr, useLoad } from './hrCore'
import { Alert, Avatar, Badge, Card, Cols, Empty, Grid, Icon, Page, Progress, Spinner } from './hrUI'
import { ic } from './hrIcons'
import { ApplyLeaveModal, ApprovalsInbox, KudosModal, LinkMyselfCard, PunchCard } from './hrWidgets'

export default function MyHome() {
  const { base, me, employee, isManager } = useHr()
  const navigate = useNavigate()
  const { data: d, loading, reload } = useLoad(() => hr.get('home/'), [])
  const [leaveOpen, setLeaveOpen] = useState(false)
  const [kudos, setKudos] = useState(false)
  const go = p => navigate(`${base}/${p}`)
  const hour = new Date().getHours()

  if (loading && !d) return <Page><Spinner label="Loading your HR…" /></Page>
  if (!d) return <Page><Alert>Could not load.</Alert></Page>
  const waiting = Object.values(d.approvals || {}).reduce((s, v) => s + v, 0)

  return (
    <Page>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', gap: 12, flexWrap: 'wrap', marginBottom: 16 }}>
        <div style={{ display: 'flex', gap: 14, alignItems: 'center' }}>
          <Avatar name={employee?.name || me?.full_name} photo={employee?.photo} size={52} color={PRIMARY} />
          <div>
            <h1 style={{ fontSize: 23, fontWeight: 800, color: PRIMARY, letterSpacing: '-0.02em' }}>
              Good {hour < 12 ? 'morning' : hour < 17 ? 'afternoon' : 'evening'}, {(employee?.first_name || me?.full_name || '').split(' ')[0]}
            </h1>
            <p style={{ color: '#64748b', fontSize: 13.5, marginTop: 2 }}>
              {employee ? `${employee.designation}${employee.department ? ` · ${employee.department}` : ''}${employee.manager ? ` · reports to ${employee.manager}` : ''}` : 'Your ERP login is not linked to an employee record yet.'}
            </p>
          </div>
        </div>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          <button className="hr-btn hr-btn-primary" onClick={() => setLeaveOpen(true)} disabled={!employee}><Icon d={ic.calendar} />Apply leave</button>
          <button className="hr-btn hr-btn-outline" onClick={() => setKudos(true)} disabled={!employee}><Icon d={ic.heart} />Give kudos</button>
        </div>
      </div>

      {!employee && <div style={{ marginBottom: 16 }}><LinkMyselfCard /></div>}

      {employee && (
        <Cols cols="3:2" gap={16} style={{ marginBottom: 16 }}>
          <PunchCard att={d.attendance} onDone={reload} />
          <Card title="This month" subtitle="Your attendance so far" actions={<button className="hr-link" onClick={() => go('attendance')}>Details</button>}>
            <Grid min={90} gap={10}>
              {[['Present', d.month?.present, ATT.P.color], ['Half days', d.month?.half, ATT.HD.color], ['Leave', d.month?.leave, ATT.L.color],
                ['Absent', d.month?.absent, ATT.A.color], ['Late', d.month?.late, '#b54708']].map(([l, v, c]) => (
                <div key={l} style={{ textAlign: 'center', padding: '10px 4px', background: '#f8fafc', borderRadius: 10 }}>
                  <div style={{ fontSize: 22, fontWeight: 800, color: c }}>{v ?? 0}</div>
                  <div style={{ fontSize: 11.5, color: '#64748b', fontWeight: 600 }}>{l}</div>
                </div>
              ))}
            </Grid>
          </Card>
        </Cols>
      )}

      <Cols cols="2:1" gap={16}>
        <div style={{ display: 'grid', gap: 16, minWidth: 0 }}>
          {(isManager || waiting > 0) && (
            <Card title="Waiting for you" subtitle={waiting ? `${waiting} item(s) need your decision` : 'All clear'}>
              <ApprovalsInbox approvals={d.approvals} />
            </Card>
          )}
          {employee && (
            <Card title="Leave balance" actions={<button className="hr-link" onClick={() => go('leave')}>History</button>}>
              {d.balances?.length ? (
                <Grid min={150} gap={10}>
                  {d.balances.map(b => (
                    <button key={b.leave_type} type="button" onClick={() => setLeaveOpen(b.leave_type)} className="hr-card-hover"
                      style={{ textAlign: 'left', border: '1px solid #e2e8f0', borderLeft: `4px solid ${b.color}`, borderRadius: 10, padding: '10px 12px', background: '#fff', cursor: 'pointer', fontFamily: 'inherit' }}>
                      <div style={{ fontSize: 12, color: '#64748b', fontWeight: 600 }}>{b.name}</div>
                      <div style={{ fontSize: 22, fontWeight: 800, color: '#0f172a', margin: '2px 0' }}>{b.unlimited ? '∞' : decimal(b.available)}</div>
                      <div style={{ fontSize: 11.5, color: '#94a3b8' }}>{b.unlimited ? 'unpaid' : `${decimal(b.taken)} taken${Number(b.pending) ? ` · ${decimal(b.pending)} waiting` : ''}`}</div>
                    </button>
                  ))}
                </Grid>
              ) : <Empty title="No leave set up yet" />}
              {d.leave_requests?.filter(r => r.status === 'PENDING').map(r => (
                <div key={r.id} style={{ marginTop: 10 }}><Alert tone="info">{r.leave_name} {fmtDate(r.start_date, { noYear: true })}{r.end_date !== r.start_date ? ` – ${fmtDate(r.end_date, { noYear: true })}` : ''} is waiting for approval.</Alert></div>
              ))}
            </Card>
          )}
          {employee && (
            <Card title="My goals" subtitle={d.goals?.length ? `Overall achievement ${Number(d.achievement).toFixed(0)}%` : undefined}
              actions={<button className="hr-link" onClick={() => go('performance')}>All goals</button>}>
              {d.goals?.length ? (
                <div style={{ display: 'grid', gap: 12 }}>
                  {d.goals.map(g => (
                    <div key={g.id} onClick={() => go(`performance?goal=${g.id}`)} style={{ cursor: 'pointer' }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', gap: 10, fontSize: 13, marginBottom: 5 }}>
                        <span style={{ fontWeight: 600, color: '#0f172a', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{g.title}</span>
                        <span style={{ display: 'flex', gap: 8, alignItems: 'center', flexShrink: 0 }}>
                          <span style={{ fontSize: 11.5, fontWeight: 700, color: HEALTH_COLOR[g.health] }}>{HEALTH_LABEL[g.health]}</span>
                          <b style={{ color: PRIMARY }}>{Number(g.progress).toFixed(0)}%</b>
                        </span>
                      </div>
                      <Progress value={Math.min(100, g.progress)} color={HEALTH_COLOR[g.health]} />
                    </div>
                  ))}
                </div>
              ) : <Empty title="No goals yet" message="Your manager will set goals with you, or add your own." action={<button className="hr-btn hr-btn-outline hr-btn-sm" onClick={() => go('performance')}>Add a goal</button>} />}
            </Card>
          )}
          {d.team && (
            <Card title="My team today" subtitle={`${d.team.filter(t => ['P', 'OD', 'WFH', 'HD'].includes(t.status)).length} of ${d.team.length} in`}
              actions={<button className="hr-link" onClick={() => go('attendance/team')}>Team attendance</button>}>
              <Grid min={210} gap={8}>
                {d.team.map(t => (
                  <div key={t.id} onClick={() => go(`people/${t.id}`)} style={{ display: 'flex', gap: 10, alignItems: 'center', padding: 8, border: '1px solid #eef2f6', borderRadius: 10, cursor: 'pointer' }}>
                    <Avatar name={t.name} photo={t.photo} size={32} />
                    <div style={{ minWidth: 0, flex: 1 }}>
                      <div style={{ fontSize: 13, fontWeight: 600, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{t.name}</div>
                      <div style={{ fontSize: 11.5, color: t.status ? ATT[t.status]?.color : '#94a3b8', fontWeight: 600 }}>{t.status_label}{t.late ? ` · late ${t.late}m` : ''}</div>
                    </div>
                  </div>
                ))}
              </Grid>
            </Card>
          )}
        </div>

        <div style={{ display: 'grid', gap: 16, alignContent: 'start', minWidth: 0 }}>
          {d.payslip && (
            <Card title="Latest payslip">
              <p style={{ fontSize: 12, color: '#64748b' }}>{d.payslip.period}</p>
              <p style={{ fontSize: 26, fontWeight: 800, color: PRIMARY, margin: '4px 0' }}>{inr(d.payslip.net)}</p>
              <p style={{ fontSize: 12.5, color: '#64748b' }}>take-home · gross {inr(d.payslip.gross)}</p>
              <div style={{ display: 'flex', gap: 8, marginTop: 12 }}>
                <button className="hr-btn hr-btn-primary hr-btn-sm" onClick={() => go(`payroll/payslip/${d.payslip.id}`)}>View payslip</button>
                <button className="hr-btn hr-btn-outline hr-btn-sm" onClick={() => go('me/pay')}>Tax & salary</button>
              </div>
            </Card>
          )}
          {d.appraisal && (
            <Card title="Performance review">
              <p style={{ fontSize: 13.5, fontWeight: 600 }}>{d.appraisal.cycle}</p>
              <div style={{ margin: '8px 0 12px' }}><Badge status={d.appraisal.status} label={d.appraisal.status_label} /></div>
              <button className="hr-btn hr-btn-outline hr-btn-sm" onClick={() => go(`performance/reviews/${d.appraisal.id}`)}>
                {['SELF_REVIEW', 'NOT_STARTED'].includes(d.appraisal.status) ? 'Write my self review' : 'Open review'}
              </button>
            </Card>
          )}
          <Card title="Upcoming holidays">
            {d.holidays?.length ? d.holidays.map(h => (
              <div key={h.date} style={{ display: 'flex', gap: 12, alignItems: 'center', padding: '7px 0' }}>
                <div style={{ width: 44, textAlign: 'center', background: '#eff6ff', borderRadius: 8, padding: '4px 0' }}>
                  <div style={{ fontSize: 16, fontWeight: 800, color: '#1d4ed8', lineHeight: 1.1 }}>{new Date(`${h.date}T00:00`).getDate()}</div>
                  <div style={{ fontSize: 10.5, color: '#1d4ed8', fontWeight: 600 }}>{new Date(`${h.date}T00:00`).toLocaleDateString('en-IN', { month: 'short' })}</div>
                </div>
                <div><div style={{ fontSize: 13, fontWeight: 600 }}>{h.name}</div><div style={{ fontSize: 11.5, color: '#64748b' }}>{new Date(`${h.date}T00:00`).toLocaleDateString('en-IN', { weekday: 'long' })}{h.optional ? ' · optional' : ''}</div></div>
              </div>
            )) : <p style={{ fontSize: 13, color: '#64748b' }}>None coming up.</p>}
          </Card>
          {d.kudos?.length > 0 && (
            <Card title="Kudos for you">
              {d.kudos.map(k => (
                <div key={k.id} style={{ padding: '8px 0', borderBottom: '1px solid #f1f5f9' }}>
                  <div style={{ fontSize: 12, color: '#7c3aed', fontWeight: 700 }}>{k.badge_label || 'Kudos'} · from {k.giver_name}</div>
                  <div style={{ fontSize: 13, color: '#334155', marginTop: 3 }}>{k.message}</div>
                </div>
              ))}
            </Card>
          )}
        </div>
      </Cols>
      <ApplyLeaveModal open={!!leaveOpen} defaultType={typeof leaveOpen === 'number' ? leaveOpen : ''} onClose={() => setLeaveOpen(false)} onDone={reload} />
      <KudosModal open={kudos} onClose={() => setKudos(false)} onDone={reload} />
    </Page>
  )
}
