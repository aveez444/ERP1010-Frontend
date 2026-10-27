// pages/shared/hr/PerfPages.jsx — Performance: goals & OKRs (mine / team / company, cascading, automatic progress from
// attendance and team roll-ups), check-ins, reviews, calibration (bell curve + 9-box,
// increments), feedback & kudos, 1:1 meetings.
import { Fragment, useEffect, useMemo, useState } from 'react'
import { useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { ChartCard, GradientBars, SERIES } from '../../../components/charts'
import { HEALTH_COLOR, HEALTH_LABEL, PRIMARY, ago, decimal, fmtDate, hr, inrShort, run, todayISO, useHr, useLoad } from './hrCore'
import { Alert, Avatar, Badge, Card, Check, Cols, Drawer, Empty, EmployeePicker, Field, Grid, Icon, Input, Modal, Page, PageBanner, Pill, Progress, Select, Spinner, Stars, Stat, Table, Tabs, Textarea } from './hrUI'
import { ic } from './hrIcons'
import { KudosModal } from './hrWidgets'

const fmtVal = (g, v) => (g.metric === 'CURRENCY' ? inrShort(v) : g.metric === 'PERCENT' || g.metric === 'MILESTONE' ? `${decimal(v)}%` : g.metric === 'BOOLEAN' ? (Number(v) ? 'Done' : 'Not yet') : `${decimal(v)}${g.unit ? ` ${g.unit}` : ''}`)

function GoalRow({ g, onOpen, showOwner }) {
  return (
    <div onClick={() => onOpen(g)} className="hr-card-hover" style={{ border: '1px solid #e2e8f0', borderLeft: `4px solid ${HEALTH_COLOR[g.health]}`, borderRadius: 12, padding: '12px 14px', cursor: 'pointer', background: '#fff' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12, alignItems: 'flex-start' }}>
        <div style={{ minWidth: 0 }}>
          <div style={{ display: 'flex', gap: 6, alignItems: 'center', flexWrap: 'wrap' }}>
            <b style={{ fontSize: 14, color: '#0f172a' }}>{g.title}</b>
            {g.status !== 'ACTIVE' && <Badge status={g.status} label={g.status_label} small />}
            {g.source !== 'MANUAL' && <Pill color="#0e7490" bg="#ecfeff">auto</Pill>}
          </div>
          <div style={{ fontSize: 12, color: '#64748b', marginTop: 3 }}>
            {showOwner && <b style={{ color: '#334155' }}>{g.employee_name || g.department_name || 'Company'} · </b>}
            {fmtVal(g, g.current_value)} of {fmtVal(g, g.target_value)} · due {fmtDate(g.due_date, { noYear: true })}{Number(g.weight) ? ` · weight ${Number(g.weight)}%` : ''}{g.parent_title ? ` · supports “${g.parent_title}”` : ''}
          </div>
        </div>
        <div style={{ textAlign: 'right', flexShrink: 0 }}>
          <div style={{ fontSize: 20, fontWeight: 800, color: HEALTH_COLOR[g.health] }}>{Number(g.progress).toFixed(0)}%</div>
          <div style={{ fontSize: 11, fontWeight: 700, color: HEALTH_COLOR[g.health] }}>{HEALTH_LABEL[g.health]}</div>
        </div>
      </div>
      <div style={{ marginTop: 8, position: 'relative' }}>
        <Progress value={Math.min(100, g.progress)} color={HEALTH_COLOR[g.health]} />
        <span title={`Expected by today: ${Number(g.expected).toFixed(0)}%`} style={{ position: 'absolute', top: -3, left: `calc(${Math.min(100, g.expected)}% - 1px)`, width: 2, height: 14, background: '#0f172a', opacity: 0.55 }} />
      </div>
    </div>
  )
}

export function Goals({ scope = 'mine' }) {
  const { base, lookups, employee, can, isManager } = useHr()
  const navigate = useNavigate()
  const [params, setParams] = useSearchParams()
  const cycles = useMemo(() => lookups?.cycles || [], [lookups])
  const [cycle, setCycle] = useState('')
  useEffect(() => { if (!cycle && cycles.length) setCycle(String((cycles.find(c => c.status !== 'CLOSED') || cycles[0]).id)) }, [cycles, cycle])
  const [emp, setEmp] = useState('')
  const [view, setView] = useState('list')
  const status = params.get('status') || ''
  const { data, loading, reload } = useLoad(() => hr.get('performance/goals/', { scope, cycle, employee: emp, status }), [scope, cycle, emp, status])
  const { data: board } = useLoad(() => (scope === 'team' ? hr.get('performance/goals/leaderboard/', { cycle }) : Promise.resolve(null)), [scope, cycle])
  const { data: tree } = useLoad(() => (scope === 'company' && view === 'tree' ? hr.get('performance/goals/tree/', { cycle }) : Promise.resolve(null)), [scope, cycle, view])
  const [open, setOpen] = useState(null)
  const [add, setAdd] = useState(false)
  useEffect(() => { const gid = params.get('goal'); if (gid) setOpen({ id: Number(gid) }) }, [params])
  const goals = data || []
  const h = goals.reduce((c, g) => ({ ...c, [g.health]: (c[g.health] || 0) + 1 }), {})
  const w = goals.filter(g => g.status === 'ACTIVE' || g.status === 'COMPLETED')
  const totalW = w.reduce((s, g) => s + Number(g.weight || 0), 0)
  const score = totalW ? w.reduce((s, g) => s + Math.min(120, Number(g.progress)) * Number(g.weight || 0), 0) / totalW : null
  const title = { mine: 'My goals', team: 'Team goals', company: 'Company OKRs' }[scope]
  const canAdd = scope === 'mine' ? !!employee : scope === 'team' ? (isManager || can('performance.manage')) : can('performance.manage')
  return (
    <Page>
      <PageBanner eyebrow="Performance" title={title} compact
        subtitle={scope === 'mine' ? 'Update progress with a check-in every week or two. Goals marked "auto" update themselves from your visits, orders, attendance and training.' : scope === 'team' ? 'Progress of everyone in your team — and who needs help.' : 'Company objectives and how every team goal rolls up into them.'}
        actions={<>
          <select className="hr-input" style={{ width: 230 }} value={cycle} onChange={e => setCycle(e.target.value)}><option value="">All cycles</option>{cycles.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}</select>
          {canAdd && <button className="hr-btn hr-btn-white" onClick={() => setAdd(true)}><Icon d={ic.plus} />{scope === 'mine' ? 'Add my goal' : scope === 'team' ? 'Set a goal' : 'Add objective'}</button>}
        </>} />
      <Grid min={150} style={{ marginBottom: 14 }}>
        <Stat label={scope === 'mine' ? 'My achievement' : 'Average achievement'} value={score == null ? '—' : `${score.toFixed(0)}%`} sub="weighted by goal weight" />
        <Stat label="On track" value={h.ON_TRACK || 0} accent={HEALTH_COLOR.ON_TRACK} />
        <Stat label="At risk" value={h.AT_RISK || 0} accent={HEALTH_COLOR.AT_RISK} />
        <Stat label="Off track" value={h.OFF_TRACK || 0} accent={HEALTH_COLOR.OFF_TRACK} />
        <Stat label="Done" value={h.DONE || 0} accent={HEALTH_COLOR.DONE} />
        {scope === 'mine' && <Stat label="Total weight" value={`${totalW}%`} tone={totalW !== 100 ? 'warn' : 'good'} sub={totalW !== 100 ? 'should add up to 100%' : 'balanced'} />}
      </Grid>
      {scope === 'team' && (
        <Cols cols="1:2" gap={14} style={{ marginBottom: 14 }}>
          <Card title="Leader board" subtitle="Weighted goal achievement" padded={false}>
            <div style={{ maxHeight: 380, overflowY: 'auto' }}>
              {(board || []).map((b, i) => (
                <button key={b.employee} type="button" onClick={() => setEmp(String(b.employee) === emp ? '' : String(b.employee))}
                  style={{ display: 'flex', gap: 10, alignItems: 'center', width: '100%', padding: '9px 14px', border: 'none', borderBottom: '1px solid #f1f5f9', background: String(b.employee) === emp ? '#eff6ff' : '#fff', cursor: 'pointer', fontFamily: 'inherit', textAlign: 'left' }}>
                  <span style={{ width: 22, fontWeight: 800, color: i < 3 ? '#b45309' : '#94a3b8' }}>{i + 1}</span>
                  <Avatar name={b.name} size={28} />
                  <span style={{ flex: 1, minWidth: 0 }}><b style={{ fontSize: 13 }}>{b.name}</b><span style={{ display: 'block', fontSize: 11.5, color: '#64748b' }}>{b.designation} · {b.goals} goals</span></span>
                  <b style={{ color: Number(b.achievement) >= 50 ? '#067647' : '#b42318' }}>{Number(b.achievement || 0).toFixed(0)}%</b>
                </button>
              ))}
              {!board?.length && <p style={{ padding: 14, fontSize: 13, color: '#64748b' }}>No team goals yet.</p>}
            </div>
          </Card>
          <ChartCard title="Achievement by person">
            {board?.length ? <GradientBars data={board.slice(0, 14).map(b => ({ name: b.name.split(' ')[0], Achievement: Number(b.achievement || 0) }))} xKey="name" height={300} valueFormat={v => `${v.toFixed?.(0) ?? v}%`} series={[{ key: 'Achievement', label: 'Achievement %', color: SERIES[3] }]} /> : <Empty title="No data" />}
          </ChartCard>
        </Cols>
      )}
      <Card padded={false}>
        <div style={{ padding: 12, display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'center', borderBottom: '1px solid #e2e8f0' }}>
          {scope === 'team' && <div style={{ width: 260 }}><EmployeePicker value={emp} onChange={setEmp} placeholder="Everyone in my team" /></div>}
          {[['', 'All'], ['PENDING', 'Waiting for approval'], ['ACTIVE', 'Active'], ['COMPLETED', 'Completed']].map(([v, l]) => <button key={v} className={`hr-chip ${status === v ? 'hr-chip-on' : ''}`} onClick={() => { const p = new URLSearchParams(params); if (v) p.set('status', v); else p.delete('status'); setParams(p, { replace: true }) }}>{l}</button>)}
          {scope === 'company' && <><span style={{ flex: 1 }} /><button className={`hr-chip ${view === 'list' ? 'hr-chip-on' : ''}`} onClick={() => setView('list')}>List</button><button className={`hr-chip ${view === 'tree' ? 'hr-chip-on' : ''}`} onClick={() => setView('tree')}>Cascade tree</button></>}
        </div>
        <div style={{ padding: 14 }}>
          {loading ? <Spinner /> : view === 'tree' && scope === 'company' ? (tree ? <GoalTree nodes={tree} onOpen={setOpen} /> : <Spinner />) : (
            goals.length === 0 ? <Empty title="No goals here yet" message={canAdd ? 'Add the first one.' : undefined} /> : (
              <div style={{ display: 'grid', gap: 10 }}>{goals.map(g => <GoalRow key={g.id} g={g} onOpen={setOpen} showOwner={scope !== 'mine'} />)}</div>
            )
          )}
        </div>
      </Card>
      <p style={{ fontSize: 12, color: '#64748b', marginTop: 8 }}>The thin black mark on each bar shows where the goal should be today, based on time passed.</p>
      {open && <GoalDrawer id={open.id} onClose={() => { setOpen(null); if (params.get('goal')) { const p = new URLSearchParams(params); p.delete('goal'); setParams(p, { replace: true }) } }} onChange={reload} base={base} navigate={navigate} />}
      <GoalModal open={add} onClose={() => setAdd(false)} onDone={reload} scope={scope} cycle={cycle} />
    </Page>
  )
}

function GoalTree({ nodes, onOpen, depth = 0 }) {
  return (
    <div style={{ display: 'grid', gap: 8 }}>
      {nodes.map(n => (
        <div key={n.id} style={{ marginLeft: depth * 26 }}>
          <div onClick={() => onOpen(n)} style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '9px 12px', border: '1px solid #e2e8f0', borderLeft: `4px solid ${HEALTH_COLOR[n.health]}`, borderRadius: 10, cursor: 'pointer', background: depth ? '#fff' : '#f8fafc' }}>
            {depth > 0 && <span style={{ color: '#cbd5e1' }}>└</span>}
            <span style={{ flex: 1, minWidth: 0 }}><b style={{ fontSize: 13.5 }}>{n.title}</b><span style={{ display: 'block', fontSize: 11.5, color: '#64748b' }}>{n.owner}</span></span>
            <div style={{ width: 140 }}><Progress value={Math.min(100, n.progress)} color={HEALTH_COLOR[n.health]} /></div>
            <b style={{ width: 46, textAlign: 'right', color: HEALTH_COLOR[n.health] }}>{Number(n.progress).toFixed(0)}%</b>
          </div>
          {n.children.length > 0 && <div style={{ marginTop: 8 }}><GoalTree nodes={n.children} onOpen={onOpen} depth={depth + 1} /></div>}
        </div>
      ))}
    </div>
  )
}

function GoalDrawer({ id, onClose, onChange }) {
  const { data: g, reload } = useLoad(() => hr.get(`performance/goals/${id}/`), [id])
  const [ci, setCi] = useState({ value: '', confidence: 'ON_TRACK', comment: '' })
  const [edit, setEdit] = useState(false)
  useEffect(() => { if (g) setCi(c => ({ ...c, value: g.current_value })) }, [g])
  if (!g) return <Drawer open onClose={onClose} title="Goal"><Spinner /></Drawer>
  const auto = g.source !== 'MANUAL' && !g.source.startsWith('ERP_')
  const checkin = async () => { await run(hr.post(`performance/goals/${g.id}/checkin/`, ci), 'Progress updated.'); setCi(c => ({ ...c, comment: '' })); reload(); onChange() }
  return (
    <Drawer open onClose={onClose} title={g.title} subtitle={`${g.employee_name || g.department_name || 'Company goal'} · ${g.cycle_name || ''}`} width={620}
      footer={<>
        {g.can_manage && g.status === 'PENDING' && <><button className="hr-btn hr-btn-danger" onClick={async () => { await run(hr.post(`performance/goals/${g.id}/approve/`, { approve: false, note: window.prompt('What should change?') || '' }), 'Sent back.'); reload(); onChange() }}>Send back</button>
          <button className="hr-btn hr-btn-success" onClick={async () => { await run(hr.post(`performance/goals/${g.id}/approve/`, { approve: true }), 'Approved.'); reload(); onChange() }}>Approve goal</button></>}
        {(g.can_manage || g.status !== 'ACTIVE') && <button className="hr-btn hr-btn-outline" onClick={() => setEdit(true)}><Icon d={ic.edit} size={14} />Edit</button>}
        {g.can_manage && <button className="hr-btn hr-btn-ghost" onClick={async () => { if (window.confirm('Delete / cancel this goal?')) { await run(hr.del(`performance/goals/${g.id}/`), 'Done.'); onChange(); onClose() } }}><Icon d={ic.trash} size={14} /></button>}
      </>}>
      <div style={{ display: 'grid', gap: 16 }}>
        <div style={{ display: 'flex', gap: 14, alignItems: 'center' }}>
          <div style={{ width: 86, height: 86, borderRadius: '50%', background: `conic-gradient(${HEALTH_COLOR[g.health]} ${Math.min(100, g.progress) * 3.6}deg, #e5e7eb 0)`, display: 'grid', placeItems: 'center' }}>
            <div style={{ width: 66, height: 66, borderRadius: '50%', background: '#fff', display: 'grid', placeItems: 'center', fontWeight: 800, fontSize: 18, color: HEALTH_COLOR[g.health] }}>{Number(g.progress).toFixed(0)}%</div>
          </div>
          <div>
            <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}><Pill color="#fff" bg={HEALTH_COLOR[g.health]}>{HEALTH_LABEL[g.health]}</Pill><Badge status={g.status} label={g.status_label} small />{auto && <Pill color="#0e7490" bg="#ecfeff">{g.source_label}</Pill>}</div>
            <p style={{ fontSize: 13.5, marginTop: 8 }}><b>{fmtVal(g, g.current_value)}</b> of {fmtVal(g, g.target_value)} {g.direction === 'DOWN' ? '(lower is better)' : ''}</p>
            <p style={{ fontSize: 12, color: '#64748b' }}>Should be at {Number(g.expected).toFixed(0)}% by today · {fmtDate(g.start_date)} – {fmtDate(g.due_date)} · weight {Number(g.weight)}%</p>
          </div>
        </div>
        {g.description && <p style={{ fontSize: 13.5, color: '#334155', whiteSpace: 'pre-wrap' }}>{g.description}</p>}
        {g.parent_title && <p style={{ fontSize: 12.5, color: '#64748b' }}>Supports: <b>{g.parent_title}</b></p>}
        {g.children?.length > 0 && (
          <Card title="Goals that roll up into this" padded={false}>
            {g.children.map(c => <div key={c.id} style={{ display: 'flex', gap: 10, alignItems: 'center', padding: '8px 14px', borderBottom: '1px solid #f1f5f9', fontSize: 13 }}><span style={{ flex: 1 }}>{c.title}<span style={{ color: '#94a3b8' }}> · {c.employee_name || c.department_name}</span></span><b style={{ color: HEALTH_COLOR[c.health] }}>{Number(c.progress).toFixed(0)}%</b></div>)}
          </Card>
        )}
        {g.can_checkin && g.status === 'ACTIVE' && (
          <Card title="Check in" subtitle={auto ? 'This goal updates itself — add a comment on how it is going.' : 'Where are you now?'}>
            <div style={{ display: 'grid', gridTemplateColumns: auto ? '1fr' : '1fr 1fr', gap: 12 }}>
              {!auto && <Field label={`Current value${g.unit ? ` (${g.unit})` : ''}`}><Input type="number" value={ci.value} onChange={v => setCi(c => ({ ...c, value: v }))} /></Field>}
              <Field label="How confident are you?"><Select value={ci.confidence} onChange={v => setCi(c => ({ ...c, confidence: v }))} options={[['ON_TRACK', 'On track'], ['AT_RISK', 'At risk'], ['OFF_TRACK', 'Off track']]} /></Field>
            </div>
            <Field label="Comment" style={{ marginTop: 10 }}><Textarea rows={2} value={ci.comment} onChange={v => setCi(c => ({ ...c, comment: v }))} placeholder="Wins, blockers, help needed…" /></Field>
            <button className="hr-btn hr-btn-primary" style={{ marginTop: 10 }} onClick={checkin}>Save check-in</button>
          </Card>
        )}
        <div>
          <p style={{ fontSize: 12, fontWeight: 700, color: '#475569', textTransform: 'uppercase', letterSpacing: '.06em', marginBottom: 8 }}>Check-in history</p>
          {g.checkins.length === 0 && <p style={{ fontSize: 13, color: '#64748b' }}>No check-ins yet.</p>}
          {g.checkins.map(c => (
            <div key={c.id} style={{ padding: '9px 0', borderBottom: '1px solid #f1f5f9', fontSize: 13 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8 }}><b>{fmtVal(g, c.value)} · {Number(c.progress).toFixed(0)}%</b><span style={{ fontSize: 12, color: '#94a3b8' }}>{c.by} · {ago(c.created_at)}</span></div>
              <div style={{ fontSize: 12, color: HEALTH_COLOR[c.confidence] }}>{HEALTH_LABEL[c.confidence]}</div>
              {c.comment && <div style={{ color: '#475569', marginTop: 2 }}>{c.comment}</div>}
            </div>
          ))}
        </div>
      </div>
      {edit && <GoalModal open goal={g} onClose={() => setEdit(false)} onDone={() => { reload(); onChange() }} />}
    </Drawer>
  )
}

function GoalModal({ open, onClose, onDone, scope, cycle, goal }) {
  const { lookups, employee } = useHr()
  const [f, setF] = useState({})
  const [parents, setParents] = useState([])
  useEffect(() => {
    if (!open) return
    const c = (lookups?.cycles || []).find(x => String(x.id) === String(goal?.cycle || cycle))
    setF(goal ? { ...goal } : {
      title: '', description: '', employee: scope === 'mine' ? employee?.id : '', kind: scope === 'company' ? 'OBJECTIVE' : 'KRA', category: 'BUSINESS', metric: 'NUMBER', direction: 'UP',
      unit: '', start_value: 0, target_value: 100, current_value: 0, weight: scope === 'company' ? 25 : 20, start_date: c?.start_date || todayISO(), due_date: c?.end_date || todayISO(),
      source: 'MANUAL', source_filter: {}, cycle: goal?.cycle || cycle || null, parent: null, department: null,
    })
    hr.get('performance/goals/', { cycle: goal?.cycle || cycle }).then(gs => setParents(gs.filter(x => x.id !== goal?.id && (x.kind === 'OBJECTIVE' || x.kind === 'KEY_RESULT' || !x.employee)))).catch(() => {})
  }, [open, goal, scope, cycle, employee, lookups])
  if (!open) return null
  const set = k => v => setF(x => ({ ...x, [k]: v }))
  const save = async () => {
    const body = { ...f }
    ;['employee', 'parent', 'department', 'cycle'].forEach(k => { if (body[k] === '' || body[k] === undefined) body[k] = null })
    if (goal) await run(hr.patch(`performance/goals/${goal.id}/`, body), 'Goal saved.')
    else await run(hr.post('performance/goals/', body), scope === 'mine' && employee ? 'Goal sent to your manager for approval.' : 'Goal set.')
    onDone()
    onClose()
  }
  const sources = (lookups?.choices?.goal_source || [])
  return (
    <Modal open onClose={onClose} title={goal ? 'Edit goal' : scope === 'company' ? 'Add a company objective' : 'New goal'} width={680}
      footer={<><button className="hr-btn hr-btn-outline" onClick={onClose}>Cancel</button><button className="hr-btn hr-btn-primary" disabled={!f.title} onClick={save}>Save</button></>}>
      <div style={{ display: 'grid', gap: 12 }}>
        <Field label="Goal" required hint="Specific and measurable, e.g. “Book ₹2 crore of orders from new customers”"><Input value={f.title} onChange={set('title')} /></Field>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 12 }}>
          {scope === 'team' && !goal && <Field label="For"><EmployeePicker value={f.employee} onChange={set('employee')} allowEmpty={false} /></Field>}
          {scope === 'company' && <Field label="Department (empty = whole company)"><Select value={f.department} onChange={set('department')} placeholder="Whole company" options={lookups?.departments || []} /></Field>}
          <Field label="Type"><Select value={f.kind} onChange={set('kind')} options={lookups?.choices?.goal_kind || []} /></Field>
          <Field label="Area"><Select value={f.category} onChange={set('category')} options={lookups?.choices?.goal_category || []} /></Field>
          <Field label="Supports (cascading)"><Select value={f.parent} onChange={set('parent')} placeholder="— None —" options={parents.map(p => [p.id, `${p.title}${p.employee_name ? ` (${p.employee_name})` : ''}`])} /></Field>
        </div>
        <Field label="How is progress measured?">
          <Select value={f.source} onChange={set('source')} options={sources} />
        </Field>
        {f.source?.startsWith('ERP_') && <Alert tone="info">This source fills in automatically once HR is linked to the ERP. Until then, update it by hand.</Alert>}
        {f.source !== 'ROLLUP' && (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(130px, 1fr))', gap: 12 }}>
            <Field label="Measured in"><Select value={f.metric} onChange={set('metric')} options={lookups?.choices?.goal_metric || []} /></Field>
            {!['MILESTONE', 'BOOLEAN'].includes(f.metric) && <>
              <Field label="Direction"><Select value={f.direction} onChange={set('direction')} options={[['UP', 'Higher is better'], ['DOWN', 'Lower is better']]} /></Field>
              <Field label="Starting value"><Input type="number" value={f.start_value} onChange={set('start_value')} /></Field>
              <Field label="Target"><Input type="number" value={f.target_value} onChange={set('target_value')} /></Field>
              <Field label="Unit"><Input value={f.unit} onChange={set('unit')} placeholder="visits, ₹, %" /></Field>
            </>}
          </div>
        )}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(130px, 1fr))', gap: 12 }}>
          <Field label="Weight %"><Input type="number" value={f.weight} onChange={set('weight')} /></Field>
          <Field label="Starts"><Input type="date" value={f.start_date} onChange={set('start_date')} /></Field>
          <Field label="Due"><Input type="date" value={f.due_date} onChange={set('due_date')} /></Field>
          <Field label="Review cycle"><Select value={f.cycle} onChange={set('cycle')} placeholder="—" options={(lookups?.cycles || []).map(c => [c.id, c.name])} /></Field>
        </div>
        <Field label="Details"><Textarea rows={2} value={f.description} onChange={set('description')} /></Field>
      </div>
    </Modal>
  )
}

// ─────────────────────────────────────────────────────────────────────────────
export function Reviews() {
  const { base, can, isManager, lookups } = useHr()
  const navigate = useNavigate()
  const [tab, setTab] = useState('mine')
  const { data: mine } = useLoad(() => hr.get('performance/appraisals/', { scope: 'mine' }), [])
  const { data: team } = useLoad(() => ((isManager || can('performance.view_all')) ? hr.get('performance/appraisals/', { scope: can('performance.view_all') ? undefined : 'review' }) : Promise.resolve([])), [])
  const { data: cycles, reload: rc } = useLoad(() => hr.get('performance/cycles/'), [])
  const [cyc, setCyc] = useState(null)
  const list = tab === 'mine' ? mine : team
  return (
    <Page>
      <PageBanner eyebrow="Performance" title="Reviews" compact subtitle="Self review → manager review → calibration → shared with the employee."
        actions={can('performance.manage') && <button className="hr-btn hr-btn-white" onClick={() => setCyc({ name: '', kind: 'ANNUAL', start_date: todayISO(), end_date: todayISO(), goal_weight: 70, competency_weight: 30, rating_scale: 5, include_360: true })}><Icon d={ic.plus} />New review cycle</button>} />
      {can('performance.manage') && (
        <Grid min={260} style={{ marginBottom: 14 }}>
          {(cycles || []).map(c => (
            <Card key={c.id} title={c.name} subtitle={`${fmtDate(c.start_date)} – ${fmtDate(c.end_date)}`} actions={<Badge status={c.status} label={c.status_label} small />}>
              <p style={{ fontSize: 12.5, color: '#64748b' }}>{c.appraisals.total} reviews · goals {c.goal_weight}% / competencies {c.competency_weight}%</p>
              <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginTop: 10 }}>
                {c.appraisals.total === 0 && <button className="hr-btn hr-btn-primary hr-btn-sm" onClick={async () => { await run(hr.post(`performance/cycles/${c.id}/launch/`), r => r.detail); rc() }}>Launch for everyone</button>}
                <select className="hr-input" style={{ width: 180, padding: '5px 8px', fontSize: 12.5 }} value={c.status} onChange={async e => { await run(hr.post(`performance/cycles/${c.id}/stage/`, { status: e.target.value }), 'Stage changed.'); rc() }}>
                  {(lookups?.choices?.cycle_status || []).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
                </select>
                <button className="hr-btn hr-btn-outline hr-btn-sm" onClick={() => navigate(`${base}/performance/calibration?cycle=${c.id}`)}>Calibrate</button>
              </div>
            </Card>
          ))}
        </Grid>
      )}
      <Tabs value={tab} onChange={setTab} tabs={[{ value: 'mine', label: 'My reviews', count: mine?.length }, (isManager || can('performance.view_all')) && { value: 'team', label: can('performance.view_all') ? 'All reviews' : 'Reviews I write', count: team?.length }]} />
      <Card padded={false}>
        <Table rows={list} onRow={a => navigate(`${base}/performance/reviews/${a.id}`)} empty="No reviews." columns={[
          tab === 'team' && { key: 'e', label: 'Employee', render: a => <span style={{ display: 'flex', gap: 9, alignItems: 'center' }}><Avatar name={a.employee_name} size={28} /><span><b>{a.employee_name}</b><span style={{ display: 'block', fontSize: 11.5, color: '#64748b' }}>{a.designation}</span></span></span> },
          { key: 'c', label: 'Cycle', render: a => a.cycle_name }, { key: 'r', label: 'Reviewer', render: a => a.reviewer_name || '—' },
          { key: 's', label: 'Stage', render: a => <Badge status={a.status} label={a.status_label} small /> },
          { key: 'g', label: 'Goal score', align: 'right', render: a => (Number(a.goal_score) ? `${Number(a.goal_score).toFixed(0)}%` : '—') },
          { key: 'f', label: 'Rating', align: 'right', render: a => (a.final_rating ? <b>★ {a.final_rating}</b> : a.manager_rating ? `${a.manager_rating} (manager)` : '—') },
        ].filter(Boolean)} />
      </Card>
      {cyc && (
        <Modal open onClose={() => setCyc(null)} title="New review cycle" footer={<><button className="hr-btn hr-btn-outline" onClick={() => setCyc(null)}>Cancel</button><button className="hr-btn hr-btn-primary" disabled={!cyc.name} onClick={async () => { await run(hr.post('performance/cycles/', cyc), 'Cycle created.'); setCyc(null); rc() }}>Create</button></>}>
          <div style={{ display: 'grid', gap: 12 }}>
            <Field label="Name"><Input value={cyc.name} onChange={v => setCyc(x => ({ ...x, name: v }))} placeholder="FY 2027-28 Annual review" /></Field>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 10 }}>
              <Field label="Type"><Select value={cyc.kind} onChange={v => setCyc(x => ({ ...x, kind: v }))} options={lookups?.choices?.cycle_kind || []} /></Field>
              <Field label="From"><Input type="date" value={cyc.start_date} onChange={v => setCyc(x => ({ ...x, start_date: v }))} /></Field>
              <Field label="To"><Input type="date" value={cyc.end_date} onChange={v => setCyc(x => ({ ...x, end_date: v }))} /></Field>
              <Field label="Goals weight %"><Input type="number" value={cyc.goal_weight} onChange={v => setCyc(x => ({ ...x, goal_weight: v, competency_weight: 100 - Number(v) }))} /></Field>
              <Field label="Competencies %"><Input type="number" value={cyc.competency_weight} onChange={v => setCyc(x => ({ ...x, competency_weight: v }))} /></Field>
            </div>
            <Check checked={cyc.include_360} onChange={v => setCyc(x => ({ ...x, include_360: v }))} label="Collect 360° feedback from peers" />
          </div>
        </Modal>
      )}
    </Page>
  )
}

export function Review() {
  const { id } = useParams()
  const { data: a, setData, loading } = useLoad(() => hr.get(`performance/appraisals/${id}/`), [id])
  const [f, setF] = useState(null)
  const [ask, setAsk] = useState(false)
  useEffect(() => {
    if (!a) return
    const comp = {}
    ;(a.competencies || []).forEach(c => { const r = a.competency_ratings?.[c.id] || {}; comp[c.id] = { self: r.self ?? '', manager: r.manager ?? '', comment: r.comment ?? '' } })
    setF({ summary: a.self_summary, rating: a.self_rating, manager_summary: a.manager_summary, strengths: a.strengths, improvements: a.improvements, potential: a.potential,
      promotion_recommended: a.promotion_recommended, comp, goal_self: Object.fromEntries(a.goals.map(g => [g.id, g.self_rating ?? ''])), goal_mgr: Object.fromEntries(a.goals.map(g => [g.id, g.manager_rating ?? ''])) })
  }, [a])
  if (loading || !a || !f) return <Page><Spinner /></Page>
  const selfMode = a.is_self && ['NOT_STARTED', 'SELF_REVIEW'].includes(a.status)
  const mgrMode = a.is_reviewer && ['MANAGER_REVIEW', 'SELF_REVIEW', 'NOT_STARTED', 'CALIBRATION'].includes(a.status)
  const submitSelf = async submit => setData(await run(hr.post(`performance/appraisals/${id}/self/`, { summary: f.summary, rating: f.rating, submit,
    competencies: Object.fromEntries(Object.entries(f.comp).map(([k, v]) => [k, v.self])), goal_ratings: f.goal_self }), submit ? 'Self review submitted to your manager.' : 'Saved.'))
  const submitMgr = async submit => setData(await run(hr.post(`performance/appraisals/${id}/manager/`, { manager_summary: f.manager_summary, strengths: f.strengths, improvements: f.improvements,
    potential: f.potential, promotion_recommended: f.promotion_recommended, submit, goal_ratings: f.goal_mgr,
    competencies: Object.fromEntries(Object.entries(f.comp).map(([k, v]) => [k, { manager: v.manager, comment: v.comment }])) }), submit ? 'Review submitted for calibration.' : 'Saved.'))
  return (
    <Page>
      <PageBanner eyebrow="Performance review" title={`${a.employee_name} — ${a.cycle_name}`} compact subtitle={`${a.designation}${a.department ? ` · ${a.department}` : ''} · reviewer ${a.reviewer_name || '—'}`}
        actions={<Badge status={a.status} label={a.status_label} />} />
      <Grid min={160} style={{ marginBottom: 14 }}>
        <Stat label="Goal achievement" value={`${Number(a.goal_score).toFixed(0)}%`} sub={a.goal_rating ? `= rating ${a.goal_rating}` : undefined} />
        {a.competency_rating && <Stat label="Competencies" value={a.competency_rating} sub="manager average" />}
        {a.overall_score && <Stat label="Overall score" value={a.overall_score} />}
        {a.final_rating && <Stat label="Final rating" value={`★ ${a.final_rating}`} sub={a.rating_labels?.[Math.round(a.final_rating)]} tone="good" />}
        {a.increment_pct != null && !a.is_self && <Stat label="Suggested increment" value={`${a.increment_pct}%`} />}
      </Grid>
      {a.status === 'SHARED' && a.is_self && (
        <Alert tone="info" title="Your review is ready" style={{ marginBottom: 14 }}>
          Read it below, add your comments and press Acknowledge.
          <div style={{ marginTop: 8, display: 'flex', gap: 8 }}><input className="hr-input" id="ackc" placeholder="Your comment (optional)" /><button className="hr-btn hr-btn-primary" onClick={async () => setData(await run(hr.post(`performance/appraisals/${id}/acknowledge/`, { comment: document.getElementById('ackc').value }), 'Acknowledged.'))}>Acknowledge</button></div>
        </Alert>
      )}
      <Card title="Goals" subtitle="Progress comes from check-ins and automatic sources" padded={false} style={{ marginBottom: 14 }}>
        <Table rows={a.goals} empty="No goals in this cycle." columns={[
          { key: 't', label: 'Goal', render: g => <span><b>{g.title}</b><span style={{ display: 'block', fontSize: 11.5, color: '#64748b' }}>weight {Number(g.weight)}% · {fmtVal(g, g.current_value)} of {fmtVal(g, g.target_value)}</span></span> },
          { key: 'p', label: 'Achieved', render: g => <span style={{ color: HEALTH_COLOR[g.health], fontWeight: 800 }}>{Number(g.progress).toFixed(0)}%</span> },
          { key: 's', label: 'Self rating', render: g => (selfMode ? <Stars value={f.goal_self[g.id]} onChange={v => setF(x => ({ ...x, goal_self: { ...x.goal_self, [g.id]: v } }))} size={17} /> : g.self_rating ? <Stars value={g.self_rating} size={15} /> : '—') },
          !a.is_self && { key: 'm', label: 'Manager rating', render: g => (mgrMode ? <Stars value={f.goal_mgr[g.id]} onChange={v => setF(x => ({ ...x, goal_mgr: { ...x.goal_mgr, [g.id]: v } }))} size={17} /> : g.manager_rating ? <Stars value={g.manager_rating} size={15} /> : '—') },
        ].filter(Boolean)} />
      </Card>
      <Card title="Competencies" subtitle="1 = needs a lot of improvement · 5 = role model" style={{ marginBottom: 14 }}>
        <div style={{ display: 'grid', gap: 12 }}>
          {a.competencies.map(c => (
            <div key={c.id} style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 2fr) minmax(0, 1fr) minmax(0, 1fr)', gap: 12, alignItems: 'center', padding: '8px 0', borderBottom: '1px solid #f1f5f9' }}>
              <span><b style={{ fontSize: 13.5 }}>{c.name}</b><span style={{ display: 'block', fontSize: 12, color: '#64748b' }}>{c.description}</span></span>
              <span><span style={{ fontSize: 11, color: '#64748b', display: 'block' }}>Self</span>{selfMode ? <Stars value={f.comp[c.id]?.self} onChange={v => setF(x => ({ ...x, comp: { ...x.comp, [c.id]: { ...x.comp[c.id], self: v } } }))} size={18} /> : <Stars value={f.comp[c.id]?.self} size={15} />}</span>
              {!a.is_self || a.status === 'SHARED' || a.status === 'ACKNOWLEDGED' ? (
                <span><span style={{ fontSize: 11, color: '#64748b', display: 'block' }}>Manager</span>{mgrMode ? <Stars value={f.comp[c.id]?.manager} onChange={v => setF(x => ({ ...x, comp: { ...x.comp, [c.id]: { ...x.comp[c.id], manager: v } } }))} size={18} /> : <Stars value={f.comp[c.id]?.manager} size={15} />}</span>
              ) : <span />}
            </div>
          ))}
        </div>
      </Card>
      <Cols cols="1:1" gap={14}>
        <Card title="Self review">
          {selfMode ? <>
            <Field label="What went well, and what you would do differently"><Textarea rows={6} value={f.summary} onChange={v => setF(x => ({ ...x, summary: v }))} /></Field>
            <Field label="Overall self rating" style={{ marginTop: 10 }}><Stars value={f.rating} onChange={v => setF(x => ({ ...x, rating: v }))} size={24} /></Field>
            <div style={{ display: 'flex', gap: 8, marginTop: 14 }}><button className="hr-btn hr-btn-outline" onClick={() => submitSelf(false)}>Save draft</button><button className="hr-btn hr-btn-primary" onClick={() => submitSelf(true)}>Submit to manager</button></div>
          </> : <><p style={{ fontSize: 13.5, whiteSpace: 'pre-wrap', color: '#334155' }}>{a.self_summary || 'Not written yet.'}</p>{a.self_rating && <div style={{ marginTop: 8 }}><Stars value={a.self_rating} size={18} /></div>}</>}
          {a.is_self && <button className="hr-btn hr-btn-outline hr-btn-sm" style={{ marginTop: 12 }} onClick={() => setAsk(true)}>Ask colleagues for 360° feedback</button>}
        </Card>
        {(!a.is_self || ['SHARED', 'ACKNOWLEDGED'].includes(a.status)) && (
          <Card title="Manager review">
            {mgrMode ? <div style={{ display: 'grid', gap: 10 }}>
              <Field label="Summary"><Textarea rows={4} value={f.manager_summary} onChange={v => setF(x => ({ ...x, manager_summary: v }))} /></Field>
              <Field label="Strengths"><Textarea rows={2} value={f.strengths} onChange={v => setF(x => ({ ...x, strengths: v }))} /></Field>
              <Field label="To improve"><Textarea rows={2} value={f.improvements} onChange={v => setF(x => ({ ...x, improvements: v }))} /></Field>
              <Field label="Potential (for the 9-box)"><Select value={f.potential} onChange={v => setF(x => ({ ...x, potential: v }))} placeholder="—" options={[['LOW', 'Low'], ['MEDIUM', 'Medium'], ['HIGH', 'High']]} /></Field>
              <Check checked={f.promotion_recommended} onChange={v => setF(x => ({ ...x, promotion_recommended: v }))} label="Recommend for promotion" />
              <div style={{ display: 'flex', gap: 8 }}><button className="hr-btn hr-btn-outline" onClick={() => submitMgr(false)}>Save draft</button><button className="hr-btn hr-btn-primary" onClick={() => submitMgr(true)}>Submit for calibration</button></div>
              {a.status === 'CALIBRATION' && <button className="hr-btn hr-btn-success" onClick={async () => setData(await run(hr.post(`performance/appraisals/${id}/share/`), 'Shared with the employee.'))}>Share with {a.employee_name.split(' ')[0]}</button>}
            </div> : <div style={{ fontSize: 13.5, color: '#334155', display: 'grid', gap: 8 }}>
              <p style={{ whiteSpace: 'pre-wrap' }}>{a.manager_summary || 'Not written yet.'}</p>
              {a.strengths && <p><b>Strengths:</b> {a.strengths}</p>}{a.improvements && <p><b>To improve:</b> {a.improvements}</p>}
              {a.employee_comment && <p style={{ color: '#475569' }}><b>Employee's comment:</b> {a.employee_comment}</p>}
            </div>}
          </Card>
        )}
      </Cols>
      {a.feedback_360?.length > 0 && (
        <Card title="360° feedback" subtitle={a.is_reviewer ? 'Names visible to the reviewer and HR only' : 'Shared anonymously'} style={{ marginTop: 14 }}>
          <Grid min={260}>
            {a.feedback_360.map((fb, i) => (
              <div key={i} style={{ border: '1px solid #e2e8f0', borderRadius: 10, padding: 12 }}>
                <p style={{ fontSize: 12, color: '#7c3aed', fontWeight: 700 }}>{fb.giver_name ? `${fb.giver_name} · ` : ''}{(fb.relation || '').toLowerCase()}</p>
                <p style={{ fontSize: 13, marginTop: 4 }}>{fb.message}</p>
                <p style={{ fontSize: 12, color: '#64748b', marginTop: 6 }}>Average {(() => { const v = Object.values(fb.ratings || {}).map(Number).filter(Boolean); return v.length ? (v.reduce((s, x) => s + x, 0) / v.length).toFixed(1) : '—' })()} / 5</p>
              </div>
            ))}
          </Grid>
        </Card>
      )}
      <Request360 open={ask} onClose={() => setAsk(false)} receiver={a.employee} cycle={a.cycle} />
    </Page>
  )
}

function Request360({ open, onClose, receiver, cycle }) {
  const [givers, setGivers] = useState({})
  const [pick, setPick] = useState('')
  const { lookups } = useHr()
  return (
    <Modal open={open} onClose={onClose} title="Ask for 360° feedback" subtitle="Pick 3–6 people who work closely with you."
      footer={<><button className="hr-btn hr-btn-outline" onClick={onClose}>Cancel</button><button className="hr-btn hr-btn-primary" disabled={!Object.keys(givers).length} onClick={async () => { await run(hr.post('performance/feedback/request-360/', { receiver, cycle, givers }), r => r.detail); setGivers({}); onClose() }}>Send requests</button></>}>
      <Field label="Add a colleague"><EmployeePicker value={pick} onChange={v => { if (v && v !== receiver) setGivers(g => ({ ...g, [v]: 'PEER' })); setPick('') }} /></Field>
      <div style={{ display: 'grid', gap: 8, marginTop: 12 }}>
        {Object.entries(givers).map(([id, rel]) => (
          <div key={id} style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
            <span style={{ flex: 1, fontSize: 13.5 }}>{lookups?.employees?.find(e => String(e.id) === id)?.name}</span>
            <select className="hr-input" style={{ width: 150 }} value={rel} onChange={e => setGivers(g => ({ ...g, [id]: e.target.value }))}>{[['PEER', 'Peer'], ['MANAGER', 'Manager'], ['REPORTEE', 'Reportee'], ['OTHER', 'Other']].map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select>
            <button className="hr-btn hr-btn-ghost hr-btn-sm" onClick={() => setGivers(g => { const n = { ...g }; delete n[id]; return n })}><Icon d={ic.x} size={14} /></button>
          </div>
        ))}
      </div>
    </Modal>
  )
}

// ─────────────────────────────────────────────────────────────────────────────
const BOX = [['HIGH', 'LOW', 'Enigma'], ['HIGH', 'MEDIUM', 'Growth employee'], ['HIGH', 'HIGH', 'Future leader'],
  ['MEDIUM', 'LOW', 'Dilemma'], ['MEDIUM', 'MEDIUM', 'Core employee'], ['MEDIUM', 'HIGH', 'High performer'],
  ['LOW', 'LOW', 'Under-performer'], ['LOW', 'MEDIUM', 'Effective'], ['LOW', 'HIGH', 'Trusted professional']]
const BOX_COLOR = { 'Future leader': '#dcfce7', 'High performer': '#dcfce7', 'Growth employee': '#ecfccb', 'Core employee': '#f1f5f9', 'Trusted professional': '#eff6ff', Enigma: '#fef9c3', Dilemma: '#ffedd5', Effective: '#f1f5f9', 'Under-performer': '#fee2e2' }

export function Calibration() {
  const { lookups, can, base } = useHr()
  const navigate = useNavigate()
  const [params] = useSearchParams()
  const cycles = useMemo(() => lookups?.cycles || [], [lookups])
  const [cycle, setCycle] = useState(params.get('cycle') || '')
  useEffect(() => { if (!cycle && cycles.length) setCycle(String((cycles.find(c => c.status !== 'CLOSED') || cycles[0]).id)) }, [cycles, cycle])
  const { data, loading, reload } = useLoad(() => (cycle ? hr.get(`performance/cycles/${cycle}/calibration/`) : Promise.resolve(null)), [cycle])
  const [inc, setInc] = useState(false)
  const [eff, setEff] = useState(todayISO())
  const manage = can('performance.manage')
  // potential × performance grid; rows = potential HIGH→LOW, cols = performance LOW→HIGH
  const grid = useMemo(() => {
    const out = []
    ;['HIGH', 'MEDIUM', 'LOW'].forEach(pot => ['LOW', 'MEDIUM', 'HIGH'].forEach(perf => {
      const label = BOX.find(b => b[0] === pot && b[1] === perf)?.[2]
      out.push({ pot, perf, label, people: data?.nine_box?.[`${perf}:${pot}`] || [] })
    }))
    return out
  }, [data])
  return (
    <Page wide>
      <PageBanner eyebrow="Performance" title="Calibration & 9-box" compact subtitle="Compare ratings with the guideline curve, place people on performance × potential, then turn ratings into increments."
        actions={<>
          <select className="hr-input" style={{ width: 230 }} value={cycle} onChange={e => setCycle(e.target.value)}>{cycles.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}</select>
          {manage && can('payroll.run') && <button className="hr-btn hr-btn-white" onClick={() => setInc(true)}><Icon d={ic.rupee} />Apply increments</button>}
        </>} />
      {loading || !data ? <Spinner /> : (
        <>
          <Cols cols="1:1" gap={14} style={{ marginBottom: 14 }}>
            <ChartCard title="Rating distribution vs guideline" subtitle={`${data.rated} of ${data.total} rated · 5 ★ Outstanding … 1 ★ Unsatisfactory`}>
              <GradientBars data={data.curve.map(c => ({ rating: `${c.rating} ★`, Actual: c.actual_pct, Guideline: c.guide_pct }))} xKey="rating" height={260} valueFormat={v => `${v}%`}
                series={[{ key: 'Actual', label: 'Actual %', color: SERIES[3] }, { key: 'Guideline', label: 'Guideline %', color: '#CBD5E1' }]} />
            </ChartCard>
            <Card title="9-box" subtitle="Performance (final rating) × potential (from the manager)">
              <div style={{ display: 'grid', gridTemplateColumns: '22px repeat(3, minmax(0, 1fr))', gap: 6 }}>
                {grid.map((cell, i) => (
                  <Fragment key={i}>
                    {i % 3 === 0 && <div style={{ fontSize: 10.5, color: '#64748b', fontWeight: 700, display: 'grid', placeItems: 'center' }} title="Potential">{cell.pot[0]}</div>}
                    <div style={{ background: BOX_COLOR[cell.label], borderRadius: 10, padding: 8, minHeight: 92, border: '1px solid #e2e8f0' }}>
                      <div style={{ fontSize: 11, fontWeight: 800, color: '#334155' }}>{cell.label} <span style={{ color: '#94a3b8' }}>({cell.people.length})</span></div>
                      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4, marginTop: 6 }}>
                        {cell.people.map(p => <button key={p.id} type="button" title={`${p.name} · ★ ${p.rating}`} onClick={() => navigate(`${base}/performance/reviews/${p.id}`)} style={{ border: 'none', padding: 0, background: 'none', cursor: 'pointer' }}><Avatar name={p.name} size={26} /></button>)}
                      </div>
                    </div>
                  </Fragment>
                ))}
                <div />{['Low', 'Medium', 'High'].map(x => <div key={x} style={{ textAlign: 'center', fontSize: 11, color: '#64748b', fontWeight: 700 }}>{x}</div>)}
              </div>
              <p style={{ fontSize: 11.5, color: '#64748b', marginTop: 8 }}>Rows: potential High / Medium / Low · columns: performance Low → High (final rating ≤2 / 3 / ≥4).</p>
            </Card>
          </Cols>
          <Card title="Ratings" subtitle={manage ? 'Change the final rating or potential; the suggested increment follows the company matrix (HR settings).' : undefined} padded={false}>
            <Table rows={data.appraisals} columns={[
              { key: 'e', label: 'Employee', render: a => <span style={{ cursor: 'pointer' }} onClick={() => navigate(`${base}/performance/reviews/${a.id}`)}><b>{a.employee_name}</b><span style={{ display: 'block', fontSize: 11.5, color: '#64748b' }}>{a.designation} · {a.department}</span></span> },
              { key: 's', label: 'Stage', render: a => <Badge status={a.status} label={a.status_label} small /> },
              { key: 'g', label: 'Goals', align: 'right', render: a => `${Number(a.goal_score).toFixed(0)}%` },
              { key: 'self', label: 'Self', align: 'right', render: a => a.self_rating || '—' },
              { key: 'm', label: 'Manager', align: 'right', render: a => a.manager_rating || '—' },
              { key: 'f', label: 'Final', render: a => (manage ? <select className="hr-input" style={{ width: 80, padding: '5px 6px' }} value={a.final_rating || ''} onChange={async e => { await run(hr.post(`performance/appraisals/${a.id}/calibrate/`, { final_rating: e.target.value })); reload() }}><option value="">—</option>{[5, 4.5, 4, 3.5, 3, 2.5, 2, 1.5, 1].map(r => <option key={r} value={r}>{r}</option>)}</select> : (a.final_rating || '—')) },
              { key: 'p', label: 'Potential', render: a => (manage ? <select className="hr-input" style={{ width: 105, padding: '5px 6px' }} value={a.potential || ''} onChange={async e => { await run(hr.post(`performance/appraisals/${a.id}/calibrate/`, { potential: e.target.value })); reload() }}><option value="">—</option><option value="LOW">Low</option><option value="MEDIUM">Medium</option><option value="HIGH">High</option></select> : (a.potential || '—')) },
              { key: 'i', label: 'Increment', align: 'right', render: a => (a.increment_applied ? <Pill color="#067647" bg="#ecfdf3">{a.increment_pct}% applied</Pill> : a.increment_pct != null ? `${a.increment_pct}%` : '—') },
              { key: 'pr', label: '', render: a => (a.promotion_recommended ? <Pill color="#7c3aed" bg="#f5f3ff">Promotion</Pill> : '') },
            ]} />
          </Card>
        </>
      )}
      <Modal open={inc} onClose={() => setInc(false)} title="Apply increments from this cycle" subtitle="Creates a salary revision for everyone with a final rating and an increment % that has not been applied yet."
        footer={<><button className="hr-btn hr-btn-outline" onClick={() => setInc(false)}>Cancel</button><button className="hr-btn hr-btn-primary" onClick={async () => { const r = await run(hr.post(`performance/cycles/${cycle}/increments/`, { effective_from: eff })); setInc(false); reload(); alert(`${r.applied.length} increment(s) applied.${r.skipped.length ? `\nSkipped: ${r.skipped.map(s => `${s.name} (${s.reason})`).join(', ')}` : ''}`) }}>Apply</button></>}>
        <Field label="New salaries start from"><Input type="date" value={eff} onChange={setEff} /></Field>
        <p style={{ fontSize: 12.5, color: '#64748b', marginTop: 10 }}>Each salary keeps its structure; the CTC goes up by the increment % (rounded to ₹100). Issue increment letters from HR letters afterwards.</p>
      </Modal>
    </Page>
  )
}

// ─────────────────────────────────────────────────────────────────────────────
export function Feedback() {
  const [params] = useSearchParams()
  const [box, setBox] = useState(params.get('box') || 'wall')
  const { data, reload } = useLoad(() => hr.get('performance/feedback/', { box }), [box])
  const { lookups } = useHr()
  const [kudos, setKudos] = useState(false)
  const [respond, setRespond] = useState(null)
  return (
    <Page>
      <PageBanner eyebrow="Performance" title="Feedback & kudos" compact subtitle="Say thank you in public, give private feedback, and answer 360° requests."
        actions={<button className="hr-btn hr-btn-white" onClick={() => setKudos(true)}><Icon d={ic.heart} />Give kudos</button>} />
      <Tabs value={box} onChange={setBox} tabs={[{ value: 'wall', label: 'Kudos wall' }, { value: 'received', label: 'For me' }, { value: 'given', label: 'Given by me' }, { value: 'requests', label: '360° requests' }]} />
      {box === 'wall' ? (
        <Grid min={280}>
          {(data || []).map(k => (
            <Card key={k.id}>
              <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
                <Avatar name={k.receiver_name} size={38} />
                <div><b style={{ fontSize: 14 }}>{k.receiver_name}</b><div style={{ fontSize: 12, color: '#64748b' }}>from {k.giver_name} · {ago(k.created_at)}</div></div>
              </div>
              {k.badge && <div style={{ marginTop: 10 }}><Pill color="#7c3aed" bg="#f5f3ff">🏅 {k.badge_label}</Pill></div>}
              <p style={{ fontSize: 13.5, color: '#334155', marginTop: 8, lineHeight: 1.5 }}>{k.message}</p>
            </Card>
          ))}
          {!data?.length && <Card><Empty title="No kudos yet" message="Be the first to thank a colleague." /></Card>}
        </Grid>
      ) : (
        <Card padded={false}>
          <Table rows={data} empty="Nothing here." columns={[
            { key: 'who', label: box === 'given' ? 'To' : 'From', render: f => (box === 'given' ? f.receiver_name : (f.kind === 'REVIEW_360' && box === 'requests' ? `For ${f.receiver_name}` : f.giver_name)) },
            { key: 'k', label: 'Kind', render: f => f.kind_label }, { key: 'm', label: 'Message', render: f => <span style={{ fontSize: 12.5 }}>{f.badge_label ? `[${f.badge_label}] ` : ''}{f.message}</span> },
            { key: 'd', label: 'When', render: f => ago(f.created_at) },
            box === 'requests' && { key: 'a', label: '', render: f => <button className="hr-btn hr-btn-primary hr-btn-sm" onClick={() => setRespond(f)}>Give feedback</button> },
          ].filter(Boolean)} />
        </Card>
      )}
      <KudosModal open={kudos} onClose={() => setKudos(false)} onDone={reload} />
      {respond && (
        <Modal open onClose={() => setRespond(null)} title={`360° feedback for ${respond.receiver_name}`} width={620}
          footer={<><button className="hr-btn hr-btn-ghost" style={{ marginRight: 'auto' }} onClick={async () => { await run(hr.post(`performance/feedback/${respond.id}/respond/`, { decline: true }), 'Declined.'); setRespond(null); reload() }}>Decline</button>
            <button className="hr-btn hr-btn-outline" onClick={() => setRespond(null)}>Cancel</button>
            <button className="hr-btn hr-btn-primary" onClick={async () => { await run(hr.post(`performance/feedback/${respond.id}/respond/`, { ratings: respond.ratings || {}, message: respond.message || '', is_private: true }), 'Thank you!'); setRespond(null); reload() }}>Send</button></>}>
          <div style={{ display: 'grid', gap: 10 }}>
            {(lookups?.competencies || []).map(c => (
              <div key={c.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10 }}>
                <span style={{ fontSize: 13 }}><b>{c.name}</b><span style={{ display: 'block', fontSize: 11.5, color: '#64748b' }}>{c.description}</span></span>
                <Stars value={respond.ratings?.[c.id]} onChange={v => setRespond(r => ({ ...r, ratings: { ...(r.ratings || {}), [c.id]: v } }))} />
              </div>
            ))}
            <Field label="Comments"><Textarea rows={3} value={respond.message} onChange={v => setRespond(r => ({ ...r, message: v }))} placeholder="What should they keep doing? What could they do better?" /></Field>
            <p style={{ fontSize: 12, color: '#64748b' }}>Only their manager and HR see your name.</p>
          </div>
        </Modal>
      )}
    </Page>
  )
}

export function OneOnOnes() {
  const { isManager, employee } = useHr()
  const { data, reload } = useLoad(() => hr.get('performance/one-on-ones/'), [])
  const [edit, setEdit] = useState(null)
  const save = async () => {
    const body = { ...edit }
    if (edit.id) await run(hr.patch(`performance/one-on-ones/${edit.id}/`, body), 'Saved.')
    else await run(hr.post('performance/one-on-ones/', body), 'Meeting added.')
    setEdit(null); reload()
  }
  return (
    <Page>
      <PageBanner eyebrow="Performance" title="1:1 meetings" compact subtitle="Regular conversations between a manager and each team member — agenda, notes, action items and mood."
        actions={isManager && <button className="hr-btn hr-btn-white" onClick={() => setEdit({ employee: '', date: todayISO(), agenda: '', notes: '', private_notes: '', action_items: [], mood: null })}><Icon d={ic.plus} />New 1:1</button>} />
      <Grid min={320}>
        {(data || []).map(o => (
          <Card key={o.id} title={o.manager === employee?.id ? o.employee_name : `With ${o.manager_name}`} subtitle={fmtDate(o.date)} actions={<button className="hr-btn hr-btn-ghost hr-btn-sm" onClick={() => setEdit({ ...o })}><Icon d={ic.edit} size={14} /></button>}>
            <p style={{ fontSize: 13, fontWeight: 600 }}>{o.agenda}</p>
            {o.notes && <p style={{ fontSize: 12.5, color: '#475569', marginTop: 6 }}>{o.notes}</p>}
            {o.action_items?.length > 0 && <ul style={{ margin: '8px 0 0', paddingLeft: 18, fontSize: 12.5 }}>{o.action_items.map((a, i) => <li key={i} style={{ textDecoration: a.done ? 'line-through' : 'none', color: a.done ? '#94a3b8' : '#334155' }}>{a.text} <span style={{ color: '#94a3b8' }}>({a.owner})</span></li>)}</ul>}
            {o.mood && <p style={{ fontSize: 12, color: '#64748b', marginTop: 8 }}>Mood: {['😟', '🙁', '😐', '🙂', '😄'][o.mood - 1]}</p>}
          </Card>
        ))}
        {!data?.length && <Card><Empty title="No 1:1s yet" message={isManager ? 'Start with a 30-minute chat with each team member every two weeks.' : 'Your manager will schedule them.'} /></Card>}
      </Grid>
      {edit && (
        <Modal open onClose={() => setEdit(null)} title={edit.id ? '1:1 meeting' : 'New 1:1'} width={600} footer={<><button className="hr-btn hr-btn-outline" onClick={() => setEdit(null)}>Cancel</button><button className="hr-btn hr-btn-primary" onClick={save}>Save</button></>}>
          <div style={{ display: 'grid', gap: 12 }}>
            {!edit.id && <Field label="With"><EmployeePicker value={edit.employee} onChange={v => setEdit(x => ({ ...x, employee: v }))} allowEmpty={false} /></Field>}
            <Field label="Date"><Input type="date" value={edit.date} onChange={v => setEdit(x => ({ ...x, date: v }))} /></Field>
            <Field label="Agenda"><Textarea rows={2} value={edit.agenda} onChange={v => setEdit(x => ({ ...x, agenda: v }))} /></Field>
            <Field label="Notes (shared)"><Textarea rows={3} value={edit.notes} onChange={v => setEdit(x => ({ ...x, notes: v }))} /></Field>
            {(!edit.id || edit.manager === employee?.id) && <Field label="Private notes (only the manager)"><Textarea rows={2} value={edit.private_notes} onChange={v => setEdit(x => ({ ...x, private_notes: v }))} /></Field>}
            <Field label="Action items">
              {(edit.action_items || []).map((a, i) => (
                <div key={i} style={{ display: 'flex', gap: 8, alignItems: 'center', marginBottom: 6 }}>
                  <input type="checkbox" checked={!!a.done} onChange={e => setEdit(x => ({ ...x, action_items: x.action_items.map((y, j) => (j === i ? { ...y, done: e.target.checked } : y)) }))} />
                  <input className="hr-input" value={a.text} onChange={e => setEdit(x => ({ ...x, action_items: x.action_items.map((y, j) => (j === i ? { ...y, text: e.target.value } : y)) }))} />
                  <select className="hr-input" style={{ width: 120 }} value={a.owner} onChange={e => setEdit(x => ({ ...x, action_items: x.action_items.map((y, j) => (j === i ? { ...y, owner: e.target.value } : y)) }))}><option value="employee">Employee</option><option value="manager">Manager</option></select>
                </div>
              ))}
              <button type="button" className="hr-btn hr-btn-outline hr-btn-sm" onClick={() => setEdit(x => ({ ...x, action_items: [...(x.action_items || []), { text: '', owner: 'employee', done: false }] }))}><Icon d={ic.plus} size={14} />Add</button>
            </Field>
            <Field label="Mood (from the employee)"><div style={{ display: 'flex', gap: 6 }}>{['😟', '🙁', '😐', '🙂', '😄'].map((m, i) => <button key={m} type="button" onClick={() => setEdit(x => ({ ...x, mood: i + 1 }))} style={{ fontSize: 24, border: edit.mood === i + 1 ? `2px solid ${PRIMARY}` : '2px solid transparent', borderRadius: 10, background: '#f8fafc', cursor: 'pointer', padding: '2px 6px' }}>{m}</button>)}</div></Field>
          </div>
        </Modal>
      )}
    </Page>
  )
}

