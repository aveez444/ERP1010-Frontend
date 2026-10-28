// pages/shared/finance/CashForecast.jsx
// Learning 13-week cash forecast with what-if scenarios and a record of how accurate past forecasts were.
import { useCallback, useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { CartesianGrid, ComposedChart, Bar, Line, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { ChartTip, DashStyles, Legend } from './DashboardParts'
import { GRAD, SERIES, axisShort, inrShort, num } from './dashboardCore'
import { financeApi } from './financeApi'
import { BORDER, MUTED, PRIMARY, apiError, fmtAmt, fmtDate, financeBase, ic, todayISO, useToast } from './financeCore'
import { Alert, AmountInput, Card, Field, Grid, Icon, Page, PageBanner, Spinner } from './financeUI'
import { Tile } from './p2UI'

const COMPONENT_LABELS = {
  collections: 'Customer bills', new_sales: 'New sales (learned)', other_in: 'One-off receipts',
  supplier_bills: 'Supplier bills', new_purchases: 'New purchases (learned)', regular_spend: 'Regular spending',
  scheduled: 'Recurring entries', taxes: 'GST & TDS', other_out: 'One-off payments',
}
const EMPTY = { collect_faster_days: 0, delay_payables_days: 0, sales_change_pct: 0, spend_change_pct: 0, hire_monthly: 0, one_offs: [] }
const axisTick = { fontSize: 11, fill: MUTED }

function Slider({ label, value, onChange, min, max, step = 1, unit, hint }) {
  return (
    <Field label={`${label}: ${value > 0 && unit !== '₹' ? '+' : ''}${unit === '₹' ? inrShort(value) : value}${unit === '₹' ? '' : unit}`} hint={hint}>
      <input type="range" min={min} max={max} step={step} value={value} onChange={e => onChange(Number(e.target.value))} style={{ width: '100%' }} aria-label={label} />
    </Field>
  )
}

export default function CashForecast({ role = 'employee' }) {
  const navigate = useNavigate()
  const base = financeBase(role)
  const [toastNode, toast] = useToast()
  const [data, setData] = useState(null)
  const [sc, setSc] = useState(EMPTY)
  const [running, setRunning] = useState(false)
  const [week, setWeek] = useState(null)

  const load = useCallback(() => financeApi.forecast().then(setData).catch(e => toast(apiError(e).message, 'error')), [toast])
  useEffect(() => { load() }, [load])
  const run = async () => {
    setRunning(true)
    try { setData(await financeApi.forecastScenario(sc)) } catch (e) { toast(apiError(e).message, 'error') } finally { setRunning(false) }
  }
  const reset = () => { setSc(EMPTY); load() }
  if (!data) return <Page><Spinner label="Learning from your books…" /></Page>

  const b = data.base
  const s = data.scenario
  const rows = b.weeks.map((w, i) => ({ label: w.label, inflow: num(w.inflow), outflow: -num(w.outflow), closing: num(w.closing), scenario: s ? num(s.weeks[i].closing) : undefined }))
  const L = data.learned
  const acc = data.accuracy
  const set = (k, v) => setSc(x => ({ ...x, [k]: v }))
  const detail = week !== null ? (s || b).weeks[week] : null
  return (
    <Page>
      {toastNode}
      <DashStyles />
      <PageBanner title="Cash forecast & what-if" compact subtitle="13 weeks ahead, learned from how your customers really pay and how you really spend" />
      {b.shortfall && <div style={{ marginBottom: 14 }}><Alert title={`Cash goes negative in the week of ${b.lowest_week?.label}`}>Lowest point {inrShort(b.lowest)}. Try the what-if panel — collect faster, delay a supplier, or plan a loan — to see what closes the gap.</Alert></div>}
      <Grid min={180} style={{ marginBottom: 14 }}>
        <Tile label="Cash today" value={inrShort(b.opening)} />
        <Tile label="Lowest point" value={inrShort(b.lowest)} tone={num(b.lowest) < 0 ? 'bad' : 'good'} sub={b.lowest_week ? `week of ${b.lowest_week.label}` : ''} />
        <Tile label="In 13 weeks" value={inrShort(b.ending)} sub={`in ${inrShort(b.total_in)} · out ${inrShort(b.total_out)}`} />
        <Tile label="Forecast accuracy" value={acc.accuracy_pct === null ? '—' : `${acc.accuracy_pct}%`}
          sub={acc.weeks_measured ? `measured over ${acc.weeks_measured} past week(s)` : 'appears once real weeks have passed'} />
        {s && <Tile label="What-if changes the end by" value={`${num(s.difference_at_end) >= 0 ? '+' : ''}${inrShort(s.difference_at_end)}`} tone={num(s.difference_at_end) >= 0 ? 'good' : 'bad'}
          sub={`lowest ${inrShort(s.lowest)}`} />}
      </Grid>
      <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1fr) 320px', gap: 16, alignItems: 'start' }} className="fc-grid">
        <style>{'@media (max-width: 1100px) { .fc-grid { grid-template-columns: minmax(0, 1fr) !important; } }'}</style>
        <div style={{ display: 'grid', gap: 14, minWidth: 0, gridTemplateColumns: 'minmax(0, 1fr)' }}>
          <Card title="Week by week" subtitle="Bars: money in and out. Line: cash at the end of each week. Click a week for its detail.">
            <div style={{ height: 300 }}>
              <ResponsiveContainer>
                <ComposedChart data={rows} margin={{ top: 8, right: 8, left: 0, bottom: 0 }} barGap={1}
                  onClick={e => { if (e?.activeTooltipIndex !== undefined) setWeek(Number(e.activeTooltipIndex)) }}>
                  <CartesianGrid vertical={false} stroke="#eef2f6" />
                  <XAxis dataKey="label" tick={axisTick} axisLine={false} tickLine={false} />
                  <YAxis tickFormatter={axisShort} tick={axisTick} axisLine={false} tickLine={false} width={56} />
                  <ReferenceLine y={0} stroke="#b42318" strokeDasharray="4 3" />
                  <Tooltip content={<ChartTip format={(v, p) => `₹${fmtAmt(p.dataKey === 'outflow' ? Math.abs(v) : v)}`} />} cursor={{ fill: '#f1f5f9' }} />
                  <Bar dataKey="inflow" name="Money in" fill={GRAD.in} radius={[3, 3, 0, 0]} maxBarSize={16} />
                  <Bar dataKey="outflow" name="Money out" fill={GRAD.out} radius={[0, 0, 3, 3]} maxBarSize={16} />
                  <Line dataKey="closing" name="Cash (base)" stroke={SERIES.aqua} strokeWidth={2.2} dot={{ r: 3.5, fill: SERIES.aqua, stroke: '#fff', strokeWidth: 1.5 }} />
                  {s && <Line dataKey="scenario" name="Cash (what-if)" stroke="#E8710A" strokeWidth={2.2} strokeDasharray="6 4" dot={false} />}
                </ComposedChart>
              </ResponsiveContainer>
            </div>
            <Legend items={[{ label: 'Money in', color: SERIES.blue }, { label: 'Money out', color: SERIES.orange }, { label: 'Cash — base', color: SERIES.aqua, line: true }, ...(s ? [{ label: 'Cash — what-if', color: '#E8710A', line: true }] : [])]} />
          </Card>
          {detail && (
            <Card title={`Week of ${detail.label}`} subtitle={s ? 'What-if case' : 'Base case'} actions={<button className="fin-btn fin-btn-ghost" onClick={() => setWeek(null)} aria-label="Close"><Icon d={ic.x} size={14} /></button>}>
              <Grid min={170}>
                {Object.entries(COMPONENT_LABELS).filter(([k]) => num(detail[k])).map(([k, label]) => (
                  <div key={k}><div style={{ fontSize: 12, color: MUTED }}>{label}</div><div style={{ fontWeight: 700, color: ['collections', 'new_sales', 'other_in'].includes(k) ? '#067647' : '#b42318' }}>{inrShort(detail[k])}</div></div>
                ))}
              </Grid>
              {detail.notes?.length > 0 && <div style={{ marginTop: 10, fontSize: 12.5, color: MUTED }}>Includes: {detail.notes.join(' · ')}</div>}
            </Card>
          )}
          <Card title="Forecast table" padded={false}>
            <div style={{ overflowX: 'auto' }}>
              <table className="fin-table">
                <thead><tr><th>Week of</th><th style={{ textAlign: 'right' }}>Customer bills</th><th style={{ textAlign: 'right' }}>New sales</th><th style={{ textAlign: 'right' }}>Supplier bills</th><th style={{ textAlign: 'right' }}>Spending + recurring</th><th style={{ textAlign: 'right' }}>Taxes</th><th style={{ textAlign: 'right' }}>Cash at end</th></tr></thead>
                <tbody>{(s || b).weeks.map((w, i) => (
                  <tr key={w.week} className="fin-row fin-row-click" onClick={() => setWeek(i)}>
                    <td>{w.label}</td>
                    <td className="fin-num">{fmtAmt(w.collections)}</td>
                    <td className="fin-num">{fmtAmt(num(w.new_sales) + num(w.other_in))}</td>
                    <td className="fin-num">{fmtAmt(num(w.supplier_bills) + num(w.new_purchases))}</td>
                    <td className="fin-num">{fmtAmt(num(w.regular_spend) + num(w.scheduled) + num(w.other_out))}</td>
                    <td className="fin-num">{fmtAmt(w.taxes)}</td>
                    <td className="fin-num" style={{ fontWeight: 700, color: num(w.closing) < 0 ? '#b42318' : undefined }}>{fmtAmt(w.closing)}</td>
                  </tr>
                ))}</tbody>
              </table>
            </div>
          </Card>
          {acc.rows?.length > 0 && (
            <Card title="How accurate were past forecasts?" subtitle={`Collections are adjusted by ×${acc.factor} from what past weeks taught${acc.collection_bias !== null ? ` (money actually received was ${acc.collection_bias}% of what was forecast)` : ''}`} padded={false}>
              <table className="fin-table">
                <thead><tr><th>Week of</th><th>Forecast made</th><th style={{ textAlign: 'right' }}>Forecast net</th><th style={{ textAlign: 'right' }}>Actual net</th></tr></thead>
                <tbody>{acc.rows.map((r, i) => (
                  <tr key={i}><td>{fmtDate(r.week_start)}</td><td>{r.ahead} week(s) before</td><td className="fin-num">{fmtAmt(r.pred_net)}</td><td className="fin-num">{fmtAmt(r.act_net)}</td></tr>
                ))}</tbody>
              </table>
            </Card>
          )}
        </div>
        <div style={{ display: 'grid', gap: 14, gridTemplateColumns: 'minmax(0, 1fr)' }}>
          <Card title="What if…" subtitle="Change the assumptions and see the new cash line">
            <div style={{ display: 'grid', gap: 12, gridTemplateColumns: 'minmax(0, 1fr)' }}>
              <Slider label="Customers pay faster by" unit=" days" min={-30} max={45} value={sc.collect_faster_days} onChange={v => set('collect_faster_days', v)} hint="Negative = they pay later" />
              <Slider label="We pay suppliers later by" unit=" days" min={-15} max={45} value={sc.delay_payables_days} onChange={v => set('delay_payables_days', v)} hint="MSME suppliers are never pushed past 45 days" />
              <Slider label="Sales change" unit="%" min={-50} max={100} step={5} value={sc.sales_change_pct} onChange={v => set('sales_change_pct', v)} />
              <Slider label="Regular spending change" unit="%" min={-50} max={100} step={5} value={sc.spend_change_pct} onChange={v => set('spend_change_pct', v)} />
              <Field label="New monthly cost (e.g. a hire)"><AmountInput value={sc.hire_monthly || ''} onChange={v => set('hire_monthly', Number(v || 0))} /></Field>
              <div>
                <div style={{ fontSize: 11.5, fontWeight: 600, color: '#475569', marginBottom: 6 }}>One-off receipts (+) or payments (−)</div>
                {sc.one_offs.map((o, i) => (
                  <div key={i} style={{ display: 'grid', gridTemplateColumns: '1fr 1fr auto', gap: 6, marginBottom: 6 }}>
                    <input type="date" className="fin-input" style={{ padding: '6px 8px' }} value={o.date} aria-label="Date" onChange={e => set('one_offs', sc.one_offs.map((x, j) => (j === i ? { ...x, date: e.target.value } : x)))} />
                    <input className="fin-input fin-num" style={{ padding: '6px 8px' }} placeholder="-250000" value={o.amount} aria-label="Amount" onChange={e => set('one_offs', sc.one_offs.map((x, j) => (j === i ? { ...x, amount: e.target.value.replace(/[^\d.-]/g, '') } : x)))} />
                    <button className="fin-btn fin-btn-ghost" aria-label="Remove" onClick={() => set('one_offs', sc.one_offs.filter((_, j) => j !== i))}><Icon d={ic.trash} size={13} /></button>
                    <input className="fin-input" style={{ padding: '6px 8px', gridColumn: '1 / -1' }} placeholder="What is it? e.g. Term loan, machine purchase" value={o.label} aria-label="Label" onChange={e => set('one_offs', sc.one_offs.map((x, j) => (j === i ? { ...x, label: e.target.value } : x)))} />
                  </div>
                ))}
                <button className="fin-link" onClick={() => set('one_offs', [...sc.one_offs, { date: todayISO(), amount: '', label: '' }])}>+ Add one-off</button>
              </div>
              <div style={{ display: 'flex', gap: 8 }}>
                <button className="fin-btn fin-btn-primary" disabled={running} onClick={run}>{running ? 'Working…' : 'Show what-if'}</button>
                <button className="fin-btn fin-btn-outline" onClick={reset}>Reset</button>
              </div>
            </div>
          </Card>
          <Card title="What the books taught" subtitle={`From ${fmtDate(L.history_from)} to now`}>
            <div style={{ display: 'grid', gap: 7, fontSize: 13 }}>
              <div>Customers pay about <b>{L.collect_days} days</b> after the bill{L.customers_all ? ` (${L.customers_all.on_time_pct}% on time)` : ''}.</div>
              <div>You pay suppliers about <b>{L.pay_days} days</b> after their bill.</div>
              <div>New sales about <b>{inrShort(L.weekly_sales)}</b> a week; purchases <b>{inrShort(L.weekly_purchases)}</b>.</div>
              <div>Regular spending not tied to a bill: <b>{inrShort(L.weekly_spend)}</b> a week.</div>
            </div>
            {L.slow_payers?.length > 0 && (
              <>
                <div style={{ fontSize: 12, fontWeight: 700, color: PRIMARY, margin: '12px 0 4px' }}>Slowest payers</div>
                {L.slow_payers.map(p => <div key={p.name} style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12.5, padding: '2px 0' }}><span>{p.name}</span><span style={{ color: p.avg_delay > 0 ? '#b42318' : '#067647' }}>{p.avg_delay > 0 ? `${p.avg_delay} days late` : 'on time'}</span></div>)}
                <button className="fin-link" style={{ fontSize: 12.5, marginTop: 6 }} onClick={() => navigate(`${base}/collections`)}>Chase them in Collections →</button>
              </>
            )}
          </Card>
          {(data.taxes.length > 0 || data.scheduled.length > 0) && (
            <Card title="Known payments ahead" padded={false}>
              {[...data.taxes, ...data.scheduled].sort((a, b2) => String(a.date).localeCompare(String(b2.date))).slice(0, 10).map((x, i) => (
                <div key={i} style={{ display: 'flex', justifyContent: 'space-between', gap: 8, padding: '7px 16px', borderTop: `1px solid ${BORDER}`, fontSize: 12.5 }}>
                  <span>{fmtDate(x.date)} · {x.label}</span><strong>{inrShort(x.amount)}</strong>
                </div>
              ))}
            </Card>
          )}
        </div>
      </div>
    </Page>
  )
}
