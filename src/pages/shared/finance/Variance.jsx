// pages/shared/finance/Variance.jsx
// Variance explanations: why each income / expense head moved against last month, last year or the budget.
import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Segmented, DashStyles } from './DashboardParts'
import { inrShort, num } from './dashboardCore'
import { financeApi } from './financeApi'
import { BORDER, MONTHS_ISO, MUTED, PRIMARY, apiError, financeBase, ic, useToast } from './financeCore'
import { Alert, Card, EmptyState, Grid, Icon, Page, PageBanner, Spinner } from './financeUI'
import { Tile } from './p2UI'

const COMPARE = [{ value: 'previous', label: 'Previous month' }, { value: 'last_year', label: 'Same month last year' }, { value: 'budget', label: 'Budget' }]

export default function Variance({ role = 'employee' }) {
  const navigate = useNavigate()
  const base = financeBase(role)
  const [toastNode, toast] = useToast()
  const months = MONTHS_ISO(18)
  const [month, setMonth] = useState(months[0].value)
  const [compare, setCompare] = useState('previous')
  const [r, setR] = useState(null)
  const [ai, setAi] = useState(null)
  const [writing, setWriting] = useState(false)
  useEffect(() => { financeApi.aiStatus().then(setAi).catch(() => {}) }, [])
  useEffect(() => { setR(null); financeApi.variance({ month, compare }).then(setR).catch(e => toast(apiError(e).message, 'error')) }, [month, compare, toast])
  const writeUp = async () => {
    setWriting(true)
    try { setR(await financeApi.variance({ month, compare, ai: 1 })) } catch (e) { toast(apiError(e).message, 'error') } finally { setWriting(false) }
  }
  const t = r?.totals
  return (
    <Page>
      {toastNode}
      <DashStyles />
      <PageBanner title="Why did it change?" compact subtitle="Every income and expense head that moved, with the reason in plain English" />
      <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap', alignItems: 'center', marginBottom: 14 }}>
        <select className="fin-input" aria-label="Month" style={{ width: 190 }} value={month} onChange={e => setMonth(e.target.value)}>{months.map(m => <option key={m.value} value={m.value}>{m.label}</option>)}</select>
        <span style={{ color: MUTED, fontSize: 13 }}>compared with</span>
        <Segmented label="Compare with" options={COMPARE} value={compare} onChange={setCompare} />
      </div>
      {!r ? <Spinner /> : (
        <div style={{ display: 'grid', gap: 14, gridTemplateColumns: 'minmax(0, 1fr)' }}>
          {compare === 'budget' && !r.compare.has_budget && <Alert tone="info">There is no company-wide budget for this year. Create one in Budgets to compare against it.</Alert>}
          <Grid min={200}>
            <Tile label="Income" value={inrShort(t.income)} sub={`vs ${inrShort(t.income_compare)}`} tone={num(t.income) >= num(t.income_compare) ? 'good' : 'bad'} />
            <Tile label="Expenses" value={inrShort(t.expense)} sub={`vs ${inrShort(t.expense_compare)}`} tone={num(t.expense) <= num(t.expense_compare) ? 'good' : 'bad'} />
            <Tile label="Profit" value={inrShort(t.profit)} sub={`vs ${inrShort(t.profit_compare)} — ${r.compare.label}`} tone={num(t.profit) >= num(t.profit_compare) ? 'good' : 'bad'} />
          </Grid>
          <Card title={`${r.period.label} vs ${r.compare.label}`}
            actions={ai?.ready && <button className="fin-btn fin-btn-outline fin-btn-sm" disabled={writing} onClick={writeUp}><Icon d={ic.edit} size={13} /> {writing ? 'Writing…' : 'Write it up with AI'}</button>}>
            <ul style={{ margin: 0, paddingLeft: 20, display: 'grid', gap: 6, fontSize: 13.5 }}>{r.summary.map((s, i) => <li key={i}>{s}</li>)}</ul>
            {r.narrative && <div style={{ marginTop: 14, padding: '12px 14px', background: '#f4f3ff', border: '1px solid #d9d6fe', borderRadius: 10, fontSize: 13.5, lineHeight: 1.6 }}><div style={{ fontSize: 11, fontWeight: 700, color: '#6941c6', marginBottom: 4 }}>MANAGEMENT COMMENTARY (Claude)</div>{r.narrative}</div>}
            {r.narrative_error && <div style={{ marginTop: 10 }}><Alert tone="warn">{r.narrative_error}</Alert></div>}
          </Card>
          {r.heads.length === 0 ? <Card><EmptyState title="Nothing moved materially" /></Card> : (
            <Card title="Heads that moved" subtitle="Biggest change first. Green helped profit, red hurt it." padded={false}>
              {r.heads.map(h => (
                <div key={h.ledger_id} style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1fr) 130px 130px 140px', gap: 10, padding: '12px 16px', borderTop: `1px solid ${BORDER}`, alignItems: 'start' }} className="var-row">
                  <div>
                    <button className="fin-link" style={{ fontSize: 13.5 }} onClick={() => navigate(`${base}/ledgers/${h.ledger_id}`)}>{h.ledger}</button>
                    <span style={{ fontSize: 11.5, color: MUTED }}> · {h.group}</span>
                    <ul style={{ margin: '5px 0 0', paddingLeft: 18, fontSize: 12.5, color: '#334155', display: 'grid', gap: 2 }}>{h.notes.map((x, i) => <li key={i}>{x}</li>)}</ul>
                  </div>
                  <div className="fin-num"><div style={{ fontSize: 11, color: MUTED }}>{r.period.label}</div>{inrShort(h.current)}</div>
                  <div className="fin-num"><div style={{ fontSize: 11, color: MUTED }}>{r.compare.label}</div>{inrShort(h.compare)}</div>
                  <div className="fin-num" style={{ fontWeight: 800, color: h.favourable ? '#067647' : '#b42318' }}>
                    <div style={{ fontSize: 11, color: MUTED, fontWeight: 400 }}>Change</div>
                    {num(h.difference) >= 0 ? '+' : ''}{inrShort(h.difference)}{h.pct !== null && <div style={{ fontSize: 11, fontWeight: 600 }}>{h.pct > 0 ? '+' : ''}{h.pct}%</div>}
                  </div>
                </div>
              ))}
              <style>{'@media (max-width: 800px) { .var-row { grid-template-columns: minmax(0, 1fr) !important; } }'}</style>
            </Card>
          )}
          <p style={{ fontSize: 12, color: MUTED, margin: 0 }}>Figures come from posted vouchers. <span style={{ color: PRIMARY }}>Tip:</span> ask “Why did profit change last month?” in Ask your books for the same answer in a sentence.</p>
        </div>
      )}
    </Page>
  )
}
