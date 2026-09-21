// pages/shared/finance/LedgerStatement.jsx
// Ledger account with running balance, cash book / bank book when the ledger is cash or bank.
import { useState } from 'react'
import { useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { financeApi } from './financeApi'
import {
  MUTED, apiError, exportExcel, fmtAmt, fmtDate, fmtDrCr, financeBase, fyStartISO, ic, todayISO, useLedgers, useToast, useAsync,
} from './financeCore'
import {
  Alert, Amount, Card, DateRangeBar, EmptyState, Grid, Icon, LedgerPicker, Page, PageBanner, Spinner, StatCard, TypeBadge,
} from './financeUI'

export default function LedgerStatement({ role = 'employee' }) {
  const { id } = useParams()
  const navigate = useNavigate()
  const base = financeBase(role)
  const { ledgers, loading: ledgersLoading } = useLedgers()
  const [toastNode, toast] = useToast()
  const [search] = useSearchParams()
  const [from, setFrom] = useState(search.get('from') || fyStartISO())
  const [to, setTo] = useState(search.get('to') || todayISO())
  const statement = useAsync(() => (id ? financeApi.ledgerStatement(id, { from_date: from, to_date: to }) : null), [id, from, to])
  const billsReq = useAsync(() => (id ? financeApi.ledgerBills(id).catch(() => []) : []), [id])
  const data = id && statement.data?.ledger?.id === id ? statement.data : null
  const bills = billsReq.data || []
  const loading = !!id && statement.loading
  const error = statement.error ? apiError(statement.error, 'Could not load the ledger.').message : null


  const ledger = data?.ledger
  const title = ledger ? (ledger.kind === 'CASH' ? 'Cash Book' : ledger.kind === 'BANK' ? 'Bank Book' : 'Ledger Statement') : 'Ledger Statement'

  const doExport = () => {
    const rows = [
      { date: '', voucher_number: '', particulars: 'Opening balance', debit: data.opening > 0 ? data.opening : '', credit: data.opening < 0 ? -data.opening : '', balance: fmtDrCr(data.opening), _bold: true },
      ...data.rows.map(r => ({ ...r, balance: fmtDrCr(r.balance), debit: Number(r.debit) || '', credit: Number(r.credit) || '' })),
      { particulars: 'Closing balance', debit: data.total_debit, credit: data.total_credit, balance: fmtDrCr(data.closing), _bold: true },
    ]
    exportExcel(`${ledger.name} - ${title}`, `${fmtDate(from)} to ${fmtDate(to)}`, [
      { key: 'date', label: 'Date' }, { key: 'voucher_number', label: 'Voucher' }, { key: 'particulars', label: 'Particulars' },
      { key: 'narration', label: 'Narration' }, { key: 'debit', label: 'Debit', type: 'amount' }, { key: 'credit', label: 'Credit', type: 'amount' }, { key: 'balance', label: 'Balance' },
    ], rows).catch(e => toast(apiError(e).message, 'error'))
  }

  return (
    <Page>
      {toastNode}
      <PageBanner title={ledger ? ledger.name : title} subtitle={ledger ? `${title} · ${ledger.group}` : 'Pick a ledger to see every entry with a running balance'} compact />

      <Card style={{ marginBottom: 14 }}>
        <div style={{ display: 'flex', gap: 16, flexWrap: 'wrap', alignItems: 'flex-end' }} className="fin-no-print">
          <div style={{ flex: '1 1 260px', maxWidth: 380 }}>
            <label htmlFor="ls-ledger" style={{ display: 'block', fontSize: 11.5, fontWeight: 600, color: '#475569', marginBottom: 5 }}>Ledger</label>
            {ledgersLoading ? <input className="fin-input" disabled placeholder="Loading…" /> :
              <LedgerPicker id="ls-ledger" ledgers={ledgers} value={id} onChange={lid => navigate(`${base}/ledgers/${lid}`)} autoFocus={!id} />}
          </div>
          <DateRangeBar from={from} to={to} onChange={(f, t) => { setFrom(f); setTo(t) }} />
          {data && <div style={{ display: 'flex', gap: 8, marginLeft: 'auto' }}>
            <button className="fin-btn fin-btn-outline" onClick={doExport}><Icon d={ic.download} size={14} /> Excel</button>
            <button className="fin-btn fin-btn-outline" onClick={() => window.print()}><Icon d={ic.printer} size={14} /> Print</button>
          </div>}
        </div>
      </Card>

      {error && <Alert>{error}</Alert>}
      {!id && <Card><EmptyState title="Choose a ledger" message="Type a ledger name above — bank, cash, customer, supplier or any expense head." /></Card>}
      {loading && <Spinner label="Loading entries…" />}

      {data && !loading && (
        <div style={{ display: 'grid', gap: 14 }}>
          <Grid min={190}>
            <StatCard label="Opening balance" value={fmtDrCr(data.opening)} sub={`on ${fmtDate(from)}`} />
            <StatCard label="Total debit" value={fmtAmt(data.total_debit)} sub={`${data.rows.filter(r => Number(r.debit)).length} entries`} />
            <StatCard label="Total credit" value={fmtAmt(data.total_credit)} sub={`${data.rows.filter(r => Number(r.credit)).length} entries`} />
            <StatCard label="Closing balance" value={fmtDrCr(data.closing)} sub={`on ${fmtDate(to)}`} tone={Number(data.closing) < 0 && ['CASH', 'BANK'].includes(ledger.kind) ? 'bad' : undefined} />
          </Grid>

          {bills.length > 0 && (
            <Card title="Pending bills" subtitle="Bill-wise balance today" padded={false}>
              <div style={{ overflowX: 'auto' }}>
                <table className="fin-table">
                  <thead><tr><th>Bill</th><th>Bill date</th><th>Due date</th><th style={{ textAlign: 'right' }}>Original</th><th style={{ textAlign: 'right' }}>Pending</th></tr></thead>
                  <tbody>{bills.map(b => {
                    const overdue = b.due_date && b.due_date < todayISO()
                    return (
                      <tr key={b.bill_reference} className="fin-row">
                        <td style={{ fontWeight: 600 }}>{b.bill_reference}</td>
                        <td>{fmtDate(b.bill_date)}</td>
                        <td style={{ color: overdue ? '#dc2626' : undefined, fontWeight: overdue ? 600 : 400 }}>{fmtDate(b.due_date)}{overdue ? ' · overdue' : ''}</td>
                        <td style={{ textAlign: 'right' }}><Amount value={b.original} /></td>
                        <td style={{ textAlign: 'right' }}><Amount value={b.pending} drcr strong /></td>
                      </tr>
                    )
                  })}</tbody>
                </table>
              </div>
            </Card>
          )}

          <Card padded={false}>
            {data.rows.length === 0 ? <EmptyState title="No entries in this period" message="Change the date range to see earlier or later entries." /> : (
              <div style={{ overflowX: 'auto' }}>
                <table className="fin-table">
                  <thead><tr><th>Date</th><th>Voucher</th><th>Type</th><th>Particulars</th><th style={{ textAlign: 'right' }}>Debit</th><th style={{ textAlign: 'right' }}>Credit</th><th style={{ textAlign: 'right' }}>Balance</th></tr></thead>
                  <tbody>
                    <tr style={{ background: '#f8fafc' }}>
                      <td colSpan={4} style={{ fontWeight: 600, color: MUTED }}>Opening balance</td>
                      <td className="fin-num">{Number(data.opening) > 0 ? fmtAmt(data.opening) : ''}</td>
                      <td className="fin-num">{Number(data.opening) < 0 ? fmtAmt(-data.opening) : ''}</td>
                      <td style={{ textAlign: 'right' }}><Amount value={data.opening} drcr strong /></td>
                    </tr>
                    {data.rows.map(r => (
                      <tr key={r.entry_id} className="fin-row fin-row-click" onClick={() => navigate(`${base}/vouchers/${r.voucher_id}`)}>
                        <td style={{ whiteSpace: 'nowrap' }}>{fmtDate(r.date)}</td>
                        <td style={{ fontWeight: 600, whiteSpace: 'nowrap' }}>{r.voucher_number}</td>
                        <td><TypeBadge type={r.voucher_type} /></td>
                        <td style={{ maxWidth: 360 }}>
                          <div style={{ fontWeight: 500 }}>{r.particulars || '—'}</div>
                          {(r.narration || r.bill_reference) && <div style={{ fontSize: 11.5, color: MUTED, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{r.bill_reference ? `Bill ${r.bill_reference}` : ''}{r.bill_reference && r.narration ? ' · ' : ''}{r.narration}</div>}
                        </td>
                        <td style={{ textAlign: 'right' }}><Amount value={r.debit} blankZero /></td>
                        <td style={{ textAlign: 'right' }}><Amount value={r.credit} blankZero /></td>
                        <td style={{ textAlign: 'right' }}><Amount value={r.balance} drcr /></td>
                      </tr>
                    ))}
                  </tbody>
                  <tfoot><tr>
                    <td colSpan={4}>Closing balance</td>
                    <td className="fin-num">{fmtAmt(data.total_debit)}</td>
                    <td className="fin-num">{fmtAmt(data.total_credit)}</td>
                    <td className="fin-num">{fmtDrCr(data.closing)}</td>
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
