// pages/shared/finance/VoucherDetail.jsx
import { useCallback, useEffect, useState } from 'react'
import { useLocation, useNavigate, useParams } from 'react-router-dom'
import { financeApi } from './financeApi'
import {
  ACCENT, BORDER, CR, DR, MUTED, PRIMARY, VOUCHER_TYPES, amountInWords, apiError, fmtAmt, fmtDate, fmtDateTime, financeBase, ic, useToast,
} from './financeCore'
import {
  Alert, Amount, Card, Icon, Page, ReasonModal, Spinner, StatusBadge, TypeBadge,
} from './financeUI'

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
  const isManager = role === 'manager'
  const [toastNode, toast] = useToast()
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
          {v.status === 'PENDING_APPROVAL' && isManager && (
            <>
              <button className="fin-btn fin-btn-danger" disabled={busy} onClick={() => setModal('reject')}>Reject</button>
              <button className="fin-btn fin-btn-success" disabled={busy} onClick={() => run(() => financeApi.approveVoucher(v.id), r => `Approved and posted ${r.voucher_number}`)}><Icon d={ic.check} size={14} /> Approve & post</button>
            </>
          )}
          {v.status === 'POSTED' && !v.reversal_of && isManager && (
            <button className="fin-btn fin-btn-danger" disabled={busy} onClick={() => setModal('cancel')}><Icon d={ic.x} size={14} /> Cancel voucher</button>
          )}
          <button className="fin-btn fin-btn-outline" onClick={() => navigate(`${base}/vouchers/new/${v.voucher_type.toLowerCase()}`, { state: { duplicate: v } })}><Icon d={ic.copy} size={14} /> Duplicate</button>
          <button className="fin-btn fin-btn-outline" onClick={() => window.print()}><Icon d={ic.printer} size={14} /> Print</button>
        </div>
      </div>

      <div style={{ display: 'grid', gap: 14 }}>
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

      <ReasonModal open={modal === 'reject'} title="Reject voucher" subtitle="The person who entered it will see this reason." confirmLabel="Reject voucher" danger
        onClose={() => setModal(null)} onConfirm={reason => run(() => financeApi.rejectVoucher(v.id, reason), 'Voucher rejected').then(() => setModal(null))} />
      <ReasonModal open={modal === 'cancel'} title={`Cancel ${v.voucher_number}`} confirmLabel="Cancel voucher" danger
        subtitle="Posted vouchers are never deleted. A reversal voucher is posted that exactly undoes this one."
        onClose={() => setModal(null)} onConfirm={reason => run(() => financeApi.cancelVoucher(v.id, reason), 'Voucher cancelled and reversed').then(() => setModal(null))} />
    </Page>
  )
}
