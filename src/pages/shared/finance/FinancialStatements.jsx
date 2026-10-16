// pages/shared/finance/FinancialStatements.jsx
// Profit & Loss (Tally T-format) and Balance Sheet — two exports from one file because they share the side-by-side layout.
import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { financeApi } from './financeApi'
import {
  BORDER, MUTED, PRIMARY, apiError, exportExcel, fmtAmt, fmtDate, fmtDrCr, financeBase, fyStartISO, ic, todayISO, useToast, useAsync,
} from './financeCore'
import {
  Alert, Card, DateRangeBar, Grid, Icon, Page, PageBanner, Spinner, StatCard,
} from './financeUI'
import { BranchFilter } from './p3UI'

function TreeRows({ nodes, depth = 0, open, toggle, onLedger, sign = 1 }) {
  return nodes.map(n => (
    <FragmentRow key={n.id} n={n} depth={depth} open={open} toggle={toggle} onLedger={onLedger} sign={sign} />
  ))
}

function FragmentRow({ n, depth, open, toggle, onLedger, sign }) {
  const isGroup = n.type === 'group'
  const expanded = open[n.id]
  const value = Number(n.amount) * sign
  return (
    <>
      <div role="button" tabIndex={0} className="fin-row"
        onClick={() => (isGroup ? toggle(n.id) : onLedger(n.id))}
        onKeyDown={e => { if (e.key === 'Enter') (isGroup ? toggle(n.id) : onLedger(n.id)) }}
        style={{ display: 'flex', justifyContent: 'space-between', gap: 12, padding: `7px 16px 7px ${16 + depth * 18}px`, cursor: 'pointer', borderBottom: '1px solid #f1f5f9', fontSize: 13 }}>
        <span style={{ display: 'flex', gap: 6, alignItems: 'center', fontWeight: isGroup && depth === 0 ? 600 : 400, color: isGroup ? '#0f172a' : '#475569', minWidth: 0 }}>
          {isGroup ? <Icon d={expanded ? ic.chevD : ic.chevR} size={12} color={MUTED} /> : <span style={{ width: 12 }} />}
          <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{n.name}</span>
        </span>
        <span className="fin-num" style={{ fontWeight: isGroup && depth === 0 ? 600 : 400, color: value < 0 ? '#b42318' : undefined }}>
          {value < 0 ? `(${fmtAmt(-value)})` : fmtAmt(value)}
        </span>
      </div>
      {isGroup && expanded && <TreeRows nodes={n.children} depth={depth + 1} open={open} toggle={toggle} onLedger={onLedger} sign={sign} />}
    </>
  )
}

function SummaryRow({ label, value, strong, tone }) {
  return (
    <div style={{ display: 'flex', justifyContent: 'space-between', padding: '9px 16px', borderBottom: '1px solid #f1f5f9', background: strong ? '#f1f5f9' : tone ? '#f0fdf4' : undefined, fontSize: 13.5 }}>
      <span style={{ fontWeight: 600, color: tone || (strong ? PRIMARY : '#0f172a'), fontStyle: tone ? 'italic' : 'normal' }}>{label}</span>
      <span className="fin-num" style={{ fontWeight: 700, color: tone || PRIMARY }}>{fmtAmt(value)}</span>
    </div>
  )
}

function Side({ title, children, total }) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', minWidth: 0, borderRight: `1px solid ${BORDER}` }}>
      <div style={{ background: PRIMARY, color: '#e2e8f0', padding: '10px 16px', fontSize: 11.5, fontWeight: 600, textTransform: 'uppercase', letterSpacing: '.05em', display: 'flex', justifyContent: 'space-between' }}>
        <span>{title}</span><span>Amount (₹)</span>
      </div>
      <div style={{ flex: 1 }}>{children}</div>
      <div style={{ display: 'flex', justifyContent: 'space-between', padding: '11px 16px', borderTop: `2px solid ${BORDER}`, background: '#f1f5f9', fontWeight: 700, color: PRIMARY }}>
        <span>Total</span><span className="fin-num">{fmtAmt(total)}</span>
      </div>
    </div>
  )
}

const flatten = (nodes, depth = 0, out = []) => {
  nodes.forEach(n => { out.push({ name: `${'    '.repeat(depth)}${n.name}`, amount: n.amount, _bold: depth === 0 }); if (n.type === 'group') flatten(n.children, depth + 1, out) })
  return out
}

/* ─────────────────────────────────────────────
   PROFIT & LOSS
───────────────────────────────────────────── */
export function ProfitLoss({ role = 'employee' }) {
  const navigate = useNavigate()
  const base = financeBase(role)
  const [toastNode, toast] = useToast()
  const [from, setFrom] = useState(fyStartISO())
  const [to, setTo] = useState(todayISO())
  const [branch, setBranch] = useState('')
  const { data, error: loadError, loading: fetching } = useAsync(() => financeApi.profitLoss({ from_date: from, to_date: to, branch: branch || undefined }), [from, to, branch])
  const loading = fetching && !data
  const error = loadError ? apiError(loadError, 'Could not load Profit & Loss.').message : null
  const [open, setOpen] = useState({})


  const toggle = id => setOpen(o => ({ ...o, [id]: !o[id] }))
  const onLedger = id => navigate(`${base}/ledgers/${id}`)

  const gp = data ? Number(data.gross_profit) : 0
  const np = data ? Number(data.net_profit) : 0
  const sales = data ? Number(data.total_trading_income) : 0
  // Trading block totals: each side balanced with GP/GL carried down
  const tradingTotal = data ? Math.max(Number(data.total_trading_expense) + Math.max(gp, 0), Number(data.total_trading_income) + Math.max(-gp, 0)) : 0
  const plLeft = data ? Number(data.total_indirect_expense) + Math.max(-gp, 0) + Math.max(np, 0) : 0
  const plRight = data ? Number(data.total_indirect_income) + Math.max(gp, 0) + Math.max(-np, 0) : 0

  const doExport = () => {
    const rows = [
      { name: 'EXPENSES', _bold: true }, ...flatten(data.trading_expense), ...flatten(data.indirect_expense),
      { name: 'INCOME', _bold: true }, ...flatten(data.trading_income), ...flatten(data.indirect_income),
      { name: 'Gross profit', amount: data.gross_profit, _bold: true }, { name: 'Net profit', amount: data.net_profit, _bold: true },
    ]
    exportExcel('Profit and Loss', `${fmtDate(from)} to ${fmtDate(to)}`, [{ key: 'name', label: 'Particulars' }, { key: 'amount', label: 'Amount', type: 'amount' }], rows)
      .catch(e => toast(apiError(e).message, 'error'))
  }

  return (
    <Page>
      {toastNode}
      <PageBanner eyebrow="Finance reports" title="Profit & Loss" subtitle="Income minus expenses — did the business make money in this period?" compact />
      <Card style={{ marginBottom: 14 }}>
        <div style={{ display: 'flex', gap: 14, flexWrap: 'wrap', alignItems: 'flex-end' }} className="fin-no-print">
          <DateRangeBar from={from} to={to} onChange={(f, t) => { setFrom(f); setTo(t) }} />
          <BranchFilter value={branch} onChange={setBranch} />
          <div style={{ marginLeft: 'auto', display: 'flex', gap: 8 }}>
            <button className="fin-btn fin-btn-outline" onClick={() => setOpen(o => (Object.keys(o).length ? {} : Object.fromEntries([...(data?.trading_income || []), ...(data?.trading_expense || []), ...(data?.indirect_income || []), ...(data?.indirect_expense || [])].map(n => [n.id, true]))))}>Show / hide ledgers</button>
            <button className="fin-btn fin-btn-outline" disabled={!data} onClick={doExport}><Icon d={ic.download} size={14} /> Excel</button>
            <button className="fin-btn fin-btn-outline" onClick={() => window.print()}><Icon d={ic.printer} size={14} /> Print</button>
          </div>
        </div>
      </Card>
      {error && <Alert>{error}</Alert>}
      {loading ? <Spinner label="Preparing statement…" /> : data && (
        <div style={{ display: 'grid', gap: 14 }}>
          <Grid min={200}>
            <StatCard label="Sales & direct income" value={`₹${fmtAmt(sales)}`} />
            <StatCard label={gp >= 0 ? 'Gross profit' : 'Gross loss'} value={`₹${fmtAmt(Math.abs(gp))}`} tone={gp >= 0 ? 'good' : 'bad'} sub={sales ? `${((gp / sales) * 100).toFixed(1)}% of sales` : undefined} />
            <StatCard label={np >= 0 ? 'Net profit' : 'Net loss'} value={`₹${fmtAmt(Math.abs(np))}`} tone={np >= 0 ? 'good' : 'bad'} sub={sales ? `${((np / sales) * 100).toFixed(1)}% of sales` : undefined} />
          </Grid>

          <Card padded={false}>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(340px, 1fr))' }}>
              <Side title="Expenses" total={tradingTotal}>
                <TreeRows nodes={data.trading_expense} open={open} toggle={toggle} onLedger={onLedger} />
                {gp > 0 && <SummaryRow label="Gross profit c/o" value={gp} tone="#067647" />}
              </Side>
              <Side title="Income" total={tradingTotal}>
                <TreeRows nodes={data.trading_income} open={open} toggle={toggle} onLedger={onLedger} />
                {gp < 0 && <SummaryRow label="Gross loss c/o" value={-gp} tone="#b42318" />}
              </Side>
            </div>
          </Card>

          <Card padded={false}>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(340px, 1fr))' }}>
              <Side title="Indirect expenses" total={Math.max(plLeft, plRight)}>
                {gp < 0 && <SummaryRow label="Gross loss b/f" value={-gp} tone="#b42318" />}
                <TreeRows nodes={data.indirect_expense} open={open} toggle={toggle} onLedger={onLedger} />
                {np > 0 && <SummaryRow label="Net profit" value={np} tone="#067647" />}
              </Side>
              <Side title="Indirect income" total={Math.max(plLeft, plRight)}>
                {gp > 0 && <SummaryRow label="Gross profit b/f" value={gp} tone="#067647" />}
                <TreeRows nodes={data.indirect_income} open={open} toggle={toggle} onLedger={onLedger} />
                {np < 0 && <SummaryRow label="Net loss" value={-np} tone="#b42318" />}
              </Side>
            </div>
          </Card>
        </div>
      )}
    </Page>
  )
}

/* ─────────────────────────────────────────────
   BALANCE SHEET
───────────────────────────────────────────── */
export function BalanceSheet({ role = 'employee' }) {
  const navigate = useNavigate()
  const base = financeBase(role)
  const [toastNode, toast] = useToast()
  const [asOf, setAsOf] = useState(todayISO())
  const [branch, setBranch] = useState('')
  const { data, error: loadError, loading: fetching } = useAsync(() => financeApi.balanceSheet({ as_of: asOf, branch: branch || undefined }), [asOf, branch])
  const loading = fetching && !data
  const error = loadError ? apiError(loadError, 'Could not load the balance sheet.').message : null
  const [open, setOpen] = useState({})


  const toggle = id => setOpen(o => ({ ...o, [id]: !o[id] }))
  const onLedger = id => navigate(`${base}/ledgers/${id}`)
  const profit = data ? Number(data.current_period_profit) : 0

  const doExport = () => {
    const rows = [
      { name: 'LIABILITIES', _bold: true }, ...flatten(data.liabilities),
      { name: profit >= 0 ? 'Profit & Loss A/c (current period)' : 'Loss (current period)', amount: data.current_period_profit },
      { name: 'Total liabilities', amount: data.total_liabilities, _bold: true },
      { name: 'ASSETS', _bold: true }, ...flatten(data.assets), { name: 'Total assets', amount: data.total_assets, _bold: true },
    ]
    exportExcel('Balance Sheet', `As on ${fmtDate(asOf)}`, [{ key: 'name', label: 'Particulars' }, { key: 'amount', label: 'Amount', type: 'amount' }], rows)
      .catch(e => toast(apiError(e).message, 'error'))
  }

  return (
    <Page>
      {toastNode}
      <PageBanner eyebrow="Finance reports" title="Balance Sheet" subtitle="What the company owns and what it owes on a date" compact />
      <Card style={{ marginBottom: 14 }}>
        <div style={{ display: 'flex', gap: 14, flexWrap: 'wrap', alignItems: 'flex-end' }} className="fin-no-print">
          <DateRangeBar single from="" to={asOf} onChange={(_, t) => setAsOf(t)} />
          <BranchFilter value={branch} onChange={setBranch} />
          <div style={{ marginLeft: 'auto', display: 'flex', gap: 8 }}>
            <button className="fin-btn fin-btn-outline" disabled={!data} onClick={doExport}><Icon d={ic.download} size={14} /> Excel</button>
            <button className="fin-btn fin-btn-outline" onClick={() => window.print()}><Icon d={ic.printer} size={14} /> Print</button>
          </div>
        </div>
      </Card>
      {error && <Alert>{error}</Alert>}
      {loading ? <Spinner label="Preparing statement…" /> : data && (
        <div style={{ display: 'grid', gap: 14 }}>
          {Math.abs(Number(data.opening_difference)) > 0.004 && (
            <Alert tone="warn" title={`Difference in opening balances: ${fmtDrCr(data.opening_difference)}`}>
              Assets and liabilities differ because ledger opening balances don't balance. Fix them in Chart of Accounts.
            </Alert>
          )}
          <Grid min={200}>
            <StatCard label="Total assets" value={`₹${fmtAmt(data.total_assets)}`} />
            <StatCard label="Total liabilities & capital" value={`₹${fmtAmt(data.total_liabilities)}`} />
            <StatCard label={profit >= 0 ? 'Profit this year so far' : 'Loss this year so far'} value={`₹${fmtAmt(Math.abs(profit))}`} tone={profit >= 0 ? 'good' : 'bad'} sub={data.financial_year ? `FY ${data.financial_year}` : undefined} />
          </Grid>
          <Card padded={false}>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(340px, 1fr))' }}>
              <Side title="Liabilities & capital" total={data.total_liabilities}>
                <TreeRows nodes={data.liabilities} open={open} toggle={toggle} onLedger={onLedger} />
                <SummaryRow label={profit >= 0 ? 'Profit & Loss A/c (current period)' : 'Loss (current period)'} value={profit} tone={profit >= 0 ? '#067647' : '#b42318'} />
              </Side>
              <Side title="Assets" total={data.total_assets}>
                <TreeRows nodes={data.assets} open={open} toggle={toggle} onLedger={onLedger} />
              </Side>
            </div>
          </Card>
          <p style={{ margin: 0, fontSize: 12, color: MUTED }}>Click a group to see its ledgers; click a ledger to open its statement. Amounts in brackets are on the opposite side (e.g. input GST credit under Duties & Taxes).</p>
        </div>
      )}
    </Page>
  )
}
