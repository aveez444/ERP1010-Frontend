// pages/shared/finance/MonthClose.jsx
// Continuous month-end close: a live checklist per month (automatic checks + the company's own steps), then lock the month.
import { useCallback, useEffect, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { financeApi } from './financeApi'
import { BORDER, MUTED, PRIMARY, apiError, fmtDate, fmtDateTime, financeBase, ic, useAccess, useToast } from './financeCore'
import { Alert, Card, Field, Grid, Icon, Modal, Page, PageBanner, Spinner } from './financeUI'
import { Pill } from './p2UI'

const STATE = {
  done: { icon: ic.check, color: '#067647', bg: '#ecfdf3', label: 'Done' },
  signed: { icon: ic.edit, color: '#1c5cab', bg: '#eef5fd', label: 'Ticked by hand' },
  todo: { icon: ic.clock, color: '#8a5a00', bg: '#fff8e8', label: 'To do' },
  na: { icon: ic.x, color: '#94a3b8', bg: '#f8fafc', label: 'Not needed' },
}

export default function MonthClose({ role = 'employee' }) {
  const navigate = useNavigate()
  const base = financeBase(role)
  const { can } = useAccess()
  const [toastNode, toast] = useToast()
  const [params, setParams] = useSearchParams()
  const [ov, setOv] = useState(null)
  const [list, setList] = useState(null)
  const [signing, setSigning] = useState(null)
  const [locking, setLocking] = useState(false)
  const [tasksOpen, setTasksOpen] = useState(false)
  const fy = params.get('fy') || ''
  const periodId = params.get('month')

  const loadOverview = useCallback(() => financeApi.closeOverview(fy || undefined).then(d => {
    setOv(d)
    if (!periodId && d.months.length) {
      const pick = d.months.find(m => m.status === 'OPEN' && !m.is_current) || d.months[d.months.length - 1]
      setParams({ ...(fy ? { fy } : {}), month: String(pick.id) }, { replace: true })
    }
  }).catch(e => toast(apiError(e).message, 'error')), [fy, periodId, setParams, toast])
  const loadList = useCallback(() => {
    if (!periodId) return
    setList(null)
    financeApi.closeChecklist(periodId).then(setList).catch(e => toast(apiError(e).message, 'error'))
  }, [periodId, toast])
  useEffect(() => { loadOverview() }, [loadOverview])
  useEffect(() => { loadList() }, [loadList])

  const act = async (actName, payload) => {
    try { setList(await financeApi.closeAction(periodId, actName, payload)); loadOverview(); return true } catch (e) { toast(apiError(e).message, 'error'); return false }
  }
  if (!ov) return <Page><Spinner label="Checking every month…" /></Page>
  const groups = list ? [...new Set(list.items.map(i => i.category))] : []
  const locked = list?.period.status === 'CLOSED'
  return (
    <Page>
      {toastNode}
      <PageBanner title="Month-end close" compact subtitle="The checklist ticks itself as work gets done — finish the critical steps, then lock the month"
        actions={<>
          <select className="fin-input" aria-label="Financial year" style={{ width: 130 }} value={ov.financial_year.id} onChange={e => setParams({ fy: e.target.value })}>
            {ov.years.map(y => <option key={y.id} value={y.id}>{y.name}</option>)}
          </select>
          {can('periods.close') && <button className="fin-btn" style={{ background: '#fff', color: PRIMARY, fontWeight: 700 }} onClick={() => setTasksOpen(true)}>Our close steps</button>}
        </>} />
      <div style={{ display: 'flex', gap: 10, overflowX: 'auto', paddingBottom: 6, marginBottom: 14 }}>
        {ov.months.map(m => {
          const on = String(m.id) === periodId
          const tone = m.status === 'CLOSED' ? '#067647' : m.overdue ? '#b42318' : m.is_current ? '#1e88e5' : '#8a5a00'
          return (
            <button key={m.id} onClick={() => setParams({ ...(fy ? { fy } : {}), month: String(m.id) })}
              style={{ minWidth: 132, textAlign: 'left', background: on ? PRIMARY : '#fff', color: on ? '#fff' : 'inherit', border: `1px solid ${on ? PRIMARY : BORDER}`, borderRadius: 12, padding: '10px 12px', cursor: 'pointer' }}>
              <div style={{ fontWeight: 700, fontSize: 13 }}>{m.name}</div>
              <div style={{ height: 5, background: on ? 'rgba(255,255,255,.25)' : '#eef2f6', borderRadius: 3, margin: '7px 0 5px' }}>
                <div style={{ width: `${m.score}%`, height: '100%', background: on ? '#fff' : tone, borderRadius: 3 }} />
              </div>
              <div style={{ fontSize: 11.5, opacity: on ? 0.85 : 1, color: on ? '#fff' : tone, fontWeight: 600 }}>
                {m.status === 'CLOSED' ? 'Locked' : m.is_current ? `In progress · ${m.score}%` : m.blockers ? `${m.blockers} critical left` : 'Ready to lock'}
              </div>
            </button>
          )
        })}
      </div>
      {!list ? <Spinner /> : (
        <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1fr) 300px', gap: 16, alignItems: 'start' }} className="mc-grid">
          <style>{'@media (max-width: 1000px) { .mc-grid { grid-template-columns: minmax(0, 1fr) !important; } }'}</style>
          <div style={{ display: 'grid', gap: 14, gridTemplateColumns: 'minmax(0, 1fr)' }}>
            {groups.map(gname => (
              <Card key={gname} title={gname} padded={false}>
                {list.items.filter(i => i.category === gname).map(i => {
                  const st = STATE[i.state]
                  return (
                    <div key={i.key} style={{ display: 'flex', gap: 12, padding: '11px 16px', borderTop: `1px solid ${BORDER}`, alignItems: 'flex-start' }}>
                      <span style={{ width: 26, height: 26, borderRadius: 8, background: st.bg, display: 'grid', placeItems: 'center', flexShrink: 0 }} title={st.label}><Icon d={st.icon} size={14} color={st.color} /></span>
                      <div style={{ flex: 1, minWidth: 0 }}>
                        <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
                          <strong style={{ fontSize: 13.5, color: i.state === 'na' ? MUTED : undefined }}>{i.label}</strong>
                          {i.critical && i.state !== 'na' && <Pill color="#a51f1f" bg="#fdf0f0">Critical</Pill>}
                          {i.owner && <Pill>{i.owner}</Pill>}
                          {i.due && <span style={{ fontSize: 11.5, color: MUTED }}>due {fmtDate(i.due)}</span>}
                        </div>
                        <div style={{ fontSize: 12.5, color: MUTED, marginTop: 2 }}>{i.detail}</div>
                        {i.signoff && <div style={{ fontSize: 12, color: '#1c5cab', marginTop: 3 }}>{i.signoff.status === 'NOT_NEEDED' ? 'Marked not needed' : 'Ticked'} by {i.signoff.by} · {fmtDateTime(i.signoff.at)}{i.signoff.note && ` — “${i.signoff.note}”`}</div>}
                      </div>
                      <div style={{ display: 'flex', gap: 6, flexShrink: 0 }}>
                        {i.path && i.state === 'todo' && <button className="fin-btn fin-btn-outline fin-btn-sm" onClick={() => navigate(`${base}/${i.path}`)}>Go</button>}
                        {!locked && i.state === 'todo' && (can('periods.close') || can('voucher.create')) && <button className="fin-btn fin-btn-ghost fin-btn-sm" onClick={() => setSigning(i)}>{i.auto ? 'Tick by hand' : 'Mark done'}</button>}
                        {!locked && i.signoff && <button className="fin-btn fin-btn-ghost fin-btn-sm" onClick={() => act('unsign', { key: i.key })}>Undo</button>}
                      </div>
                    </div>
                  )
                })}
              </Card>
            ))}
          </div>
          <div style={{ display: 'grid', gap: 14, position: 'sticky', top: 0 }}>
            <Card title={list.period.name}>
              <div style={{ fontSize: 34, fontWeight: 800, color: PRIMARY }}>{list.score}%</div>
              <div style={{ fontSize: 13, color: MUTED }}>{list.done} of {list.total} steps done</div>
              <div style={{ height: 8, background: '#eef2f6', borderRadius: 4, margin: '10px 0' }}>
                <div style={{ width: `${list.score}%`, height: '100%', background: list.ready_to_lock ? '#0ca30c' : '#fab219', borderRadius: 4 }} />
              </div>
              {locked ? (
                <Alert tone="success" title="Month locked">Closed by {list.period.closed_by} on {fmtDateTime(list.period.closed_at)}. Reopen it in Finance Settings → Financial years if a correction is needed.</Alert>
              ) : (
                <>
                  <p style={{ fontSize: 12.5, color: list.blockers ? '#8a5a00' : '#067647', margin: '0 0 10px' }}>
                    {list.blockers ? `${list.blockers} critical step(s) still to do before a clean lock.` : 'All critical steps are done — the month can be locked.'}
                  </p>
                  {can('periods.close') && <button className={`fin-btn ${list.ready_to_lock ? 'fin-btn-success' : 'fin-btn-outline'}`} style={{ width: '100%', justifyContent: 'center' }} onClick={() => setLocking(true)}>
                    <Icon d={ic.lock} size={14} /> {list.ready_to_lock ? 'Lock the month' : 'Lock anyway…'}</button>}
                </>
              )}
            </Card>
            <p style={{ fontSize: 12, color: MUTED, margin: 0 }}>Locking stops every posting dated in the month. Automatic checks re-run each time you open this page.</p>
          </div>
        </div>
      )}
      <SignModal item={signing} onClose={() => setSigning(null)} onSave={async (status, note) => { if (await act('signoff', { key: signing.key, status, note })) setSigning(null) }} />
      <LockModal open={locking} ready={list?.ready_to_lock} name={list?.period.name} onClose={() => setLocking(false)}
        onLock={async note => { if (await act('lock', { force_note: note })) { setLocking(false); toast('Month locked') } }} />
      <TasksModal open={tasksOpen} onClose={() => { setTasksOpen(false); loadList() }} toast={toast} />
    </Page>
  )
}

function SignModal({ item, onClose, onSave }) {
  const [status, setStatus] = useState('DONE')
  const [note, setNote] = useState('')
  useEffect(() => { if (item) { setStatus('DONE'); setNote('') } }, [item])
  if (!item) return null
  const needNote = item.auto
  return (
    <Modal open title={item.auto ? 'Tick an automatic check by hand' : 'Mark step done'} subtitle={item.label} onClose={onClose} width={480}
      footer={<><button className="fin-btn fin-btn-outline" onClick={onClose}>Cancel</button><button className="fin-btn fin-btn-primary" disabled={needNote && !note.trim()} onClick={() => onSave(status, note)}>Save</button></>}>
      <div style={{ display: 'grid', gap: 12, gridTemplateColumns: 'minmax(0, 1fr)' }}>
        <div style={{ display: 'flex', gap: 8 }}>
          <button className={`fin-chip ${status === 'DONE' ? 'fin-chip-on' : ''}`} onClick={() => setStatus('DONE')}>Done</button>
          <button className={`fin-chip ${status === 'NOT_NEEDED' ? 'fin-chip-on' : ''}`} onClick={() => setStatus('NOT_NEEDED')}>Not needed this month</button>
        </div>
        <Field label="Note" hint={needNote ? 'Required — the system thinks this is not done yet, so say why it is fine' : 'Optional'}>
          <textarea className="fin-input" rows={3} value={note} onChange={e => setNote(e.target.value)} />
        </Field>
      </div>
    </Modal>
  )
}

function LockModal({ open, ready, name, onClose, onLock }) {
  const [note, setNote] = useState('')
  useEffect(() => { if (open) setNote('') }, [open])
  return (
    <Modal open={open} title={`Lock ${name}?`} onClose={onClose} width={480}
      footer={<><button className="fin-btn fin-btn-outline" onClick={onClose}>Cancel</button><button className="fin-btn fin-btn-primary" disabled={!ready && !note.trim()} onClick={() => onLock(note)}><Icon d={ic.lock} size={14} /> Lock</button></>}>
      {ready ? <p style={{ margin: 0, fontSize: 13 }}>Nobody will be able to post, approve or cancel anything dated in {name}. A manager can reopen it later if needed.</p> : (
        <div style={{ display: 'grid', gap: 10 }}>
          <Alert tone="warn">Some critical steps are not done. Locking anyway is recorded in the audit log with your reason.</Alert>
          <Field label="Reason" required><textarea className="fin-input" rows={3} value={note} onChange={e => setNote(e.target.value)} /></Field>
        </div>
      )}
    </Modal>
  )
}

function TasksModal({ open, onClose, toast }) {
  const [tasks, setTasks] = useState([])
  const [members, setMembers] = useState([])
  const [draft, setDraft] = useState({ title: '', description: '', due_day: 5, owner: '' })
  const load = useCallback(() => financeApi.closeTasks().then(setTasks).catch(e => toast(apiError(e).message, 'error')), [toast])
  useEffect(() => { if (open) { load(); financeApi.members().then(setMembers).catch(() => {}) } }, [open, load])
  const save = async (t, patch) => { try { await financeApi.saveCloseTask(t.id, patch); load() } catch (e) { toast(apiError(e).message, 'error') } }
  const add = async () => {
    try { await financeApi.saveCloseTask(null, { ...draft, owner: draft.owner || null, sequence: (tasks.length + 1) * 10 }); setDraft({ title: '', description: '', due_day: 5, owner: '' }); load() }
    catch (e) { toast(apiError(e).message, 'error') }
  }
  return (
    <Modal open={open} title="Our close steps" subtitle="Steps your team does every month, on top of the automatic checks" onClose={onClose} width={720}
      footer={<button className="fin-btn fin-btn-primary" onClick={onClose}>Done</button>}>
      <div style={{ display: 'grid', gap: 8 }}>
        {tasks.map(t => (
          <div key={t.id} style={{ display: 'grid', gridTemplateColumns: '1fr 150px 90px auto auto', gap: 8, alignItems: 'center', opacity: t.is_active ? 1 : 0.5 }}>
            <div><div style={{ fontWeight: 600, fontSize: 13 }}>{t.title}</div><div style={{ fontSize: 11.5, color: MUTED }}>{t.description}</div></div>
            <select className="fin-input" style={{ padding: '6px 8px' }} value={t.owner || ''} aria-label="Owner" onChange={e => save(t, { owner: e.target.value || null })}>
              <option value="">No owner</option>{members.map(m => <option key={m.user_id} value={m.user_id}>{m.name}</option>)}
            </select>
            <input className="fin-input" style={{ padding: '6px 8px' }} aria-label="Days after month-end" value={t.due_day} onChange={e => setTasks(ts => ts.map(x => (x.id === t.id ? { ...x, due_day: e.target.value.replace(/\D/g, '') } : x)))} onBlur={e => save(t, { due_day: Number(e.target.value || 0) })} />
            <button className="fin-btn fin-btn-ghost fin-btn-sm" onClick={() => save(t, { is_active: !t.is_active })}>{t.is_active ? 'Pause' : 'Use'}</button>
            <button className="fin-btn fin-btn-ghost" aria-label={`Delete ${t.title}`} onClick={async () => { await financeApi.deleteCloseTask(t.id); load() }}><Icon d={ic.trash} size={13} /></button>
          </div>
        ))}
        <div style={{ borderTop: `1px solid ${BORDER}`, paddingTop: 12, marginTop: 4 }}>
          <Grid min={160}>
            <Field label="New step"><input className="fin-input" value={draft.title} onChange={e => setDraft({ ...draft, title: e.target.value })} placeholder="e.g. Stock count sheet received" /></Field>
            <Field label="Details"><input className="fin-input" value={draft.description} onChange={e => setDraft({ ...draft, description: e.target.value })} /></Field>
            <Field label="Days after month-end"><input className="fin-input" value={draft.due_day} onChange={e => setDraft({ ...draft, due_day: e.target.value.replace(/\D/g, '') })} /></Field>
          </Grid>
          <button className="fin-btn fin-btn-primary fin-btn-sm" style={{ marginTop: 10 }} disabled={!draft.title.trim()} onClick={add}><Icon d={ic.plus} size={13} /> Add step</button>
        </div>
      </div>
    </Modal>
  )
}
