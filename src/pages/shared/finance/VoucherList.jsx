// pages/shared/finance/VoucherList.jsx
// Voucher register / Day Book with status tabs, type filters and quick approvals for managers.
import { useCallback, useEffect, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { financeApi } from './financeApi'
import {
  MUTED, VOUCHER_ORDER, VOUCHER_TYPES, apiError, bannerBtn, exportExcel, fmtDate, financeBase, fyStartISO, ic, todayISO, useFinanceSetup, useHotkeys, useToast,
} from './financeCore'
import {
  Alert, Amount, Card, DateRangeBar, EmptyState, Icon, Page, PageBanner, Pagination, ReasonModal, SetupRequired, Spinner, StatusBadge, TypeBadge,
} from './financeUI'

const TABS = [
  { key: '', label: 'All vouchers', stat: null },
  { key: 'PENDING_APPROVAL', label: 'Pending approval', stat: 'pending_approval' },
  { key: 'DRAFT,REJECTED', label: 'Drafts & rejected', stat: 'draft' },
  { key: 'POSTED', label: 'Posted', stat: 'posted' },
  { key: 'CANCELLED', label: 'Cancelled', stat: 'cancelled' },
]
const PAGE_SIZE = 20

export default function VoucherList({ role = 'employee' }) {
  const navigate = useNavigate()
  const base = financeBase(role)
  const isManager = role === 'manager'
  const [params, setParams] = useSearchParams()
  const { settings, loading: setupLoading } = useFinanceSetup()
  const [toastNode, toast] = useToast()

  const status = params.get('status') || ''
  const types = (params.get('type') || '').split(',').filter(Boolean)
  const [from, setFrom] = useState(params.get('from') || fyStartISO())
  const [to, setTo] = useState(params.get('to') || todayISO())
  const [search, setSearch] = useState('')
  const [page, setPage] = useState(1)

  const [data, setData] = useState({ results: [], count: 0 })
  const [stats, setStats] = useState({})
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [rejecting, setRejecting] = useState(null)
  const [busyId, setBusyId] = useState(null)

  const setParam = (key, value) => {
    const next = new URLSearchParams(params)
    if (value) next.set(key, value); else next.delete(key)
    setParams(next, { replace: true })
    setPage(1)
  }

  const load = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const query = { page, page_size: PAGE_SIZE, from_date: from, to_date: to }
      if (status) query.status = status
      if (types.length) query.voucher_type = types.join(',')
      if (search.trim()) query.search = search.trim()
      const [list, st] = await Promise.all([financeApi.vouchers(query), financeApi.voucherStats()])
      setData(Array.isArray(list) ? { results: list, count: list.length } : list)
      setStats(st)
    } catch (e) {
      setError(apiError(e, 'Could not load vouchers.').message)
    } finally {
      setLoading(false)
    }
  }, [page, from, to, status, params, search]) // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    const t = setTimeout(load, search ? 300 : 0)
    return () => clearTimeout(t)
  }, [load, search])

  useHotkeys({
    F4: () => navigate(`${base}/vouchers/new/contra`), F5: () => navigate(`${base}/vouchers/new/payment`),
    F6: () => navigate(`${base}/vouchers/new/receipt`), F7: () => navigate(`${base}/vouchers/new/journal`),
    F8: () => navigate(`${base}/vouchers/new/sales`), F9: () => navigate(`${base}/vouchers/new/purchase`),
    'Alt+F5': () => navigate(`${base}/vouchers/new/expense`),
  }, !rejecting)

  const approve = async v => {
    setBusyId(v.id)
    try {
      const res = await financeApi.approveVoucher(v.id)
      toast(`Approved and posted ${res.voucher_number}`)
      load()
    } catch (e) {
      toast(apiError(e).message, 'error')
    } finally {
      setBusyId(null)
    }
  }

  const doExport = () => exportExcel('Voucher Register', `${fmtDate(from)} to ${fmtDate(to)}`, [
    { key: 'voucher_date', label: 'Date' }, { key: 'voucher_number', label: 'Voucher no.' }, { key: 'voucher_type_label', label: 'Type' },
    { key: 'particulars', label: 'Particulars' }, { key: 'reference_number', label: 'Reference' }, { key: 'narration', label: 'Narration' },
    { key: 'amount', label: 'Amount', type: 'amount' }, { key: 'status_label', label: 'Status' }, { key: 'created_by_name', label: 'Entered by' },
  ], data.results).catch(e => toast(apiError(e).message, 'error'))

  if (setupLoading) return <Page><Spinner /></Page>
  if (settings && !settings.is_initialized) return <Page><PageBanner title="Vouchers" /><SetupRequired role={role} navigate={navigate} /></Page>

  return (
    <Page>
      {toastNode}
      <PageBanner title="Vouchers & Day Book" subtitle="Every payment, receipt, transfer, bill and adjustment in one register"
        actions={<>
          <button style={bannerBtn} onClick={() => navigate(`${base}/vouchers/new/payment`)}><Icon d={ic.plus} size={15} color="#122C41" /> New voucher</button>
        </>} />

      <Card padded={false}>
        {/* quick create */}
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', padding: '14px 18px', borderBottom: '1px solid #e2e8f0', alignItems: 'center' }}>
          <span style={{ fontSize: 12, fontWeight: 600, color: MUTED, marginRight: 4 }}>Create</span>
          {VOUCHER_ORDER.map(t => (
            <button key={t} className="fin-chip" onClick={() => navigate(`${base}/vouchers/new/${t.toLowerCase()}`)} style={{ color: VOUCHER_TYPES[t].color }}>
              {VOUCHER_TYPES[t].label} <span className="fin-kbd">{VOUCHER_TYPES[t].key}</span>
            </button>
          ))}
        </div>

        {/* tabs */}
        <div role="tablist" style={{ display: 'flex', gap: 2, padding: '0 12px', borderBottom: '1px solid #e2e8f0', overflowX: 'auto' }}>
          {TABS.map(tab => (
            <button key={tab.key} role="tab" aria-selected={status === tab.key} className={`fin-tab ${status === tab.key ? 'fin-tab-active' : ''}`} onClick={() => setParam('status', tab.key)}>
              {tab.label}
              {tab.stat && stats[tab.stat] > 0 && <span className="fin-count" style={tab.stat === 'pending_approval' ? { background: '#fef3c7', color: '#b45309' } : undefined}>{stats[tab.stat]}</span>}
            </button>
          ))}
        </div>

        {/* filters */}
        <div style={{ display: 'flex', gap: 14, flexWrap: 'wrap', padding: '14px 18px', alignItems: 'flex-end', borderBottom: '1px solid #e2e8f0' }}>
          <DateRangeBar from={from} to={to} onChange={(f, t) => { setFrom(f); setTo(t); setPage(1) }} />
          <div style={{ flex: '1 1 220px', minWidth: 200, position: 'relative' }}>
            <span style={{ position: 'absolute', left: 11, top: 11, color: '#94a3b8' }}><Icon d={ic.search} size={15} /></span>
            <input id="vl-search" className="fin-input" style={{ paddingLeft: 34 }} placeholder="Search number, party, narration, reference" value={search} onChange={e => { setSearch(e.target.value); setPage(1) }} />
          </div>
          <button className="fin-btn fin-btn-outline" onClick={doExport} disabled={!data.results.length}><Icon d={ic.download} size={14} /> Excel</button>
        </div>
        <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', padding: '10px 18px', borderBottom: '1px solid #e2e8f0' }}>
          {VOUCHER_ORDER.map(t => {
            const on = types.includes(t)
            return (
              <button key={t} className={`fin-chip ${on ? 'fin-chip-on' : ''}`} style={{ padding: '3px 10px', fontSize: 12 }}
                onClick={() => setParam('type', (on ? types.filter(x => x !== t) : [...types, t]).join(','))}>
                {VOUCHER_TYPES[t].label}
              </button>
            )
          })}
          {types.length > 0 && <button className="fin-link" style={{ fontSize: 12.5, marginLeft: 6 }} onClick={() => setParam('type', '')}>Clear types</button>}
        </div>

        {error && <div style={{ padding: 16 }}><Alert>{error}</Alert></div>}
        {loading ? <Spinner label="Loading vouchers…" /> : data.results.length === 0 ? (
          <EmptyState title="No vouchers match these filters" message="Change the dates or filters, or create a voucher with the keys above."
            action={<button className="fin-btn fin-btn-primary" onClick={() => navigate(`${base}/vouchers/new/payment`)}><Icon d={ic.plus} size={14} /> New voucher</button>} />
        ) : (
          <div style={{ overflowX: 'auto' }}>
            <table className="fin-table">
              <thead><tr>
                <th>Date</th><th>Voucher no.</th><th>Type</th><th>Particulars</th><th>Narration</th>
                <th style={{ textAlign: 'right' }}>Amount</th><th>Status</th><th>Entered by</th>
                {status === 'PENDING_APPROVAL' && isManager && <th />}
              </tr></thead>
              <tbody>
                {data.results.map(v => (
                  <tr key={v.id} className="fin-row fin-row-click" onClick={() => navigate(`${base}/vouchers/${v.id}`)}>
                    <td style={{ whiteSpace: 'nowrap' }}>{fmtDate(v.voucher_date)}</td>
                    <td style={{ fontWeight: 600, whiteSpace: 'nowrap' }}>{v.voucher_number || <span style={{ color: '#94a3b8', fontWeight: 400 }}>Not numbered</span>}{v.reversal_of && <div style={{ fontSize: 11, color: MUTED }}>Reversal</div>}</td>
                    <td><TypeBadge type={v.voucher_type} /></td>
                    <td style={{ maxWidth: 240, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{v.particulars || '—'}{v.reference_number && <div style={{ fontSize: 11.5, color: MUTED }}>Ref {v.reference_number}</div>}</td>
                    <td style={{ maxWidth: 260, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', color: MUTED }}>{v.narration || '—'}</td>
                    <td style={{ textAlign: 'right' }}><Amount value={v.amount} strong /></td>
                    <td><StatusBadge status={v.status} /></td>
                    <td style={{ color: MUTED, whiteSpace: 'nowrap' }}>{v.created_by_name || '—'}</td>
                    {status === 'PENDING_APPROVAL' && isManager && (
                      <td onClick={e => e.stopPropagation()} style={{ whiteSpace: 'nowrap' }}>
                        <button className="fin-btn fin-btn-success fin-btn-sm" disabled={busyId === v.id} onClick={() => approve(v)}><Icon d={ic.check} size={13} /> Approve</button>{' '}
                        <button className="fin-btn fin-btn-danger fin-btn-sm" onClick={() => setRejecting(v)}>Reject</button>
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <Pagination page={page} count={data.count} pageSize={PAGE_SIZE} onPage={setPage} />
      </Card>

      <ReasonModal open={!!rejecting} title="Reject voucher" subtitle="The person who entered it will see this reason and can correct the voucher."
        confirmLabel="Reject voucher" danger onClose={() => setRejecting(null)}
        onConfirm={async reason => {
          try { await financeApi.rejectVoucher(rejecting.id, reason); toast('Voucher rejected'); setRejecting(null); load() }
          catch (e) { toast(apiError(e).message, 'error') }
        }} />
    </Page>
  )
}
