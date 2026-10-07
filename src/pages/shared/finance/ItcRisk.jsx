// pages/shared/finance/ItcRisk.jsx
// GST credit at risk: supplier bills missing (or short) in GSTR-2B, and how much of each supplier's payment to hold back.
import { Fragment, useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { inrShort } from './dashboardCore'
import { financeApi } from './financeApi'
import { MUTED, apiError, fmtAmt, fmtDate, financeBase, useToast } from './financeCore'
import { Alert, Card, EmptyState, Grid, Page, PageBanner, Spinner } from './financeUI'
import { Pill, Tile } from './p2UI'

const STATE = { missing: ['Missing in 2B', '#a51f1f', '#fdf0f0'], short: ['Less tax in 2B', '#8a5a00', '#fff8e8'], no_gstin: ['No GSTIN', '#a51f1f', '#fdf0f0'], not_checked: ['2B not imported yet', '#475569', '#f1f5f9'] }
const MODE = { OFF: 'switched off', WARN: 'warns on the payment screen', HOLD: 'blocks payments that eat into the held-back GST' }

export default function ItcRisk({ role = 'employee' }) {
  const navigate = useNavigate()
  const base = financeBase(role)
  const [toastNode, toast] = useToast()
  const [d, setD] = useState(null)
  const [open, setOpen] = useState({})
  useEffect(() => { financeApi.itcRisk().then(setD).catch(e => toast(apiError(e).message, 'error')) }, [toast])
  if (!d) return <Page><Spinner /></Page>
  return (
    <Page>
      {toastNode}
      <PageBanner title="GST credit at risk" compact subtitle="Input GST you booked that suppliers have not reported — hold it back from their payments until they file" />
      <Grid min={190} style={{ marginBottom: 14 }}>
        <Tile label="Credit at risk" value={inrShort(d.total_at_risk)} tone={Number(d.total_at_risk) ? 'bad' : 'good'} />
        <Tile label="Suggested hold on payments" value={inrShort(d.total_hold)} sub="limited to what you still owe" />
        <Tile label="Not checked yet" value={inrShort(d.total_not_checked)} sub="bills newer than the last 2B" />
        <Tile label="Last GSTR-2B imported" value={d.last_2b_period ? fmtDate(d.last_2b_period).slice(3) : 'None'} tone={d.last_2b_period ? undefined : 'warn'} />
      </Grid>
      <div style={{ marginBottom: 14 }}>
        <Alert tone="info" title={`Payment hold ${MODE[d.mode] || ''}`}>Change it in Finance Settings → Automation & AI. Import each month's GSTR-2B in GST & TDS → GSTR-2B matching to keep this list current.</Alert>
      </div>
      <Card title="Suppliers" padded={false}>
        {d.suppliers.length === 0 ? <EmptyState title="All input credit is safe" message={d.last_2b_period ? 'Every purchase bill with GST appears in the imported GSTR-2B files.' : 'Import a GSTR-2B file first.'} /> : (
          <table className="fin-table">
            <thead><tr><th>Supplier</th><th>GSTIN</th><th style={{ textAlign: 'right' }}>We owe</th><th style={{ textAlign: 'right' }}>Credit at risk</th><th style={{ textAlign: 'right' }}>Hold back</th><th /></tr></thead>
            <tbody>{d.suppliers.map(s => (
              <Fragment key={s.ledger_id}>
                <tr className="fin-row">
                  <td><button className="fin-link" onClick={() => navigate(`${base}/ledgers/${s.ledger_id}`)}>{s.name}</button></td>
                  <td style={{ fontSize: 12 }}>{s.gstin || <span style={{ color: '#a51f1f' }}>missing</span>}</td>
                  <td className="fin-num">{fmtAmt(s.payable)}</td>
                  <td className="fin-num" style={{ fontWeight: 700, color: Number(s.at_risk) ? '#b42318' : MUTED }}>{fmtAmt(s.at_risk)}</td>
                  <td className="fin-num" style={{ fontWeight: 700 }}>{fmtAmt(s.suggested_hold)}</td>
                  <td><button className="fin-btn fin-btn-ghost fin-btn-sm" onClick={() => setOpen(o => ({ ...o, [s.ledger_id]: !o[s.ledger_id] }))}>{open[s.ledger_id] ? 'Hide bills' : `${s.bills.length} bill(s)`}</button></td>
                </tr>
                {open[s.ledger_id] && s.bills.map(b => {
                  const [label, color, bg] = STATE[b.state]
                  return (
                    <tr key={b.voucher_id} style={{ background: '#f8fafc' }}>
                      <td style={{ paddingLeft: 28 }}><button className="fin-link" onClick={() => navigate(`${base}/vouchers/${b.voucher_id}`)}>{b.voucher_number}</button> · bill {b.bill_number || '—'}</td>
                      <td>{fmtDate(b.date)}</td><td className="fin-num">{fmtAmt(b.value)}</td><td className="fin-num">GST {fmtAmt(b.tax)}</td>
                      <td className="fin-num">{fmtAmt(b.at_risk)}</td><td><Pill color={color} bg={bg}>{label}</Pill></td>
                    </tr>
                  )
                })}
              </Fragment>
            ))}</tbody>
          </table>
        )}
      </Card>
    </Page>
  )
}
