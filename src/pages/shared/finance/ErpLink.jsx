// pages/shared/finance/ErpLink.jsx
// ERP postings: every sales invoice, vendor bill, PO advance and proforma payment the ERP sent to Finance —
// with its voucher, what is still unpaid, and why anything could not be posted (Retry once it is fixed).
// The Settings tab chooses the default ledgers, the receipts bank, auto-post vs review, stock source and default access.
import { useCallback, useEffect, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { financeApi } from './financeApi'
import { BORDER, MUTED, apiError, fmtAmt, fmtDate, financeBase, ic, useAccess, useFinanceSetup, useLedgers, useToast } from './financeCore'
import { Alert, Card, EmptyState, Field, Icon, LedgerPicker, Page, PageBanner, SetupRequired, Spinner } from './financeUI'
import { Pill, Tabs, Tile } from './p2UI'

const STATUS_STYLE = {
  SUBMITTED: { label: 'In the books', color: '#067647', bg: '#ecfdf3' },
  DRAFT: { label: 'Draft — check & post', color: '#b54708', bg: '#fffaeb' },
  FAILED: { label: 'Needs attention', color: '#a51f1f', bg: '#fdf0f0' },
  WAITING: { label: 'Waiting for setup', color: '#475569', bg: '#f1f5f9' },
  CANCELLED: { label: 'Cancelled in ERP', color: '#475569', bg: '#f1f5f9' },
}

const ERP_SCREEN = {
  SALES_INVOICE: 'Logistics → Invoices → Confirm',
  VENDOR_BILL: 'Purchase → Vendor invoices → Approve',
  PO_ADVANCE: 'Purchase → Purchase order → Pay advance',
  CUSTOMER_RECEIPT: 'Proforma → Add payment',
}

export default function ErpLink({ role }) {
  const navigate = useNavigate()
  const base = financeBase(role)
  const { settings: setup, loading: setupLoading } = useFinanceSetup()
  const [params, setParams] = useSearchParams()
  const tab = params.get('tab') || 'documents'
  if (setupLoading) return <Page><Spinner /></Page>
  if (setup && !setup.is_initialized) {
    return (
      <Page>
        <PageBanner title="ERP postings" />
        <Alert tone="info" title="Nothing is lost while Finance is not set up">
          Invoices confirmed, bills approved and payments recorded in the ERP wait here. Once setup is done, every customer and
          vendor gets a ledger and the waiting documents are posted.
        </Alert>
        <div style={{ height: 14 }} />
        <SetupRequired role={role} navigate={navigate} />
      </Page>
    )
  }
  return (
    <Page>
      <PageBanner title="ERP postings" compact
        subtitle="Sales invoices, vendor bills, PO advances and customer payments from the ERP — posted to the books automatically" />
      <div style={{ display: 'grid', gap: 14, gridTemplateColumns: 'minmax(0, 1fr)' }}>
        <Tabs value={tab} onChange={t => setParams({ tab: t })}
          tabs={[['documents', 'Documents'], ['settings', 'Settings']]} />
        {tab === 'settings' ? <LinkSettings /> : <Documents base={base} navigate={navigate} />}
      </div>
    </Page>
  )
}

function Documents({ base, navigate }) {
  const { can } = useAccess()
  const [toastNode, toast] = useToast()
  const [data, setData] = useState(null)
  const [status, setStatus] = useState('')
  const [type, setType] = useState('')
  const [q, setQ] = useState('')
  const [busy, setBusy] = useState(null)
  const load = useCallback(() => financeApi.erpDocuments({ status: status || undefined, type: type || undefined, q: q || undefined })
    .then(setData).catch(e => toast(apiError(e).message, 'error')), [status, type, q, toast])
  useEffect(() => { const t = setTimeout(load, 250); return () => clearTimeout(t) }, [load])

  const act = async (action, label) => {
    setBusy(action)
    try { const r = await financeApi.erpAction(action); toast(r.message); if (r.problems?.length) toast(r.problems.slice(0, 3).join(' · '), 'error'); load() }
    catch (e) { toast(apiError(e).message, 'error') } finally { setBusy(null) }
    return label
  }
  const retry = async d => {
    setBusy(d.id)
    try {
      const r = await financeApi.retryErpDocument(d.id)
      toast(r.status === 'SUBMITTED' ? `${r.erp_number} is now in the books (${r.voucher_number || 'awaiting approval'})` : r.error, r.status === 'SUBMITTED' ? 'success' : 'error')
      load()
    } catch (e) { toast(apiError(e).message, 'error') } finally { setBusy(null) }
  }

  const c = data?.counts || {}
  const attention = (c.FAILED || 0) + (c.DRAFT || 0) + (c.WAITING || 0)
  return (
    <>
      {toastNode}
      <div style={{ display: 'grid', gap: 12, gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))' }}>
        <Tile label="In the books" value={c.SUBMITTED ?? '—'} tone="good" onClick={() => setStatus('SUBMITTED')} />
        <Tile label="Needs attention" value={c.FAILED ?? '—'} tone={c.FAILED ? 'bad' : undefined} onClick={() => setStatus('FAILED')} />
        <Tile label="Drafts to check" value={c.DRAFT ?? '—'} tone={c.DRAFT ? 'warn' : undefined} onClick={() => setStatus('DRAFT')} />
        <Tile label="Cancelled in ERP" value={c.CANCELLED ?? '—'} onClick={() => setStatus('CANCELLED')} />
      </div>
      {attention > 0 && (
        <Alert tone="warn" title={`${attention} ERP document${attention === 1 ? '' : 's'} not in the books yet`}>
          Each one shows the reason. Fix it (for example choose the receipts bank in Settings, reopen a closed month, or open the
          draft and complete it), then press <b>Retry</b> — or <b>Retry all</b>.
        </Alert>
      )}
      <Card padded={false} title="Documents from the ERP"
        actions={<div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
          {can('voucher.create') && <button className="fin-btn fin-btn-outline fin-btn-sm" disabled={!!busy} onClick={() => act('retry_all')}><Icon d={ic.refresh} size={14} /> Retry all</button>}
          {can('masters.manage') && <button className="fin-btn fin-btn-outline fin-btn-sm" disabled={!!busy} onClick={() => act('sync_parties')}>Re-sync customers & vendors</button>}
          {can('settings.manage') && <button className="fin-btn fin-btn-outline fin-btn-sm" disabled={!!busy} onClick={() => act('backfill')}
            title="Sends confirmed invoices, approved bills and proforma payments made before the link existed">Bring in earlier documents</button>}
        </div>}>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', padding: '12px 16px', borderBottom: `1px solid ${BORDER}` }}>
          <input className="fin-input" style={{ flex: '1 1 220px', minWidth: 0 }} placeholder="Search number, party or voucher" value={q} onChange={e => setQ(e.target.value)} />
          <select className="fin-input" style={{ flex: '0 1 220px' }} value={type} onChange={e => setType(e.target.value)} aria-label="Document type">
            <option value="">All documents</option>
            {(data?.types || []).map(t => <option key={t.id} value={t.id}>{t.label}</option>)}
          </select>
          <select className="fin-input" style={{ flex: '0 1 200px' }} value={status} onChange={e => setStatus(e.target.value)} aria-label="Status">
            <option value="">Any status</option>
            {Object.entries(STATUS_STYLE).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}
          </select>
        </div>
        {!data ? <Spinner /> : data.results.length === 0 ? (
          <EmptyState title="Nothing here yet" message="Confirm a sales invoice in Logistics or approve a vendor bill in Purchase — it appears here and in the Day Book." />
        ) : (
          <div style={{ overflowX: 'auto' }}>
            <table className="fin-table">
              <thead><tr><th>Date</th><th>ERP document</th><th>Party</th><th style={{ textAlign: 'right' }}>Amount</th><th>Voucher</th><th>Status</th><th /></tr></thead>
              <tbody>
                {data.results.map(d => {
                  const st = STATUS_STYLE[d.status] || STATUS_STYLE.FAILED
                  return (
                    <tr key={d.id} className="fin-row">
                      <td style={{ whiteSpace: 'nowrap' }}>{fmtDate(d.doc_date)}</td>
                      <td>
                        <div style={{ fontWeight: 600 }}>{d.erp_number}</div>
                        <div style={{ fontSize: 11.5, color: MUTED }}>{d.doc_type_label} · {ERP_SCREEN[d.doc_type]}</div>
                      </td>
                      <td>{d.party}</td>
                      <td style={{ textAlign: 'right', whiteSpace: 'nowrap' }}>
                        ₹{fmtAmt(d.amount)}
                        {d.pending !== null && d.pending !== undefined && (
                          <div style={{ fontSize: 11.5, color: Number(d.pending) > 0 ? '#b54708' : '#067647' }}>
                            {Number(d.pending) > 0 ? `₹${fmtAmt(d.pending)} unpaid` : 'fully settled'}
                          </div>
                        )}
                      </td>
                      <td>
                        {d.voucher_id ? (
                          <button className="fin-btn fin-btn-ghost fin-btn-sm" style={{ padding: '2px 6px' }} onClick={() => navigate(`${base}/vouchers/${d.voucher_id}`)}>
                            {d.voucher_number || 'Draft'} <span style={{ color: MUTED, fontWeight: 400 }}>· {d.voucher_status_label}</span>
                          </button>
                        ) : <span style={{ color: MUTED }}>—</span>}
                      </td>
                      <td style={{ minWidth: 200 }}>
                        <Pill color={st.color} bg={st.bg}>{st.label}</Pill>
                        {d.error && d.status !== 'SUBMITTED' && <div style={{ fontSize: 12, color: MUTED, marginTop: 4, maxWidth: 360 }}>{d.error}</div>}
                      </td>
                      <td style={{ textAlign: 'right', whiteSpace: 'nowrap' }}>
                        {['FAILED', 'DRAFT', 'WAITING'].includes(d.status) && can('voucher.create') && (
                          <button className="fin-btn fin-btn-outline fin-btn-sm" disabled={busy === d.id} onClick={() => retry(d)}>
                            {busy === d.id ? 'Posting…' : d.status === 'DRAFT' ? 'Post' : 'Retry'}
                          </button>
                        )}
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
      </Card>
      <p style={{ fontSize: 12, color: MUTED, margin: 0 }}>
        The ERP is never held up by Finance: if a document cannot be posted, the ERP action still completes and the document waits here.
        One exception — an invoice cannot be cancelled in Logistics while a receipt is settled against it; cancel the receipt first.
      </p>
    </>
  )
}

function LinkSettings() {
  const { can } = useAccess()
  const canEdit = can('settings.manage')
  const { ledgers } = useLedgers()
  const [toastNode, toast] = useToast()
  const [s, setS] = useState(null)
  useEffect(() => { financeApi.erpLinkSettings().then(setS).catch(e => toast(apiError(e).message, 'error')) }, [toast])
  const save = async patch => {
    try { setS(await financeApi.saveErpLinkSettings(patch)); toast('Saved') } catch (e) { toast(apiError(e).message, 'error') }
  }
  if (!s) return <>{toastNode}<Spinner /></>
  const income = l => l.nature === 'INCOME'
  const expense = l => l.nature === 'EXPENSE'
  const bank = l => l.kind === 'BANK'
  return (
    <>
      {toastNode}
      {s.warnings.map(w => <Alert key={w} tone="warn">{w}</Alert>)}
      <Card title="How ERP documents reach the books">
        <div style={{ display: 'grid', gap: 14 }}>
          <label style={{ display: 'flex', gap: 10, alignItems: 'flex-start', fontSize: 13.5 }}>
            <input type="checkbox" disabled={!canEdit} checked={s.enabled} onChange={e => save({ enabled: e.target.checked })} />
            <span><b>Link the ERP to Finance</b><br /><span style={{ color: MUTED }}>Off = nothing new is sent to Finance (documents already posted stay).</span></span>
          </label>
          <label style={{ display: 'flex', gap: 10, alignItems: 'flex-start', fontSize: 13.5 }}>
            <input type="checkbox" disabled={!canEdit} checked={s.auto_post} onChange={e => save({ auto_post: e.target.checked })} />
            <span><b>Post automatically</b><br /><span style={{ color: MUTED }}>On = vouchers are posted at once (your approval rules still apply). Off = they wait as drafts for an accountant to check and post.</span></span>
          </label>
        </div>
      </Card>
      <Card title="Default ledgers" subtitle="Customers and vendors get their own ledgers automatically — these are the other side of each entry">
        <div style={{ display: 'grid', gap: 14, gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))' }}>
          <Field label="Sales invoices are credited to" hint={`Now: ${s.sales_ledger_effective?.name || '—'}`}>
            <LedgerPicker ledgers={ledgers} filter={income} value={s.sales_ledger?.id || ''} disabled={!canEdit} placeholder="Sales Account" onChange={id => save({ sales_ledger: id || null })} />
          </Field>
          <Field label="Vendor bills are debited to" hint={`Now: ${s.purchase_ledger_effective?.name || '—'}`}>
            <LedgerPicker ledgers={ledgers} filter={expense} value={s.purchase_ledger?.id || ''} disabled={!canEdit} placeholder="Purchase Account" onChange={id => save({ purchase_ledger: id || null })} />
          </Field>
          <Field label="Customer payments go into" hint="Used for payments added on a proforma (cash payments go to Cash)">
            <LedgerPicker ledgers={ledgers} filter={bank} value={s.receipt_bank_ledger?.id || ''} disabled={!canEdit} placeholder="Choose a bank account" onChange={id => save({ receipt_bank_ledger: id || null })} />
          </Field>
        </div>
        <p style={{ fontSize: 12.5, color: MUTED, margin: '12px 0 0' }}>
          GST: sales invoices use CGST + SGST or IGST exactly as the printed ERP invoice (letterhead state vs the customer's state).
          Vendor bills use the vendor's billing-address state. A vendor with a TDS section on its ledger gets TDS deducted automatically.
          {' '}Linked so far: {s.parties.CUSTOMER || 0} customers, {s.parties.VENDOR || 0} vendors.
        </p>
      </Card>
      <Card title="Closing stock" subtitle="Where the month-end stock value comes from (Inventory → Valuation and the month-end checklist)">
        <select className="fin-input" style={{ maxWidth: 360 }} disabled={!canEdit} value={s.stock_source} onChange={e => save({ stock_source: e.target.value })}>
          <option value="AUTO">Automatic (now: {s.stock_source_effective === 'ERP' ? 'ERP Inventory module' : 'Finance inventory'})</option>
          <option value="ERP">ERP Inventory module (stores, GRNs, issue slips)</option>
          <option value="FINANCE">Finance inventory (stock items on invoices)</option>
        </select>
      </Card>
      <Card title="Who gets into Finance" subtitle="For ERP users who have no Finance role yet. Give individual roles in Finance Settings → Users & roles.">
        <div style={{ display: 'grid', gap: 14, gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))' }}>
          <Field label="ERP managers">
            <select className="fin-input" disabled={!canEdit} value={s.manager_role?.id || ''} onChange={e => save({ manager_role: e.target.value || null })}>
              <option value="">Administrator (default)</option>
              {s.roles.map(r => <option key={r.id} value={r.id}>{r.name}</option>)}
            </select>
          </Field>
          <Field label="ERP employees">
            <select className="fin-input" disabled={!canEdit} value={s.employee_role?.id || ''} onChange={e => save({ employee_role: e.target.value || null })}>
              <option value="">No Access (default)</option>
              {s.roles.map(r => <option key={r.id} value={r.id}>{r.name}</option>)}
            </select>
          </Field>
        </div>
        <p style={{ fontSize: 12.5, color: MUTED, margin: '12px 0 0' }}>
          This applies the first time someone opens Finance. People who already have a role keep it.
        </p>
      </Card>
    </>
  )
}
