// pages/shared/finance/Outstanding.jsx
// Receivables / payables with ageing, party by party, bill by bill.
import { useMemo, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { financeApi } from './financeApi'
import {
  BORDER, MUTED, PRIMARY, apiError, exportExcel, fmtAmt, fmtDate, financeBase, ic, todayISO, useToast, useAsync,
} from './financeCore'
import {
  Alert, Amount, Card, DateRangeBar, EmptyState, Grid, Icon, Page, PageBanner, Spinner, StatCard,
} from './financeUI'

const BUCKETS = [
  { key: 'not_due', label: 'Not yet due', color: '#0a9e6e' },
  { key: 'd0_30', label: '1–30 days overdue', color: '#b45309' },
  { key: 'd31_60', label: '31–60 days', color: '#c2410c' },
  { key: 'd61_90', label: '61–90 days', color: '#dc2626' },
  { key: 'd90_plus', label: 'Over 90 days', color: '#991b1b' },
]

export default function Outstanding({ role = 'employee' }) {
  const navigate = useNavigate()
  const base = financeBase(role)
  const [params, setParams] = useSearchParams()
  const kind = params.get('kind') === 'payable' ? 'payable' : 'receivable'
  const [toastNode, toast] = useToast()
  const [asOf, setAsOf] = useState(todayISO())
  const { data, error: loadError, loading: fetching } = useAsync(() => financeApi.outstanding({ kind, as_of: asOf }), [kind, asOf])
  const loading = fetching && !data
  const error = loadError ? apiError(loadError, 'Could not load outstanding.').message : null
  const [search, setSearch] = useState('')
  const [bucket, setBucket] = useState('')
  const [open, setOpen] = useState({})


  const parties = useMemo(() => (data?.parties || []).filter(p =>
    (!search || p.name.toLowerCase().includes(search.toLowerCase()))
    && (!bucket || p.bills.some(b => b.bucket === bucket))), [data, search, bucket])

  const receivable = kind === 'receivable'
  const settle = (party, bill) => navigate(`${base}/vouchers/new/${receivable ? 'receipt' : 'payment'}`, {
    state: { prefill: { ledger: party.ledger_id, bill_reference: bill?.bill_reference || '', amount: bill ? String(bill.pending) : '' } },
  })

  const doExport = () => {
    const rows = []
    parties.forEach(p => {
      rows.push({ party: p.name, total: p.total, _bold: true })
      p.bills.forEach(b => rows.push({ party: '', bill: b.bill_reference, bill_date: b.bill_date, due_date: b.due_date, original: b.original, pending: b.pending, overdue: b.days_overdue }))
      if (Number(p.on_account) > 0) rows.push({ party: '', bill: 'On account', pending: p.on_account })
    })
    exportExcel(receivable ? 'Receivables' : 'Payables', `As on ${fmtDate(asOf)}`, [
      { key: 'party', label: 'Party' }, { key: 'bill', label: 'Bill' }, { key: 'bill_date', label: 'Bill date' }, { key: 'due_date', label: 'Due date' },
      { key: 'original', label: 'Bill amount', type: 'amount' }, { key: 'pending', label: 'Pending', type: 'amount' }, { key: 'overdue', label: 'Days overdue' }, { key: 'total', label: 'Party total', type: 'amount' },
    ], rows).catch(e => toast(apiError(e).message, 'error'))
  }

  return (
    <Page>
      {toastNode}
      <PageBanner eyebrow="Finance reports" title={receivable ? 'Receivables — who owes us' : 'Payables — whom we owe'} compact
        subtitle={receivable ? 'Pending customer bills with ageing, so collections start with the oldest' : 'Pending supplier bills with ageing and due dates'} />

      <Card padded={false} style={{ marginBottom: 14 }}>
        <div role="tablist" style={{ display: 'flex', gap: 2, padding: '0 12px', borderBottom: `1px solid ${BORDER}` }}>
          {['receivable', 'payable'].map(k => (
            <button key={k} role="tab" aria-selected={kind === k} className={`fin-tab ${kind === k ? 'fin-tab-active' : ''}`} onClick={() => { setParams({ kind: k }); setBucket(''); setOpen({}) }}>
              {k === 'receivable' ? 'Receivables' : 'Payables'}
            </button>
          ))}
        </div>
        <div style={{ display: 'flex', gap: 14, flexWrap: 'wrap', alignItems: 'flex-end', padding: '14px 18px' }}>
          <DateRangeBar single to={asOf} onChange={(_, t) => setAsOf(t)} />
          <div style={{ position: 'relative', flex: '1 1 220px', maxWidth: 340 }}>
            <span style={{ position: 'absolute', left: 11, top: 11, color: '#94a3b8' }}><Icon d={ic.search} size={15} /></span>
            <input id="os-search" className="fin-input" style={{ paddingLeft: 34 }} placeholder="Search party" value={search} onChange={e => setSearch(e.target.value)} />
          </div>
          <div style={{ marginLeft: 'auto', display: 'flex', gap: 8 }}>
            <button className="fin-btn fin-btn-outline" onClick={() => setOpen(o => (Object.keys(o).length ? {} : Object.fromEntries(parties.map(p => [p.ledger_id, true]))))}>Show / hide bills</button>
            <button className="fin-btn fin-btn-outline" disabled={!parties.length} onClick={doExport}><Icon d={ic.download} size={14} /> Excel</button>
          </div>
        </div>
      </Card>

      {error && <Alert>{error}</Alert>}
      {loading ? <Spinner label="Ageing bills…" /> : data && (
        <div style={{ display: 'grid', gap: 14 }}>
          <Grid min={170}>
            <StatCard label={receivable ? 'Total receivable' : 'Total payable'} value={`₹${fmtAmt(data.summary.total)}`} onClick={() => setBucket('')} />
            {BUCKETS.map(b => (
              <StatCard key={b.key} label={b.label} value={`₹${fmtAmt(data.summary[b.key])}`} onClick={() => setBucket(bucket === b.key ? '' : b.key)}
                sub={bucket === b.key ? 'Filtering by this bucket' : undefined} tone={b.key === 'not_due' ? 'good' : Number(data.summary[b.key]) > 0 ? 'bad' : undefined} />
            ))}
          </Grid>

          <Card padded={false}>
            {parties.length === 0 ? (
              <EmptyState title={receivable ? 'Nothing pending from customers' : 'Nothing pending to suppliers'} message="Bills appear here once Sales or Purchase vouchers are posted with a bill reference." />
            ) : (
              <div style={{ overflowX: 'auto' }}>
                <table className="fin-table">
                  <thead><tr>
                    <th>Party</th><th>Bills</th><th style={{ textAlign: 'right' }}>Overdue</th><th style={{ textAlign: 'right' }}>Total pending</th><th />
                  </tr></thead>
                  <tbody>
                    {parties.map(p => (
                      <PartyRows key={p.ledger_id} p={p} open={open[p.ledger_id]} bucket={bucket} receivable={receivable}
                        onToggle={() => setOpen(o => ({ ...o, [p.ledger_id]: !o[p.ledger_id] }))}
                        onLedger={() => navigate(`${base}/ledgers/${p.ledger_id}`)} onSettle={settle} />
                    ))}
                  </tbody>
                  <tfoot><tr>
                    <td colSpan={2}>Total</td>
                    <td className="fin-num">{fmtAmt(parties.reduce((a, p) => a + Number(p.overdue), 0))}</td>
                    <td className="fin-num">{fmtAmt(parties.reduce((a, p) => a + Number(p.total), 0))}</td>
                    <td />
                  </tr></tfoot>
                </table>
              </div>
            )}
          </Card>
        </div>
      )}
    </Page>
  )
}

function PartyRows({ p, open, bucket, receivable, onToggle, onLedger, onSettle }) {
  const bills = bucket ? p.bills.filter(b => b.bucket === bucket) : p.bills
  return (
    <>
      <tr className="fin-row fin-row-click" onClick={onToggle}>
        <td>
          <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
            <Icon d={open ? ic.chevD : ic.chevR} size={13} color={MUTED} />
            <div>
              <button className="fin-link" style={{ color: PRIMARY }} onClick={e => { e.stopPropagation(); onLedger() }}>{p.name}</button>
              <div style={{ fontSize: 11.5, color: MUTED }}>{p.group}{p.credit_days ? ` · ${p.credit_days} days credit` : ''}{p.phone ? ` · ${p.phone}` : ''}</div>
            </div>
          </div>
        </td>
        <td style={{ color: MUTED }}>{p.bills.length} bill{p.bills.length === 1 ? '' : 's'}{Number(p.on_account) > 0 ? ' + on account' : ''}</td>
        <td style={{ textAlign: 'right' }}><Amount value={p.overdue} blankZero style={{ color: '#dc2626', fontWeight: 600 }} /></td>
        <td style={{ textAlign: 'right' }}><Amount value={p.total} strong /></td>
        <td style={{ textAlign: 'right' }} onClick={e => e.stopPropagation()}>
          <button className="fin-btn fin-btn-outline fin-btn-sm" onClick={() => onSettle(p)}>{receivable ? 'Record receipt' : 'Record payment'}</button>
        </td>
      </tr>
      {open && bills.map(b => (
        <tr key={b.bill_reference} style={{ background: '#fbfdff' }}>
          <td style={{ paddingLeft: 44 }}>
            <strong>{b.bill_reference}</strong>
            <div style={{ fontSize: 11.5, color: MUTED }}>Billed {fmtDate(b.bill_date)} · ₹{fmtAmt(b.original)}</div>
          </td>
          <td>
            {b.due_date ? `Due ${fmtDate(b.due_date)}` : '—'}
            {b.days_overdue > 0 && <div style={{ fontSize: 11.5, color: '#dc2626', fontWeight: 600 }}>{b.days_overdue} days overdue</div>}
          </td>
          <td />
          <td style={{ textAlign: 'right' }}><Amount value={b.pending} /></td>
          <td style={{ textAlign: 'right' }}><button className="fin-link" style={{ fontSize: 12.5 }} onClick={() => onSettle(p, b)}>Settle this bill</button></td>
        </tr>
      ))}
      {open && Number(p.on_account) > 0 && !bucket && (
        <tr style={{ background: '#fbfdff' }}>
          <td style={{ paddingLeft: 44, color: MUTED }} colSpan={3}>On account (not linked to a bill)</td>
          <td style={{ textAlign: 'right' }}><Amount value={p.on_account} /></td>
          <td />
        </tr>
      )}
    </>
  )
}
