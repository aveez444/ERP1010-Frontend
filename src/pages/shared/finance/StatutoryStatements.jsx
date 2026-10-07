// pages/shared/finance/StatutoryStatements.jsx
// Cash Flow Statement (indirect method) and Schedule III Balance Sheet / Profit & Loss with previous-year figures.
import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { financeApi } from './financeApi'
import { BORDER, MUTED, PRIMARY, apiError, exportExcel, fmtAmt, fmtDate, financeBase, fyStartISO, ic, todayISO, useAccess, useToast } from './financeCore'
import { Alert, Card, DateRangeBar, Icon, Page, PageBanner, Spinner } from './financeUI'

const n = v => Number(v || 0)
const signed = v => (n(v) < 0 ? `(${fmtAmt(Math.abs(n(v)))})` : fmtAmt(v))

export function CashFlow({ role = 'employee' }) {
  const [range, setRange] = useState([fyStartISO(), todayISO()])
  const [d, setD] = useState(null)
  const [toastNode, toast] = useToast()
  useEffect(() => { setD(null); financeApi.cashFlow({ from_date: range[0], to_date: range[1] }).then(setD).catch(e => toast(apiError(e).message, 'error')) }, [range, toast])
  const Section = ({ title, rows, net, label }) => (
    <>
      <tr><td colSpan={2} style={{ background: '#f1f5fb', fontWeight: 800, color: PRIMARY }}>{title}</td></tr>
      {rows.map((r, i) => <tr key={i} className="fin-row"><td style={{ paddingLeft: 28 }}>{r.label}</td><td className="fin-num">{signed(r.amount)}</td></tr>)}
      <tr><td style={{ fontWeight: 700 }}>{label}</td><td className="fin-num" style={{ fontWeight: 800, borderTop: `1px solid ${BORDER}` }}>{signed(net)}</td></tr>
    </>
  )
  const exportIt = () => {
    const rows = []
    const push = (label, amount, bold) => rows.push({ label, amount, _bold: bold })
    push('A. Cash flow from operating activities', '', true)
    d.operating.adjustments.forEach(r => push(r.label, r.amount))
    push('Operating profit before working-capital changes', d.operating.profit_before_wc, true)
    d.operating.working_capital.forEach(r => push(r.label, r.amount))
    push('Net cash from operating activities (A)', d.operating.net, true)
    push('B. Cash flow from investing activities', '', true)
    d.investing.rows.forEach(r => push(r.label, r.amount))
    push('Net cash from investing activities (B)', d.investing.net, true)
    push('C. Cash flow from financing activities', '', true)
    d.financing.rows.forEach(r => push(r.label, r.amount))
    push('Net cash from financing activities (C)', d.financing.net, true)
    push('Net increase / (decrease) in cash (A+B+C)', d.net_change, true)
    push('Cash and cash equivalents at the beginning', d.opening_cash)
    push('Cash and cash equivalents at the end', d.closing_cash, true)
    exportExcel('Cash Flow Statement', `${range[0]} to ${range[1]}`, [{ key: 'label', label: 'Particulars' }, { key: 'amount', label: 'Amount (₹)', type: 'amount' }], rows)
  }
  return (
    <Page>
      {toastNode}
      <PageBanner title="Cash Flow Statement" subtitle="Indirect method (AS 3) — where the cash came from and where it went" compact />
      <Card style={{ marginBottom: 14 }}><DateRangeBar from={range[0]} to={range[1]} onChange={(f, t) => setRange([f, t])} /></Card>
      {!d ? <Spinner /> : (
        <Card title={`Cash Flow Statement · ${fmtDate(d.from_date)} to ${fmtDate(d.to_date)}`} padded={false}
          actions={<><button className="fin-btn fin-btn-outline fin-btn-sm" onClick={exportIt}><Icon d={ic.download} size={13} /> Excel</button><button className="fin-btn fin-btn-outline fin-btn-sm" onClick={() => window.print()}><Icon d={ic.printer} size={13} /> Print</button></>}>
          <table className="fin-table">
            <thead><tr><th>Particulars</th><th style={{ textAlign: 'right', width: 200 }}>Amount (₹)</th></tr></thead>
            <tbody>
              <tr><td colSpan={2} style={{ background: '#f1f5fb', fontWeight: 800, color: PRIMARY }}>A. Cash flow from operating activities</td></tr>
              {d.operating.adjustments.map((r, i) => <tr key={i} className="fin-row"><td style={{ paddingLeft: 28 }}>{r.label}</td><td className="fin-num">{signed(r.amount)}</td></tr>)}
              <tr><td style={{ fontWeight: 700 }}>Operating profit before working-capital changes</td><td className="fin-num" style={{ fontWeight: 700 }}>{signed(d.operating.profit_before_wc)}</td></tr>
              {d.operating.working_capital.map((r, i) => <tr key={`w${i}`} className="fin-row"><td style={{ paddingLeft: 28 }}>{r.label}</td><td className="fin-num">{signed(r.amount)}</td></tr>)}
              <tr><td style={{ fontWeight: 700 }}>Cash generated from operations</td><td className="fin-num" style={{ fontWeight: 700 }}>{signed(d.operating.cash_generated)}</td></tr>
              {n(d.operating.tax_paid) !== 0 && <tr className="fin-row"><td style={{ paddingLeft: 28 }}>Less: income tax paid</td><td className="fin-num">{signed(d.operating.tax_paid)}</td></tr>}
              <tr><td style={{ fontWeight: 800 }}>Net cash from operating activities (A)</td><td className="fin-num" style={{ fontWeight: 800 }}>{signed(d.operating.net)}</td></tr>
              <Section title="B. Cash flow from investing activities" rows={d.investing.rows} net={d.investing.net} label="Net cash from investing activities (B)" />
              <Section title="C. Cash flow from financing activities" rows={d.financing.rows} net={d.financing.net} label="Net cash from financing activities (C)" />
            </tbody>
            <tfoot>
              <tr><td>Net increase / (decrease) in cash and cash equivalents (A+B+C)</td><td className="fin-num">{signed(d.net_change)}</td></tr>
              <tr><td>Cash and cash equivalents at the beginning</td><td className="fin-num">{fmtAmt(d.opening_cash)}</td></tr>
              <tr><td>Cash and cash equivalents at the end</td><td className="fin-num">{fmtAmt(d.closing_cash)}</td></tr>
            </tfoot>
          </table>
          <div style={{ padding: '12px 20px' }}>
            {Math.abs(n(d.difference)) < 0.01 ? <Alert tone="success">Checked: the net change equals the actual change in cash and bank balances.</Alert>
              : <Alert tone="warn">Difference of ₹{fmtAmt(Math.abs(n(d.difference)))} — a ledger is probably in an unusual group. Check the Schedule III mapping.</Alert>}
          </div>
        </Card>
      )}
    </Page>
  )
}

export function ScheduleIII({ role = 'employee' }) {
  const navigate = useNavigate()
  const base = financeBase(role)
  const { can } = useAccess()
  const [asOf, setAsOf] = useState(todayISO())
  const [d, setD] = useState(null)
  const [open, setOpen] = useState({})
  const [toastNode, toast] = useToast()
  const load = () => financeApi.scheduleIII({ as_of: asOf }).then(setD).catch(e => toast(apiError(e).message, 'error'))
  useEffect(() => { setD(null); load() }, [asOf]) // eslint-disable-line react-hooks/exhaustive-deps
  if (!d) return <Page><Spinner /></Page>
  const remap = (ledgerId, head) => financeApi.remapScheduleIII({ ledger: ledgerId, head }).then(() => { toast('Moved'); load() }).catch(e => toast(apiError(e).message, 'error'))
  const Rows = ({ rows, type }) => {
    let section = null
    return rows.map(r => {
      const head = type === 'bs' && r.section !== section ? (section = r.section) : null
      const expanded = open[r.key]
      return [
        head && <tr key={`h-${head}`}><td colSpan={3} style={{ background: '#f8fafc', fontWeight: 700, color: '#475569', fontSize: 12, textTransform: 'uppercase', letterSpacing: '.04em' }}>{head}</td></tr>,
        <tr key={r.key} className="fin-row fin-row-click" onClick={() => setOpen(o => ({ ...o, [r.key]: !o[r.key] }))}>
          <td style={{ paddingLeft: 24 }}><Icon d={expanded ? ic.chevD : ic.chevR} size={12} /> {r.label}</td>
          <td className="fin-num" style={{ fontWeight: 600 }}>{signed(r.current)}</td><td className="fin-num" style={{ color: MUTED }}>{signed(r.previous)}</td>
        </tr>,
        expanded && r.ledgers.map(l => (
          <tr key={`${r.key}-${l.ledger}`} style={{ background: '#fcfdff' }}>
            <td style={{ paddingLeft: 52, fontSize: 12.5 }}>
              {l.ledger_id ? <button className="fin-link" style={{ fontSize: 12.5 }} onClick={() => navigate(`${base}/ledgers/${l.ledger_id}`)}>{l.ledger}</button> : l.ledger}
              {l.ledger_id && can('settings.manage') && (
                <select aria-label={`Move ${l.ledger}`} className="fin-input" style={{ width: 'auto', display: 'inline-block', marginLeft: 8, padding: '2px 6px', fontSize: 11 }} value="" onChange={e => remap(l.ledger_id, e.target.value)}>
                  <option value="">Move to…</option>{d.heads.map(h => <option key={h.key} value={h.key}>{h.label}</option>)}<option value="">(automatic)</option>
                </select>
              )}
            </td>
            <td className="fin-num" style={{ fontSize: 12.5 }}>{signed(l.amount)}</td><td />
          </tr>
        )),
      ]
    })
  }
  const bs = d.balance_sheet
  const pl = d.profit_loss
  return (
    <Page>
      {toastNode}
      <PageBanner title="Schedule III financial statements" subtitle="Companies Act format with previous-year figures — click a line to see its ledgers"
        actions={<input type="date" className="fin-input" aria-label="As on" value={asOf} onChange={e => setAsOf(e.target.value)} style={{ width: 170, background: '#fff' }} />} compact />
      {Math.abs(n(bs.difference)) >= 0.01 && <div style={{ marginBottom: 14 }}><Alert tone="warn">Assets and liabilities differ by ₹{fmtAmt(Math.abs(n(bs.difference)))} — usually opening balances that do not tally.</Alert></div>}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 560px), 1fr))', gap: 14, alignItems: 'start' }}>
        <Card title={`Balance Sheet as at ${fmtDate(d.as_of)}`} padded={false} actions={<button className="fin-btn fin-btn-outline fin-btn-sm" onClick={() => window.print()}><Icon d={ic.printer} size={13} /> Print</button>}>
          <table className="fin-table">
            <thead><tr><th>Particulars</th><th style={{ textAlign: 'right' }}>{fmtDate(d.as_of)}</th><th style={{ textAlign: 'right' }}>{fmtDate(d.previous_as_of)}</th></tr></thead>
            <tbody>
              <tr><td colSpan={3} style={{ fontWeight: 800, color: PRIMARY }}>I. EQUITY AND LIABILITIES</td></tr>
              <Rows rows={bs.rows.filter(r => r.side === 'EL')} type="bs" />
              <tr><td style={{ fontWeight: 800 }}>Total</td><td className="fin-num" style={{ fontWeight: 800 }}>{fmtAmt(bs.total_equity_liabilities.current)}</td><td className="fin-num" style={{ fontWeight: 700, color: MUTED }}>{fmtAmt(bs.total_equity_liabilities.previous)}</td></tr>
              <tr><td colSpan={3} style={{ fontWeight: 800, color: PRIMARY }}>II. ASSETS</td></tr>
              <Rows rows={bs.rows.filter(r => r.side === 'A')} type="bs" />
            </tbody>
            <tfoot><tr><td>Total</td><td className="fin-num">{fmtAmt(bs.total_assets.current)}</td><td className="fin-num">{fmtAmt(bs.total_assets.previous)}</td></tr></tfoot>
          </table>
        </Card>
        <Card title="Statement of Profit and Loss" subtitle={`Year to ${fmtDate(d.as_of)}`} padded={false}>
          <table className="fin-table">
            <thead><tr><th>Particulars</th><th style={{ textAlign: 'right' }}>This year</th><th style={{ textAlign: 'right' }}>Previous year</th></tr></thead>
            <tbody>
              <Rows rows={pl.rows.filter(r => r.type === 'I')} type="pl" />
              <tr><td style={{ fontWeight: 800 }}>Total income</td><td className="fin-num" style={{ fontWeight: 800 }}>{fmtAmt(pl.total_income.current)}</td><td className="fin-num" style={{ color: MUTED }}>{fmtAmt(pl.total_income.previous)}</td></tr>
              <Rows rows={pl.rows.filter(r => r.type === 'E' && r.key !== 'TAX')} type="pl" />
              <tr><td style={{ fontWeight: 800 }}>Total expenses</td><td className="fin-num" style={{ fontWeight: 800 }}>{fmtAmt(pl.total_expenses.current)}</td><td className="fin-num" style={{ color: MUTED }}>{fmtAmt(pl.total_expenses.previous)}</td></tr>
              <tr><td style={{ fontWeight: 700 }}>Profit before tax</td><td className="fin-num" style={{ fontWeight: 700 }}>{signed(pl.profit_before_tax.current)}</td><td className="fin-num" style={{ color: MUTED }}>{signed(pl.profit_before_tax.previous)}</td></tr>
              <tr className="fin-row"><td style={{ paddingLeft: 24 }}>Tax expense</td><td className="fin-num">{fmtAmt(pl.tax.current)}</td><td className="fin-num" style={{ color: MUTED }}>{fmtAmt(pl.tax.previous)}</td></tr>
            </tbody>
            <tfoot><tr><td>Profit / (loss) for the year</td><td className="fin-num">{signed(pl.profit_after_tax.current)}</td><td className="fin-num">{signed(pl.profit_after_tax.previous)}</td></tr></tfoot>
          </table>
          <p style={{ margin: 0, padding: '10px 20px', fontSize: 12, color: MUTED }}>Salaries, interest and depreciation are picked out of expense ledgers by name; move any ledger that lands on the wrong line with “Move to…”.</p>
        </Card>
      </div>
    </Page>
  )
}
