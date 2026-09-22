// pages/shared/finance/FinanceDashboard.jsx
import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Bar, BarChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { financeApi } from './financeApi'
import {
  BORDER, MUTED, PRIMARY, VOUCHER_ORDER, VOUCHER_TYPES, apiError, bannerBtn, bannerBtnGhost, fmtAmt, fmtDate, fmtDrCr, financeBase, ic, useHotkeys,
} from './financeCore'
import {
  Alert, Amount, Card, EmptyState, Grid, Icon, Page, PageBanner, SetupRequired, Spinner, StatCard, StatusBadge, TypeBadge,
} from './financeUI'

const compact = v => {
  const n = Math.abs(Number(v || 0))
  const sign = Number(v) < 0 ? '−' : ''
  if (n >= 1e7) return `${sign}₹${(n / 1e7).toFixed(2)} Cr`
  if (n >= 1e5) return `${sign}₹${(n / 1e5).toFixed(2)} L`
  return `${sign}₹${fmtAmt(n)}`
}

export default function FinanceDashboard({ role = 'employee' }) {
  const navigate = useNavigate()
  const base = financeBase(role)
  const [data, setData] = useState(null)
  const [error, setError] = useState(null)

  useEffect(() => {
    financeApi.dashboard().then(setData).catch(e => setError(apiError(e, 'Could not load the finance dashboard.').message))
  }, [])

  const go = type => navigate(`${base}/vouchers/new/${type.toLowerCase()}`)
  useHotkeys({ F4: () => go('CONTRA'), F5: () => go('PAYMENT'), F6: () => go('RECEIPT'), F7: () => go('JOURNAL'), F8: () => go('SALES'), F9: () => go('PURCHASE'), 'Alt+F5': () => go('EXPENSE') })

  if (error) return <Page><Alert>{error}</Alert></Page>
  if (!data) return <Page><Spinner label="Loading finance dashboard…" /></Page>
  if (!data.is_initialized) return <Page><PageBanner title="Finance" /><SetupRequired role={role} navigate={navigate} /></Page>

  const netTone = Number(data.net_profit) >= 0 ? 'good' : 'bad'
  const hasTrend = data.monthly_trend.some(m => Number(m.income) || Number(m.expense))

  return (
    <Page>
      <PageBanner title="Finance Dashboard" subtitle={`Financial year ${data.financial_year || '—'} · figures as on ${fmtDate(data.as_of)}`}
        actions={<>
          <button style={bannerBtnGhost} onClick={() => navigate(`${base}/reports/trial-balance`)}>Trial Balance</button>
          <button style={bannerBtn} onClick={() => go('PAYMENT')}><Icon d={ic.plus} size={15} color={PRIMARY} /> New voucher</button>
        </>} />

      {data.pending_approvals > 0 && role === 'manager' && (
        <div style={{ marginBottom: 14 }}>
          <Alert tone="warn" title={`${data.pending_approvals} voucher${data.pending_approvals === 1 ? '' : 's'} waiting for your approval`}>
            <button className="fin-link" onClick={() => navigate(`${base}/vouchers?status=PENDING_APPROVAL`)}>Review approvals</button>
          </Alert>
        </div>
      )}

      <Grid min={210} style={{ marginBottom: 14 }}>
        <StatCard label="Cash & bank" value={compact(data.total_cash_bank)} sub={`${data.cash_bank.length} accounts`} tone={Number(data.total_cash_bank) < 0 ? 'bad' : undefined} />
        <StatCard label="Receivable" value={compact(data.receivable)} sub="Customers owe us" onClick={() => navigate(`${base}/reports/outstanding?kind=receivable`)} />
        <StatCard label="Payable" value={compact(data.payable)} sub="We owe suppliers" onClick={() => navigate(`${base}/reports/outstanding?kind=payable`)} />
        <StatCard label={Number(data.net_profit) >= 0 ? 'Net profit (FY)' : 'Net loss (FY)'} value={compact(Math.abs(data.net_profit))} tone={netTone}
          sub={`Income ${compact(data.income)} · Expense ${compact(data.expense)}`} onClick={() => navigate(`${base}/reports/profit-loss`)} />
      </Grid>

      <Card title="Record a transaction" subtitle="Use the keyboard keys anywhere in Finance" style={{ marginBottom: 14 }}>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 300px), 1fr))', gap: 10 }}>
          {VOUCHER_ORDER.map(t => {
            const vt = VOUCHER_TYPES[t]
            return (
              <button key={t} onClick={() => go(t)} className="fin-row"
                style={{ textAlign: 'left', border: `1px solid ${BORDER}`, borderRadius: 10, padding: '11px 13px', background: '#fff', cursor: 'pointer', display: 'grid', gap: 3 }}>
                <span style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 6 }}>
                  <span style={{ fontWeight: 700, fontSize: 13.5, color: vt.color }}>{vt.label}</span>
                  <span className="fin-kbd">{vt.key}</span>
                </span>
                <span style={{ fontSize: 11.5, color: MUTED, lineHeight: 1.35 }}>{vt.hint}</span>
              </button>
            )
          })}
        </div>
      </Card>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(380px, 1fr))', gap: 14, marginBottom: 14 }}>
        <Card title="Income vs expense" subtitle="Last six months">
          {hasTrend ? (
            <div style={{ height: 250 }}>
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={data.monthly_trend.map(m => ({ ...m, income: Number(m.income), expense: Number(m.expense) }))} margin={{ top: 8, right: 8, left: 8, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#eef2f6" />
                  <XAxis dataKey="month" tick={{ fontSize: 12, fill: MUTED }} axisLine={false} tickLine={false} />
                  <YAxis tickFormatter={v => compact(v).replace('₹', '')} tick={{ fontSize: 11, fill: MUTED }} axisLine={false} tickLine={false} width={64} />
                  <Tooltip formatter={v => `₹${fmtAmt(v)}`} cursor={{ fill: '#f1f5f9' }} />
                  <Legend iconType="circle" wrapperStyle={{ fontSize: 12 }} />
                  <Bar dataKey="income" name="Income" fill="#0a9e6e" radius={[4, 4, 0, 0]} maxBarSize={28} />
                  <Bar dataKey="expense" name="Expense" fill={PRIMARY} radius={[4, 4, 0, 0]} maxBarSize={28} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          ) : <EmptyState title="No income or expense posted yet" message="The chart fills in as Sales, Purchase and Expense vouchers are posted." />}
        </Card>

        <Card title="Cash & bank balances" padded={false} actions={<button className="fin-link" style={{ fontSize: 12.5 }} onClick={() => navigate(`${base}/ledgers`)}>Chart of accounts</button>}>
          {data.cash_bank.length === 0 ? <EmptyState title="No bank accounts yet" message="Create a ledger under Bank Accounts for each bank account." /> : (
            <div>
              {data.cash_bank.map(a => (
                <button key={a.id} className="fin-row" onClick={() => navigate(`${base}/ledgers/${a.id}`)}
                  style={{ width: '100%', display: 'flex', justifyContent: 'space-between', gap: 12, padding: '11px 20px', border: 'none', borderBottom: '1px solid #f1f5f9', background: 'transparent', cursor: 'pointer', textAlign: 'left' }}>
                  <span>
                    <span style={{ display: 'block', fontSize: 13.5, fontWeight: 600, color: '#0f172a' }}>{a.name}</span>
                    <span style={{ fontSize: 11.5, color: MUTED }}>{a.kind === 'CASH' ? 'Cash book' : 'Bank book'}</span>
                  </span>
                  <Amount value={a.balance} drcr strong style={{ alignSelf: 'center', fontSize: 14 }} />
                </button>
              ))}
              <div style={{ display: 'flex', justifyContent: 'space-between', padding: '11px 20px', background: '#f8fafc', fontWeight: 700, color: PRIMARY, fontSize: 13.5 }}>
                <span>Total</span><span className="fin-num">{fmtDrCr(data.total_cash_bank)}</span>
              </div>
            </div>
          )}
        </Card>
      </div>

      <Card title="Recently posted" padded={false} actions={<button className="fin-link" style={{ fontSize: 12.5 }} onClick={() => navigate(`${base}/vouchers`)}>All vouchers · {data.posted_this_month} this month{data.drafts ? ` · ${data.drafts} drafts` : ''}</button>}>
        {data.recent_vouchers.length === 0 ? <EmptyState title="No vouchers posted yet" message="Press F5 to record your first payment, or F6 for a receipt." /> : (
          <div style={{ overflowX: 'auto' }}>
            <table className="fin-table">
              <thead><tr><th>Date</th><th>Voucher</th><th>Type</th><th>Party / narration</th><th style={{ textAlign: 'right' }}>Amount</th><th>Status</th></tr></thead>
              <tbody>
                {data.recent_vouchers.map(v => (
                  <tr key={v.id} className="fin-row fin-row-click" onClick={() => navigate(`${base}/vouchers/${v.id}`)}>
                    <td style={{ whiteSpace: 'nowrap' }}>{fmtDate(v.voucher_date)}</td>
                    <td style={{ fontWeight: 600, whiteSpace: 'nowrap' }}>{v.voucher_number}</td>
                    <td><TypeBadge type={v.voucher_type} /></td>
                    <td style={{ maxWidth: 320, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{v.party || v.narration || '—'}</td>
                    <td style={{ textAlign: 'right' }}><Amount value={v.amount} strong /></td>
                    <td><StatusBadge status={v.status} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </Page>
  )
}
