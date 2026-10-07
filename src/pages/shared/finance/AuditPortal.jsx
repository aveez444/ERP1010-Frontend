// pages/shared/finance/AuditPortal.jsx
// Audit & integrity: the tamper-evident ledger seal, and the auditor portal (engagements, sampling, ticks, queries, working paper).
import { useCallback, useEffect, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { financeApi, saveBlob } from './financeApi'
import {
  BORDER, MUTED, PRIMARY, VOUCHER_ORDER, VOUCHER_TYPES, apiError, fmtAmt, fmtDate, fmtDateTime, financeBase, fyStartISO, ic, todayISO, useAccess, useToast,
} from './financeCore'
import { Alert, AmountInput, Card, EmptyState, Field, Grid, Icon, Modal, Page, PageBanner, Spinner, TypeBadge } from './financeUI'
import { Pill, Tabs, Tile } from './p2UI'

const ITEM = { PENDING: ['Not checked', '#475569', '#f1f5f9'], VERIFIED: ['Verified', '#067647', '#ecfdf3'], EXCEPTION: ['Exception', '#a51f1f', '#fdf0f0'] }
const METHODS = [
  ['MUS', 'Monetary unit (value-weighted)', 'Bigger vouchers are more likely to be picked; anything above the interval is always picked. The standard for testing overstatement.'],
  ['RANDOM', 'Random', 'Every voucher has the same chance.'],
  ['STRATIFIED', 'Stratified by amount', 'Splits vouchers into four amount bands and picks from each.'],
  ['TOP', 'Largest items', 'The biggest vouchers in the population.'],
  ['GUARDIAN', 'Guardian-flagged', 'Vouchers with open Guardian findings.'],
]

export default function AuditPortal({ role = 'employee' }) {
  const [params, setParams] = useSearchParams()
  const tab = params.get('tab') || 'engagements'
  const [toastNode, toast] = useToast()
  return (
    <Page>
      {toastNode}
      <PageBanner title="Audit & integrity" compact subtitle="Tamper-evident ledger, and a portal where your auditors sample, tick and query — without spreadsheets" />
      <Tabs value={tab} onChange={t => setParams({ tab: t })} tabs={[['engagements', 'Auditor portal'], ['integrity', 'Ledger seal']]} />
      {tab === 'integrity' ? <Integrity toast={toast} /> : <Engagements role={role} toast={toast} params={params} setParams={setParams} />}
    </Page>
  )
}

/* ─────────────── Ledger seal ─────────────── */
function Integrity({ toast }) {
  const { can } = useAccess()
  const [v, setV] = useState(null)
  const [note, setNote] = useState('')
  const load = useCallback(() => { setV(null); financeApi.integrity().then(setV).catch(e => toast(apiError(e).message, 'error')) }, [toast])
  useEffect(() => { load() }, [load])
  if (!v) return <Spinner label="Re-checking every seal…" />
  const save = async () => {
    try { setV(await financeApi.saveFingerprint(note)); setNote(''); toast('Fingerprint saved — keep a printed copy') } catch (e) { toast(apiError(e).message, 'error') }
  }
  return (
    <div style={{ display: 'grid', gap: 14, gridTemplateColumns: 'minmax(0, 1fr)' }}>
      <div style={{ background: v.ok ? '#ecfdf3' : '#fdf0f0', border: `1px solid ${v.ok ? '#abefc6' : '#f5c2c2'}`, borderRadius: 14, padding: '18px 22px', display: 'flex', gap: 16, alignItems: 'center' }}>
        <span style={{ width: 46, height: 46, borderRadius: 12, background: v.ok ? '#067647' : '#b42318', display: 'grid', placeItems: 'center', flexShrink: 0 }}>
          <Icon d={v.ok ? ic.lock : ic.alert} size={22} color="#fff" />
        </span>
        <div style={{ flex: 1 }}>
          <div style={{ fontSize: 17, fontWeight: 800, color: v.ok ? '#067647' : '#a51f1f' }}>{v.ok ? 'The ledger is intact' : 'The ledger has been tampered with'}</div>
          <div style={{ fontSize: 13, color: '#334155' }}>{v.ok
            ? `All ${v.sealed.toLocaleString('en-IN')} posted entries still match the seals made when they were posted. Nothing was changed, deleted or slipped in.`
            : 'The seals no longer match the entries below. Restore the last good backup and find out who had database access.'}</div>
          <div style={{ fontSize: 12, color: MUTED, marginTop: 4 }}>Checked {fmtDateTime(v.checked_at)}</div>
        </div>
        <button className="fin-btn fin-btn-outline fin-no-print" onClick={load}><Icon d={ic.refresh} size={14} /> Check again</button>
        <button className="fin-btn fin-btn-outline fin-no-print" onClick={() => window.print()}><Icon d={ic.printer} size={14} /> Print certificate</button>
      </div>
      {v.problems.length > 0 && (
        <Card title="Where the chain breaks" padded={false}>
          {v.problems.map((p, i) => <div key={i} style={{ padding: '10px 16px', borderTop: `1px solid ${BORDER}`, fontSize: 13, color: '#a51f1f' }}>{p.text}</div>)}
        </Card>
      )}
      <Grid min={200}>
        <Tile label="Entries in the ledger" value={v.entries.toLocaleString('en-IN')} />
        <Tile label="Sealed" value={v.sealed.toLocaleString('en-IN')} tone={v.sealed === v.entries ? 'good' : 'warn'} />
        <Tile label="Latest seal number" value={v.head.seq.toLocaleString('en-IN')} />
      </Grid>
      <Card title="Current fingerprint" subtitle="SHA-256 of the whole chain. Write it down, print it or e-mail it to your auditor — if anyone later rebuilds the chain, it will not match.">
        <code style={{ display: 'block', fontSize: 13, wordBreak: 'break-all', background: '#0f172a', color: '#a7f3d0', padding: '12px 14px', borderRadius: 8 }}>{v.head.hash}</code>
        {(can('audit.manage') || can('settings.manage')) && (
          <div className="fin-no-print" style={{ display: 'flex', gap: 8, marginTop: 12 }}>
            <input className="fin-input" placeholder="Note, e.g. Sent to CA Sharma for FY close" value={note} onChange={e => setNote(e.target.value)} />
            <button className="fin-btn fin-btn-primary" onClick={save}>Save fingerprint</button>
          </div>
        )}
      </Card>
      <Card title="Saved fingerprints" subtitle="One is saved automatically every day. Each is re-checked against the chain." padded={false}>
        {v.anchors.length === 0 ? <p style={{ padding: 16, margin: 0, fontSize: 13, color: MUTED }}>None yet.</p> : (
          <table className="fin-table">
            <thead><tr><th>Saved</th><th>By</th><th>Seal no.</th><th>Fingerprint</th><th>Still matches?</th><th>Note</th></tr></thead>
            <tbody>{v.anchors.map(a => (
              <tr key={a.id}><td>{fmtDateTime(a.created_at)}</td><td>{a.by}</td><td className="fin-num">{a.seq}</td><td><code style={{ fontSize: 11.5 }}>{a.hash.slice(0, 16)}…</code></td>
                <td>{a.ok === null ? '—' : a.ok ? <Pill color="#067647" bg="#ecfdf3">Yes</Pill> : <Pill color="#a51f1f" bg="#fdf0f0">No</Pill>}</td><td style={{ fontSize: 12.5 }}>{a.note}</td></tr>
            ))}</tbody>
          </table>
        )}
      </Card>
    </div>
  )
}

/* ─────────────── Auditor portal ─────────────── */
function Engagements({ role, toast, params, setParams }) {
  const [data, setData] = useState(null)
  const [creating, setCreating] = useState(false)
  const id = params.get('engagement')
  const load = useCallback(() => financeApi.engagements().then(setData).catch(e => toast(apiError(e).message, 'error')), [toast])
  useEffect(() => { load() }, [load])
  if (!data) return <Spinner />
  if (id) return <EngagementDetail id={id} role={role} toast={toast} canManage={data.can_manage} canReview={data.can_review} onBack={() => { setParams({}); load() }} />
  return (
    <div style={{ display: 'grid', gap: 14, gridTemplateColumns: 'minmax(0, 1fr)' }}>
      {data.can_manage && <div><button className="fin-btn fin-btn-primary" onClick={() => setCreating(true)}><Icon d={ic.plus} size={14} /> New audit engagement</button></div>}
      {data.engagements.length === 0 ? (
        <Card><EmptyState title="No audits set up" message={data.can_manage ? 'Create an engagement for your statutory, internal or tax audit and give the auditor a login that expires on its own.' : 'You have not been added to an audit yet.'} /></Card>
      ) : (
        <Grid min={320}>
          {data.engagements.map(e => (
            <Card key={e.id} title={e.name} subtitle={`${fmtDate(e.period_from)} – ${fmtDate(e.period_to)}`} actions={<button className="fin-btn fin-btn-outline fin-btn-sm" onClick={() => setParams({ engagement: e.id })}>Open</button>}>
              <div style={{ display: 'grid', gap: 5, fontSize: 13 }}>
                <div>Auditors: {e.auditors.map(a => a.name).join(', ') || '—'}</div>
                <div>{e.items} vouchers sampled · <span style={{ color: '#067647' }}>{e.verified} verified</span> · <span style={{ color: '#a51f1f' }}>{e.exceptions} exceptions</span></div>
                <div>{e.open_queries} open quer{e.open_queries === 1 ? 'y' : 'ies'}</div>
                <div style={{ color: e.access_expired ? '#a51f1f' : MUTED, fontSize: 12 }}>{e.access_until ? `Auditor access ${e.access_expired ? 'ended' : 'until'} ${fmtDate(e.access_until)}` : 'No end date for auditor access'}</div>
              </div>
            </Card>
          ))}
        </Grid>
      )}
      <EngagementModal open={creating} onClose={() => setCreating(false)} toast={toast} onSaved={e => { setCreating(false); load(); setParams({ engagement: e.id }) }} />
    </div>
  )
}

function EngagementModal({ open, onClose, onSaved, toast, existing }) {
  const [f, setF] = useState({})
  const [users, setUsers] = useState([])
  const [newAud, setNewAud] = useState(false)
  useEffect(() => {
    if (!open) return
    const y = new Date(fyStartISO()).getFullYear()
    setF(existing ? { ...existing, auditors: existing.auditors.map(a => a.id) } : {
      name: `Statutory audit FY ${y - 1}-${String(y).slice(2)}`, period_from: `${y - 1}-04-01`, period_to: `${y}-03-31`, materiality: '',
      access_until: '', auditors: [], new_auditor: { username: '', password: '', full_name: '', email: '' },
    })
    setNewAud(false)
    financeApi.members().then(setUsers).catch(() => {})
  }, [open, existing])
  if (!open) return null
  const save = async () => {
    try {
      const payload = { ...f, new_auditor: newAud ? f.new_auditor : null }
      onSaved(existing ? await financeApi.updateEngagement(existing.id, payload) : await financeApi.createEngagement(payload))
    } catch (e) { toast(apiError(e).message, 'error') }
  }
  const toggle = uid => setF(x => ({ ...x, auditors: x.auditors.includes(uid) ? x.auditors.filter(i => i !== uid) : [...x.auditors, uid] }))
  return (
    <Modal open title={existing ? 'Edit engagement' : 'New audit engagement'} onClose={onClose} width={620}
      footer={<><button className="fin-btn fin-btn-outline" onClick={onClose}>Cancel</button><button className="fin-btn fin-btn-primary" onClick={save}>Save</button></>}>
      <div style={{ display: 'grid', gap: 12, gridTemplateColumns: 'minmax(0, 1fr)' }}>
        <Field label="Name" required><input className="fin-input" value={f.name || ''} onChange={e => setF({ ...f, name: e.target.value })} /></Field>
        <Grid min={150}>
          <Field label="Period from"><input type="date" className="fin-input" value={f.period_from || ''} onChange={e => setF({ ...f, period_from: e.target.value })} /></Field>
          <Field label="Period to"><input type="date" className="fin-input" value={f.period_to || ''} onChange={e => setF({ ...f, period_to: e.target.value })} /></Field>
          <Field label="Materiality (₹)" hint="Used to suggest sample sizes"><AmountInput value={f.materiality} onChange={v => setF({ ...f, materiality: v })} /></Field>
          <Field label="Auditor access until" hint="Their login stops working after this"><input type="date" className="fin-input" value={f.access_until || ''} onChange={e => setF({ ...f, access_until: e.target.value })} /></Field>
        </Grid>
        <Field label="Auditors from your users">
          <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
            {users.map(u => <button key={u.user_id} type="button" className={`fin-chip ${f.auditors?.includes(u.user_id) ? 'fin-chip-on' : ''}`} onClick={() => toggle(u.user_id)}>{u.name} · {u.role}</button>)}
          </div>
        </Field>
        <label style={{ display: 'flex', gap: 8, alignItems: 'center', fontSize: 13 }}><input type="checkbox" checked={newAud} onChange={e => setNewAud(e.target.checked)} /> Create a new auditor login (read-only, expires with the engagement)</label>
        {newAud && (
          <Grid min={150}>
            <Field label="Username"><input className="fin-input" value={f.new_auditor.username} onChange={e => setF({ ...f, new_auditor: { ...f.new_auditor, username: e.target.value.trim() } })} /></Field>
            <Field label="Password" hint="At least 8 characters"><input type="password" className="fin-input" autoComplete="new-password" value={f.new_auditor.password} onChange={e => setF({ ...f, new_auditor: { ...f.new_auditor, password: e.target.value } })} /></Field>
            <Field label="Full name"><input className="fin-input" value={f.new_auditor.full_name} onChange={e => setF({ ...f, new_auditor: { ...f.new_auditor, full_name: e.target.value } })} /></Field>
            <Field label="E-mail"><input className="fin-input" value={f.new_auditor.email} onChange={e => setF({ ...f, new_auditor: { ...f.new_auditor, email: e.target.value } })} /></Field>
          </Grid>
        )}
        <Field label="Notes"><textarea className="fin-input" rows={2} value={f.notes || ''} onChange={e => setF({ ...f, notes: e.target.value })} /></Field>
      </div>
    </Modal>
  )
}

function EngagementDetail({ id, role, toast, canManage, canReview, onBack }) {
  const navigate = useNavigate()
  const base = financeBase(role)
  const [e, setE] = useState(null)
  const [sampleId, setSampleId] = useState(null)
  const [newSample, setNewSample] = useState(false)
  const [editing, setEditing] = useState(false)
  const [asking, setAsking] = useState(null)
  const load = useCallback(() => financeApi.engagement(id).then(setE).catch(err => { toast(apiError(err).message, 'error'); onBack() }), [id, toast, onBack])
  useEffect(() => { load() }, [load])
  if (!e) return <Spinner />
  const download = () => financeApi.workingPaper(id).then(res => saveBlob(res, 'Working paper.xlsx')).catch(err => toast(apiError(err).message, 'error'))
  return (
    <div style={{ display: 'grid', gap: 14, gridTemplateColumns: 'minmax(0, 1fr)' }}>
      <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
        <button className="fin-btn fin-btn-ghost" onClick={onBack}><Icon d={ic.arrowLeft} size={14} /> All engagements</button>
        <h2 style={{ margin: 0, fontSize: 18, color: PRIMARY, flex: 1 }}>{e.name}</h2>
        {canManage && <button className="fin-btn fin-btn-outline fin-btn-sm" onClick={() => setEditing(true)}><Icon d={ic.edit} size={13} /> Edit</button>}
        <button className="fin-btn fin-btn-outline fin-btn-sm" onClick={download}><Icon d={ic.download} size={13} /> Working paper (Excel)</button>
      </div>
      <Grid min={170}>
        <Tile label="Period" value={`${fmtDate(e.period_from)}`} sub={`to ${fmtDate(e.period_to)}`} />
        <Tile label="Materiality" value={Number(e.materiality) ? `₹${fmtAmt(e.materiality)}` : '—'} />
        <Tile label="Sampled" value={e.items} sub={`${e.verified} verified · ${e.exceptions} exceptions`} tone={e.exceptions ? 'warn' : undefined} />
        <Tile label="Open queries" value={e.open_queries} tone={e.open_queries ? 'warn' : 'good'} />
      </Grid>
      <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1fr) 360px', gap: 16, alignItems: 'start' }} className="ae-grid">
        <style>{'@media (max-width: 1100px) { .ae-grid { grid-template-columns: minmax(0, 1fr) !important; } }'}</style>
        <div style={{ display: 'grid', gap: 14, minWidth: 0, gridTemplateColumns: 'minmax(0, 1fr)' }}>
          <Card title="Samples" actions={canReview || canManage ? <button className="fin-btn fin-btn-primary fin-btn-sm" onClick={() => setNewSample(true)}><Icon d={ic.plus} size={13} /> New sample</button> : null} padded={false}>
            {e.sample_list.length === 0 ? <p style={{ padding: 16, margin: 0, fontSize: 13, color: MUTED }}>No samples yet.</p> : e.sample_list.map(s => (
              <button key={s.id} onClick={() => setSampleId(s.id === sampleId ? null : s.id)}
                style={{ display: 'flex', width: '100%', textAlign: 'left', gap: 10, alignItems: 'center', border: 'none', borderTop: `1px solid ${BORDER}`, background: s.id === sampleId ? '#eff6ff' : '#fff', padding: '10px 16px', cursor: 'pointer' }}>
                <div style={{ flex: 1 }}>
                  <div style={{ fontWeight: 600, fontSize: 13 }}>{s.name}</div>
                  <div style={{ fontSize: 11.5, color: MUTED }}>{s.method_label} · seed {s.seed} · from {s.population_count} vouchers worth ₹{fmtAmt(s.population_value)} · {s.created_by}</div>
                </div>
                <Pill color="#067647" bg="#ecfdf3">{s.verified}/{s.items}</Pill>
                {s.exceptions > 0 && <Pill color="#a51f1f" bg="#fdf0f0">{s.exceptions} exc.</Pill>}
              </button>
            ))}
          </Card>
          {sampleId && <SampleTable key={sampleId} id={sampleId} canTick={canReview} toast={toast} onChanged={load} onVoucher={vid => navigate(`${base}/vouchers/${vid}`)}
            onAsk={row => setAsking({ voucher: row.voucher_id, subject: `${row.voucher_number} — ${row.party || VOUCHER_TYPES[row.voucher_type]?.label}` })} />}
        </div>
        <Card title="Queries" actions={canReview && <button className="fin-btn fin-btn-outline fin-btn-sm" onClick={() => setAsking({ subject: '', voucher: null })}>Raise a query</button>} padded={false}>
          {e.queries.length === 0 ? <p style={{ padding: 16, margin: 0, fontSize: 13, color: MUTED }}>No queries.</p> : e.queries.map(q => <QueryRow key={q.id} q={q} canManage={canManage} canReview={canReview} toast={toast} onChanged={load} onVoucher={vid => navigate(`${base}/vouchers/${vid}`)} />)}
        </Card>
      </div>
      <SampleModal open={newSample} engagement={e} onClose={() => setNewSample(false)} toast={toast} onCreated={sid => { setNewSample(false); load(); setSampleId(sid) }} />
      <EngagementModal open={editing} existing={e} onClose={() => setEditing(false)} toast={toast} onSaved={() => { setEditing(false); load() }} />
      <QueryModal draft={asking} engagementId={id} onClose={() => setAsking(null)} toast={toast} onSaved={() => { setAsking(null); load() }} />
    </div>
  )
}

function SampleTable({ id, canTick, toast, onChanged, onVoucher, onAsk }) {
  const [s, setS] = useState(null)
  const load = useCallback(() => financeApi.sample(id).then(setS).catch(e => toast(apiError(e).message, 'error')), [id, toast])
  useEffect(() => { load() }, [load])
  if (!s) return <Spinner />
  const tick = async (row, status) => {
    let note = row.note
    if (status === 'EXCEPTION') {
      note = window.prompt('Describe the exception', row.note || '')
      if (!note) return
    }
    try { await financeApi.tickSampleItem(row.id, { status, note }); load(); onChanged() } catch (e) { toast(apiError(e).message, 'error') }
  }
  return (
    <Card title={s.name} subtitle={`${s.method} · seed ${s.seed} — re-drawing with this seed gives the same sample`} padded={false}>
      <div style={{ overflowX: 'auto' }}>
        <table className="fin-table">
          <thead><tr><th>Voucher</th><th>Date</th><th>Party</th><th style={{ textAlign: 'right' }}>Amount</th><th>Why picked</th><th>Result</th><th /></tr></thead>
          <tbody>{s.rows.map(r => {
            const [label, color, bg] = ITEM[r.status]
            return (
              <tr key={r.id} className="fin-row">
                <td><button className="fin-link" onClick={() => onVoucher(r.voucher_id)}>{r.voucher_number}</button> <TypeBadge type={r.voucher_type} />{!r.has_attachment && <div style={{ fontSize: 11, color: '#8a5a00' }}>no bill attached</div>}</td>
                <td>{fmtDate(r.voucher_date)}</td>
                <td style={{ maxWidth: 180 }}>{r.party || '—'}<div style={{ fontSize: 11, color: MUTED, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{r.narration}</div></td>
                <td className="fin-num">{fmtAmt(r.amount)}</td>
                <td style={{ fontSize: 12, maxWidth: 200 }}>{r.reason}</td>
                <td><Pill color={color} bg={bg}>{label}</Pill>{r.note && <div style={{ fontSize: 11, color: MUTED }}>{r.note}</div>}{r.reviewed_by && <div style={{ fontSize: 10.5, color: MUTED }}>{r.reviewed_by}</div>}</td>
                <td style={{ whiteSpace: 'nowrap' }}>{canTick && <>
                  <button className="fin-btn fin-btn-ghost fin-btn-sm" title="Verified" onClick={() => tick(r, 'VERIFIED')}><Icon d={ic.check} size={14} color="#067647" /></button>
                  <button className="fin-btn fin-btn-ghost fin-btn-sm" title="Exception" onClick={() => tick(r, 'EXCEPTION')}><Icon d={ic.alert} size={14} color="#a51f1f" /></button>
                  <button className="fin-btn fin-btn-ghost fin-btn-sm" title="Ask the finance team" onClick={() => onAsk(r)}><Icon d={ic.send} size={13} /></button>
                </>}</td>
              </tr>
            )
          })}</tbody>
        </table>
      </div>
    </Card>
  )
}

function SampleModal({ open, engagement, onClose, onCreated, toast }) {
  const [f, setF] = useState({ method: 'MUS', size: 25, seed: '', confidence: '95', filters: { types: [], min_amount: '', weekend: false, round: false, posted_after_period: false } })
  const [pop, setPop] = useState(null)
  const filters = JSON.stringify(f.filters)
  useEffect(() => {
    if (!open) return
    financeApi.auditPopulation(engagement.id, { filters: JSON.parse(filters), confidence: f.confidence }).then(p => {
      setPop(p)
      if (p.suggested_size) setF(x => ({ ...x, size: Math.min(p.suggested_size, p.count) }))
    }).catch(() => setPop(null))
  }, [open, engagement.id, filters, f.confidence])
  if (!open) return null
  const setFilter = (k, v) => setF(x => ({ ...x, filters: { ...x.filters, [k]: v } }))
  const create = async () => {
    try { const r = await financeApi.createSample(engagement.id, { ...f, filters: { ...f.filters, min_amount: f.filters.min_amount || null } }); onCreated(r.id) }
    catch (e) { toast(apiError(e).message, 'error') }
  }
  const method = METHODS.find(m => m[0] === f.method)
  return (
    <Modal open title="New sample" subtitle="Pick the population, then how to sample it" onClose={onClose} width={660}
      footer={<><button className="fin-btn fin-btn-outline" onClick={onClose}>Cancel</button><button className="fin-btn fin-btn-primary" disabled={!pop?.count} onClick={create}>Draw sample</button></>}>
      <div style={{ display: 'grid', gap: 14, gridTemplateColumns: 'minmax(0, 1fr)' }}>
        <Field label="Voucher types (none = all)">
          <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
            {VOUCHER_ORDER.map(t => <button key={t} type="button" className={`fin-chip ${f.filters.types.includes(t) ? 'fin-chip-on' : ''}`}
              onClick={() => setFilter('types', f.filters.types.includes(t) ? f.filters.types.filter(x => x !== t) : [...f.filters.types, t])}>{VOUCHER_TYPES[t].label}</button>)}
          </div>
        </Field>
        <div style={{ display: 'flex', gap: 16, flexWrap: 'wrap', fontSize: 13 }}>
          <label style={{ display: 'flex', gap: 6, alignItems: 'center' }}><input type="checkbox" checked={f.filters.weekend} onChange={e => setFilter('weekend', e.target.checked)} /> Weekend-dated only</label>
          <label style={{ display: 'flex', gap: 6, alignItems: 'center' }}><input type="checkbox" checked={f.filters.round} onChange={e => setFilter('round', e.target.checked)} /> Round amounts only</label>
          <label style={{ display: 'flex', gap: 6, alignItems: 'center' }}><input type="checkbox" checked={f.filters.posted_after_period} onChange={e => setFilter('posted_after_period', e.target.checked)} /> Posted after their month ended</label>
        </div>
        <Grid min={150}>
          <Field label="Minimum amount"><AmountInput value={f.filters.min_amount} onChange={v => setFilter('min_amount', v)} /></Field>
          <Field label="Method"><select className="fin-input" value={f.method} onChange={e => setF({ ...f, method: e.target.value })}>{METHODS.map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select></Field>
          <Field label="Confidence"><select className="fin-input" value={f.confidence} onChange={e => setF({ ...f, confidence: e.target.value })}>{['90', '95', '99'].map(c => <option key={c} value={c}>{c}%</option>)}</select></Field>
          <Field label="Sample size"><input className="fin-input" inputMode="numeric" value={f.size} onChange={e => setF({ ...f, size: e.target.value.replace(/\D/g, '') })} /></Field>
          <Field label="Seed" hint="Blank = random; reuse a seed to re-draw the same sample"><input className="fin-input" inputMode="numeric" value={f.seed} onChange={e => setF({ ...f, seed: e.target.value.replace(/\D/g, '') })} /></Field>
        </Grid>
        <p style={{ margin: 0, fontSize: 12.5, color: MUTED }}>{method?.[2]}</p>
        {pop && <Alert tone="info">Population: <b>{pop.count}</b> vouchers worth <b>₹{fmtAmt(pop.value)}</b>{pop.suggested_size ? <> · suggested size <b>{pop.suggested_size}</b> at {f.confidence}% confidence for materiality ₹{fmtAmt(engagement.materiality)}</> : ' · enter a materiality on the engagement for a suggested size'}</Alert>}
      </div>
    </Modal>
  )
}

function QueryRow({ q, canManage, canReview, toast, onChanged, onVoucher }) {
  const [answer, setAnswer] = useState('')
  const colors = { OPEN: ['#8a5a00', '#fff8e8'], ANSWERED: ['#1c5cab', '#eef5fd'], CLOSED: ['#067647', '#ecfdf3'] }[q.status]
  const update = async payload => { try { await financeApi.updateQuery(q.id, payload); setAnswer(''); onChanged() } catch (e) { toast(apiError(e).message, 'error') } }
  return (
    <div style={{ padding: '11px 16px', borderTop: `1px solid ${BORDER}`, display: 'grid', gap: 5 }}>
      <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}><strong style={{ fontSize: 13, flex: 1 }}>{q.subject}</strong><Pill color={colors[0]} bg={colors[1]}>{q.status_label}</Pill></div>
      {q.voucher_id && <button className="fin-link" style={{ fontSize: 12 }} onClick={() => onVoucher(q.voucher_id)}>{q.voucher_number}</button>}
      <div style={{ fontSize: 12.5 }}>{q.question}</div>
      <div style={{ fontSize: 11, color: MUTED }}>{q.raised_by} · {fmtDateTime(q.raised_at)}</div>
      {q.answer && <div style={{ fontSize: 12.5, background: '#f8fafc', borderRadius: 8, padding: '7px 10px' }}><b>{q.answered_by}:</b> {q.answer}</div>}
      {canManage && q.status !== 'CLOSED' && (
        <div style={{ display: 'flex', gap: 6 }}>
          <input className="fin-input" style={{ padding: '6px 9px' }} placeholder="Reply…" value={answer} onChange={e => setAnswer(e.target.value)} />
          <button className="fin-btn fin-btn-primary fin-btn-sm" disabled={!answer.trim()} onClick={() => update({ answer })}>Reply</button>
        </div>
      )}
      {canReview && q.status === 'ANSWERED' && <div><button className="fin-btn fin-btn-outline fin-btn-sm" onClick={() => update({ status: 'CLOSED' })}>Close query</button></div>}
    </div>
  )
}

function QueryModal({ draft, engagementId, onClose, onSaved, toast }) {
  const [f, setF] = useState({ subject: '', question: '', voucher: null })
  useEffect(() => { if (draft) setF({ subject: draft.subject || '', question: '', voucher: draft.voucher || null }) }, [draft])
  if (!draft) return null
  const save = async () => { try { await financeApi.raiseQuery(engagementId, f); onSaved() } catch (e) { toast(apiError(e).message, 'error') } }
  return (
    <Modal open title="Raise a query" subtitle="The finance team sees it and replies here" onClose={onClose} width={520}
      footer={<><button className="fin-btn fin-btn-outline" onClick={onClose}>Cancel</button><button className="fin-btn fin-btn-primary" disabled={!f.subject.trim() || !f.question.trim()} onClick={save}>Send query</button></>}>
      <div style={{ display: 'grid', gap: 12, gridTemplateColumns: 'minmax(0, 1fr)' }}>
        <Field label="Subject" required><input className="fin-input" value={f.subject} onChange={e => setF({ ...f, subject: e.target.value })} /></Field>
        <Field label="Question" required><textarea className="fin-input" rows={4} value={f.question} onChange={e => setF({ ...f, question: e.target.value })} placeholder="e.g. Please share the rent agreement and the landlord's PAN." /></Field>
      </div>
    </Modal>
  )
}
