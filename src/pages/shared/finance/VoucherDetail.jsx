// pages/shared/finance/VoucherDetail.jsx
import { useCallback, useEffect, useState } from 'react'
import { useLocation, useNavigate, useParams } from 'react-router-dom'
import { financeApi } from './financeApi'
import {
  ACCENT, BORDER, CR, DR, MUTED, PRIMARY, VOUCHER_TYPES, amountInWords, apiError, fmtAmt, fmtDate, fmtDateTime, financeBase, ic, todayISO, useAccess, useToast,
} from './financeCore'
import {
  Alert, Amount, Card, Field, Grid, Icon, Modal, Page, ReasonModal, Spinner, StatusBadge, TypeBadge,
} from './financeUI'
import { printCheque } from './Payments'
import { EDocModal } from './TaxGst'

function MakeRecurring({ voucher, onClose, onDone }) {
  const [f, setF] = useState({ name: '', frequency: 'MONTHLY', day_of_month: 1, start_date: todayISO(), end_date: '', auto_post: true, reverse_next_period: false })
  const [err, setErr] = useState(null)
  useEffect(() => {
    if (!voucher) return
    const d = new Date(`${voucher.voucher_date}T00:00:00`)
    const next = new Date(d.getFullYear(), d.getMonth() + 1, Math.min(d.getDate(), 28))
    setErr(null)
    setF(x => ({ ...x, name: voucher.narration?.slice(0, 60) || `${voucher.voucher_type_label} ${voucher.party_name || ''}`.trim(), day_of_month: Math.min(d.getDate(), 28), start_date: next.toLocaleDateString('en-CA') }))
  }, [voucher])
  if (!voucher) return null
  const save = () => financeApi.recurringFromVoucher({ voucher: voucher.id, ...f, end_date: f.end_date || null }).then(onDone).catch(e => setErr(apiError(e).message))
  return (
    <Modal open title="Make this voucher recurring" subtitle="The same Dr/Cr lines will be posted on the schedule below" onClose={onClose}
      footer={<><button className="fin-btn fin-btn-outline" onClick={onClose}>Cancel</button><button className="fin-btn fin-btn-primary" disabled={!f.name} onClick={save}>Create schedule</button></>}>
      <div style={{ display: 'grid', gap: 12 }}>
        {err && <Alert>{err}</Alert>}
        <Field label="Name"><input className="fin-input" value={f.name} onChange={e => setF({ ...f, name: e.target.value })} /></Field>
        <Grid min={160}>
          <Field label="Repeats"><select className="fin-input" value={f.frequency} onChange={e => setF({ ...f, frequency: e.target.value })}>
            <option value="WEEKLY">Every week</option><option value="MONTHLY">Every month</option><option value="QUARTERLY">Every quarter</option><option value="HALF_YEARLY">Every six months</option><option value="YEARLY">Every year</option></select></Field>
          <Field label="On day"><input type="number" min={1} max={31} className="fin-input" value={f.day_of_month} onChange={e => setF({ ...f, day_of_month: Number(e.target.value) })} /></Field>
          <Field label="First run"><input type="date" className="fin-input" value={f.start_date} onChange={e => setF({ ...f, start_date: e.target.value })} /></Field>
          <Field label="Stop after"><input type="date" className="fin-input" value={f.end_date} onChange={e => setF({ ...f, end_date: e.target.value })} /></Field>
        </Grid>
        <label style={{ display: 'flex', gap: 8, fontSize: 13 }}><input type="checkbox" checked={f.auto_post} onChange={e => setF({ ...f, auto_post: e.target.checked })} /> Post automatically</label>
        <label style={{ display: 'flex', gap: 8, fontSize: 13 }}><input type="checkbox" checked={f.reverse_next_period} onChange={e => setF({ ...f, reverse_next_period: e.target.checked })} /> Reverse each one on the 1st of the next month</label>
      </div>
    </Modal>
  )
}

const ACTION_LABELS = { CREATE: 'Created', UPDATE: 'Edited', SUBMIT: 'Sent for approval', APPROVE: 'Approved', REJECT: 'Rejected', POST: 'Posted', CANCEL: 'Cancelled', DELETE: 'Deleted' }

function Meta({ label, children }) {
  return (
    <div style={{ minWidth: 0 }}>
      <dt style={{ fontSize: 11.5, fontWeight: 600, color: MUTED, textTransform: 'uppercase', letterSpacing: '.04em' }}>{label}</dt>
      <dd style={{ margin: '3px 0 0', fontSize: 13.5, color: '#0f172a', overflowWrap: 'anywhere' }}>{children || '—'}</dd>
    </div>
  )
}

export default function VoucherDetail({ role = 'employee' }) {
  const { id } = useParams()
  const navigate = useNavigate()
  const location = useLocation()
  const base = financeBase(role)
  const { can } = useAccess()
  const [toastNode, toast] = useToast()
  const [eDoc, setEDoc] = useState(null)
  const [v, setV] = useState(null)
  const [audit, setAudit] = useState([])
  const [error, setError] = useState(null)
  const [busy, setBusy] = useState(false)
  const [modal, setModal] = useState(null)

  const load = useCallback(() => {
    return Promise.all([financeApi.voucher(id), financeApi.auditLog({ entity_id: id })])
      .then(([voucher, log]) => { setV(voucher); setAudit(log.results || log); setError(null) })
      .catch(e => setError(apiError(e, 'Could not load this voucher.').message))
  }, [id])

  useEffect(() => { load() }, [load])
  useEffect(() => {
    if (location.state?.flash) { toast(location.state.flash); navigate(location.pathname, { replace: true, state: null }) }
  }, [location.state]) // eslint-disable-line react-hooks/exhaustive-deps

  const run = async (fn, success) => {
    setBusy(true)
    try {
      const res = await fn()
      toast(typeof success === 'function' ? success(res) : success)
      await load()
    } catch (e) {
      toast(apiError(e).message, 'error')
    } finally {
      setBusy(false)
    }
  }

  if (error) return <Page><Card><Alert>{error}</Alert></Card></Page>
  if (!v) return <Page><Spinner label="Loading voucher…" /></Page>

  const vt = VOUCHER_TYPES[v.voucher_type]
  const lines = [...v.lines].sort((a, b) => (a.side === b.side ? a.line_no - b.line_no : a.side === 'DR' ? -1 : 1))
  const totalDr = lines.filter(l => l.side === 'DR').reduce((a, l) => a + Number(l.amount), 0)
  const totalCr = lines.filter(l => l.side === 'CR').reduce((a, l) => a + Number(l.amount), 0)

  return (
    <Page>
      {toastNode}
      {/* ── action bar ── */}
      <div className="fin-no-print" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12, flexWrap: 'wrap', marginBottom: 14 }}>
        <button className="fin-btn fin-btn-outline fin-btn-sm" onClick={() => navigate(`${base}/vouchers`)}><Icon d={ic.arrowLeft} size={14} /> Vouchers</button>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          {v.is_editable && (
            <>
              <button className="fin-btn fin-btn-outline" onClick={() => navigate(`${base}/vouchers/${v.id}/edit`)}><Icon d={ic.edit} size={14} /> Edit</button>
              <button className="fin-btn fin-btn-danger" disabled={busy} onClick={() => {
                if (!window.confirm('Delete this draft voucher? This cannot be undone.')) return
                financeApi.deleteVoucher(v.id).then(() => navigate(`${base}/vouchers`, { replace: true })).catch(e => toast(apiError(e).message, 'error'))
              }}><Icon d={ic.trash} size={14} /> Delete draft</button>
              <button className="fin-btn fin-btn-primary" disabled={busy} onClick={() => run(() => financeApi.submitVoucher(v.id), r => (r.status === 'POSTED' ? `Posted ${r.voucher_number}` : 'Sent for approval'))}>
                <Icon d={ic.send} size={14} /> {v.needs_approval ? 'Send for approval' : 'Post voucher'}
              </button>
            </>
          )}
          {v.status === 'PENDING_APPROVAL' && can('voucher.approve') && (
            <>
              <button className="fin-btn fin-btn-danger" disabled={busy} onClick={() => setModal('reject')}>Reject</button>
              <button className="fin-btn fin-btn-success" disabled={busy} onClick={() => run(() => financeApi.approveVoucher(v.id), r => (r.status === 'POSTED' ? `Approved and posted ${r.voucher_number}` : 'Approved — waiting for the next approver'))}><Icon d={ic.check} size={14} /> {v.approval_chain?.length > 1 && v.approval_level + 1 < v.approval_chain.length ? `Approve step ${v.approval_level + 1}` : 'Approve & post'}</button>
            </>
          )}
          {v.status === 'POSTED' && !v.reversal_of && can('voucher.cancel') && (
            <button className="fin-btn fin-btn-danger" disabled={busy} onClick={() => setModal('cancel')}><Icon d={ic.x} size={14} /> Cancel voucher</button>
          )}
          {v.status === 'POSTED' && !v.reversal_of && !v.auto_reverse_of && can('schedules.manage') && (
            <button className="fin-btn fin-btn-outline" onClick={() => setModal('recurring')}><Icon d={ic.refresh} size={14} /> Make recurring</button>
          )}
          {/* Debit notes go to suppliers and are never e-invoiced; one e-invoiced earlier still opens so its IRN can be cancelled */}
          {v.status === 'POSTED' && (['SALES', 'CREDIT_NOTE'].includes(v.voucher_type) || v.einvoice) && !v.reversal_of && (
            <button className="fin-btn fin-btn-outline" onClick={() => setEDoc('einvoice')}>{v.einvoice ? 'E-invoice ✓' : 'E-invoice'}</button>
          )}
          {v.status === 'POSTED' && v.voucher_type === 'SALES' && !v.reversal_of && (
            <button className="fin-btn fin-btn-outline" onClick={() => setEDoc('ewaybill')}>E-way bill</button>
          )}
          {['PAYMENT', 'CONTRA'].includes(v.voucher_type) && !v.reversal_of && !['CANCELLED', 'REJECTED'].includes(v.status) && can('payments.manage')
            && v.lines.some(l => l.side === 'CR' && l.ledger_kind === 'BANK') && !(v.cheques || []).some(c => ['ISSUED', 'PRINTED', 'CLEARED'].includes(c.status)) && (
            <button className="fin-btn fin-btn-outline" disabled={busy} onClick={() => run(async () => {
              const d = await financeApi.issueCheque({ voucher: v.id })
              if (printCheque(d)) await financeApi.chequeAction(d.id, 'printed')
              return d
            }, d => `Cheque ${d.number} written`)}><Icon d={ic.printer} size={14} /> Write &amp; print cheque</button>
          )}
          <button className="fin-btn fin-btn-outline" onClick={() => navigate(`${base}/vouchers/new/${v.voucher_type.toLowerCase()}`, { state: { duplicate: v } })}><Icon d={ic.copy} size={14} /> Duplicate</button>
          <button className="fin-btn fin-btn-outline" onClick={() => window.print()}><Icon d={ic.printer} size={14} /> Print</button>
        </div>
      </div>

      <div style={{ display: 'grid', gap: 14, gridTemplateColumns: 'minmax(0, 1fr)' }}>
        {v.status === 'REJECTED' && <Alert tone="warn" title="Rejected">{v.reject_reason} — edit the voucher and post it again.</Alert>}
        {v.status === 'PENDING_APPROVAL' && <Alert tone="info" title="Waiting for manager approval">It will post to the ledgers once approved.{v.created_by_name ? ` Entered by ${v.created_by_name}.` : ''}</Alert>}
        {v.status === 'CANCELLED' && (
          <Alert tone="warn" title="Cancelled">
            {v.cancel_reason}. Reversed by{' '}
            {v.reversals.map(r => <button key={r.id} className="fin-link" onClick={() => navigate(`${base}/vouchers/${r.id}`)}>{r.voucher_number}</button>)}
            {' '}on {fmtDate(v.reversals[0]?.voucher_date)}.
          </Alert>
        )}
        {v.reversal_of && (
          <Alert tone="info">This voucher reverses <button className="fin-link" onClick={() => navigate(`${base}/vouchers/${v.reversal_of}`)}>{v.reversal_of_number}</button>.</Alert>
        )}
        {v.auto_reverse_of && (
          <Alert tone="info">Automatic reversal of the accrual <button className="fin-link" onClick={() => navigate(`${base}/vouchers/${v.auto_reverse_of}`)}>{v.auto_reverse_of_number}</button>.</Alert>
        )}
        {v.auto_reverse_date && (
          <Alert tone="info">{v.auto_reversals?.length
            ? <>Reversed on {fmtDate(v.auto_reversals[0].voucher_date)} by <button className="fin-link" onClick={() => navigate(`${base}/vouchers/${v.auto_reversals[0].id}`)}>{v.auto_reversals[0].voucher_number}</button>.</>
            : `This accrual reverses itself automatically on ${fmtDate(v.auto_reverse_date)}.`}</Alert>
        )}
        {v.recurring_name && <Alert tone="info">Created by the recurring schedule “{v.recurring_name}”.</Alert>}
        {v.approval_chain?.length > 0 && (
          <Card title="Approval steps" subtitle={v.status === 'PENDING_APPROVAL' ? `Step ${v.approval_level + 1} of ${v.approval_chain.length} is waiting` : undefined}>
            <ol style={{ listStyle: 'none', margin: 0, padding: 0, display: 'flex', gap: 10, flexWrap: 'wrap' }}>
              {v.approval_chain.map(stepInfo => (
                <li key={stepInfo.step} style={{ flex: '1 1 200px', border: `1px solid ${stepInfo.approved_by ? '#abefc6' : BORDER}`, background: stepInfo.approved_by ? '#ecfdf3' : '#fff', borderRadius: 10, padding: '10px 12px' }}>
                  <div style={{ fontSize: 11.5, fontWeight: 700, color: MUTED, textTransform: 'uppercase' }}>Step {stepInfo.step} · from ₹{fmtAmt(stepInfo.min_amount)}</div>
                  <div style={{ fontSize: 13, fontWeight: 600, marginTop: 3 }}>{stepInfo.user_name || stepInfo.role_name}</div>
                  <div style={{ fontSize: 12, color: stepInfo.approved_by ? '#067647' : MUTED }}>{stepInfo.approved_by ? `✓ ${stepInfo.approved_by} · ${fmtDateTime(stepInfo.approved_at)}` : 'Waiting'}</div>
                </li>
              ))}
            </ol>
          </Card>
        )}
        {v.tds_entries?.length > 0 && (
          <Alert tone="info" title="TDS recorded">
            {v.tds_entries.map(t => `Section ${t.section}: ₹${fmtAmt(t.amount)} on ₹${fmtAmt(t.base_amount)} @ ${Number(t.rate)}%${t.deposited ? ' — deposited' : ' — not yet deposited'}${t.is_cancelled ? ' (cancelled)' : ''}`).join(' · ')}
          </Alert>
        )}
        {v.currency_code && <Alert tone="info">Foreign-currency voucher: {v.currency_code} at ₹{Number(v.exchange_rate)} — amounts below are in rupees.</Alert>}
        {(v.branch_name || v.tag_labels?.length > 0) && (
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', fontSize: 12.5 }}>
            {v.branch_name && <span style={{ background: '#eef5fd', color: '#1c5cab', borderRadius: 20, padding: '4px 12px', fontWeight: 600 }}>Branch: {v.branch_name}</span>}
            {v.tag_labels?.map(t => <span key={t.dimension_id} style={{ background: '#f4f3ff', color: '#6941c6', borderRadius: 20, padding: '4px 12px', fontWeight: 600 }}>{t.dimension}: {t.value}</span>)}
          </div>
        )}
        {v.cheques?.length > 0 && (
          <Alert tone="info" title="Cheques">
            {v.cheques.map(c => (
              <span key={c.id} style={{ marginRight: 14 }}>{c.bank} no. <b>{c.number}</b> — {c.status.toLowerCase()}
                {['ISSUED', 'PRINTED'].includes(c.status) && can('payments.manage') && <> <button className="fin-link" onClick={async () => {
                  try { const d = await financeApi.chequePrint(c.id); if (printCheque(d)) { await financeApi.chequeAction(c.id, 'printed'); load() } else toast('Allow pop-ups for this site to print cheques.', 'error') } catch (e) { toast(apiError(e).message, 'error') }
                }}>print</button></>}</span>
            ))}
          </Alert>
        )}

        {/* ── voucher document ── */}
        <Card padded={false}>
          <div style={{ padding: '20px 24px', borderBottom: `1px solid ${BORDER}`, display: 'flex', justifyContent: 'space-between', gap: 16, flexWrap: 'wrap' }}>
            <div>
              <div style={{ display: 'flex', gap: 8, alignItems: 'center', marginBottom: 6 }}>
                <TypeBadge type={v.voucher_type} /><StatusBadge status={v.status} />
              </div>
              <h1 style={{ margin: 0, fontSize: 24, fontWeight: 700, color: PRIMARY }}>{v.voucher_number || `${vt?.label} voucher (not yet numbered)`}</h1>
              <p style={{ margin: '4px 0 0', fontSize: 13, color: MUTED }}>{fmtDate(v.voucher_date)}{v.financial_year_name ? ` · FY ${v.financial_year_name}` : ''}{v.party_name ? ` · ${v.party_name}` : ''}</p>
            </div>
            <div style={{ textAlign: 'right' }}>
              <p style={{ margin: 0, fontSize: 11.5, fontWeight: 600, color: MUTED, textTransform: 'uppercase' }}>Amount</p>
              <p className="fin-num" style={{ margin: '2px 0 0', fontSize: 28, fontWeight: 700, color: PRIMARY }}>₹{fmtAmt(v.amount)}</p>
              <p style={{ margin: '2px 0 0', fontSize: 12, color: MUTED, maxWidth: 360 }}>{amountInWords(v.amount)}</p>
            </div>
          </div>

          <dl style={{ margin: 0, padding: '16px 24px', display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))', gap: 14, borderBottom: `1px solid ${BORDER}` }}>
            <Meta label="Reference">{v.reference_number}{v.reference_date ? ` · ${fmtDate(v.reference_date)}` : ''}</Meta>
            {v.payment_mode && <Meta label="Mode">{v.payment_mode}{v.instrument_number ? ` · ${v.instrument_number}` : ''}{v.instrument_date ? ` · ${fmtDate(v.instrument_date)}` : ''}</Meta>}
            <Meta label="Entered by">{v.created_by_name}{v.created_at ? <div style={{ fontSize: 12, color: MUTED }}>{fmtDateTime(v.created_at)}</div> : null}</Meta>
            {v.approved_by_name && <Meta label="Approved by">{v.approved_by_name}<div style={{ fontSize: 12, color: MUTED }}>{fmtDateTime(v.approved_at)}</div></Meta>}
            {v.posted_by_name && <Meta label="Posted by">{v.posted_by_name}<div style={{ fontSize: 12, color: MUTED }}>{fmtDateTime(v.posted_at)}</div></Meta>}
            {v.attachment && <Meta label="Attachment"><a href={v.attachment} target="_blank" rel="noreferrer" style={{ color: ACCENT, display: 'inline-flex', gap: 6, alignItems: 'center' }}><Icon d={ic.paperclip} size={13} /> Open file</a></Meta>}
          </dl>

          <div style={{ overflowX: 'auto' }}>
            <table className="fin-table" style={{ borderRadius: 0 }}>
              <thead><tr>
                <th style={{ borderRadius: 0 }}>Particulars</th><th>Bill</th><th>Cost centre</th>
                <th style={{ textAlign: 'right' }}>Debit</th><th style={{ textAlign: 'right', borderRadius: 0 }}>Credit</th>
              </tr></thead>
              <tbody>
                {lines.map(l => (
                  <tr key={l.id} className="fin-row">
                    <td style={{ paddingLeft: l.side === 'CR' ? 38 : 14 }}>
                      <button className="fin-link" style={{ color: l.side === 'DR' ? DR : CR }} onClick={() => navigate(`${base}/ledgers/${l.ledger}`)}>
                        {l.side === 'CR' ? 'To ' : ''}{l.ledger_name}
                      </button>
                      <div style={{ fontSize: 11.5, color: MUTED }}>{l.ledger_group}{l.narration ? ` · ${l.narration}` : ''}</div>
                    </td>
                    <td style={{ fontSize: 12.5, color: MUTED }}>{l.bill_reference ? `${{ NEW_REF: 'New Ref', AGST_REF: 'Agst Ref', ADVANCE: 'Advance' }[l.bill_type] || ''} ${l.bill_reference}` : l.bill_type === 'ON_ACCOUNT' ? 'On account' : '—'}{l.bill_due_date ? <div>Due {fmtDate(l.bill_due_date)}</div> : null}</td>
                    <td style={{ fontSize: 12.5, color: MUTED }}>{l.cost_centre_name || '—'}</td>
                    <td style={{ textAlign: 'right' }}>{l.side === 'DR' ? <Amount value={l.amount} /> : ''}</td>
                    <td style={{ textAlign: 'right' }}>{l.side === 'CR' ? <Amount value={l.amount} /> : ''}</td>
                  </tr>
                ))}
              </tbody>
              <tfoot><tr>
                <td colSpan={3}>Total</td>
                <td className="fin-num">{fmtAmt(totalDr)}</td>
                <td className="fin-num">{fmtAmt(totalCr)}</td>
              </tr></tfoot>
            </table>
          </div>
          {v.narration && (
            <div style={{ padding: '14px 24px', borderTop: `1px solid ${BORDER}` }}>
              <p style={{ margin: 0, fontSize: 11.5, fontWeight: 600, color: MUTED, textTransform: 'uppercase' }}>Narration</p>
              <p style={{ margin: '4px 0 0', fontSize: 13.5, fontStyle: 'italic', color: '#334155' }}>{v.narration}</p>
            </div>
          )}
          <div className="fin-print-only" style={{ padding: '40px 24px 20px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12.5 }}>
              <span>Prepared by: {v.created_by_name || '________________'}</span>
              <span>Checked by: {v.approved_by_name || '________________'}</span>
              <span>Receiver's signature: ________________</span>
            </div>
          </div>
        </Card>

        {/* ── audit trail ── */}
        <Card title="Audit trail" subtitle="Every action on this voucher, permanently recorded" className="fin-no-print">
          {audit.length === 0 ? <p style={{ margin: 0, fontSize: 13, color: MUTED }}>No history recorded.</p> : (
            <ol style={{ listStyle: 'none', margin: 0, padding: 0, display: 'grid', gap: 12 }}>
              {audit.map(a => (
                <li key={a.id} style={{ display: 'grid', gridTemplateColumns: '12px 1fr', gap: 12 }}>
                  <span style={{ width: 10, height: 10, borderRadius: '50%', marginTop: 5, background: { POST: '#0fc878', APPROVE: '#0fc878', REJECT: '#dc2626', CANCEL: '#dc2626', SUBMIT: '#f0a500' }[a.action] || '#94a3b8' }} />
                  <div>
                    <p style={{ margin: 0, fontSize: 13.5 }}><strong>{ACTION_LABELS[a.action] || a.action}</strong> by {a.user_name || 'system'}</p>
                    <p style={{ margin: '1px 0 0', fontSize: 12, color: MUTED }}>
                      {fmtDateTime(a.created_at)}{a.details?.amount ? ` · ₹${fmtAmt(a.details.amount)}` : ''}{a.details?.reason ? ` · “${a.details.reason}”` : ''}
                    </p>
                  </div>
                </li>
              ))}
            </ol>
          )}
        </Card>
      </div>

      <MakeRecurring voucher={modal === 'recurring' ? v : null} onClose={() => setModal(null)} onDone={() => { setModal(null); toast('Recurring schedule created'); navigate(`${base}/recurring`) }} />
      {eDoc && <EDocModal kind={eDoc} voucher={v} can={can} onClose={() => setEDoc(null)} onSaved={() => { setEDoc(null); toast('Saved'); load() }} />}
      <ReasonModal open={modal === 'reject'} title="Reject voucher" subtitle="The person who entered it will see this reason." confirmLabel="Reject voucher" danger
        onClose={() => setModal(null)} onConfirm={reason => run(() => financeApi.rejectVoucher(v.id, reason), 'Voucher rejected').then(() => setModal(null))} />
      <ReasonModal open={modal === 'cancel'} title={`Cancel ${v.voucher_number}`} confirmLabel="Cancel voucher" danger
        subtitle="Posted vouchers are never deleted. A reversal voucher is posted that exactly undoes this one."
        onClose={() => setModal(null)} onConfirm={reason => run(() => financeApi.cancelVoucher(v.id, reason), 'Voucher cancelled and reversed').then(() => setModal(null))} />
    </Page>
  )
}
