// pages/shared/hr/TimePages.jsx — attendance (mine, team daily board, monthly muster roll, corrections) and leave
// (mine, approvals, team calendar, leave policy & holidays).
import { useEffect, useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { ATT, PRIMARY, addDays, decimal, download, fmtDate, fmtTime, hm, hr, run, todayISO, useHr, useLoad } from './hrCore'
import { PunchPlaces } from './MapView'
import { Alert, Avatar, Badge, Card, Check, Cols, Empty, EmployeePicker, Field, Grid, Icon, Input, Modal, MonthPicker, Page, PageBanner, Pill, Select, Spinner, Stat, Table, Tabs, Textarea } from './hrUI'
import { ic } from './hrIcons'
import { ApplyLeaveModal, PunchCard } from './hrWidgets'

const monthStart = (y, m) => `${y}-${String(m).padStart(2, '0')}-01`
const monthEnd = (y, m) => new Date(y, m, 0).toLocaleDateString('en-CA')

// ─────────────────────────────────────────────────────────────────────────────
export function MyAttendance() {
  const now = new Date()
  const [ym, setYm] = useState([now.getFullYear(), now.getMonth() + 1])
  const { data, reload } = useLoad(() => hr.get('attendance/', { from: monthStart(...ym), to: monthEnd(...ym) }), [ym[0], ym[1]])
  const { data: home, reload: reloadHome } = useLoad(() => hr.get('home/'), [])
  const { data: regs, reload: reloadRegs } = useLoad(() => hr.get('regularisations/', { scope: 'mine' }), [])
  const [reg, setReg] = useState(null)
  const [day, setDay] = useState(null)
  const rows = data?.rows || []
  const byDate = Object.fromEntries(rows.map(r => [r.date, r]))
  const regsByDate = useMemo(() => Object.fromEntries((regs || []).map(r => [r.date, r])), [regs])
  const first = new Date(ym[0], ym[1] - 1, 1)
  const days = new Date(ym[0], ym[1], 0).getDate()
  const counts = rows.reduce((c, r) => ({ ...c, [r.status]: (c[r.status] || 0) + 1 }), {})
  const punchesOf = d => (data?.punches || []).filter(p => new Date(p.at).toLocaleDateString('en-CA') === d)
  return (
    <Page>
      <PageBanner title="My attendance" compact subtitle={data?.employee?.shift ? `Shift: ${data.employee.shift}` : undefined}
        actions={<MonthPicker year={ym[0]} month={ym[1]} onChange={(y, m) => { setYm([y, m]); setDay(null) }} />} />
      {home?.attendance && <div style={{ marginBottom: 16 }}><PunchCard att={home.attendance} onDone={() => { reload(); reloadHome() }} /></div>}
      <Grid min={130} style={{ marginBottom: 16 }}>
        {['P', 'OD', 'WFH', 'HD', 'L', 'A', 'H', 'WO'].map(k => <Stat key={k} label={ATT[k].label} value={counts[k] || 0} accent={ATT[k].color} />)}
      </Grid>
      <Cols cols="2:1" gap={16}>
        <Card title={first.toLocaleDateString('en-IN', { month: 'long', year: 'numeric' })} subtitle="Click a day to see punches or ask for a correction">
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, minmax(0, 1fr))', gap: 6 }}>
            {['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map(d => <div key={d} style={{ fontSize: 11, color: '#64748b', textAlign: 'center', fontWeight: 700 }}>{d}</div>)}
            {Array.from({ length: (first.getDay() + 6) % 7 }).map((_, i) => <div key={`b${i}`} />)}
            {Array.from({ length: days }, (_, i) => {
              const d = new Date(ym[0], ym[1] - 1, i + 1).toLocaleDateString('en-CA')
              const r = byDate[d]
              const s = r ? ATT[r.status] : null
              const future = d > todayISO()
              const isSelected = d === day
              const isToday = d === todayISO()
              const rg = regsByDate[d]
              return (
                <button key={d} type="button" onClick={() => setDay(d === day ? null : d)} disabled={future}
                  style={{
                    border: isSelected
                      ? `2px solid ${PRIMARY}`
                      : isToday
                      ? `2px dashed ${PRIMARY}`
                      : `1px solid ${s ? `${s.color}33` : '#eef2f6'}`,
                    background: isSelected
                      ? (s ? s.bg : '#f0f9ff')
                      : s ? s.bg : future ? '#fafafa' : '#fff',
                    color: s ? s.color : '#94a3b8',
                    borderRadius: 10,
                    padding: '8px 4px',
                    minHeight: 68,
                    cursor: future ? 'default' : 'pointer',
                    fontFamily: 'inherit',
                    textAlign: 'center',
                    position: 'relative',
                    boxShadow: isSelected
                      ? '0 0 0 2px #fff, 0 0 0 4px #122C41, 0 4px 10px rgba(18, 44, 65, 0.25)'
                      : 'none',
                    transform: isSelected ? 'scale(1.04)' : 'none',
                    transition: 'all 0.15s ease',
                    zIndex: isSelected ? 5 : isToday ? 2 : 1,
                  }}>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 4 }}>
                    <span style={{ fontSize: 14, fontWeight: 800 }}>{i + 1}</span>
                    {isToday && <span style={{ fontSize: 8.5, background: PRIMARY, color: '#fff', borderRadius: 4, padding: '1px 3px', fontWeight: 700, lineHeight: 1 }}>today</span>}
                  </div>
                  <div style={{ fontSize: 10.5, fontWeight: 700, marginTop: 2 }}>{r ? r.status : ''}</div>
                  {r?.first_in && <div style={{ fontSize: 9.5, color: '#475569' }}>{fmtTime(r.first_in).replace(' ', '')}</div>}
                  {r?.late_minutes > 0 && <div style={{ fontSize: 9.5, color: '#b54708', fontWeight: 700 }}>late</div>}
                  {rg && (
                    <div style={{
                      fontSize: 8.5,
                      fontWeight: 700,
                      marginTop: 2,
                      padding: '1px 3px',
                      borderRadius: 4,
                      background: rg.status === 'APPROVED' ? '#ecfdf5' : rg.status === 'PENDING' ? '#fffbeb' : '#fef2f2',
                      color: rg.status === 'APPROVED' ? '#047857' : rg.status === 'PENDING' ? '#b45309' : '#b91c1c',
                      display: 'inline-block'
                    }}>
                      {rg.status === 'APPROVED' ? '✓ Corr.' : rg.status === 'PENDING' ? '⏳ Pending' : '✗ Rejected'}
                    </div>
                  )}
                </button>
              )
            })}
          </div>
        </Card>
        <div style={{ display: 'grid', gap: 16, alignContent: 'start' }}>
          {day && (
            <Card title={fmtDate(day)} actions={<button className="hr-btn hr-btn-ghost hr-btn-sm" onClick={() => setDay(null)}><Icon d={ic.x} /></button>}>
              {byDate[day] ? <>
                <Badge status={byDate[day].status === 'A' ? 'REJECTED' : 'APPROVED'} label={byDate[day].status_label} />
                <p style={{ fontSize: 13, marginTop: 8 }}>{byDate[day].first_in ? `In ${fmtTime(byDate[day].first_in)}` : 'No in-punch'}{byDate[day].last_out ? ` · out ${fmtTime(byDate[day].last_out)}` : ''} · {hm(byDate[day].worked_minutes)}</p>
                {byDate[day].remarks && <p style={{ fontSize: 12.5, color: '#64748b', marginTop: 4 }}>{byDate[day].remarks}</p>}
              </> : <p style={{ fontSize: 13, color: '#64748b' }}>Nothing recorded.</p>}
              {regsByDate[day] && (
                <div style={{ marginTop: 8, padding: '6px 8px', background: '#f8fafc', borderRadius: 6, fontSize: 12, border: '1px solid #e2e8f0' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <span style={{ fontWeight: 600 }}>Correction requested:</span>
                    <Badge status={regsByDate[day].status} label={regsByDate[day].status_label} small />
                  </div>
                  <div style={{ color: '#64748b', marginTop: 2 }}>{regsByDate[day].reason_label} — {regsByDate[day].reason}</div>
                </div>
              )}
              {punchesOf(day).map(p => (
                <div key={p.id} style={{ fontSize: 12.5, display: 'flex', justifyContent: 'space-between', padding: '5px 0', borderTop: '1px solid #f1f5f9', marginTop: 6 }}>
                  <span><b>{p.kind}</b> {fmtTime(p.at)} · {p.source.toLowerCase()}</span>
                  <span style={{ color: p.geofence_ok === false ? '#b42318' : '#067647' }}>{p.location_name}{p.distance_m != null ? ` · ${p.distance_m} m` : ''}</span>
                </div>
              ))}
              {!byDate[day]?.is_locked && !regsByDate[day] && <button className="hr-btn hr-btn-outline hr-btn-sm" style={{ marginTop: 10 }} onClick={() => setReg(day)}>Ask for a correction</button>}
              {!byDate[day]?.is_locked && regsByDate[day]?.status === 'PENDING' && (
                <div style={{ marginTop: 10, fontSize: 12, color: '#b45309', fontWeight: 600 }}>
                  ⏳ Correction request pending with your manager.
                </div>
              )}
            </Card>
          )}
          <Card title="My corrections" actions={<button className="hr-btn hr-btn-outline hr-btn-sm" onClick={() => setReg(day || todayISO())}><Icon d={ic.plus} size={14} />New{day && day !== todayISO() ? ` (${Number(day.slice(8, 10))} ${fmtDate(day, { noYear: true }).split(' ')[1] || ''})` : ''}</button>}>
            {!regs?.length && <p style={{ fontSize: 13, color: '#64748b' }}>Forgot to punch, or were you at a client? Ask your manager to correct the day.</p>}
            {regs?.slice(0, 8).map(r => (
              <div key={r.id} style={{ padding: '8px 0', borderBottom: '1px solid #f1f5f9', fontSize: 13 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8 }}><b>{fmtDate(r.date)}</b><Badge status={r.status} label={r.status_label} small /></div>
                <div style={{ color: '#64748b', marginTop: 2 }}>{r.reason_label} — {r.reason}</div>
                {r.status === 'PENDING' && <button className="hr-link" style={{ fontSize: 12 }} onClick={async () => { await run(hr.post(`regularisations/${r.id}/cancel/`), 'Cancelled.'); reloadRegs() }}>Cancel</button>}
              </div>
            ))}
          </Card>
        </div>
      </Cols>
      {reg && <RegulariseModal key={reg} date={reg} onClose={() => setReg(null)} onDone={() => { reloadRegs(); reload() }} />}
    </Page>
  )
}

function RegulariseModal({ date, onClose, onDone }) {
  const { lookups } = useHr()
  const [f, setF] = useState(() => ({
    date: date || todayISO(),
    reason_kind: 'MISSED_PUNCH',
    requested_in: '09:30',
    requested_out: '18:30',
    requested_status: 'P',
    reason: '',
  }))

  useEffect(() => {
    if (date) {
      setF({
        date,
        reason_kind: 'MISSED_PUNCH',
        requested_in: '09:30',
        requested_out: '18:30',
        requested_status: 'P',
        reason: '',
      })
    }
  }, [date])

  if (!date) return null
  const set = k => v => setF(x => ({ ...x, [k]: v }))
  return (
    <Modal open onClose={onClose} title="Ask for an attendance correction" subtitle="Your manager approves it; the day is then recalculated."
      footer={<><button className="hr-btn hr-btn-outline" onClick={onClose}>Cancel</button><button className="hr-btn hr-btn-primary" disabled={!(f.reason || '').trim()} onClick={async () => { await run(hr.post('regularisations/', f), 'Sent to your manager.'); onDone(); onClose() }}>Send</button></>}>
      <div style={{ display: 'grid', gap: 12 }}>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
          <Field label="Date"><Input type="date" value={f.date || ''} max={todayISO()} onChange={set('date')} /></Field>
          <Field label="What happened"><Select value={f.reason_kind || 'MISSED_PUNCH'} onChange={set('reason_kind')} options={lookups?.choices?.regularisation || []} /></Field>
          <Field label="Actual in time"><Input type="time" value={f.requested_in || ''} onChange={set('requested_in')} /></Field>
          <Field label="Actual out time"><Input type="time" value={f.requested_out || ''} onChange={set('requested_out')} /></Field>
        </div>
        <Field label="Explain" required><Textarea rows={3} value={f.reason || ''} onChange={set('reason')} placeholder="e.g. Was at Deccan Pharma for the whole day — visit FV/2610/0012" /></Field>
      </div>
    </Modal>
  )
}

// ─────────────────────────────────────────────────────────────────────────────
export function TeamAttendance() {
  const { can, lookups } = useHr()
  const [params, setParams] = useSearchParams()
  const tab = params.get('tab') || 'daily'
  const setTab = t => setParams({ tab: t }, { replace: true })
  const { data: regs, reload: reloadRegs } = useLoad(() => hr.get('regularisations/', { scope: 'team', status: 'PENDING' }), [])
  return (
    <Page wide>
      <PageBanner title="Team attendance" compact subtitle="Who is in today, the monthly muster roll and corrections waiting for you."
        actions={can('attendance.manage') && <MarkButton lookups={lookups} />} />
      <Tabs value={tab} onChange={setTab} tabs={[{ value: 'daily', label: 'Today / any day' }, { value: 'hours', label: 'Monthly hours' },
        { value: 'register', label: 'Monthly muster roll' }, { value: 'regularisations', label: 'Corrections', count: regs?.length, hot: true }]} />
      {tab === 'daily' && <DailyBoard />}
      {tab === 'hours' && <MonthlyHours />}
      {tab === 'register' && <Register />}
      {tab === 'regularisations' && <Regularisations rows={regs} onChange={reloadRegs} />}
    </Page>
  )
}

function DailyBoard() {
  const [d, setD] = useState(todayISO())
  const [f, setF] = useState('ALL')
  const [map, setMap] = useState(null)
  const { data, loading } = useLoad(() => hr.get('attendance/daily/', { date: d }), [d])
  const rows = (data?.rows || []).filter(r => f === 'ALL' || r.status === f || (f === 'LATE' && r.late_minutes > 0))
  const c = data?.counts || {}
  return (
    <>
      <Card style={{ marginBottom: 14 }}>
        <div style={{ display: 'flex', gap: 10, alignItems: 'center', flexWrap: 'wrap' }}>
          <button className="hr-btn hr-btn-outline hr-btn-sm" onClick={() => setD(addDays(d, -1))}><Icon d={ic.chevL} /></button>
          <input type="date" className="hr-input" style={{ width: 160 }} value={d} max={todayISO()} onChange={e => setD(e.target.value)} />
          <button className="hr-btn hr-btn-outline hr-btn-sm" disabled={d >= todayISO()} onClick={() => setD(addDays(d, 1))}><Icon d={ic.chevR} /></button>
          <span style={{ flex: 1 }} />
          {[['ALL', 'All', data?.rows?.length], ['P', 'Present', c.P], ['OD', 'On duty', c.OD], ['WFH', 'WFH', c.WFH], ['HD', 'Half day', c.HD], ['L', 'Leave', c.L], ['A', 'Absent', c.A], ['—', 'Not in yet', c['—']], ['LATE', 'Late', data?.rows?.filter(r => r.late_minutes > 0).length]].map(([k, l, n]) => (
            <button key={k} className={`hr-chip ${f === k ? 'hr-chip-on' : ''}`} onClick={() => setF(k)}>{l} {n || 0}</button>
          ))}
        </div>
      </Card>
      <Card padded={false}>
        {loading ? <Spinner /> : (
          <Table rows={rows} rowKey={r => r.employee} empty="Nobody." columns={[
            { key: 'name', label: 'Employee', render: r => <span style={{ display: 'flex', gap: 10, alignItems: 'center' }}><Avatar name={r.name} size={28} /><span><b>{r.name}</b><span style={{ display: 'block', fontSize: 11.5, color: '#64748b' }}>{r.department}</span></span></span> },
            { key: 'status', label: 'Status', render: r => <span style={{ background: (ATT[r.status] || {}).bg || '#f1f5f9', color: (ATT[r.status] || {}).color || '#64748b', padding: '3px 10px', borderRadius: 20, fontSize: 12, fontWeight: 700 }}>{r.status_label}</span> },
            { key: 'in', label: 'In', nowrap: true, render: r => (r.first_in ? fmtTime(r.first_in) : '—') },
            { key: 'out', label: 'Out', nowrap: true, render: r => (r.last_out ? fmtTime(r.last_out) : '—') },
            { key: 'worked', label: 'Worked', render: r => hm(r.worked_minutes) },
            { key: 'late', label: 'Late', render: r => (r.late_minutes ? <span style={{ color: '#b54708', fontWeight: 700 }}>{r.late_minutes} min</span> : '') },
            { key: 'where', label: 'Punched at', render: r => {
              const p = r.punches[0]
              if (!p) return '—'
              return <button className="hr-link" disabled={p.lat == null} onClick={() => setMap(r)}>{p.location || p.source.toLowerCase()}{p.distance != null ? ` · ${p.distance} m` : ''}{p.ok === false ? ' ⚠' : ''}</button>
            } },
            { key: 'remarks', label: 'Note', render: r => <span style={{ fontSize: 12, color: '#64748b' }}>{r.remarks}</span> },
          ]} />
        )}
      </Card>
      {map && (
        <Modal open onClose={() => setMap(null)} title={`${map.name} — punches on ${fmtDate(d)}`} width={640}>
          <PunchPlaces punches={map.punches} />
        </Modal>
      )}
    </>
  )
}

// ── Monthly hours: team totals → one employee's month as a calendar → one day's punches ──────────────────────
const minsBetween = (a, b) => Math.max(0, Math.round((new Date(b) - new Date(a)) / 60000))

/** Pairs a day's punches into IN→OUT sessions; the gaps between sessions are breaks. */
function punchSessions(punches) {
  const ps = [...punches].sort((a, b) => new Date(a.at) - new Date(b.at))
  const out = []
  let open = null
  for (const p of ps) {
    if (p.kind === 'IN') {
      if (open) out.push({ in: open, out: null })   // two INs in a row: the first one never got its OUT
      open = p
    } else if (open) {
      out.push({ in: open, out: p, minutes: minsBetween(open.at, p.at) })
      open = null
    } else {
      out.push({ in: null, out: p })                  // OUT with no IN before it
    }
  }
  if (open) out.push({ in: open, out: null })
  const breaks = []
  for (let i = 1; i < out.length; i++) {
    const prevOut = out[i - 1].out
    const nextIn = out[i].in
    if (prevOut && nextIn) {
      const b = { from: prevOut.at, to: nextIn.at, minutes: minsBetween(prevOut.at, nextIn.at) }
      out[i - 1].breakAfter = b
      breaks.push(b)
    }
  }
  return { sessions: out, breaks, breakMinutes: breaks.reduce((s, b) => s + b.minutes, 0) }
}

const dayOf = iso => new Date(iso).toLocaleDateString('en-CA')

function MonthlyHours() {
  const { lookups } = useHr()
  const now = new Date()
  const [ym, setYm] = useState([now.getFullYear(), now.getMonth() + 1])
  const [dept, setDept] = useState('')
  const [q, setQ] = useState('')
  const [sel, setSel] = useState(null)
  const { data, loading } = useLoad(() => hr.get('attendance/register/', { year: ym[0], month: ym[1], department: dept }), [ym[0], ym[1], dept])
  const emps = (data?.employees || []).filter(e => !q || `${e.name} ${e.code}`.toLowerCase().includes(q.toLowerCase()))
  const teamTotal = (data?.employees || []).reduce((s, e) => s + (e.summary.worked_minutes || 0), 0)
  const chosen = data?.employees?.find(e => e.id === sel) || data?.employees?.[0]
  return (
    <>
      <Card style={{ marginBottom: 14 }}>
        <div style={{ display: 'flex', gap: 10, alignItems: 'center', flexWrap: 'wrap' }}>
          <MonthPicker year={ym[0]} month={ym[1]} onChange={(y, m) => setYm([y, m])} />
          <Select style={{ maxWidth: 220 }} value={dept} onChange={setDept} placeholder="All departments" options={lookups?.departments || []} />
          <span style={{ flex: 1 }} />
          <span style={{ fontSize: 13, color: '#64748b' }}>Team total this month: <b style={{ color: PRIMARY }}>{hm(teamTotal)}</b></span>
        </div>
      </Card>
      <Cols cols="1:2.4" gap={16}>
        <Card title="People" subtitle="Hours worked this month" padded={false}>
          <div style={{ padding: 10, borderBottom: '1px solid #f1f5f9' }}>
            <input className="hr-input" placeholder="Search name or code…" value={q} onChange={e => setQ(e.target.value)} />
          </div>
          {loading || !data ? <Spinner /> : !emps.length ? <p style={{ padding: 14, fontSize: 13, color: '#64748b' }}>Nobody to show.</p> : (
            <div style={{ maxHeight: '64vh', overflowY: 'auto' }}>
              {emps.map(e => (
                <button key={e.id} type="button" onClick={() => setSel(e.id)}
                  style={{ display: 'flex', width: '100%', alignItems: 'center', gap: 10, padding: '10px 12px', border: 'none', borderBottom: '1px solid #f1f5f9',
                    background: e.id === chosen?.id ? '#eef4fa' : '#fff', borderLeft: `3px solid ${e.id === chosen?.id ? PRIMARY : 'transparent'}`, cursor: 'pointer', textAlign: 'left', fontFamily: 'inherit' }}>
                  <Avatar name={e.name} size={28} />
                  <span style={{ flex: 1, minWidth: 0 }}>
                    <b style={{ fontSize: 13, display: 'block', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{e.name}</b>
                    <span style={{ fontSize: 11.5, color: '#64748b' }}>{e.code}{e.department ? ` · ${e.department}` : ''}</span>
                  </span>
                  <span style={{ textAlign: 'right' }}>
                    <b style={{ fontSize: 13, color: PRIMARY }}>{hm(e.summary.worked_minutes)}</b>
                    <span style={{ display: 'block', fontSize: 11, color: '#94a3b8' }}>{e.summary.worked_days || 0} days</span>
                  </span>
                </button>
              ))}
            </div>
          )}
        </Card>
        {chosen ? <EmployeeMonth key={`${chosen.id}-${ym[0]}-${ym[1]}`} emp={chosen} ym={ym} /> : <Card><Empty title="Choose a person" /></Card>}
      </Cols>
    </>
  )
}

function EmployeeMonth({ emp, ym }) {
  const { data, loading } = useLoad(() => hr.get('attendance/', { employee: emp.id, from: monthStart(...ym), to: monthEnd(...ym) }), [emp.id, ym[0], ym[1]])
  const [day, setDay] = useState(null)
  const byDate = useMemo(() => Object.fromEntries((data?.rows || []).map(r => [r.date, r])), [data])
  const punchesByDate = useMemo(() => {
    const g = {}
    for (const p of data?.punches || []) (g[dayOf(p.at)] ||= []).push(p)
    return g
  }, [data])
  const first = new Date(ym[0], ym[1] - 1, 1)
  const days = new Date(ym[0], ym[1], 0).getDate()
  const lead = (first.getDay() + 6) % 7
  const cells = [...Array(lead).fill(null), ...Array.from({ length: days }, (_, i) => new Date(ym[0], ym[1] - 1, i + 1).toLocaleDateString('en-CA'))]
  while (cells.length % 7) cells.push(null)
  const weeks = Array.from({ length: cells.length / 7 }, (_, i) => cells.slice(i * 7, i * 7 + 7))
  const worked = d => byDate[d]?.worked_minutes || 0
  const total = Object.values(byDate).reduce((s, r) => s + (r.worked_minutes || 0), 0)
  const daysWorked = Object.values(byDate).filter(r => r.worked_minutes).length
  const breakTotal = Object.values(punchesByDate).reduce((s, ps) => s + punchSessions(ps).breakMinutes, 0)
  const ot = Object.values(byDate).reduce((s, r) => s + (r.overtime_minutes || 0), 0)
  return (
    <div style={{ display: 'grid', gap: 14, alignContent: 'start', minWidth: 0 }}>
      <Grid min={130}>
        <Stat label="Total hours" value={hm(total)} sub={first.toLocaleDateString('en-IN', { month: 'long', year: 'numeric' })} />
        <Stat label="Days worked" value={daysWorked} />
        <Stat label="Average / day" value={hm(daysWorked ? Math.round(total / daysWorked) : 0)} />
        <Stat label="Breaks" value={hm(breakTotal)} sub="between punches" />
        <Stat label="Overtime" value={hm(ot)} tone={ot ? 'good' : undefined} />
      </Grid>
      <Card title={`${emp.name} — ${first.toLocaleDateString('en-IN', { month: 'long', year: 'numeric' })}`}
        subtitle={`${data?.employee?.shift ? `Shift: ${data.employee.shift} · ` : ''}Click a day to see every punch in and out`}>
        {loading || !data ? <Spinner /> : (
          <div className="hr-scroll-x">
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, minmax(74px, 1fr)) minmax(78px, 0.9fr)', gap: 6, minWidth: 620 }}>
              {['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun', 'Week'].map(d => <div key={d} style={{ fontSize: 11, color: '#64748b', textAlign: 'center', fontWeight: 700 }}>{d}</div>)}
              {weeks.map((wk, wi) => (
                <WeekRow key={wi} wk={wk} byDate={byDate} punchesByDate={punchesByDate} worked={worked} onPick={setDay} />
              ))}
              <div style={{ gridColumn: '1 / 8', textAlign: 'right', fontSize: 13, fontWeight: 700, color: '#475569', padding: '10px 8px 0' }}>Month total</div>
              <div style={{ textAlign: 'center', fontSize: 15, fontWeight: 800, color: '#fff', background: PRIMARY, borderRadius: 10, padding: '8px 4px', marginTop: 4 }}>{hm(total)}</div>
            </div>
          </div>
        )}
        <p style={{ fontSize: 11.5, color: '#64748b', margin: '12px 0 0' }}>
          Hours = first punch in to last punch out (the same figure payroll uses). A blue number in the corner is how many punches the day has; breaks between punches are shown when you open the day.
        </p>
      </Card>
      {day && <DayPunches emp={emp} date={day} row={byDate[day]} punches={punchesByDate[day] || []} onClose={() => setDay(null)} />}
    </div>
  )
}

function WeekRow({ wk, byDate, punchesByDate, worked, onPick }) {
  const weekTotal = wk.reduce((s, d) => s + (d ? worked(d) : 0), 0)
  return (
    <>
      {wk.map((d, i) => {
        if (!d) return <div key={`e${i}`} />
        const r = byDate[d]
        const s = r ? ATT[r.status] : null
        const n = (punchesByDate[d] || []).length
        const future = d > todayISO()
        const w = worked(d)
        return (
          <button key={d} type="button" disabled={future} onClick={() => onPick(d)} title={r ? `${r.status_label}${r.remarks ? ` — ${r.remarks}` : ''}` : ''}
            style={{ position: 'relative', border: `1px solid ${s ? `${s.color}33` : '#eef2f6'}`, background: s ? s.bg : future ? '#fafafa' : '#fff', borderRadius: 10,
              padding: '7px 4px', minHeight: 70, cursor: future ? 'default' : 'pointer', fontFamily: 'inherit', textAlign: 'center',
              outline: d === todayISO() ? `2px dashed ${PRIMARY}` : 'none', outlineOffset: -2 }}>
            <div style={{ fontSize: 12, fontWeight: 700, color: '#475569', textAlign: 'left', paddingLeft: 4 }}>{Number(d.slice(8))}</div>
            {n > 0 && <span style={{ position: 'absolute', top: 5, right: 5, background: '#0b5394', color: '#fff', borderRadius: 8, fontSize: 9.5, fontWeight: 700, padding: '1px 5px' }}>{n}</span>}
            <div style={{ fontSize: 14, fontWeight: 800, color: w ? PRIMARY : '#cbd5e1', marginTop: 4 }}>{w ? hm(w) : '—'}</div>
            <div style={{ fontSize: 10, fontWeight: 700, color: s ? s.color : '#94a3b8', marginTop: 2 }}>{r ? r.status : ''}{r?.late_minutes ? ' · late' : ''}</div>
          </button>
        )
      })}
      <div style={{ display: 'flex', flexDirection: 'column', justifyContent: 'center', alignItems: 'center', background: '#f1f5f9', borderRadius: 10, minHeight: 70 }}>
        <span style={{ fontSize: 14, fontWeight: 800, color: weekTotal ? PRIMARY : '#cbd5e1' }}>{weekTotal ? hm(weekTotal) : '—'}</span>
      </div>
    </>
  )
}

function DayPunches({ emp, date, row, punches, onClose }) {
  const { sessions, breaks, breakMinutes } = punchSessions(punches)
  const sorted = [...punches].sort((a, b) => new Date(a.at) - new Date(b.at))
  const map = p => (p.latitude != null && p.longitude != null ? `https://www.google.com/maps?q=${p.latitude},${p.longitude}` : null)
  return (
    <Modal open onClose={onClose} width={720} title={`${emp.name} — ${fmtDate(date)}`}
      subtitle={row ? `${row.status_label}${row.remarks ? ` · ${row.remarks}` : ''}` : 'Nothing recorded'}>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(105px, 1fr))', gap: 8, marginBottom: 14 }}>
        {[['First in', row?.first_in ? fmtTime(row.first_in) : '—'], ['Last out', row?.last_out ? fmtTime(row.last_out) : '—'],
          ['Worked', hm(row?.worked_minutes || 0)], [`Breaks (${breaks.length})`, hm(breakMinutes)], ['Punches', punches.length]].map(([l, v]) => (
          <div key={l} style={{ border: '1px solid #e2e8f0', borderRadius: 10, padding: '8px 10px' }}>
            <div style={{ fontSize: 10.5, color: '#64748b', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '.05em' }}>{l}</div>
            <div style={{ fontSize: 16, fontWeight: 800, color: PRIMARY, marginTop: 3, whiteSpace: 'nowrap' }}>{v}</div>
          </div>
        ))}
      </div>
      {!sorted.length ? <p style={{ fontSize: 13, color: '#64748b' }}>No punches on this day.</p> : (
        <>
          <h3 style={{ fontSize: 13, margin: '0 0 6px', color: PRIMARY }}>Every punch</h3>
          <table className="hr-table" style={{ fontSize: 12.5, marginBottom: 16 }}>
            <thead><tr><th>#</th><th>Punch</th><th>Time</th><th>Where</th><th>How</th><th>Map</th></tr></thead>
            <tbody>
              {sorted.map((p, i) => (
                <tr key={p.id} className="hr-row">
                  <td>{i + 1}</td>
                  <td style={{ fontWeight: 700, color: p.kind === 'IN' ? '#2E9E4A' : '#C2185B' }}>{p.kind}</td>
                  <td>{fmtTime(p.at)}</td>
                  <td>{p.location_name || '—'}{p.distance_m != null ? ` · ${p.distance_m} m` : ''}{p.geofence_ok === false ? ' ⚠ outside the office area' : ''}</td>
                  <td>{(p.source || '').toLowerCase()}</td>
                  <td>{map(p) ? <a className="hr-link" href={map(p)} target="_blank" rel="noopener noreferrer">Open ↗</a> : '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <h3 style={{ fontSize: 13, margin: '0 0 6px', color: PRIMARY }}>Time in and out of work</h3>
          <div style={{ display: 'grid', gap: 6 }}>
            {sessions.map((s, i) => (
              <div key={i}>
                <div style={{ display: 'flex', justifyContent: 'space-between', padding: '8px 10px', background: '#ecfdf3', borderRadius: 8, fontSize: 13 }}>
                  <span><b>At work</b> {s.in ? fmtTime(s.in.at) : '?'} → {s.out ? fmtTime(s.out.at) : <span style={{ color: '#b54708' }}>no punch out</span>}</span>
                  <b>{s.minutes != null ? hm(s.minutes) : '—'}</b>
                </div>
                {s.breakAfter && (
                  <div style={{ display: 'flex', justifyContent: 'space-between', padding: '6px 10px', margin: '6px 0 0', background: '#f8fafc', border: '1px dashed #cbd5e1', borderRadius: 8, fontSize: 12.5, color: '#64748b' }}>
                    <span>Break {fmtTime(s.breakAfter.from)} → {fmtTime(s.breakAfter.to)}</span>
                    <b>{hm(s.breakAfter.minutes)}</b>
                  </div>
                )}
              </div>
            ))}
          </div>
        </>
      )}
    </Modal>
  )
}

function Register() {
  const { lookups } = useHr()
  const now = new Date()
  const [ym, setYm] = useState([now.getFullYear(), now.getMonth() + 1])
  const [dept, setDept] = useState('')
  const { data, loading } = useLoad(() => hr.get('attendance/register/', { year: ym[0], month: ym[1], department: dept }), [ym[0], ym[1], dept])
  return (
    <Card padded={false}>
      <div style={{ padding: 12, display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'center', borderBottom: '1px solid #e2e8f0' }}>
        <MonthPicker year={ym[0]} month={ym[1]} onChange={(y, m) => setYm([y, m])} />
        <Select style={{ maxWidth: 220 }} value={dept} onChange={setDept} placeholder="All departments" options={lookups?.departments || []} />
        <span style={{ flex: 1 }} />
        <button className="hr-btn hr-btn-outline hr-btn-sm" onClick={() => download(`reports/attendance/?year=${ym[0]}&month=${ym[1]}`, `attendance-${ym[0]}-${ym[1]}.xlsx`)}><Icon d={ic.download} />Excel</button>
      </div>
      {loading || !data ? <Spinner /> : (
        <div className="hr-scroll-x" style={{ maxHeight: '68vh', overflowY: 'auto' }}>
          <table className="hr-table" style={{ fontSize: 12 }}>
            <thead><tr>
              <th style={{ position: 'sticky', left: 0, zIndex: 3, minWidth: 180 }}>Employee</th>
              {data.days.map(d => <th key={d.day} style={{ padding: '6px 4px', textAlign: 'center', minWidth: 30, background: d.holiday ? '#0e7490' : d.off ? '#334155' : undefined }} title={d.holiday}>{d.day}<div style={{ fontSize: 9, opacity: 0.7 }}>{d.dow}</div></th>)}
              {['Paid', 'LOP', 'Late', 'Hours'].map(h => <th key={h} style={{ textAlign: 'right' }}>{h}</th>)}
            </tr></thead>
            <tbody>
              {data.employees.map(e => (
                <tr key={e.id} className="hr-row">
                  <td style={{ position: 'sticky', left: 0, background: '#fff', zIndex: 1, whiteSpace: 'nowrap' }}><b>{e.name}</b><div style={{ fontSize: 11, color: '#94a3b8' }}>{e.code}</div></td>
                  {data.days.map(d => {
                    const c = e.cells[d.day]
                    const s = c ? ATT[c.s] : null
                    return <td key={d.day} title={c ? `${s?.label}${c.r ? ` — ${c.r}` : ''}${c.manual ? ' (set by HR)' : ''}` : ''} style={{ padding: '6px 2px', textAlign: 'center', background: s?.bg, color: s?.color, fontWeight: 700, fontSize: 11, borderLeft: '1px solid #f8fafc', textDecoration: c?.manual ? 'underline' : 'none' }}>{c ? c.s : ''}{c?.late ? '*' : ''}</td>
                  })}
                  <td style={{ textAlign: 'right', fontWeight: 700 }}>{decimal(e.summary.paid_days)}</td>
                  <td style={{ textAlign: 'right', color: Number(e.summary.lop_days) ? '#b42318' : undefined, fontWeight: 700 }}>{decimal(e.summary.lop_days)}</td>
                  <td style={{ textAlign: 'right' }}>{e.summary.late}</td>
                  <td style={{ textAlign: 'right', whiteSpace: 'nowrap', fontWeight: 700 }}>{hm(e.summary.worked_minutes)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <p style={{ padding: '10px 14px', fontSize: 11.5, color: '#64748b' }}>* = late · underlined = set by HR · teal columns = holidays · dark = week offs. Days still to come count as paid in payroll.</p>
    </Card>
  )
}

function Regularisations({ rows, onChange }) {
  const decide = async (r, approve) => {
    const note = approve ? '' : (window.prompt('Reason for not approving?') || '')
    await run(hr.post(`regularisations/${r.id}/decide/`, { approve, note }), approve ? 'Approved — the day is corrected.' : 'Rejected.')
    onChange()
  }
  return (
    <Card padded={false}>
      <Table rows={rows} empty="No corrections waiting." columns={[
        { key: 'emp', label: 'Employee', render: r => <b>{r.employee_name}</b> }, { key: 'date', label: 'Date', render: r => fmtDate(r.date) },
        { key: 'why', label: 'What happened', render: r => r.reason_label }, { key: 'time', label: 'Asked for', render: r => `${r.requested_in?.slice(0, 5) || '—'} – ${r.requested_out?.slice(0, 5) || '—'}` },
        { key: 'reason', label: 'Explanation', render: r => <span style={{ fontSize: 12.5 }}>{r.reason}</span> },
        { key: 'act', label: '', render: r => <span style={{ display: 'flex', gap: 6 }}><button className="hr-btn hr-btn-success hr-btn-sm" onClick={() => decide(r, true)}>Approve</button><button className="hr-btn hr-btn-danger hr-btn-sm" onClick={() => decide(r, false)}>Reject</button></span> },
      ]} />
    </Card>
  )
}

function MarkButton({ lookups }) {
  const [open, setOpen] = useState(false)
  const [f, setF] = useState({ employees: [], from: todayISO(), to: todayISO(), status: 'P', remarks: '' })
  const [pick, setPick] = useState('')
  return (
    <>
      <button className="hr-btn hr-btn-white" onClick={() => setOpen(true)}><Icon d={ic.edit} />Mark attendance</button>
      <Modal open={open} onClose={() => setOpen(false)} title="Mark attendance (HR)" subtitle="For biometric outages, training days, or to clear an HR entry."
        footer={<><button className="hr-btn hr-btn-outline" onClick={() => setOpen(false)}>Cancel</button><button className="hr-btn hr-btn-primary" disabled={!f.employees.length} onClick={async () => { await run(hr.post('attendance/mark/', f), r => r.detail); setOpen(false) }}>Save</button></>}>
        <div style={{ display: 'grid', gap: 12 }}>
          <Field label="Employees"><EmployeePicker value={pick} onChange={v => { if (v && !f.employees.includes(v)) setF(x => ({ ...x, employees: [...x.employees, v] })); setPick('') }} placeholder="Add a person…" /></Field>
          <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>{f.employees.map(id => <Pill key={id}>{lookups?.employees?.find(e => e.id === id)?.name} <button style={{ border: 'none', background: 'none', cursor: 'pointer' }} onClick={() => setF(x => ({ ...x, employees: x.employees.filter(y => y !== id) }))}>×</button></Pill>)}</div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 10 }}>
            <Field label="From"><Input type="date" value={f.from} onChange={v => setF(x => ({ ...x, from: v }))} /></Field>
            <Field label="To"><Input type="date" value={f.to} onChange={v => setF(x => ({ ...x, to: v }))} /></Field>
            <Field label="Mark as"><Select value={f.status} onChange={v => setF(x => ({ ...x, status: v }))} options={[['P', 'Present'], ['OD', 'On duty'], ['WFH', 'Work from home'], ['HD', 'Half day'], ['A', 'Absent'], ['CLEAR', 'Clear HR entry (recalculate)']]} /></Field>
          </div>
          <Field label="Remarks"><Input value={f.remarks} onChange={v => setF(x => ({ ...x, remarks: v }))} /></Field>
        </div>
      </Modal>
    </>
  )
}

// ─────────────────────────────────────────────────────────────────────────────
export function MyLeave() {
  const { data: bal, reload: rb } = useLoad(() => hr.get('leave/balances/'), [])
  const { data: reqs, reload: rr } = useLoad(() => hr.get('leave/requests/', { scope: 'mine' }), [])
  const { data: ledger } = useLoad(() => hr.get('leave/ledger/'), [])
  const [apply, setApply] = useState(false)
  const reload = () => { rb(); rr() }
  return (
    <Page>
      <PageBanner title="My leave" compact subtitle={bal ? `Leave year ${fmtDate(bal.year_start)} – ${fmtDate(bal.year_end)}` : ''}
        actions={<button className="hr-btn hr-btn-white" onClick={() => setApply(true)}><Icon d={ic.plus} />Apply for leave</button>} />
      <Grid min={170} style={{ marginBottom: 16 }}>
        {(bal?.types || []).filter(b => b.applicable && (Number(b.credited) || Number(b.balance) || b.unlimited)).map(b => (
          <div key={b.leave_type} style={{ background: '#fff', border: '1px solid #e2e8f0', borderTop: `4px solid ${b.color}`, borderRadius: 12, padding: 14 }}>
            <div style={{ fontSize: 12.5, color: '#475569', fontWeight: 600 }}>{b.name}</div>
            <div style={{ fontSize: 28, fontWeight: 800, color: '#0f172a', margin: '4px 0' }}>{b.unlimited ? '∞' : decimal(b.available)}</div>
            <div style={{ fontSize: 11.5, color: '#64748b' }}>{b.unlimited ? 'unpaid — deducted from salary' : `${decimal(b.credited)} credited · ${decimal(b.taken)} taken${Number(b.pending) ? ` · ${decimal(b.pending)} waiting` : ''}${Number(b.carried) ? ` · ${decimal(b.carried)} carried` : ''}`}</div>
          </div>
        ))}
      </Grid>
      <Cols cols="3:2" gap={16}>
        <Card title="My requests" padded={false}>
          <Table rows={reqs} empty="No leave requests yet." columns={[
            { key: 'type', label: 'Leave', render: r => <span><span style={{ display: 'inline-block', width: 8, height: 8, borderRadius: 4, background: r.leave_color, marginRight: 7 }} />{r.leave_name}</span> },
            { key: 'dates', label: 'Dates', nowrap: true, render: r => `${fmtDate(r.start_date, { noYear: true })}${r.end_date !== r.start_date ? ` – ${fmtDate(r.end_date, { noYear: true })}` : ''}${r.half ? ` (${r.half.toLowerCase()} half)` : ''}` },
            { key: 'days', label: 'Days', align: 'right', render: r => decimal(r.days) },
            { key: 'status', label: 'Status', render: r => <span title={r.decision_note}><Badge status={r.status} label={r.status_label} small /></span> },
            { key: 'by', label: 'Decided by', render: r => r.approver_name },
            { key: 'act', label: '', render: r => (['PENDING', 'APPROVED'].includes(r.status) && r.start_date > todayISO()) || r.status === 'PENDING'
              ? <button className="hr-btn hr-btn-ghost hr-btn-sm" onClick={async () => { if (window.confirm('Cancel this leave?')) { await run(hr.post(`leave/requests/${r.id}/cancel/`), 'Cancelled.'); reload() } }}>Cancel</button> : null },
          ]} />
        </Card>
        <Card title="Leave history" subtitle="Every credit and debit — this is how your balance is worked out">
          <div style={{ maxHeight: 420, overflowY: 'auto' }}>
            {(ledger || []).slice().reverse().map(l => (
              <div key={l.id} style={{ display: 'flex', justifyContent: 'space-between', gap: 8, padding: '7px 0', borderBottom: '1px solid #f1f5f9', fontSize: 12.5 }}>
                <span><b>{l.leave_name}</b> · {l.kind_label}<span style={{ display: 'block', color: '#94a3b8' }}>{fmtDate(l.date)} {l.note}</span></span>
                <b style={{ color: Number(l.days) >= 0 ? '#067647' : '#b42318' }}>{Number(l.days) > 0 ? '+' : ''}{decimal(l.days)}</b>
              </div>
            ))}
          </div>
        </Card>
      </Cols>
      <ApplyLeaveModal open={apply} onClose={() => setApply(false)} onDone={reload} />
    </Page>
  )
}

export function LeaveApprovals() {
  const [status, setStatus] = useState('PENDING')
  const { data, loading, reload } = useLoad(() => hr.get('leave/requests/', { scope: 'team', status }), [status])
  const { data: tb } = useLoad(() => hr.get('leave/team-balances/'), [])
  const [tab, setTab] = useState('requests')
  const [apply, setApply] = useState(false)
  const decide = async (r, approve) => {
    const note = approve ? '' : (window.prompt('Reason (shown to the employee)?') ?? null)
    if (note === null) return
    await run(hr.post(`leave/requests/${r.id}/decide/`, { approve, note }), approve ? 'Approved.' : 'Rejected.')
    reload()
  }
  const codes = useMemo(() => (tb?.[0] ? Object.keys(tb[0].types) : []), [tb])
  return (
    <Page>
      <PageBanner title="Leave approvals" compact subtitle="Requests from your team, and everyone's balances."
        actions={<button className="hr-btn hr-btn-white" onClick={() => setApply(true)}><Icon d={ic.plus} />Apply on behalf</button>} />
      <Tabs value={tab} onChange={setTab} tabs={[{ value: 'requests', label: 'Requests' }, { value: 'balances', label: 'Team balances' }]} />
      {tab === 'requests' && (
        <Card padded={false}>
          <div style={{ padding: 12, borderBottom: '1px solid #e2e8f0' }}>
            {[['PENDING', 'Waiting'], ['APPROVED', 'Approved'], ['REJECTED', 'Rejected'], ['CANCELLED', 'Cancelled'], ['', 'All']].map(([v, l]) => <button key={v} className={`hr-chip ${status === v ? 'hr-chip-on' : ''}`} style={{ marginRight: 6 }} onClick={() => setStatus(v)}>{l}</button>)}
          </div>
          {loading ? <Spinner /> : (
            <Table rows={data} empty="Nothing here." columns={[
              { key: 'emp', label: 'Employee', render: r => <span style={{ display: 'flex', gap: 9, alignItems: 'center' }}><Avatar name={r.employee_name} size={28} /><b>{r.employee_name}</b></span> },
              { key: 'type', label: 'Leave', render: r => <Pill color="#fff" bg={r.leave_color}>{r.leave_name}</Pill> },
              { key: 'dates', label: 'Dates', nowrap: true, render: r => `${fmtDate(r.start_date, { noYear: true })}${r.end_date !== r.start_date ? ` – ${fmtDate(r.end_date, { noYear: true })}` : ''}${r.half ? ' (½)' : ''}` },
              { key: 'days', label: 'Days', align: 'right', render: r => decimal(r.days) },
              { key: 'reason', label: 'Reason', render: r => <span style={{ fontSize: 12.5 }}>{r.reason}{r.attachment_url && <> · <a className="hr-link" href={r.attachment_url} target="_blank" rel="noreferrer">document</a></>}{r.handover_name && <span style={{ color: '#64748b' }}> · handover: {r.handover_name}</span>}</span> },
              { key: 'status', label: 'Status', render: r => <Badge status={r.status} label={r.status_label} small /> },
              { key: 'act', label: '', render: r => r.status === 'PENDING' ? <span style={{ display: 'flex', gap: 6 }}><button className="hr-btn hr-btn-success hr-btn-sm" onClick={() => decide(r, true)}>Approve</button><button className="hr-btn hr-btn-danger hr-btn-sm" onClick={() => decide(r, false)}>Reject</button></span>
                : r.status === 'APPROVED' ? <button className="hr-btn hr-btn-ghost hr-btn-sm" onClick={async () => { await run(hr.post(`leave/requests/${r.id}/cancel/`, { note: 'Cancelled by manager' }), 'Cancelled.'); reload() }}>Cancel</button> : null },
            ]} />
          )}
        </Card>
      )}
      {tab === 'balances' && (
        <Card padded={false}>
          <Table rows={tb} rowKey={r => r.employee} columns={[{ key: 'name', label: 'Employee', render: r => <b>{r.name}</b> }, { key: 'department', label: 'Department' },
            ...codes.map(c => ({ key: c, label: c, align: 'right', render: r => <span title={`taken ${r.types[c]?.taken}`}>{decimal(r.types[c]?.balance)}</span> }))]} />
        </Card>
      )}
      <ApplyLeaveModal open={apply} onClose={() => setApply(false)} onDone={reload} />
    </Page>
  )
}

export function LeaveCalendar() {
  const { can, lookups } = useHr()
  const [start, setStart] = useState(() => todayISO().slice(0, 8) + '01')
  const [scope, setScope] = useState('team')
  const days = 31
  const end = addDays(start, days - 1)
  const { data, loading } = useLoad(() => hr.get('leave/calendar/', { from: start, to: end, scope }), [start, scope])
  const people = useMemo(() => {
    const m = {}
    ;(data?.leaves || []).forEach(l => { (m[l.employee] = m[l.employee] || { name: l.name, items: [] }).items.push(l) })
    return Object.entries(m)
  }, [data])
  const dates = Array.from({ length: days }, (_, i) => addDays(start, i))
  const hol = Object.fromEntries((data?.holidays || []).map(h => [h.date, h]))
  return (
    <Page wide>
      <PageBanner title="Leave calendar" compact subtitle="Who is away — plan around your team."
        actions={<>
          <button className="hr-btn hr-btn-glass" onClick={() => setStart(addDays(start, -days))}><Icon d={ic.chevL} /></button>
          <span style={{ alignSelf: 'center', fontWeight: 700 }}>{fmtDate(start)} – {fmtDate(end)}</span>
          <button className="hr-btn hr-btn-glass" onClick={() => setStart(addDays(start, days))}><Icon d={ic.chevR} /></button>
          {(can('leave.view_all') || can('employee.view_all')) && <select className="hr-input" style={{ width: 150 }} value={scope} onChange={e => setScope(e.target.value)}><option value="team">My team</option><option value="company">Whole company</option></select>}
        </>} />
      <Card padded={false}>
        {loading ? <Spinner /> : people.length === 0 ? <Empty title="Nobody is on leave in this period" /> : (
          <div className="hr-scroll-x">
            <table className="hr-table" style={{ fontSize: 12 }}>
              <thead><tr><th style={{ minWidth: 170, position: 'sticky', left: 0, zIndex: 3 }}>Person</th>{dates.map(d => <th key={d} style={{ padding: '6px 2px', textAlign: 'center', minWidth: 28, background: hol[d] ? '#0e7490' : undefined }} title={hol[d]?.name}>{Number(d.slice(8))}</th>)}</tr></thead>
              <tbody>
                {people.map(([id, p]) => (
                  <tr key={id} className="hr-row">
                    <td style={{ position: 'sticky', left: 0, background: '#fff', zIndex: 1, whiteSpace: 'nowrap', fontWeight: 600 }}>{p.name}</td>
                    {dates.map(d => {
                      const l = p.items.find(x => x.start <= d && x.end >= d)
                      const wd = new Date(`${d}T00:00`).getDay()
                      return <td key={d} title={l ? `${l.type}${l.status === 'PENDING' ? ' (waiting)' : ''}` : ''} style={{ padding: 3, background: wd === 0 ? '#f8fafc' : undefined }}>
                        {l && <div style={{ height: 18, borderRadius: 4, background: l.color, opacity: l.status === 'PENDING' ? 0.45 : 1, color: '#fff', fontSize: 9.5, fontWeight: 700, textAlign: 'center', lineHeight: '18px', border: l.status === 'PENDING' ? `1px dashed ${l.color}` : 'none' }}>{l.code}</div>}
                      </td>
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>
      <div style={{ display: 'flex', gap: 14, flexWrap: 'wrap', marginTop: 10 }}>
        {(lookups?.leave_types || []).map(t => <span key={t.id} style={{ fontSize: 12, display: 'flex', alignItems: 'center', gap: 6 }}><span style={{ width: 12, height: 12, borderRadius: 3, background: t.color }} />{t.name}</span>)}
        <span style={{ fontSize: 12, color: '#64748b' }}>Faded = waiting for approval · teal column = holiday</span>
      </div>
    </Page>
  )
}

export function LeaveSetup() {
  const { reloadLookups } = useHr()
  const [tab, setTab] = useState('types')
  const [year, setYear] = useState(new Date().getFullYear())
  const { data: types, reload: rt } = useLoad(() => hr.get('leave/types/'), [])
  const { data: hols, reload: rh } = useLoad(() => hr.get('holidays/', { year }), [year])
  const [edit, setEdit] = useState(null)
  const [hol, setHol] = useState(null)
  const [adj, setAdj] = useState(false)
  const saveType = async () => {
    if (edit.id) await run(hr.patch(`leave/types/${edit.id}/`, edit), 'Saved.')
    else await run(hr.post('leave/types/', edit), 'Added.')
    setEdit(null); rt(); reloadLookups()
  }
  return (
    <Page>
      <PageBanner title="Leave policy & holidays" compact subtitle="Leave types, how they are credited, carry-forward, and the holiday list."
        actions={<button className="hr-btn hr-btn-white" onClick={() => setAdj(true)}>Adjust a balance</button>} />
      <Tabs value={tab} onChange={setTab} tabs={[{ value: 'types', label: 'Leave types' }, { value: 'holidays', label: 'Holidays' }]} />
      {tab === 'types' && (
        <Card padded={false} title="Leave types" actions={<button className="hr-btn hr-btn-primary hr-btn-sm" onClick={() => setEdit({ name: '', code: '', is_paid: true, annual_quota: 0, accrual: 'MONTHLY', carry_forward_max: 0, allow_half_day: true, color: '#2E9E4A', is_active: true, applicable_gender: 'ALL' })}><Icon d={ic.plus} />Add</button>}>
          <Table rows={types} onRow={setEdit} columns={[
            { key: 'name', label: 'Leave', render: t => <span><span style={{ display: 'inline-block', width: 10, height: 10, borderRadius: 3, background: t.color, marginRight: 8 }} /><b>{t.name}</b> <span style={{ color: '#94a3b8' }}>{t.code}</span></span> },
            { key: 'q', label: 'Per year', align: 'right', render: t => (t.unlimited ? '∞' : decimal(t.annual_quota)) },
            { key: 'acc', label: 'Credited', render: t => ({ UPFRONT: 'Start of year', MONTHLY: 'Monthly', NONE: 'When granted' }[t.accrual]) },
            { key: 'cf', label: 'Carry forward', align: 'right', render: t => (Number(t.carry_forward_max) ? `up to ${decimal(t.carry_forward_max)}` : '—') },
            { key: 'paid', label: 'Paid', render: t => (t.is_paid ? 'Yes' : <Pill color="#b42318" bg="#fef3f2">Unpaid</Pill>) },
            { key: 'rules', label: 'Rules', render: t => <span style={{ fontSize: 12, color: '#64748b' }}>{[t.encashable && 'encashable', t.sandwich && 'sandwich', t.applicable_gender !== 'ALL' && (t.applicable_gender === 'F' ? 'women' : 'men'), t.applicable_after_days && `after ${t.applicable_after_days} days`, t.document_after_days && `document > ${t.document_after_days} days`, t.min_notice_days && `${t.min_notice_days} days notice`].filter(Boolean).join(' · ')}</span> },
            { key: 'a', label: '', render: t => (t.is_active ? '' : <Pill>Off</Pill>) },
          ]} />
        </Card>
      )}
      {tab === 'holidays' && (
        <Card padded={false} title={`Holidays ${year}`} actions={<>
          <select className="hr-input" style={{ width: 100 }} value={year} onChange={e => setYear(Number(e.target.value))}>{[year - 1, year, year + 1].map(y => <option key={y}>{y}</option>)}</select>
          <button className="hr-btn hr-btn-outline hr-btn-sm" onClick={async () => { await run(hr.post('holidays/defaults/', { year }), r => r.detail); rh() }}>Add standard list</button>
          <button className="hr-btn hr-btn-primary hr-btn-sm" onClick={() => setHol({ date: `${year}-01-01`, name: '', is_optional: false })}><Icon d={ic.plus} />Add</button>
        </>}>
          <Alert tone="info" style={{ margin: 12 }}>Festival dates change every year and differ by state — check this list against your state government's notification.</Alert>
          <Table rows={hols} onRow={setHol} empty="No holidays for this year yet." columns={[
            { key: 'date', label: 'Date', render: h => fmtDate(h.date) }, { key: 'dow', label: 'Day', render: h => new Date(`${h.date}T00:00`).toLocaleDateString('en-IN', { weekday: 'long' }) },
            { key: 'name', label: 'Holiday', render: h => <b>{h.name}</b> }, { key: 'opt', label: 'Type', render: h => (h.is_optional ? <Pill>Optional</Pill> : 'Compulsory') },
            { key: 'loc', label: 'Location', render: h => h.location_name || 'All' },
          ]} />
        </Card>
      )}
      {edit && (
        <Modal open onClose={() => setEdit(null)} title={edit.id ? edit.name : 'New leave type'} width={640}
          footer={<><button className="hr-btn hr-btn-outline" onClick={() => setEdit(null)}>Cancel</button><button className="hr-btn hr-btn-primary" onClick={saveType}>Save</button></>}>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 12 }}>
            <Field label="Name"><Input value={edit.name} onChange={v => setEdit(x => ({ ...x, name: v }))} /></Field>
            <Field label="Code"><Input value={edit.code} onChange={v => setEdit(x => ({ ...x, code: v.toUpperCase() }))} /></Field>
            <Field label="Days per year"><Input type="number" value={edit.annual_quota} onChange={v => setEdit(x => ({ ...x, annual_quota: v }))} /></Field>
            <Field label="Credited"><Select value={edit.accrual} onChange={v => setEdit(x => ({ ...x, accrual: v }))} options={[['UPFRONT', 'All at the start of the year'], ['MONTHLY', 'Every month'], ['NONE', 'Only when granted']]} /></Field>
            <Field label="Carry forward up to"><Input type="number" value={edit.carry_forward_max} onChange={v => setEdit(x => ({ ...x, carry_forward_max: v }))} /></Field>
            <Field label="For"><Select value={edit.applicable_gender} onChange={v => setEdit(x => ({ ...x, applicable_gender: v }))} options={[['ALL', 'Everyone'], ['F', 'Women'], ['M', 'Men']]} /></Field>
            <Field label="Usable after (days of service)"><Input type="number" value={edit.applicable_after_days} onChange={v => setEdit(x => ({ ...x, applicable_after_days: v }))} /></Field>
            <Field label="Notice needed (days)"><Input type="number" value={edit.min_notice_days} onChange={v => setEdit(x => ({ ...x, min_notice_days: v }))} /></Field>
            <Field label="Max days at a time (0 = no limit)"><Input type="number" value={edit.max_consecutive_days} onChange={v => setEdit(x => ({ ...x, max_consecutive_days: v }))} /></Field>
            <Field label="Document needed after (days)"><Input type="number" value={edit.document_after_days} onChange={v => setEdit(x => ({ ...x, document_after_days: v }))} /></Field>
            <Field label="Colour"><Input type="color" value={edit.color} onChange={v => setEdit(x => ({ ...x, color: v }))} /></Field>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 10, marginTop: 14 }}>
            <Check checked={edit.is_paid} onChange={v => setEdit(x => ({ ...x, is_paid: v }))} label="Paid leave" />
            <Check checked={edit.allow_half_day} onChange={v => setEdit(x => ({ ...x, allow_half_day: v }))} label="Half days allowed" />
            <Check checked={edit.encashable} onChange={v => setEdit(x => ({ ...x, encashable: v }))} label="Paid out at exit (encashable)" />
            <Check checked={edit.sandwich} onChange={v => setEdit(x => ({ ...x, sandwich: v }))} label="Sandwich rule (count week offs inside)" />
            <Check checked={edit.unlimited} onChange={v => setEdit(x => ({ ...x, unlimited: v }))} label="No balance check" />
            <Check checked={edit.allow_negative} onChange={v => setEdit(x => ({ ...x, allow_negative: v }))} label="May go below zero" />
            <Check checked={edit.is_active} onChange={v => setEdit(x => ({ ...x, is_active: v }))} label="Active" />
          </div>
        </Modal>
      )}
      {hol && (
        <Modal open onClose={() => setHol(null)} title={hol.id ? hol.name : 'Add holiday'}
          footer={<>{hol.id && <button className="hr-btn hr-btn-danger" style={{ marginRight: 'auto' }} onClick={async () => { await run(hr.del(`holidays/${hol.id}/`), 'Deleted.'); setHol(null); rh() }}>Delete</button>}
            <button className="hr-btn hr-btn-outline" onClick={() => setHol(null)}>Cancel</button>
            <button className="hr-btn hr-btn-primary" onClick={async () => { const b = { ...hol, location: hol.location || null }; if (hol.id) await run(hr.patch(`holidays/${hol.id}/`, b), 'Saved.'); else await run(hr.post('holidays/', b), 'Added.'); setHol(null); rh() }}>Save</button></>}>
          <div style={{ display: 'grid', gap: 12 }}>
            <Field label="Date"><Input type="date" value={hol.date} onChange={v => setHol(x => ({ ...x, date: v }))} /></Field>
            <Field label="Name"><Input value={hol.name} onChange={v => setHol(x => ({ ...x, name: v }))} /></Field>
            <HolidayLocation value={hol.location} onChange={v => setHol(x => ({ ...x, location: v }))} />
            <Check checked={hol.is_optional} onChange={v => setHol(x => ({ ...x, is_optional: v }))} label="Optional (restricted) holiday" />
          </div>
        </Modal>
      )}
      <AdjustModal open={adj} onClose={() => setAdj(false)} types={types} />
    </Page>
  )
}

function HolidayLocation({ value, onChange }) {
  const { lookups } = useHr()
  return <Field label="Only for this office"><Select value={value} onChange={onChange} placeholder="All offices" options={lookups?.locations || []} /></Field>
}

function AdjustModal({ open, onClose, types }) {
  const [f, setF] = useState({ employee: '', leave_type: '', days: '', note: '', kind: 'ADJUST' })
  return (
    <Modal open={open} onClose={onClose} title="Adjust a leave balance" subtitle="Opening balances when moving to this system, comp-offs, corrections."
      footer={<><button className="hr-btn hr-btn-outline" onClick={onClose}>Cancel</button><button className="hr-btn hr-btn-primary" disabled={!f.employee || !f.days || !f.note} onClick={async () => { await run(hr.post('leave/adjust/', f), 'Balance adjusted.'); onClose() }}>Save</button></>}>
      <div style={{ display: 'grid', gap: 12 }}>
        <Field label="Employee"><EmployeePicker value={f.employee} onChange={v => setF(x => ({ ...x, employee: v }))} allowEmpty={false} /></Field>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 10 }}>
          <Field label="Kind"><Select value={f.kind} onChange={v => setF(x => ({ ...x, kind: v }))} options={[['ADJUST', 'Correction'], ['OPENING', 'Opening balance'], ['COMP_OFF', 'Comp-off earned'], ['ENCASH', 'Encashed (enter minus)']]} /></Field>
          <Field label="Leave type"><Select value={f.leave_type} onChange={v => setF(x => ({ ...x, leave_type: v }))} placeholder="—" options={(types || []).map(t => [t.id, t.name])} /></Field>
          <Field label="Days (+ / −)"><Input type="number" value={f.days} onChange={v => setF(x => ({ ...x, days: v }))} /></Field>
        </div>
        <Field label="Reason" required><Input value={f.note} onChange={v => setF(x => ({ ...x, note: v }))} placeholder="Shown in the employee's leave history" /></Field>
      </div>
    </Modal>
  )
}


// ─────────────────────────────────────────────────────────────────────────────
// Punch rules — HR decides, person by person, where each employee may punch in / out from.
const RULE_STYLE = {
  AUTO: { color: '#475569', bg: '#f1f5f9' }, OFFICE: { color: '#175cd3', bg: '#eff8ff' },
  ANYWHERE: { color: '#067647', bg: '#ecfdf3' }, DISABLED: { color: '#b42318', bg: '#fef3f2' },
}
const autoMeans = e => (e.work_mode === 'OFFICE' ? 'inside the office' : 'from anywhere')

export function PunchRules() {
  const { lookups } = useHr()
  const [f, setF] = useState({ q: '', department: '', work_mode: '', status: 'current' })
  const [rule, setRule] = useState('')
  const { data, setData } = useLoad(() => hr.get('employees/', f), [JSON.stringify(f)])
  const [sel, setSel] = useState(() => new Set())
  const [bulk, setBulk] = useState('ANYWHERE')
  const [busy, setBusy] = useState(false)
  const rules = lookups?.choices?.punch_rule || []
  const label = v => rules.find(r => r[0] === v)?.[1] || v
  const set = k => v => setF(x => ({ ...x, [k]: v }))
  const rows = useMemo(() => (data || []).filter(e => !rule || (e.punch_rule || 'AUTO') === rule), [data, rule])
  const allOn = rows.length > 0 && rows.every(e => sel.has(e.id))
  const toggle = id => setSel(s => { const n = new Set(s); n.has(id) ? n.delete(id) : n.add(id); return n })
  const counts = useMemo(() => (data || []).reduce((c, e) => { const k = e.punch_rule || 'AUTO'; c[k] = (c[k] || 0) + 1; return c }, {}), [data])

  const apply = async (ids, value) => {
    setBusy(true)
    try {
      await run(hr.post('employees/punch-rule/', { employees: ids, rule: value }), r => r.detail)
      setData(d => d.map(e => (ids.includes(e.id) ? { ...e, punch_rule: value, punch_rule_label: label(value) } : e)))
      setSel(new Set())
    } catch { /* toast shown */ } finally { setBusy(false) }
  }

  return (
    <Page>
      <PageBanner title="Punch rules" compact
        subtitle="Choose who must punch in / out inside the office and who may punch from anywhere. Changes apply from their next punch." />
      <Grid min={170} gap={12} style={{ marginBottom: 16 }}>
        {rules.map(([v, l]) => (
          <button key={v} type="button" onClick={() => setRule(rule === v ? '' : v)} className="hr-card-hover"
            style={{ textAlign: 'left', border: `1px solid ${rule === v ? RULE_STYLE[v].color : '#e2e8f0'}`, borderRadius: 12, padding: '12px 14px', background: rule === v ? RULE_STYLE[v].bg : '#fff', cursor: 'pointer', fontFamily: 'inherit' }}>
            <div style={{ fontSize: 24, fontWeight: 800, color: RULE_STYLE[v].color }}>{counts[v] || 0}</div>
            <div style={{ fontSize: 12.5, color: '#475569', fontWeight: 600 }}>{l}</div>
          </button>
        ))}
      </Grid>
      <Card padded={false}>
        <div style={{ padding: 12, borderBottom: '1px solid #e2e8f0', display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
          <Input style={{ maxWidth: 220 }} value={f.q} onChange={set('q')} placeholder="Search name or code…" />
          <Select style={{ maxWidth: 190 }} value={f.department} onChange={set('department')} placeholder="All departments" options={lookups?.departments || []} />
          <Select style={{ maxWidth: 170 }} value={f.work_mode} onChange={set('work_mode')} placeholder="Any work mode" options={lookups?.choices?.work_mode || []} />
          <div style={{ flex: 1 }} />
          {sel.size > 0 && (
            <div style={{ display: 'flex', gap: 8, alignItems: 'center', background: '#eff6ff', borderRadius: 10, padding: '6px 10px' }}>
              <b style={{ fontSize: 13, color: PRIMARY }}>{sel.size} selected →</b>
              <Select style={{ width: 230 }} value={bulk} onChange={setBulk} options={rules} />
              <button className="hr-btn hr-btn-primary hr-btn-sm" disabled={busy} onClick={() => apply([...sel], bulk)}>{busy ? 'Saving…' : 'Apply'}</button>
              <button className="hr-btn hr-btn-ghost hr-btn-sm" onClick={() => setSel(new Set())}>Clear</button>
            </div>
          )}
        </div>
        <Table rows={data ? rows : null} empty="Nobody matches these filters." columns={[
          { key: 'pick', width: 40, label: <input type="checkbox" aria-label="Select all" checked={allOn} onChange={() => setSel(allOn ? new Set() : new Set(rows.map(e => e.id)))} style={{ width: 16, height: 16, accentColor: PRIMARY }} />,
            render: e => <input type="checkbox" aria-label={`Select ${e.full_name}`} checked={sel.has(e.id)} onChange={() => toggle(e.id)} style={{ width: 16, height: 16, accentColor: PRIMARY }} /> },
          { key: 'n', label: 'Employee', render: e => <span style={{ display: 'flex', gap: 10, alignItems: 'center' }}><Avatar name={e.full_name} photo={e.photo_url} size={30} /><span><b>{e.full_name}</b><span style={{ display: 'block', fontSize: 11.5, color: '#64748b' }}>{e.employee_code} · {e.designation_name || '—'}</span></span></span> },
          { key: 'd', label: 'Department', render: e => e.department_name || '—' },
          { key: 'l', label: 'Office', render: e => e.location_name || '—' },
          { key: 'w', label: 'Work mode', render: e => e.work_mode_label },
          { key: 'r', label: 'Punch in / out from', render: e => (
            <span style={{ display: 'grid', gap: 3 }}>
              <Select style={{ minWidth: 230, padding: '5px 8px', color: RULE_STYLE[e.punch_rule || 'AUTO'].color, fontWeight: 600 }} value={e.punch_rule || 'AUTO'}
                onChange={v => v !== (e.punch_rule || 'AUTO') && apply([e.id], v)} options={rules} disabled={busy} />
              {(e.punch_rule || 'AUTO') === 'AUTO' && <span style={{ fontSize: 11.5, color: '#94a3b8' }}>= {autoMeans(e)}</span>}
            </span>
          ) },
        ]} />
      </Card>
      <p style={{ fontSize: 12, color: '#64748b', marginTop: 10, lineHeight: 1.6 }}>
        <b>Only inside the office</b> needs the office location and radius under People → Departments &amp; locations.
        <b> From anywhere</b> still records where they punched, so you can see it in Team attendance.
        <b> Switched off</b> hides the punch button — HR can still mark the day, and corrections still work.
      </p>
    </Page>
  )
}
