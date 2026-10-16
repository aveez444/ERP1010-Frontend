// pages/shared/finance/TagPnl.jsx
// Profit & Loss by tag: one column per Department / Project / Plant value, optionally for one branch.
import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { financeApi } from './financeApi'
import { MUTED, PRIMARY, apiError, exportExcel, fmtAmt, fmtDate, financeBase, fyStartISO, ic, todayISO } from './financeCore'
import { Alert, Card, DateRangeBar, EmptyState, Field, Icon, Page, PageBanner, Spinner } from './financeUI'

export default function TagPnl({ role = 'employee' }) {
  const navigate = useNavigate()
  const base = financeBase(role)
  const [dims, setDims] = useState(null)
  const [branches, setBranches] = useState([])
  const [dim, setDim] = useState('')
  const [branch, setBranch] = useState('')
  const [range, setRange] = useState([fyStartISO(), todayISO()])
  const [d, setD] = useState(null)
  const [err, setErr] = useState('')
  useEffect(() => {
    financeApi.dimensions().then(x => { setDims(x); setDim(v => v || x[0]?.id || '') }).catch(() => setDims([]))
    financeApi.branches().then(setBranches).catch(() => {})
  }, [])
  useEffect(() => {
    if (!dim) return
    setD(null)
    setErr('')
    financeApi.tagPnl({ dimension: dim, from_date: range[0], to_date: range[1], branch: branch || undefined }).then(setD).catch(e => setErr(apiError(e).message))
  }, [dim, range, branch])
  const cols = d?.columns || []
  const cell = (row, c) => Number(row[c.id] ?? 0)
  const xl = () => {
    const out = []
    const push = (name, amounts, total, bold) => out.push({ name, ...Object.fromEntries(cols.map(c => [c.id || 'none', amounts[c.id] ?? 0])), total, _bold: bold })
    push('INCOME', d.total_income, d.grand.income, true)
    d.income.forEach(r => push(`    ${r.name}`, r.amounts, r.total))
    push('EXPENSES', d.total_expense, d.grand.expense, true)
    d.expense.forEach(r => push(`    ${r.name}`, r.amounts, r.total))
    push('NET PROFIT', d.net, d.grand.net, true)
    exportExcel(`Profit & Loss by ${d.dimension.name}`, `${fmtDate(range[0])} to ${fmtDate(range[1])}`,
      [{ key: 'name', label: 'Ledger' }, ...cols.map(c => ({ key: c.id || 'none', label: c.name, type: 'amount' })), { key: 'total', label: 'Total', type: 'amount' }], out)
  }
  const section = (title, rows, totals, total) => (
    <>
      <tr><td colSpan={cols.length + 2} style={{ background: '#f1f5f9', fontWeight: 800, color: PRIMARY, fontSize: 11.5, textTransform: 'uppercase', letterSpacing: '.05em' }}>{title}</td></tr>
      {rows.map(r => (
        <tr key={r.ledger_id} className="fin-row fin-row-click" onClick={() => navigate(`${base}/ledgers/${r.ledger_id}`)}>
          <td style={{ paddingLeft: 26 }}>{r.name}<span style={{ color: MUTED, fontSize: 11.5 }}> · {r.group}</span></td>
          {cols.map(c => <td key={c.id} className="fin-num">{Number(r.amounts[c.id]) ? fmtAmt(r.amounts[c.id]) : ''}</td>)}
          <td className="fin-num" style={{ fontWeight: 700 }}>{fmtAmt(r.total)}</td>
        </tr>
      ))}
      <tr style={{ fontWeight: 700 }}><td>Total {title.toLowerCase()}</td>{cols.map(c => <td key={c.id} className="fin-num">{fmtAmt(cell(totals, c))}</td>)}<td className="fin-num">{fmtAmt(total)}</td></tr>
    </>
  )
  return (
    <Page>
      <PageBanner title="Profit & Loss by tag" compact subtitle="Which department, project or plant makes — or loses — money" />
      {dims && dims.length === 0 ? (
        <Card><EmptyState title="No tag types yet" message="Make one (e.g. Department) in Finance Settings → Analysis tags, then tag vouchers as you enter them."
          action={<button className="fin-btn fin-btn-primary" onClick={() => navigate(`${base}/settings?tab=tags`)}>Open Analysis tags</button>} /></Card>
      ) : (
        <div style={{ display: 'grid', gap: 14, gridTemplateColumns: 'minmax(0, 1fr)' }}>
          <Card>
            <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap', alignItems: 'flex-end' }}>
              <Field label="Tag type" style={{ width: 180 }}><select className="fin-input" value={dim} onChange={e => setDim(e.target.value)}>{(dims || []).map(x => <option key={x.id} value={x.id}>{x.name}</option>)}</select></Field>
              {branches.length > 0 && <Field label="Branch" style={{ width: 180 }}><select className="fin-input" value={branch} onChange={e => setBranch(e.target.value)}>
                <option value="">Whole company</option><option value="HO">Head office</option>{branches.map(b => <option key={b.id} value={b.id}>{b.name}</option>)}</select></Field>}
              <DateRangeBar from={range[0]} to={range[1]} onChange={(f, t) => setRange([f, t])} />
              {d && <button className="fin-btn fin-btn-outline" onClick={xl}><Icon d={ic.download} size={14} /> Excel</button>}
            </div>
          </Card>
          {err ? <Alert>{err}</Alert> : !d ? <Spinner /> : (
            <Card padded={false}>
              <div style={{ overflowX: 'auto' }}>
                <table className="fin-table">
                  <thead><tr><th>Ledger</th>{cols.map(c => <th key={c.id} style={{ textAlign: 'right' }}>{c.name}</th>)}<th style={{ textAlign: 'right' }}>Total</th></tr></thead>
                  <tbody>
                    {section('Income', d.income, d.total_income, d.grand.income)}
                    {section('Expenses', d.expense, d.total_expense, d.grand.expense)}
                  </tbody>
                  <tfoot><tr><td>Net profit</td>{cols.map(c => <td key={c.id} className="fin-num" style={{ color: cell(d.net, c) < 0 ? '#b42318' : undefined }}>{fmtAmt(cell(d.net, c))}</td>)}<td className="fin-num">{fmtAmt(d.grand.net)}</td></tr></tfoot>
                </table>
              </div>
            </Card>
          )}
        </div>
      )}
    </Page>
  )
}
