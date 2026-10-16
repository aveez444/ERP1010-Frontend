// pages/shared/finance/MobileHome.jsx
// The phone home screen: cash at a glance, approvals with one tap, and big buttons for the jobs done on the move.
import { useCallback, useEffect, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { inrShort } from './dashboardCore'
import { financeApi } from './financeApi'
import { BORDER, MUTED, PRIMARY, apiError, fmtAmt, fmtDate, financeBase, useToast } from './financeCore'
import { Alert, EmptyState, Page, ReasonModal, Spinner } from './financeUI'
import { Tabs } from './p2UI'

const big = { display: 'flex', flexDirection: 'column', alignItems: 'flex-start', gap: 4, padding: '14px 14px', borderRadius: 14, border: `1px solid ${BORDER}`, background: '#fff', textAlign: 'left', cursor: 'pointer', fontFamily: 'inherit', minWidth: 0 }

export default function MobileHome({ role = 'employee' }) {
  const navigate = useNavigate()
  const base = financeBase(role)
  const [params, setParams] = useSearchParams()
  const tab = params.get('tab') || 'home'
  const [toastNode, toast] = useToast()
  const [d, setD] = useState(null)
  const [busy, setBusy] = useState(null)
  const [rejecting, setRejecting] = useState(null)
  const load = useCallback(() => financeApi.mobileHome().then(setD).catch(e => toast(apiError(e).message, 'error')), [toast])
  useEffect(() => { load() }, [load])

  const approve = async v => {
    setBusy(v.id)
    try { const r = await financeApi.approveVoucher(v.id); toast(r.status === 'POSTED' ? `Approved and posted ${r.voucher_number}` : 'Approved — waiting for the next approver'); load() }
    catch (e) { toast(apiError(e).message, 'error') } finally { setBusy(null) }
  }
  if (!d) return <Page><Spinner /></Page>
  const can = c => d.capabilities.includes(c)
  const approvals = d.approvals || []

  return (
    <Page>
      {toastNode}
      <div style={{ display: 'grid', gap: 14, maxWidth: 640, margin: '0 auto', gridTemplateColumns: 'minmax(0, 1fr)' }}>
        <div>
          <p style={{ margin: 0, fontSize: 12, color: MUTED }}>{fmtDate(d.today)}</p>
          <h1 style={{ margin: '2px 0 0', fontSize: 22, color: PRIMARY }}>{d.company}</h1>
        </div>
        <Tabs value={tab} onChange={k => setParams(k === 'home' ? {} : { tab: k })}
          tabs={[['home', 'Home'], ...(can('voucher.approve') ? [['approve', 'Approve', approvals.length]] : [])]} />

        {tab === 'home' && <>
          {d.cash_total !== undefined && (
            <div style={{ background: PRIMARY, color: '#fff', borderRadius: 16, padding: 18 }}>
              <div style={{ fontSize: 12, opacity: 0.75, textTransform: 'uppercase', letterSpacing: '.06em', fontWeight: 700 }}>Cash &amp; bank today</div>
              <div style={{ fontSize: 30, fontWeight: 800, marginTop: 4 }}>{inrShort(d.cash_total)}</div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10, marginTop: 12, fontSize: 13 }}>
                <div><span style={{ opacity: 0.7 }}>Customers owe</span><div style={{ fontWeight: 700, fontSize: 16 }}>{inrShort(d.receivable)}</div></div>
                <div><span style={{ opacity: 0.7 }}>We owe suppliers</span><div style={{ fontWeight: 700, fontSize: 16 }}>{inrShort(d.payable)}</div></div>
              </div>
            </div>
          )}
          {approvals.length > 0 && (
            <button type="button" onClick={() => setParams({ tab: 'approve' })} style={{ ...big, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', background: '#fffbeb', borderColor: '#fde68a' }}>
              <span><b>{approvals.length} voucher(s) waiting for you</b><span style={{ display: 'block', fontSize: 12.5, color: MUTED }}>Tap to approve or reject</span></span>
              <span style={{ fontSize: 22 }}>›</span>
            </button>
          )}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: 10 }}>
            {[
              ['Scan a bill', 'Take a photo — it is read for you', `${base}/capture`, 'voucher.create'],
              ['Record an expense', 'Petrol, courier, repairs', `${base}/vouchers/new/expense`, 'voucher.create'],
              ['Receipt', 'Money received', `${base}/vouchers/new/receipt`, 'voucher.create'],
              ['Collections', 'Remind customers on WhatsApp', `${base}/collections`, 'collections.manage'],
              ['Ask your books', '"How much does Acme owe?"', `${base}/ask`, 'reports.view'],
              ['Cash forecast', 'The next 13 weeks', `${base}/forecast`, 'reports.view'],
            ].filter(x => can(x[3])).map(([title, sub, to]) => (
              <button key={title} type="button" style={big} onClick={() => navigate(to)}>
                <b style={{ fontSize: 14.5, color: PRIMARY }}>{title}</b><span style={{ fontSize: 12, color: MUTED }}>{sub}</span>
              </button>
            ))}
          </div>
          {d.my_drafts > 0 && <Alert tone="info">You have {d.my_drafts} draft voucher(s). <button className="fin-link" onClick={() => navigate(`${base}/vouchers?mine=1&status=DRAFT,REJECTED`)}>Open them</button></Alert>}
          {d.cash_bank?.length > 0 && (
            <div style={{ background: '#fff', border: `1px solid ${BORDER}`, borderRadius: 14 }}>
              {d.cash_bank.map((c, i) => (
                <div key={c.name} style={{ display: 'flex', justifyContent: 'space-between', padding: '12px 14px', borderTop: i ? `1px solid ${BORDER}` : 'none', fontSize: 14 }}>
                  <span>{c.name}</span><b className="fin-num" style={{ color: Number(c.balance) < 0 ? '#b42318' : PRIMARY }}>{Number(c.balance) < 0 ? "−" : ""}₹{fmtAmt(Math.abs(Number(c.balance)))}</b>
                </div>
              ))}
            </div>
          )}
        </>}

        {tab === 'approve' && (approvals.length === 0 ? <EmptyState title="Nothing to approve" message="New vouchers waiting for you appear here." /> : approvals.map(v => (
          <div key={v.id} style={{ background: '#fff', border: `1px solid ${BORDER}`, borderRadius: 14, padding: 14, display: 'grid', gap: 8 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', gap: 10 }}>
              <span><b>{v.type}</b> · {fmtDate(v.date)}<span style={{ display: 'block', fontSize: 12.5, color: MUTED }}>by {v.by}{v.has_attachment ? ' · bill attached' : ''}</span></span>
              <b className="fin-num" style={{ fontSize: 18, color: PRIMARY }}>₹{fmtAmt(v.amount)}</b>
            </div>
            {v.party && <div style={{ fontSize: 14 }}>{v.party}</div>}
            {v.narration && <div style={{ fontSize: 13, color: '#475569' }}>{v.narration}</div>}
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 8 }}>
              <button className="fin-btn fin-btn-outline" onClick={() => navigate(`${base}/vouchers/${v.id}`)}>Details</button>
              <button className="fin-btn fin-btn-danger" onClick={() => setRejecting(v)}>Reject</button>
              <button className="fin-btn fin-btn-success" disabled={busy === v.id} onClick={() => approve(v)}>{busy === v.id ? '…' : 'Approve'}</button>
            </div>
          </div>
        )))}
      </div>
      <ReasonModal open={!!rejecting} title="Reject voucher" subtitle="The person who entered it sees your reason" confirmLabel="Reject" danger
        onClose={() => setRejecting(null)}
        onConfirm={async reason => { try { await financeApi.rejectVoucher(rejecting.id, reason); toast('Rejected'); setRejecting(null); load() } catch (e) { toast(apiError(e).message, 'error') } }} />
    </Page>
  )
}
