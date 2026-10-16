// pages/shared/finance/Guardian.jsx
// Guardian 2.0: every forensic finding, what each check looks for, and a review trail (fine / false alarm / escalated).
import { useCallback, useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { DashStyles, SeverityPill } from './DashboardParts'
import { financeApi } from './financeApi'
import { BORDER, MUTED, PRIMARY, apiError, fmtDateTime, financeBase, ic, useAccess, useToast } from './financeCore'
import { Card, EmptyState, Field, Grid, Icon, Modal, Page, PageBanner, Spinner } from './financeUI'
import { Pill, Tabs, Tile } from './p2UI'

const REVIEW = { OK: ['Checked — fine', '#067647', '#ecfdf3'], FALSE_ALARM: ['False alarm', '#475569', '#f1f5f9'], ESCALATED: ['Escalated', '#a51f1f', '#fdf0f0'] }

export default function Guardian({ role = 'employee' }) {
  const navigate = useNavigate()
  const base = financeBase(role)
  const { can } = useAccess()
  const [toastNode, toast] = useToast()
  const [g, setG] = useState(null)
  const [view, setView] = useState('open')
  const [sev, setSev] = useState('')
  const [reviewing, setReviewing] = useState(null)
  const canReview = can('audit.manage') || can('voucher.approve')

  const load = useCallback(() => financeApi.guardian().then(setG).catch(e => toast(apiError(e).message, 'error')), [toast])
  useEffect(() => { load() }, [load])
  const rows = useMemo(() => (g?.findings || []).filter(f => (view === 'all' || (view === 'open' ? f.open : !f.open)) && (!sev || f.severity === sev)), [g, view, sev])
  if (!g) return <Page><Spinner label="Running the checks…" /></Page>

  const reopen = async f => {
    try { await financeApi.reopenFinding(f.key); toast('Finding reopened'); load() } catch (e) { toast(apiError(e).message, 'error') }
  }
  const openCount = g.findings.filter(f => f.open).length
  return (
    <Page>
      {toastNode}
      <DashStyles />
      <PageBanner title="Guardian" compact subtitle={`${g.checks.length} forensic checks on ${g.scanned} posted vouchers this year — each finding can be reviewed and signed off`}
        actions={<button className="fin-btn" style={{ background: '#fff', color: PRIMARY, fontWeight: 700 }} onClick={load}><Icon d={ic.refresh} size={14} color={PRIMARY} /> Run again</button>} />
      <Grid min={170} style={{ marginBottom: 14 }}>
        <Tile label="Critical" value={g.counts.critical} tone={g.counts.critical ? 'bad' : 'good'} onClick={() => { setView('open'); setSev('critical') }} />
        <Tile label="Serious" value={g.counts.serious} tone={g.counts.serious ? 'bad' : 'good'} onClick={() => { setView('open'); setSev('serious') }} />
        <Tile label="Warnings" value={g.counts.warning} tone={g.counts.warning ? 'warn' : 'good'} onClick={() => { setView('open'); setSev('warning') }} />
        <Tile label="For information" value={g.counts.info} onClick={() => { setView('open'); setSev('info') }} />
        <Tile label="Reviewed" value={g.reviewed} sub="signed off by a person" onClick={() => { setView('reviewed'); setSev('') }} />
      </Grid>
      <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1fr) 300px', gap: 16, alignItems: 'start' }} className="gd-grid">
        <style>{'@media (max-width: 1000px) { .gd-grid { grid-template-columns: minmax(0, 1fr) !important; } }'}</style>
        <Card padded={false}>
          <div style={{ padding: '6px 16px 0' }}>
            <Tabs value={view} onChange={v => { setView(v); setSev('') }} tabs={[['open', 'Open', openCount], ['reviewed', 'Reviewed', g.reviewed], ['all', 'All']]} />
          </div>
          {sev && <div style={{ padding: '0 16px 10px' }}><button className="fin-chip fin-chip-on" onClick={() => setSev('')}>{sev} ✕</button></div>}
          {rows.length === 0 ? <EmptyState title={view === 'open' ? 'Nothing open' : 'Nothing here'} message={view === 'open' ? 'Guardian found nothing that still needs a look.' : ''} /> : (
            <div>
              {rows.map(f => (
                <div key={f.key} style={{ padding: '13px 16px', borderTop: `1px solid ${BORDER}`, display: 'grid', gap: 6 }}>
                  <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
                    <SeverityPill severity={f.severity} />
                    <strong style={{ fontSize: 13.5 }}>{f.title}</strong>
                    {f.review && <Pill color={REVIEW[f.review.status][1]} bg={REVIEW[f.review.status][2]}>{REVIEW[f.review.status][0]}</Pill>}
                  </div>
                  <div style={{ fontSize: 13, color: '#334155' }}>{f.detail}</div>
                  {f.review && <div style={{ fontSize: 12, color: MUTED }}>{f.review.by} · {fmtDateTime(f.review.at)}{f.review.note && <> — “{f.review.note}”</>}</div>}
                  <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                    {f.voucher_id && <button className="fin-btn fin-btn-outline fin-btn-sm" onClick={() => navigate(`${base}/vouchers/${f.voucher_id}`)}>Open {f.voucher_number || 'voucher'}</button>}
                    {f.ledger_id && <button className="fin-btn fin-btn-outline fin-btn-sm" onClick={() => navigate(`${base}/ledgers/${f.ledger_id}`)}>Open ledger</button>}
                    {canReview && (f.open
                      ? <button className="fin-btn fin-btn-primary fin-btn-sm" onClick={() => setReviewing(f)}>Review</button>
                      : <button className="fin-btn fin-btn-ghost fin-btn-sm" onClick={() => reopen(f)}>Reopen</button>)}
                  </div>
                </div>
              ))}
            </div>
          )}
        </Card>
        <div style={{ display: 'grid', gap: 14, gridTemplateColumns: 'minmax(0, 1fr)' }}>
          <Card title="What Guardian checks" padded={false}>
            {g.checks.map(c => (
              <div key={c.kind} style={{ display: 'flex', justifyContent: 'space-between', gap: 8, padding: '7px 16px', borderTop: `1px solid ${BORDER}`, fontSize: 12.5 }}>
                <span>{c.label}</span>
                {c.open ? <strong style={{ color: '#a51f1f' }}>{c.open}</strong> : <Icon d={ic.check} size={14} color="#067647" />}
              </div>
            ))}
          </Card>
          {g.by_user?.length > 0 && (
            <Card title="Open findings by who entered them">
              {g.by_user.map(u => <div key={u.user} style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13, padding: '3px 0' }}><span>{u.user}</span><strong>{u.findings}</strong></div>)}
            </Card>
          )}
          {g.benford?.sample > 0 && (
            <Card title="Benford's law" subtitle={`${g.benford.sample} amounts · ${g.benford.verdict}${g.benford.reliable ? '' : ' (needs 100+ vouchers to be reliable)'}`}>
              <div style={{ display: 'flex', alignItems: 'flex-end', gap: 4, height: 90 }} role="img" aria-label="First-digit distribution against Benford's law">
                {g.benford.digits.map(d => (
                  <div key={d.digit} style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 2 }} title={`Digit ${d.digit}: ${d.actual}% (expected ${d.expected}%)`}>
                    <div style={{ width: '100%', display: 'flex', alignItems: 'flex-end', gap: 1, height: 72 }}>
                      <div style={{ flex: 1, height: `${Math.min(100, d.actual * 2.2)}%`, background: '#2a78d6', borderRadius: '3px 3px 0 0' }} />
                      <div style={{ flex: 1, height: `${Math.min(100, d.expected * 2.2)}%`, background: '#cbd5e1', borderRadius: '3px 3px 0 0' }} />
                    </div>
                    <span style={{ fontSize: 10.5, color: MUTED }}>{d.digit}</span>
                  </div>
                ))}
              </div>
              <div style={{ fontSize: 11.5, color: MUTED, marginTop: 6 }}><span style={{ color: '#2a78d6' }}>■</span> your vouchers <span style={{ color: '#94a3b8', marginLeft: 8 }}>■</span> expected</div>
            </Card>
          )}
        </div>
      </div>
      <ReviewModal finding={reviewing} onClose={() => setReviewing(null)} onDone={() => { setReviewing(null); toast('Review saved'); load() }} toast={toast} />
    </Page>
  )
}

function ReviewModal({ finding, onClose, onDone, toast }) {
  const [status, setStatus] = useState('OK')
  const [note, setNote] = useState('')
  const [busy, setBusy] = useState(false)
  useEffect(() => { if (finding) { setStatus('OK'); setNote('') } }, [finding])
  if (!finding) return null
  const save = async () => {
    setBusy(true)
    try { await financeApi.reviewFinding({ key: finding.key, status, note, kind: finding.kind, title: finding.title }); onDone() }
    catch (e) { toast(apiError(e).message, 'error') } finally { setBusy(false) }
  }
  return (
    <Modal open title="Review finding" subtitle={finding.title} onClose={onClose} width={520}
      footer={<><button className="fin-btn fin-btn-outline" onClick={onClose}>Cancel</button><button className="fin-btn fin-btn-primary" disabled={busy || (status !== 'OK' && !note.trim())} onClick={save}>Save review</button></>}>
      <div style={{ display: 'grid', gap: 12, gridTemplateColumns: 'minmax(0, 1fr)' }}>
        <p style={{ margin: 0, fontSize: 13, color: '#334155' }}>{finding.detail}</p>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          {Object.entries(REVIEW).map(([k, [label]]) => <button key={k} className={`fin-chip ${status === k ? 'fin-chip-on' : ''}`} onClick={() => setStatus(k)}>{label}</button>)}
        </div>
        <Field label="Note" hint={status === 'OK' ? 'Optional — e.g. "Agreement seen, amount correct"' : 'Required — say why'}>
          <textarea className="fin-input" rows={3} value={note} onChange={e => setNote(e.target.value)} />
        </Field>
        <p style={{ margin: 0, fontSize: 12, color: MUTED }}>"Fine" and "False alarm" close the finding; "Escalated" keeps it open and flags it for the auditor. Every review is in the audit log.</p>
      </div>
    </Modal>
  )
}
