// pages/shared/finance/TrialBalance.jsx
import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { financeApi } from './financeApi'
import {
  MUTED, PRIMARY, apiError, exportExcel, fmtAmt, fmtDate, fmtDrCr, financeBase, fyStartISO, ic, todayISO, useToast, useAsync,
} from './financeCore'
import {
  Alert, Amount, Card, DateRangeBar, EmptyState, Icon, Page, PageBanner, Spinner,
} from './financeUI'
import { BranchFilter } from './p3UI'

function flattenTree(nodes, open, out = []) {
  nodes.forEach(n => {
    out.push(n)
    if (n.type === 'group' && open[n.id]) flattenTree(n.children, open, out)
  })
  return out
}

function allGroupIds(nodes, out = {}) {
  nodes.forEach(n => { if (n.type === 'group') { out[n.id] = true; allGroupIds(n.children, out) } })
  return out
}

export default function TrialBalance({ role = 'employee' }) {
  const navigate = useNavigate()
  const base = financeBase(role)
  const [toastNode, toast] = useToast()
  const [from, setFrom] = useState(fyStartISO())
  const [to, setTo] = useState(todayISO())
  const [includeZero, setIncludeZero] = useState(false)
  const [branch, setBranch] = useState('')
  const { data, error: loadError, loading: fetching } = useAsync(() => financeApi.trialBalance({ from_date: from, to_date: to, include_zero: includeZero ? 1 : 0, branch: branch || undefined }), [from, to, includeZero, branch])
  const loading = fetching && !data
  const error = loadError ? apiError(loadError, 'Could not load the trial balance.').message : null
  const [open, setOpen] = useState({})


  const rows = useMemo(() => (data ? flattenTree(data.rows, open) : []), [data, open])
  const toggle = id => setOpen(o => ({ ...o, [id]: !o[id] }))

  const doExport = () => {
    const flat = flattenTree(data.rows, allGroupIds(data.rows)).map(n => ({
      name: `${'    '.repeat(n.depth)}${n.name}`, opening: fmtDrCr(n.opening), debit: n.debit, credit: n.credit,
      closing_dr: Number(n.closing) > 0 ? n.closing : '', closing_cr: Number(n.closing) < 0 ? -n.closing : '', _bold: n.type === 'group' && n.depth === 0,
    }))
    flat.push({ name: 'Grand total', debit: data.totals.debit, credit: data.totals.credit, closing_dr: data.totals.closing_dr, closing_cr: data.totals.closing_cr, _bold: true })
    exportExcel('Trial Balance', `${fmtDate(from)} to ${fmtDate(to)}`, [
      { key: 'name', label: 'Particulars' }, { key: 'opening', label: 'Opening' }, { key: 'debit', label: 'Debit', type: 'amount' },
      { key: 'credit', label: 'Credit', type: 'amount' }, { key: 'closing_dr', label: 'Closing Dr', type: 'amount' }, { key: 'closing_cr', label: 'Closing Cr', type: 'amount' },
    ], flat).catch(e => toast(apiError(e).message, 'error'))
  }

  return (
    <Page>
      {toastNode}
      <PageBanner eyebrow="Finance reports" title="Trial Balance" subtitle="Every ledger's balance — total debit must equal total credit" compact />
      <Card style={{ marginBottom: 14 }}>
        <div style={{ display: 'flex', gap: 14, flexWrap: 'wrap', alignItems: 'flex-end' }} className="fin-no-print">
          <DateRangeBar from={from} to={to} onChange={(f, t) => { setFrom(f); setTo(t) }} />
          <BranchFilter value={branch} onChange={setBranch} />
          <label style={{ display: 'flex', gap: 6, alignItems: 'center', fontSize: 13, color: MUTED, paddingBottom: 8 }}>
            <input id="tb-zero" type="checkbox" checked={includeZero} onChange={e => setIncludeZero(e.target.checked)} /> Show zero balances
          </label>
          <div style={{ marginLeft: 'auto', display: 'flex', gap: 8 }}>
            <button className="fin-btn fin-btn-outline" onClick={() => setOpen(data ? allGroupIds(data.rows) : {})}>Expand all</button>
            <button className="fin-btn fin-btn-outline" onClick={() => setOpen({})}>Collapse</button>
            <button className="fin-btn fin-btn-outline" disabled={!data} onClick={doExport}><Icon d={ic.download} size={14} /> Excel</button>
            <button className="fin-btn fin-btn-outline" onClick={() => window.print()}><Icon d={ic.printer} size={14} /> Print</button>
          </div>
        </div>
      </Card>

      {error && <Alert>{error}</Alert>}
      {loading ? <Spinner label="Calculating balances…" /> : data && (
        <>
          {Number(data.opening_difference) !== 0 && (
            <div style={{ marginBottom: 14 }}>
              <Alert tone="warn" title={`Difference in opening balances: ${fmtDrCr(data.opening_difference)}`}>
                Opening balances entered on ledgers don't balance. Correct the opening balances in Chart of Accounts.
              </Alert>
            </div>
          )}
          <Card padded={false}>
            {rows.length === 0 ? <EmptyState title="Nothing posted in this period" message="Post vouchers or enter opening balances to see the trial balance." /> : (
              <div style={{ overflowX: 'auto' }}>
                <table className="fin-table">
                  <thead><tr>
                    <th>Particulars</th><th style={{ textAlign: 'right' }}>Opening</th><th style={{ textAlign: 'right' }}>Debit</th>
                    <th style={{ textAlign: 'right' }}>Credit</th><th style={{ textAlign: 'right' }}>Closing Dr</th><th style={{ textAlign: 'right' }}>Closing Cr</th>
                  </tr></thead>
                  <tbody>
                    {rows.map(n => {
                      const isGroup = n.type === 'group'
                      const closing = Number(n.closing)
                      return (
                        <tr key={n.id} className="fin-row fin-row-click" style={{ background: isGroup && n.depth === 0 ? '#f8fafc' : undefined }}
                          onClick={() => (isGroup ? toggle(n.id) : navigate(`${base}/ledgers/${n.id}?from=${from}&to=${to}`))}>
                          <td style={{ paddingLeft: 14 + n.depth * 20, fontWeight: isGroup ? 600 : 400, color: isGroup ? PRIMARY : '#334155' }}>
                            {isGroup ? <span style={{ display: 'inline-flex', width: 16, color: MUTED }}><Icon d={open[n.id] ? ic.chevD : ic.chevR} size={13} /></span> : <span style={{ display: 'inline-block', width: 16 }} />}
                            {n.name}
                          </td>
                          <td style={{ textAlign: 'right' }}><Amount value={n.opening} drcr blankZero /></td>
                          <td style={{ textAlign: 'right' }}><Amount value={n.debit} blankZero strong={isGroup} /></td>
                          <td style={{ textAlign: 'right' }}><Amount value={n.credit} blankZero strong={isGroup} /></td>
                          <td className="fin-num" style={{ fontWeight: isGroup ? 700 : 500 }}>{closing > 0 ? fmtAmt(closing) : ''}</td>
                          <td className="fin-num" style={{ fontWeight: isGroup ? 700 : 500 }}>{closing < 0 ? fmtAmt(-closing) : ''}</td>
                        </tr>
                      )
                    })}
                  </tbody>
                  <tfoot><tr>
                    <td>Grand total</td>
                    <td />
                    <td className="fin-num">{fmtAmt(data.totals.debit)}</td>
                    <td className="fin-num">{fmtAmt(data.totals.credit)}</td>
                    <td className="fin-num">{fmtAmt(data.totals.closing_dr)}</td>
                    <td className="fin-num">{fmtAmt(data.totals.closing_cr)}</td>
                  </tr></tfoot>
                </table>
              </div>
            )}
          </Card>
        </>
      )}
    </Page>
  )
}
