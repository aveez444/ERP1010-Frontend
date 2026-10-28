// pages/shared/finance/FinanceDashboard.jsx
// Finance Command Centre — one screen that summarises the whole finance system:
// briefing, books health, KPIs, cash (actual + 13-week forecast), P&L trend, ageing,
// Guardian forensic checks, compliance calendar, workflow, transactions and activity.
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  Area, AreaChart, Bar, BarChart, CartesianGrid, ComposedChart, Line, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis,
} from 'recharts'
import { useAuth } from '../../../auth/AuthContext'
import { financeApi } from './financeApi'
import { INK, MUTED, PRIMARY, VOUCHER_ORDER, VOUCHER_TYPES, apiError, fmtAmt, fmtDate, ic } from './financeCore'
import { Alert, Amount, EmptyState, Icon, Page, PageBanner, SetupRequired, Spinner, StatusBadge, TypeBadge } from './financeUI'
import {
  AgeingBar, BarList, ChartTip, DashStyles, Delta, HealthRing, Heatmap, KpiTile, Legend, Panel, Segmented, SeverityIcon, SeverityPill,
} from './DashboardParts'
import {
  ACTION_WORDS, AGE_BUCKETS, GRAD, SERIES, SEVERITY, TONE_TO_SEVERITY, axisShort, greeting, inrShort, num, pctChange, shortDate, timeAgo,
} from './dashboardCore'

const REFRESH_MS = 60_000
const ANIMATE = typeof window === 'undefined' || !window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
const axisTick = { fontSize: 11, fill: MUTED }
const TXN_FILTERS = [
  { value: 'ALL', label: 'All', types: null },
  { value: 'SALES', label: 'Sales', types: ['SALES', 'CREDIT_NOTE'] },
  { value: 'PURCHASE', label: 'Purchases', types: ['PURCHASE', 'EXPENSE', 'DEBIT_NOTE'] },
  { value: 'MONEY', label: 'Receipts & payments', types: ['RECEIPT', 'PAYMENT', 'CONTRA'] },
  { value: 'JOURNAL', label: 'Journals', types: ['JOURNAL'] },
]
const panelIcon = d => <span style={{ width: 26, height: 26, borderRadius: 8, background: '#eef3f8', display: 'inline-grid', placeItems: 'center', color: PRIMARY }}><Icon d={d} size={14} /></span>
const IC = {
  cash: ['M2 7h20v10H2z', 'M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6z', 'M6 12h.01M18 12h.01'],
  forecast: ['M3 3v18h18', 'M7 15l4-4 3 3 5-6'],
  trend: 'M18 20V10M12 20V4M6 20v-6',
  shield: ['M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z', 'M9 12l2 2 4-4'],
  calendar: ['M3 5h18v16H3z', 'M16 3v4M8 3v4M3 10h18'],
  pulse: 'M22 12h-4l-3 9L9 3l-3 9H2',
  users: ['M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2', 'M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8z', 'M23 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75'],
  pie: ['M21.21 15.89A10 10 0 1 1 8 2.83', 'M22 12A10 10 0 0 0 12 2v10z'],
  list: ['M8 6h13M8 12h13M8 18h13', 'M3 6h.01M3 12h.01M3 18h.01'],
  flow: ['M5 12h14', 'M12 5l7 7-7 7'],
  spark: 'M13 2L3 14h9l-1 8 10-12h-9l1-8z',
}

export default function FinanceDashboard({ role = 'employee' }) {
  const navigate = useNavigate()
  const { user } = useAuth()
  const base = `/${role === 'manager' ? 'manager' : 'employee'}/finance`
  const [data, setData] = useState(null)
  const [error, setError] = useState(null)
  const [noAccess, setNoAccess] = useState(false)
  const [loadedAt, setLoadedAt] = useState(null)
  const [refreshing, setRefreshing] = useState(false)
  const [, tick] = useState(0)

  const load = useCallback((quiet = false) => {
    if (!quiet) setRefreshing(true)
    return financeApi.dashboard()
      .then(d => { setData(d); setError(null); setLoadedAt(new Date()) })
      .catch(e => { if (e?.response?.status === 403) setNoAccess(true); else setError(apiError(e, 'Could not load the finance dashboard.').message) })
      .finally(() => setRefreshing(false))
  }, [])

  useEffect(() => {
    load(true)
    const id = setInterval(() => { if (document.visibilityState === 'visible') load(true) }, REFRESH_MS)
    const clock = setInterval(() => tick(n => n + 1), 30_000)
    return () => { clearInterval(id); clearInterval(clock) }
  }, [load])

  const go = useCallback(type => navigate(`${base}/vouchers/new/${type.toLowerCase()}`), [navigate, base])
  useFinanceKeys(go, () => load())

  if (noAccess) {
    return (
      <Page>
        <PageBanner title={`Welcome${user?.full_name ? `, ${user.full_name.split(' ')[0]}` : ''}`} subtitle="Your role is for entering vouchers — pick one to start" />
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(220px, 1fr))', gap: 10 }}>
          {VOUCHER_ORDER.map(t => (
            <button key={t} type="button" onClick={() => go(t)} className="fin-row" style={{ textAlign: 'left', border: '1px solid #e2e8f0', borderRadius: 12, padding: '14px 16px', background: '#fff', cursor: 'pointer' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}><strong style={{ color: VOUCHER_TYPES[t].color }}>{VOUCHER_TYPES[t].label}</strong><span className="fin-kbd">{VOUCHER_TYPES[t].key}</span></div>
              <div style={{ fontSize: 12, color: MUTED, marginTop: 4 }}>{VOUCHER_TYPES[t].hint}</div>
            </button>
          ))}
        </div>
      </Page>
    )
  }
  if (error && !data) return <Page><Alert>{error}</Alert></Page>
  if (!data) return <Page><Spinner label="Loading the finance command centre…" /></Page>
  if (!data.is_initialized) return <Page><PageBanner title="Finance" /><SetupRequired role={role} navigate={navigate} /></Page>

  return (
    <Page>
      <DashStyles />
      <Hero data={data} user={user} role={role} base={base} navigate={navigate} go={go}
        loadedAt={loadedAt} refreshing={refreshing} onRefresh={() => load()} />

      {error && <div style={{ marginBottom: 14 }}><Alert tone="warn">Showing the last loaded figures — {error}</Alert></div>}

      <div className="cc-grid cc-g-21">
        <Briefing items={data.briefing} />
        <HealthPanel health={data.health} />
      </div>

      <KpiRow data={data} base={base} navigate={navigate} />
      <Vitals data={data} />

      <div className="cc-grid cc-g-21">
        <CashPosition data={data} />
        <CashAccounts data={data} base={base} navigate={navigate} />
      </div>

      <Forecast forecast={data.forecast} />

      <div className="cc-grid cc-g-21">
        <PnlTrend trend={data.monthly_trend_12} comparisons={data.comparisons} />
        <Panel title="Where the money goes" subtitle={`Expense heads · FY ${data.financial_year}`} icon={panelIcon(IC.pie)}>
          {data.expense_mix.length ? <BarList rows={data.expense_mix} color={SERIES.orange} onClick={r => navigate(`${base}/ledgers/${r.id}`)} />
            : <EmptyState title="No expenses yet" />}
        </Panel>
      </div>

      <div className="cc-grid cc-g-11">
        <AgeingPanel kind="receivable" block={data.ageing.receivable} dso={data.ratios.dso} base={base} navigate={navigate} />
        <AgeingPanel kind="payable" block={data.ageing.payable} dso={data.ratios.dpo} base={base} navigate={navigate} />
      </div>

      <div className="cc-grid cc-g-111">
        <Guardian guardian={data.guardian} base={base} navigate={navigate} />
        <Compliance items={data.compliance} />
        <Pipeline pipeline={data.pipeline} role={role} base={base} navigate={navigate} />
      </div>

      <div className="cc-grid cc-g-21">
        <Transactions rows={data.transactions} base={base} navigate={navigate} />
        <Activity items={data.activity} base={base} navigate={navigate} />
      </div>

      <div className="cc-grid cc-g-111">
        <BudgetPanel budget={data.budget} base={base} navigate={navigate} />
        <BankPanel banks={data.banks} base={base} navigate={navigate} />
        <SchedulesPanel items={data.upcoming_schedules} base={base} navigate={navigate} />
      </div>

      <div className="cc-grid cc-g-111">
        <Panel title="Posting activity" subtitle="Vouchers per day · last 17 weeks" icon={panelIcon(IC.pulse)}>
          <Heatmap days={data.heatmap.days} />
        </Panel>
        <Concentration c={data.concentration} base={base} navigate={navigate} />
        <Panel title="Income sources" subtitle={`FY ${data.financial_year}`} icon={panelIcon(IC.trend)}>
          {data.income_mix.length ? <BarList rows={data.income_mix} color={SERIES.blue} onClick={r => navigate(`${base}/ledgers/${r.id}`)} />
            : <EmptyState title="No income yet" />}
        </Panel>
      </div>
    </Page>
  )
}

/* Tally-style function keys work anywhere on the dashboard; R refreshes. */
function useFinanceKeys(go, refresh) {
  const ref = useRef({ go, refresh })
  useEffect(() => { ref.current = { go, refresh } })
  useEffect(() => {
    const map = { F4: 'CONTRA', F5: 'PAYMENT', F6: 'RECEIPT', F7: 'JOURNAL', F8: 'SALES', F9: 'PURCHASE', 'Alt+F5': 'EXPENSE', 'Ctrl+F8': 'CREDIT_NOTE', 'Ctrl+F9': 'DEBIT_NOTE' }
    const onKey = e => {
      if (e.target.closest?.('input, textarea, select')) return
      const combo = `${e.ctrlKey ? 'Ctrl+' : ''}${e.altKey ? 'Alt+' : ''}${e.key}`
      if (map[combo]) { e.preventDefault(); ref.current.go(map[combo]) }
      else if (combo.toLowerCase() === 'r' && !e.shiftKey) { e.preventDefault(); ref.current.refresh() }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])
}

/* ── Hero ─────────────────────────────────────────────────────────────────── */

function Hero({ data, user, role, base, navigate, go, loadedAt, refreshing, onRefresh }) {
  const [menu, setMenu] = useState(false)
  const fyDays = 365
  const progress = Math.min(100, Math.round((data.days_elapsed / fyDays) * 100))
  const name = (user?.full_name || user?.username || '').split(' ')[0]
  const heroBtn = { display: 'inline-flex', alignItems: 'center', gap: 7, padding: '9px 15px', borderRadius: 10, fontSize: 13, fontWeight: 700, cursor: 'pointer', fontFamily: 'inherit', border: '1px solid rgba(255,255,255,.22)', background: 'rgba(255,255,255,.08)', color: '#fff' }

  useEffect(() => {
    if (!menu) return
    const close = () => setMenu(false)
    window.addEventListener('click', close)
    return () => window.removeEventListener('click', close)
  }, [menu])

  return (
    <div className="fin-no-print" style={{
      position: 'relative', borderRadius: 20, padding: '24px 28px 18px', marginBottom: 16, color: '#fff', overflow: 'visible',
      background: 'radial-gradient(1200px 300px at 90% -40%, rgba(42,120,214,.45), transparent 60%), linear-gradient(135deg, #0b1d2e 0%, #122C41 55%, #16395a 100%)',
      boxShadow: '0 12px 32px rgba(11,29,46,.25)',
    }}>
      <svg aria-hidden="true" style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', opacity: .07, borderRadius: 20, pointerEvents: 'none' }}>
        <defs><pattern id="cc-grid" width="28" height="28" patternUnits="userSpaceOnUse"><path d="M28 0H0V28" fill="none" stroke="#fff" strokeWidth=".6" /></pattern></defs>
        <rect width="100%" height="100%" fill="url(#cc-grid)" />
      </svg>

      <div style={{ position: 'relative', display: 'flex', justifyContent: 'space-between', gap: 20, flexWrap: 'wrap', alignItems: 'flex-start' }}>
        <div style={{ minWidth: 0 }}>
          <p style={{ margin: 0, fontSize: 11.5, fontWeight: 700, letterSpacing: '.12em', textTransform: 'uppercase', color: 'rgba(255,255,255,.6)', display: 'flex', alignItems: 'center', gap: 8 }}>
            Finance Command Centre <span className="cc-live" aria-hidden="true" /> <span style={{ letterSpacing: 0, textTransform: 'none', fontWeight: 500 }}>Live</span>
          </p>
          <h1 style={{ margin: '6px 0 0', fontSize: 26, fontWeight: 800, letterSpacing: '-.5px' }}>{greeting()}{name ? `, ${name}` : ''}</h1>
          <p style={{ margin: '5px 0 0', fontSize: 13.5, color: 'rgba(255,255,255,.75)' }}>
            {user?.company_name} · FY {data.financial_year} · figures as on {fmtDate(data.as_of)}
          </p>
        </div>

        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'center' }}>
          <button type="button" style={heroBtn} onClick={onRefresh} disabled={refreshing} title="Refresh (R)">
            <span style={{ display: 'inline-flex', animation: refreshing ? 'fin-spin .8s linear infinite' : 'none' }}><Icon d={ic.refresh} size={14} /></span>
            {loadedAt ? `Updated ${timeAgo(loadedAt)}` : 'Refresh'}
          </button>
          <button type="button" style={heroBtn} onClick={() => navigate(`${base}/vouchers`)}><Icon d={ic.book} size={14} /> Day Book</button>
          <div style={{ position: 'relative' }}>
            <button type="button" style={{ ...heroBtn, background: '#fff', color: PRIMARY, border: 'none' }} aria-haspopup="menu" aria-expanded={menu}
              onClick={e => { e.stopPropagation(); setMenu(m => !m) }}>
              <Icon d={ic.plus} size={15} color={PRIMARY} /> New voucher <Icon d={ic.chevD} size={13} color={PRIMARY} />
            </button>
            {menu && (
              <div role="menu" style={{ position: 'absolute', right: 0, top: 'calc(100% + 8px)', zIndex: 20, background: '#fff', borderRadius: 12, boxShadow: '0 18px 40px rgba(15,23,42,.22)', padding: 6, width: 250, color: INK }}>
                {VOUCHER_ORDER.map(t => (
                  <button key={t} role="menuitem" type="button" onClick={() => go(t)} className="fin-row"
                    style={{ width: '100%', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, padding: '8px 10px', border: 'none', background: 'none', borderRadius: 8, cursor: 'pointer', fontFamily: 'inherit', fontSize: 13, fontWeight: 600, color: VOUCHER_TYPES[t].color }}>
                    {VOUCHER_TYPES[t].label}<span className="fin-kbd">{VOUCHER_TYPES[t].key}</span>
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      <div style={{ position: 'relative', display: 'flex', gap: 18, flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', marginTop: 18, paddingTop: 14, borderTop: '1px solid rgba(255,255,255,.12)' }}>
        <div style={{ flex: '1 1 260px', maxWidth: 420 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11.5, color: 'rgba(255,255,255,.7)', marginBottom: 6 }}>
            <span>Financial year progress</span><span>Day {data.days_elapsed} of {fyDays} · {progress}%</span>
          </div>
          <div style={{ height: 6, background: 'rgba(255,255,255,.14)', borderRadius: 4 }}>
            <div style={{ width: `${progress}%`, height: '100%', borderRadius: 4, background: 'linear-gradient(90deg, #5598e7, #9ec5f4)' }} />
          </div>
        </div>
        <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }} aria-label="Keyboard shortcuts">
          {VOUCHER_ORDER.slice(0, 7).map(t => (
            <button key={t} type="button" onClick={() => go(t)} title={`${VOUCHER_TYPES[t].label} (${VOUCHER_TYPES[t].key})`}
              style={{ display: 'inline-flex', alignItems: 'center', gap: 6, padding: '5px 9px', borderRadius: 8, border: '1px solid rgba(255,255,255,.16)', background: 'rgba(255,255,255,.05)', color: 'rgba(255,255,255,.85)', fontSize: 11.5, fontWeight: 600, cursor: 'pointer', fontFamily: 'inherit' }}>
              <span style={{ fontFamily: "'Cascadia Mono', Consolas, monospace", fontSize: 10.5, color: '#9ec5f4' }}>{VOUCHER_TYPES[t].key}</span>{VOUCHER_TYPES[t].label}
            </button>
          ))}
        </div>
        {role === 'manager' && data.pending_approvals > 0 && (
          <button type="button" onClick={() => navigate(`${base}/vouchers?status=PENDING_APPROVAL`)}
            style={{ ...heroBtn, background: '#fab219', color: '#3b2600', border: 'none' }}>
            {data.pending_approvals} awaiting your approval <Icon d={ic.chevR} size={13} />
          </button>
        )}
      </div>
    </div>
  )
}

/* ── Briefing + health ─────────────────────────────────────────────────────── */

function Briefing({ items }) {
  const jump = topic => {
    const id = { forecast: 'cc-forecast', receivables: 'cc-ageing-receivable', guardian: 'cc-guardian', compliance: 'cc-compliance', revenue: 'cc-pnl', profit: 'cc-pnl', approvals: 'cc-pipeline', concentration: 'cc-concentration', health: 'cc-health', budget: 'cc-health', bank: 'cc-health' }[topic]
    document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'center' })
  }
  return (
    <Panel title="Today's briefing" subtitle="What the books are telling you, in plain words" icon={panelIcon(IC.spark)}>
      <div style={{ display: 'grid', gap: 8 }}>
        {items.map((b, i) => {
          const sev = TONE_TO_SEVERITY[b.tone] || 'info'
          const s = SEVERITY[sev]
          return (
            <button key={i} type="button" onClick={() => jump(b.topic)}
              style={{ display: 'flex', gap: 11, alignItems: 'flex-start', textAlign: 'left', padding: '10px 12px', borderRadius: 11, border: 'none', borderLeft: `3px solid ${s.color}`, background: s.bg, cursor: 'pointer', fontFamily: 'inherit' }}>
              <span style={{ marginTop: 1 }}><SeverityIcon severity={sev} /></span>
              <span style={{ fontSize: 13.5, color: INK, lineHeight: 1.45 }}>
                <b style={{ color: s.ink, fontSize: 11, textTransform: 'uppercase', letterSpacing: '.05em', marginRight: 6 }}>{s.label === 'Good' ? 'On track' : s.label === 'Critical' ? 'Act now' : s.label === 'Warning' ? 'Watch' : 'Note'}</b>
                {b.text}
              </span>
            </button>
          )
        })}
      </div>
    </Panel>
  )
}

function HealthPanel({ health }) {
  return (
    <Panel id="cc-health" title="Books health" subtitle={`Close-readiness score from ${health.checks.length} checks a CA would run`} icon={panelIcon(IC.shield)}>
      <div style={{ display: 'flex', gap: 18, alignItems: 'center', flexWrap: 'wrap' }}>
        <HealthRing score={health.score} grade={health.grade} />
        <ul style={{ listStyle: 'none', margin: 0, padding: 0, flex: '1 1 200px', display: 'grid', gap: 6, minWidth: 0 }}>
          {health.checks.map(c => (
            <li key={c.key} title={c.detail} style={{ display: 'flex', gap: 8, alignItems: 'flex-start', fontSize: 12.5, color: '#334155' }}>
              <SeverityIcon severity={c.ok ? 'good' : c.score > 0 ? 'warning' : 'critical'} size={14} />
              <span style={{ flex: 1, minWidth: 0 }}>
                <span style={{ fontWeight: 600, color: INK }}>{c.label}</span>
                {!c.ok && <span style={{ display: 'block', color: MUTED, fontSize: 11.5 }}>{c.detail}</span>}
              </span>
              <span style={{ fontSize: 11, color: MUTED, fontWeight: 600, whiteSpace: 'nowrap' }}>{c.score}/{c.weight}</span>
            </li>
          ))}
        </ul>
      </div>
    </Panel>
  )
}

/* ── KPIs ─────────────────────────────────────────────────────────────────── */

function KpiRow({ data, base, navigate }) {
  const c = data.comparisons
  const r = data.ratios
  const series = data.cash_series.slice(-30).map(p => p.balance)
  const trend = data.monthly_trend_12
  const net = num(data.net_profit)
  return (
    <div className="cc-grid cc-g-kpi">
      <KpiTile label="Cash & bank" value={inrShort(data.total_cash_bank)} accent={SERIES.blue}
        delta={<Delta value={pctChange(data.total_cash_bank, c.cash_30d_ago)} label="vs 30 days" />}
        spark={series} sparkColor={SERIES.blue} onClick={() => document.getElementById('cc-cash')?.scrollIntoView({ behavior: 'smooth' })}
        title={`₹${fmtAmt(data.total_cash_bank)} across ${data.cash_bank.length} accounts`} />
      <KpiTile label="Income (FY)" value={inrShort(data.income)} accent={SERIES.blue}
        delta={<Delta value={c.income_change} label="MTD vs last" />} spark={trend.map(m => m.income)} sparkColor={SERIES.blue}
        onClick={() => navigate(`${base}/reports/profit-loss`)} />
      <KpiTile label="Expenses (FY)" value={inrShort(data.expense)} accent={SERIES.orange}
        delta={<Delta value={c.expense_change} goodWhenUp={false} label="MTD vs last" />} spark={trend.map(m => m.expense)} sparkColor={SERIES.orange}
        onClick={() => navigate(`${base}/reports/profit-loss`)} />
      <KpiTile label={net >= 0 ? 'Net profit (FY)' : 'Net loss (FY)'} value={inrShort(Math.abs(net))} accent={net >= 0 ? SEVERITY.good.color : SEVERITY.critical.color}
        delta={<span className="cc-pill" style={{ background: net >= 0 ? SEVERITY.good.bg : SEVERITY.critical.bg, color: net >= 0 ? SEVERITY.good.ink : SEVERITY.critical.ink }}>
          {r.net_margin != null ? `${r.net_margin}% margin` : '—'}</span>}
        spark={trend.map(m => m.profit)} sparkColor={SERIES.aqua} onClick={() => navigate(`${base}/reports/profit-loss`)} />
      <KpiTile label="Receivables" value={inrShort(data.receivable)} accent={SERIES.blue}
        delta={<Delta value={pctChange(data.receivable, c.receivable_30d_ago)} goodWhenUp={false} label="vs 30 days" />}
        sub={r.dso != null ? `${r.dso} days to collect` : undefined} onClick={() => navigate(`${base}/reports/outstanding?kind=receivable`)} />
      <KpiTile label="Payables" value={inrShort(data.payable)} accent={SERIES.orange}
        delta={<Delta value={pctChange(data.payable, c.payable_30d_ago)} goodWhenUp={false} label="vs 30 days" />}
        sub={r.dpo != null ? `${r.dpo > 365 ? '365+' : r.dpo} days to pay` : undefined} onClick={() => navigate(`${base}/reports/outstanding?kind=payable`)} />
    </div>
  )
}

function Vitals({ data }) {
  const r = data.ratios
  const ratio = v => (v == null ? '—' : `${v.toFixed(2)}×`)
  const pct = v => (v == null ? '—' : `${v}%`)
  const items = [
    ['Working capital', inrShort(r.working_capital), 'Current assets − liabilities'],
    ['Current ratio', ratio(r.current_ratio), r.current_ratio == null ? '' : r.current_ratio >= 1.5 ? 'Healthy (≥ 1.5)' : r.current_ratio >= 1 ? 'Tight (1 – 1.5)' : 'Below 1 — risky'],
    ['Quick ratio', ratio(r.quick_ratio), 'Excluding stock'],
    ['Gross margin', pct(r.gross_margin), `Gross profit ${inrShort(r.gross_profit)}`],
    ['Cash runway', r.runway_months == null ? 'Cash-positive' : r.runway_months > 36 ? '36+ months' : `${r.runway_months} months`, r.runway_months == null ? 'More in than out (3-mo avg)' : `Net burn ${inrShort(-num(r.avg_monthly_net))}/mo`],
    ['Cash in · MTD', inrShort(r.cash_in_mtd), 'Receipts this month'],
    ['Cash out · MTD', inrShort(r.cash_out_mtd), 'Payments this month'],
  ]
  return (
    <div className="cc-panel" style={{ marginBottom: 16, padding: 12 }}>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 138px), 1fr))', gap: 10 }}>
        {items.map(([label, value, sub]) => (
          <div key={label} className="cc-vital"><span>{label}</span><b>{value}</b><small>{sub}</small></div>
        ))}
      </div>
    </div>
  )
}

/* ── Cash ─────────────────────────────────────────────────────────────────── */

function CashPosition({ data }) {
  const pts = data.cash_series.map(p => ({ date: p.date, balance: num(p.balance) }))
  const min = Math.min(...pts.map(p => p.balance))
  const first = pts[0]?.balance ?? 0
  const last = pts[pts.length - 1]?.balance ?? 0
  return (
          <Panel id="cc-cash" title="Cash position" subtitle="Combined cash + bank balance, last 90 days" icon={panelIcon(IC.cash)}
        actions={<Delta value={pctChange(last, first)} label="in 90 days" />}>
        {pts.length ? (
          <div style={{ height: 250 }}>
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={pts} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
                <defs>
                  <linearGradient id="cc-cash-fill" x1="0" x2="0" y1="0" y2="1">
                    <stop offset="0" stopColor={SERIES.blue} stopOpacity=".42" />
                    <stop offset=".55" stopColor={SERIES.blue} stopOpacity=".16" />
                    <stop offset="1" stopColor={SERIES.blue} stopOpacity=".02" />
                  </linearGradient>
                </defs>
                <CartesianGrid vertical={false} stroke="#eef2f6" />
                <XAxis dataKey="date" tickFormatter={shortDate} tick={axisTick} axisLine={false} tickLine={false} minTickGap={40} />
                <YAxis tickFormatter={axisShort} tick={axisTick} axisLine={false} tickLine={false} width={52} />
                {min < 0 && <ReferenceLine y={0} stroke="#d03b3b" strokeDasharray="4 4" />}
                <Tooltip content={<ChartTip title={d => fmtDate(d)} />} cursor={{ stroke: '#94a3b8', strokeDasharray: '3 3' }} />
                <Area isAnimationActive={ANIMATE} type="monotone" dataKey="balance" name="Cash + bank" stroke={SERIES.blue} strokeWidth={2} fill="url(#cc-cash-fill)" activeDot={{ r: 5, strokeWidth: 2, stroke: '#fff' }} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        ) : <EmptyState title="No cash or bank accounts yet" />}
      </Panel>
  )
}

function CashAccounts({ data, base, navigate }) {
  const total = Math.max(Math.abs(num(data.total_cash_bank)), 1)
  return (
    <Panel title="Cash & bank accounts" subtitle={`${data.cash_bank.length} accounts`} icon={panelIcon(IC.list)}>
      <div className="cc-scroll" style={{ maxHeight: 250 }}>
        {data.cash_bank.map(a => (
          <button key={a.id} type="button" className="cc-list-row" onClick={() => navigate(`${base}/ledgers/${a.id}`)}>
            <span style={{ width: 32, height: 32, borderRadius: 9, background: a.kind === 'CASH' ? '#fff4ec' : '#eef5fd', color: a.kind === 'CASH' ? '#a8421a' : '#1c5cab', display: 'grid', placeItems: 'center', fontSize: 11, fontWeight: 800, flexShrink: 0 }}>
              {a.kind === 'CASH' ? '₹' : 'BK'}
            </span>
            <span style={{ flex: 1, minWidth: 0 }}>
              <span className="cc-row-name" style={{ display: 'block' }}>{a.name}</span>
              <span style={{ display: 'block', height: 4, background: '#f1f5f9', borderRadius: 2, marginTop: 5 }}>
                <span style={{ display: 'block', width: `${Math.min(100, (Math.abs(num(a.balance)) / total) * 100)}%`, height: '100%', background: num(a.balance) < 0 ? SEVERITY.critical.color : SERIES.blue, borderRadius: 2 }} />
              </span>
            </span>
            <Amount value={a.balance} drcr strong style={{ fontSize: 13 }} />
          </button>
        ))}
      </div>
      <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 10, paddingTop: 10, borderTop: '2px solid #eef2f6', fontWeight: 800, color: PRIMARY, fontSize: 14 }}>
        <span>Total</span><span className="fin-num">₹{fmtAmt(data.total_cash_bank)}</span>
      </div>
    </Panel>
  )
}

function Forecast({ forecast }) {
  const weeks = forecast.weeks.map(w => ({ ...w, inflow: num(w.inflow), outflow: num(w.outflow), closing: num(w.closing), label: w.label }))
  const summary = [
    ['Cash today', forecast.opening],
    ['Expected in', forecast.total_in, SERIES.blue],
    ['Expected out', forecast.total_out, SERIES.orange],
    ['In 13 weeks', forecast.ending],
  ]
  const tipExtra = p => {
    const w = p[0]?.payload
    if (!w) return null
    return (
      <div style={{ marginTop: 6, paddingTop: 6, borderTop: '1px solid rgba(255,255,255,.15)', fontSize: 11, color: '#cbd5e1' }}>
        {num(w.overdue_in) > 0 && <div>incl. overdue bills expected: ₹{fmtAmt(w.overdue_in)}</div>}
        <div>Supplier bills ₹{fmtAmt(w.bills_out)} + regular spend ₹{fmtAmt(w.recurring)}</div>
        <div style={{ color: '#fff', fontWeight: 700, marginTop: 3 }}>Balance after: ₹{fmtAmt(w.closing)}</div>
      </div>
    )
  }
  return (
    <div id="cc-forecast" className="cc-grid" style={{ gridTemplateColumns: 'minmax(0,1fr)' }}>
      <Panel title="13-week cash forecast" icon={panelIcon(IC.forecast)}
        subtitle="Built from bill due dates, weighted by how likely late customers are to pay, plus your regular weekly spend"
        actions={forecast.shortfall
          ? <SeverityPill severity="critical">Shortfall week of {forecast.lowest_week?.label}</SeverityPill>
          : <SeverityPill severity="good">No shortfall expected</SeverityPill>}>
        <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1fr) minmax(180px, 220px)', gap: 20 }} className="cc-forecast-grid">
          <div style={{ minWidth: 0 }}>
            <p style={{ margin: '0 0 2px', fontSize: 11.5, fontWeight: 700, color: MUTED, textTransform: 'uppercase', letterSpacing: '.05em' }}>Projected balance</p>
            <div style={{ height: 120 }}>
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={weeks} margin={{ top: 6, right: 8, left: 0, bottom: 0 }} syncId="cc-fc">
                  <defs>
                    <linearGradient id="cc-fc-fill" x1="0" x2="0" y1="0" y2="1">
                      <stop offset="0" stopColor={PRIMARY} stopOpacity=".38" />
                      <stop offset=".55" stopColor={PRIMARY} stopOpacity=".14" />
                      <stop offset="1" stopColor={PRIMARY} stopOpacity=".02" />
                    </linearGradient>
                  </defs>
                  <CartesianGrid vertical={false} stroke="#eef2f6" />
                  <XAxis dataKey="label" hide />
                  <YAxis tickFormatter={axisShort} tick={axisTick} axisLine={false} tickLine={false} width={52} domain={['auto', 'auto']} />
                  <ReferenceLine y={0} stroke="#d03b3b" strokeDasharray="4 4" ifOverflow="hidden" />
                  <Tooltip content={<ChartTip title={l => `Week of ${l}`} />} cursor={{ stroke: '#94a3b8', strokeDasharray: '3 3' }} />
                  <Area isAnimationActive={ANIMATE} type="monotone" dataKey="closing" name="Projected balance" stroke={PRIMARY} strokeWidth={2} fill="url(#cc-fc-fill)" dot={{ r: 2.5, fill: PRIMARY }} activeDot={{ r: 5, stroke: '#fff', strokeWidth: 2 }} />
                </AreaChart>
              </ResponsiveContainer>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', margin: '10px 0 2px', gap: 10, flexWrap: 'wrap' }}>
              <p style={{ margin: 0, fontSize: 11.5, fontWeight: 700, color: MUTED, textTransform: 'uppercase', letterSpacing: '.05em' }}>Money in vs out per week</p>
              <Legend items={[{ label: 'Expected in', color: SERIES.blue }, { label: 'Expected out', color: SERIES.orange }]} />
            </div>
            <div style={{ height: 170 }}>
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={weeks} margin={{ top: 6, right: 8, left: 0, bottom: 0 }} barGap={2} syncId="cc-fc">
                  <CartesianGrid vertical={false} stroke="#eef2f6" />
                  <XAxis dataKey="label" tick={axisTick} axisLine={false} tickLine={false} interval={0} tickFormatter={(l, i) => (i % 2 ? '' : l)} />
                  <YAxis tickFormatter={axisShort} tick={axisTick} axisLine={false} tickLine={false} width={52} />
                  <Tooltip content={<ChartTip title={l => `Week of ${l}`} extra={tipExtra} />} cursor={{ fill: '#f1f5f9' }} />
                  <Bar isAnimationActive={ANIMATE} dataKey="inflow" name="Expected in" fill={GRAD.in} radius={[4, 4, 0, 0]} maxBarSize={18} />
                  <Bar isAnimationActive={ANIMATE} dataKey="outflow" name="Expected out" fill={GRAD.out} radius={[4, 4, 0, 0]} maxBarSize={18} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
          <div style={{ display: 'grid', gap: 10, alignContent: 'start' }}>
            {summary.map(([label, value, color]) => (
              <div key={label} className="cc-vital" style={{ borderLeft: color ? `3px solid ${color}` : undefined }}>
                <span>{label}</span><b>{inrShort(value)}</b>
              </div>
            ))}
            <div className="cc-vital">
              <span>Lowest point</span>
              <b style={{ color: forecast.shortfall ? SEVERITY.critical.ink : INK }}>{inrShort(forecast.lowest)}</b>
              <small>{forecast.lowest_week ? `Week of ${forecast.lowest_week.label}` : 'Today'}</small>
            </div>
            <p style={{ margin: 0, fontSize: 11, color: MUTED, lineHeight: 1.45 }}>
              Regular spend ≈ {inrShort(forecast.weekly_recurring)}/week (salary, rent, charges — last 90 days). Overdue customer bills are counted at 25–85% depending on age.
            </p>
          </div>
        </div>
        <style>{`@media (max-width: 760px) { .cc-forecast-grid { grid-template-columns: minmax(0,1fr) !important; } }`}</style>
      </Panel>
    </div>
  )
}

/* ── P&L trend ────────────────────────────────────────────────────────────── */

function PnlTrend({ trend, comparisons }) {
  const rows = trend.map(m => ({ ...m, income: num(m.income), expense: num(m.expense), profit: num(m.profit) }))
  const has = rows.some(m => m.income || m.expense)
  return (
          <Panel id="cc-pnl" title="Income, expense & profit" subtitle="Last 12 months" icon={panelIcon(IC.trend)}
        actions={<Legend items={[{ label: 'Income', color: SERIES.blue }, { label: 'Expense', color: SERIES.orange }, { label: 'Net profit', color: SERIES.aqua, line: true }]} />}>
        {has ? (
          <>
            <div style={{ height: 270 }}>
              <ResponsiveContainer width="100%" height="100%">
                <ComposedChart data={rows} margin={{ top: 8, right: 8, left: 0, bottom: 0 }} barGap={2}>
                  <CartesianGrid vertical={false} stroke="#eef2f6" />
                  <XAxis dataKey="month" tick={axisTick} axisLine={false} tickLine={false} />
                  <YAxis tickFormatter={axisShort} tick={axisTick} axisLine={false} tickLine={false} width={52} />
                  <ReferenceLine y={0} stroke="#c3c2b7" />
                  <Tooltip content={<ChartTip />} cursor={{ fill: '#f1f5f9' }} />
                  <Bar isAnimationActive={ANIMATE} dataKey="income" name="Income" fill={GRAD.in} radius={[4, 4, 0, 0]} maxBarSize={20} />
                  <Bar isAnimationActive={ANIMATE} dataKey="expense" name="Expense" fill={GRAD.out} radius={[4, 4, 0, 0]} maxBarSize={20} />
                  <Line isAnimationActive={ANIMATE} dataKey="profit" name="Net profit" stroke={SERIES.aqua} strokeWidth={2} dot={{ r: 3, fill: SERIES.aqua, stroke: '#fff', strokeWidth: 1.5 }} activeDot={{ r: 5 }} />
                </ComposedChart>
              </ResponsiveContainer>
            </div>
            <div style={{ display: 'flex', gap: 18, flexWrap: 'wrap', marginTop: 10, fontSize: 12.5, color: '#475569' }}>
              <span>This month so far: income <b style={{ color: INK }}>{inrShort(comparisons.mtd_income)}</b></span>
              <span>expense <b style={{ color: INK }}>{inrShort(comparisons.mtd_expense)}</b></span>
              <span>result <b style={{ color: num(comparisons.mtd_profit) >= 0 ? SEVERITY.good.ink : SEVERITY.critical.ink }}>{inrShort(comparisons.mtd_profit)}</b></span>
            </div>
          </>
        ) : <EmptyState title="No income or expense posted yet" />}
      </Panel>
  )
}

/* ── Ageing ───────────────────────────────────────────────────────────────── */

function AgeingPanel({ kind, block, dso, base, navigate }) {
  const recv = kind === 'receivable'
  const overdue = AGE_BUCKETS.slice(1).reduce((s, b) => s + num(block.summary[b.key]), 0)
  return (
          <Panel id={`cc-ageing-${kind}`} title={recv ? 'Receivables — who owes us' : 'Payables — whom we owe'} icon={panelIcon(IC.users)}
        subtitle={`${inrShort(block.summary.total)} outstanding · ${inrShort(overdue)} overdue${dso != null ? ` · ${recv ? 'DSO' : 'DPO'} ${dso > 365 ? '365+' : dso} days` : ''}`}
        actions={<button className="fin-link" style={{ fontSize: 12.5 }} onClick={() => navigate(`${base}/reports/outstanding?kind=${kind}`)}>Full ageing →</button>}>
        <AgeingBar summary={block.summary} />
        <div style={{ marginTop: 12 }}>
          {block.top.length === 0 ? <p style={{ fontSize: 13, color: MUTED, margin: 0 }}>Nothing outstanding.</p> : block.top.map(p => (
            <button key={p.ledger_id} type="button" className="cc-list-row" onClick={() => navigate(`${base}/ledgers/${p.ledger_id}`)}>
              <span style={{ flex: 1, minWidth: 0 }}>
                <span className="cc-row-name" style={{ display: 'block' }}>{p.name}</span>
                <span style={{ fontSize: 11.5, color: MUTED }}>{num(p.overdue) > 0 ? `${inrShort(p.overdue)} overdue · oldest ${p.oldest_days} days` : 'Nothing overdue'}</span>
              </span>
              {p.oldest_days > 90 && <SeverityPill severity="critical">90+ days</SeverityPill>}
              {p.oldest_days > 30 && p.oldest_days <= 90 && <SeverityPill severity="warning">{p.oldest_days}d</SeverityPill>}
              <b className="fin-num" style={{ fontSize: 13.5, color: INK }}>{inrShort(p.total)}</b>
            </button>
          ))}
        </div>
      </Panel>
  )
}

/* ── Guardian ─────────────────────────────────────────────────────────────── */

function Guardian({ guardian, base, navigate }) {
  const [filter, setFilter] = useState('all')
  const [showBenford, setShowBenford] = useState(false)
  const openFindings = guardian.findings.filter(f => f.open !== false)            // reviewed findings live on the Guardian page
  const list = openFindings.filter(f => filter === 'all' || f.severity === filter)
  const open = f => f.voucher_id ? navigate(`${base}/vouchers/${f.voucher_id}`) : f.ledger_id && navigate(`${base}/ledgers/${f.ledger_id}`)
  const b = guardian.benford
  const verdict = { close: ['good', 'Close conformity'], acceptable: ['good', 'Acceptable'], marginal: ['warning', 'Marginal'], nonconforming: ['serious', 'Does not conform'], none: ['info', 'Not enough data'] }[b.verdict]
  const opts = [{ value: 'all', label: 'All', count: openFindings.length },
    ...['critical', 'serious', 'warning', 'info'].filter(s => guardian.counts[s]).map(s => ({ value: s, label: SEVERITY[s].label, count: guardian.counts[s] }))]
  return (
          <Panel id="cc-guardian" title="Guardian" subtitle={`Forensic scan of ${guardian.scanned} posted vouchers this year${guardian.reviewed ? ` · ${guardian.reviewed} reviewed` : ''}`} icon={panelIcon(IC.shield)}
            actions={<button type="button" className="fin-link" style={{ fontSize: 12.5 }} onClick={() => navigate(`${base}/guardian`)}>Review findings →</button>}>
        <Segmented options={opts} value={filter} onChange={setFilter} label="Filter findings by severity" />
        <div className="cc-scroll" style={{ maxHeight: 600, marginTop: 10, display: 'grid', gap: 8 }}>
          {list.length === 0 && (
            <div style={{ display: 'flex', gap: 10, padding: 12, borderRadius: 10, background: SEVERITY.good.bg, fontSize: 13, color: SEVERITY.good.ink, fontWeight: 600 }}>
              <SeverityIcon severity="good" /> No findings — the books look clean.
            </div>
          )}
          {list.map((f, i) => (
            <button key={i} type="button" onClick={() => open(f)}
              style={{ textAlign: 'left', display: 'flex', gap: 10, padding: '10px 12px', borderRadius: 10, border: '1px solid #eef2f6', background: '#fff', cursor: f.voucher_id || f.ledger_id ? 'pointer' : 'default', fontFamily: 'inherit' }}
              className="fin-row">
              <SeverityIcon severity={f.severity} />
              <span style={{ minWidth: 0 }}>
                <span style={{ display: 'flex', gap: 6, alignItems: 'center', flexWrap: 'wrap' }}>
                  <b style={{ fontSize: 13, color: INK }}>{f.title}</b>
                  <span style={{ fontSize: 10.5, fontWeight: 700, color: SEVERITY[f.severity].ink, textTransform: 'uppercase', letterSpacing: '.04em' }}>{SEVERITY[f.severity].label}</span>
                </span>
                <span style={{ display: 'block', fontSize: 12, color: '#475569', marginTop: 2, lineHeight: 1.45 }}>{f.detail}</span>
              </span>
            </button>
          ))}
        </div>
        <div style={{ marginTop: 12, paddingTop: 10, borderTop: '1px solid #eef2f6' }}>
          <button type="button" className="fin-link" style={{ fontSize: 12.5, display: 'flex', alignItems: 'center', gap: 6 }} onClick={() => setShowBenford(s => !s)} aria-expanded={showBenford}>
            Benford's-law test on amounts: <SeverityPill severity={verdict[0]}>{verdict[1]}</SeverityPill>
          </button>
          {showBenford && (
            <div style={{ marginTop: 8 }}>
              <p style={{ margin: '0 0 6px', fontSize: 11.5, color: MUTED, lineHeight: 1.45 }}>
                In genuine books, about 30% of amounts start with 1 and only 5% with 9. Big gaps can mean made-up figures.
                Sample {b.sample}{!b.reliable && ' (needs 100+ for a reliable result)'} · MAD {b.mad ?? '—'}.
              </p>
              <Legend items={[{ label: 'Your books', color: SERIES.blue }, { label: 'Expected', color: '#52514e', line: true }]} />
              <div style={{ height: 130, marginTop: 4 }}>
                <ResponsiveContainer width="100%" height="100%">
                  <ComposedChart data={b.digits} margin={{ top: 6, right: 4, left: -18, bottom: 0 }}>
                    <CartesianGrid vertical={false} stroke="#eef2f6" />
                    <XAxis dataKey="digit" tick={axisTick} axisLine={false} tickLine={false} />
                    <YAxis tick={axisTick} axisLine={false} tickLine={false} unit="%" />
                    <Tooltip content={<ChartTip title={d => `First digit ${d}`} format={v => `${v}%`} />} cursor={{ fill: '#f1f5f9' }} />
                    <Bar isAnimationActive={ANIMATE} dataKey="actual" name="Your books" fill={GRAD.in} radius={[4, 4, 0, 0]} maxBarSize={16} />
                    <Line isAnimationActive={ANIMATE} dataKey="expected" name="Expected" stroke="#52514e" strokeWidth={2} dot={{ r: 2.5, fill: '#52514e' }} />
                  </ComposedChart>
                </ResponsiveContainer>
              </div>
            </div>
          )}
        </div>
      </Panel>
  )
}

/* ── Compliance ───────────────────────────────────────────────────────────── */

function Compliance({ items }) {
  return (
          <Panel id="cc-compliance" title="Compliance calendar" subtitle="GST, TDS and income-tax due dates, with amounts from your books" icon={panelIcon(IC.calendar)}>
        <div style={{ display: 'grid', gap: 2 }}>
          {items.map((i, idx) => {
            const d = new Date(`${i.date}T00:00:00`)
            const sev = i.days_left < 0 ? 'serious' : i.days_left <= 7 ? 'warning' : 'info'
            return (
              <div key={idx} style={{ display: 'flex', gap: 12, alignItems: 'center', padding: '9px 0', borderBottom: idx === items.length - 1 ? 'none' : '1px solid #f1f5f9' }}>
                <div style={{ width: 44, flexShrink: 0, textAlign: 'center', borderRadius: 10, overflow: 'hidden', border: '1px solid #e2e8f0' }}>
                  <div style={{ background: PRIMARY, color: '#fff', fontSize: 9.5, fontWeight: 700, padding: '2px 0', textTransform: 'uppercase' }}>{d.toLocaleDateString('en-IN', { month: 'short' })}</div>
                  <div style={{ fontSize: 16, fontWeight: 800, color: INK, padding: '2px 0' }}>{d.getDate()}</div>
                </div>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ fontSize: 13, fontWeight: 700, color: INK }}>{i.title}</div>
                  <div style={{ fontSize: 11.5, color: MUTED }}>{i.form} · {i.days_left < 0 ? 'Due date passed — confirm it was filed' : i.note}</div>
                </div>
                <div style={{ textAlign: 'right', flexShrink: 0 }}>
                  {i.amount != null && num(i.amount) > 0 && <div className="fin-num" style={{ fontSize: 13, fontWeight: 700, color: INK }}>{inrShort(i.amount)}</div>}
                  <SeverityPill severity={sev}>{i.days_left < 0 ? `${-i.days_left}d ago` : i.days_left === 0 ? 'Today' : `${i.days_left}d left`}</SeverityPill>
                </div>
              </div>
            )
          })}
        </div>
        <p style={{ margin: '8px 0 0', fontSize: 11, color: MUTED }}>Amounts are what the books show for the period; confirm with your CA before filing.</p>
      </Panel>
  )
}

/* ── Pipeline ─────────────────────────────────────────────────────────────── */

function Pipeline({ pipeline, role, base, navigate }) {
  const s = pipeline.by_status
  const stages = [
    ['DRAFT', 'Drafts'], ['PENDING_APPROVAL', 'Awaiting approval'], ['REJECTED', 'Rejected'], ['POSTED', 'Posted'], ['CANCELLED', 'Cancelled'],
  ]
  const month = pipeline.this_month.map(r => ({ id: r.voucher_type, name: `${VOUCHER_TYPES[r.voucher_type]?.label || r.voucher_type} · ${r.count}`, amount: r.amount }))
  return (
          <Panel id="cc-pipeline" title="Voucher workflow" subtitle="Where every entry stands" icon={panelIcon(IC.flow)}>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(92px, 1fr))', gap: 8 }}>
          {stages.map(([key, label]) => (
            <button key={key} type="button" onClick={() => navigate(`${base}/vouchers?status=${key}`)} className="cc-vital fin-row"
              style={{ textAlign: 'left', cursor: 'pointer', fontFamily: 'inherit', border: key === 'PENDING_APPROVAL' && s[key] ? '1px solid #fab219' : undefined }}>
              <span>{label}</span><b>{s[key] ?? 0}</b>
            </button>
          ))}
        </div>
        {pipeline.oldest_pending_days != null && (
          <p style={{ margin: '10px 0 0', fontSize: 12, color: '#8a5a00' }}>
            Oldest approval has waited {pipeline.oldest_pending_days} day(s){role === 'manager' ? ' — it needs you.' : '.'}
          </p>
        )}
        <p style={{ margin: '14px 0 8px', fontSize: 11.5, fontWeight: 700, color: MUTED, textTransform: 'uppercase', letterSpacing: '.05em' }}>Posted this month, by value</p>
        {month.length ? <BarList rows={month} color={SERIES.blue} /> : <p style={{ fontSize: 13, color: MUTED, margin: 0 }}>Nothing posted yet this month.</p>}
      </Panel>
  )
}

/* ── Transactions + activity ──────────────────────────────────────────────── */

function Transactions({ rows, base, navigate }) {
  const [filter, setFilter] = useState('ALL')
  const [q, setQ] = useState('')
  const list = useMemo(() => {
    const types = TXN_FILTERS.find(f => f.value === filter)?.types
    const needle = q.trim().toLowerCase()
    return rows.filter(r => (!types || types.includes(r.voucher_type))
      && (!needle || [r.voucher_number, r.party, r.narration, r.debit, r.credit].some(v => (v || '').toLowerCase().includes(needle))))
  }, [rows, filter, q])
  return (
    <Panel title="Recent transactions" subtitle="Latest 25 vouchers, newest activity first" icon={panelIcon(IC.list)}
      actions={<button className="fin-link" style={{ fontSize: 12.5 }} onClick={() => navigate(`${base}/vouchers`)}>Open Day Book →</button>}
      bodyStyle={{ paddingLeft: 0, paddingRight: 0 }}>
      <div style={{ display: 'flex', gap: 10, justifyContent: 'space-between', flexWrap: 'wrap', padding: '0 20px 12px' }}>
        <Segmented options={TXN_FILTERS} value={filter} onChange={setFilter} label="Filter by voucher type" />
        <label style={{ position: 'relative', flex: '0 1 220px' }}>
          <span style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)', color: '#94a3b8', display: 'flex' }}><Icon d={ic.search} size={14} /></span>
          <input className="fin-input" value={q} onChange={e => setQ(e.target.value)} placeholder="Search party, number…" aria-label="Search transactions"
            style={{ paddingLeft: 32, paddingTop: 7, paddingBottom: 7, fontSize: 12.5 }} />
        </label>
      </div>
      <div className="cc-scroll" style={{ overflowX: 'auto', maxHeight: 540, overflowY: 'auto' }}>
        <table className="fin-table" style={{ minWidth: 640 }}>
          <thead><tr><th>Date</th><th>Voucher</th><th>Debit → Credit</th><th style={{ textAlign: 'right' }}>Amount</th><th>Status · by</th></tr></thead>
          <tbody>
            {list.length === 0 && <tr><td colSpan={5} style={{ textAlign: 'center', color: MUTED, padding: 24 }}>No matching transactions.</td></tr>}
            {list.map(v => (
              <tr key={v.id} className="fin-row fin-row-click" onClick={() => navigate(`${base}/vouchers/${v.id}`)}>
                <td style={{ whiteSpace: 'nowrap' }}>{shortDate(v.voucher_date)}</td>
                <td style={{ whiteSpace: 'nowrap' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}><TypeBadge type={v.voucher_type} />{v.is_reversal && <span className="fin-kbd">Reversal</span>}</div>
                  <div style={{ fontSize: 11.5, color: MUTED, marginTop: 3 }}>{v.voucher_number}</div>
                </td>
                <td style={{ maxWidth: 230 }}>
                  <div style={{ fontWeight: 600, color: INK, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{v.party || v.debit}</div>
                  <div style={{ fontSize: 11.5, color: MUTED, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>Dr {v.debit} → Cr {v.credit}</div>
                </td>
                <td style={{ textAlign: 'right' }}><Amount value={v.amount} strong /></td>
                <td style={{ whiteSpace: 'nowrap' }}>
                  <StatusBadge status={v.status} />
                  <div style={{ fontSize: 11, color: MUTED, marginTop: 3 }}>{v.by} · {timeAgo(v.updated_at)}</div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Panel>
  )
}

function Activity({ items, base, navigate }) {
  const color = { POST: SEVERITY.good.color, APPROVE: SEVERITY.good.color, CANCEL: SEVERITY.critical.color, REJECT: SEVERITY.critical.color, SUBMIT: SEVERITY.warning.color, CLOSE: PRIMARY }
  return (
    <Panel title="Live activity" subtitle="Audit trail — who did what" icon={panelIcon(IC.pulse)}>
      <ol style={{ listStyle: 'none', margin: 0, padding: 0, position: 'relative', maxHeight: 600 }} className="cc-scroll">
        {items.length === 0 && <li style={{ fontSize: 13, color: MUTED }}>No activity yet.</li>}
        {items.map((a, i) => (
          <li key={a.id} style={{ display: 'flex', gap: 11, paddingBottom: 12, position: 'relative' }}>
            {i < items.length - 1 && <span aria-hidden="true" style={{ position: 'absolute', left: 13, top: 26, bottom: 0, width: 2, background: '#eef2f6' }} />}
            <span style={{ width: 28, height: 28, borderRadius: '50%', background: '#f1f5f9', color: PRIMARY, fontSize: 10.5, fontWeight: 800, display: 'grid', placeItems: 'center', flexShrink: 0, border: `2px solid ${color[a.action] || '#cbd5e1'}` }}>
              {a.user.slice(0, 2).toUpperCase()}
            </span>
            <div style={{ minWidth: 0, fontSize: 12.5, color: '#334155', lineHeight: 1.45 }}>
              <b style={{ color: INK }}>{a.user}</b> {ACTION_WORDS[a.action] || a.action.toLowerCase()}{' '}
              {a.entity_type === 'Voucher'
                ? <button className="fin-link" style={{ fontSize: 12.5 }} onClick={() => navigate(`${base}/vouchers/${a.entity_id}`)}>{a.label}</button>
                : <b style={{ color: INK }}>{a.label || a.entity_type}</b>}
              {a.details?.reason && <span style={{ display: 'block', color: MUTED, fontSize: 11.5 }}>“{a.details.reason}”</span>}
              <span style={{ display: 'block', fontSize: 11, color: MUTED }}>{timeAgo(a.at)}</span>
            </div>
          </li>
        ))}
      </ol>
    </Panel>
  )
}

function BudgetPanel({ budget, base, navigate }) {
  const open = () => navigate(`${base}/budgets`)
  if (!budget) {
    return (
      <Panel title="Budget" subtitle="No budget for this year yet" icon={panelIcon(IC.trend)}>
        <EmptyState title="Set a budget" message="Plan spending month by month and this panel shows where you are over." action={<button className="fin-btn fin-btn-outline fin-btn-sm" onClick={open}>Open Budgets</button>} />
      </Panel>
    )
  }
  const pct = budget.used_pct
  const tone = pct == null ? SEVERITY.info : pct > 105 ? SEVERITY.critical : pct > 95 ? SEVERITY.warning : SEVERITY.good
  return (
    <Panel title="Spending vs budget" subtitle={`${budget.name} · up to ${budget.upto}`} icon={panelIcon(IC.trend)}
      actions={<button className="fin-link" style={{ fontSize: 12.5 }} onClick={open}>Details →</button>}>
      <div style={{ display: 'flex', alignItems: 'baseline', gap: 10 }}>
        <span style={{ fontSize: 28, fontWeight: 800, color: tone.ink }}>{pct == null ? '—' : `${pct}%`}</span>
        <span style={{ fontSize: 12.5, color: MUTED }}>of the budget used · {inrShort(budget.expense_actual_ytd)} of {inrShort(budget.expense_budget_ytd)}</span>
      </div>
      <div style={{ height: 10, background: '#f1f5f9', borderRadius: 5, margin: '10px 0 14px', position: 'relative' }}>
        <div style={{ width: `${Math.min(100, (pct || 0) / 1.5)}%`, height: '100%', background: tone.color, borderRadius: 5 }} />
        <div style={{ position: 'absolute', left: `${100 / 1.5}%`, top: -3, bottom: -3, width: 2, background: '#52514e' }} title="100% of budget" />
      </div>
      {budget.over.length === 0 ? <p style={{ margin: 0, fontSize: 13, color: SEVERITY.good.ink }}>No expense head is over budget.</p> : (
        <div style={{ display: 'grid', gap: 6 }}>
          {budget.over.map(o => (
            <button key={o.ledger_id} type="button" className="cc-list-row" style={{ padding: '6px 0' }} onClick={() => navigate(`${base}/ledgers/${o.ledger_id}`)}>
              <SeverityIcon severity="warning" size={14} />
              <span className="cc-row-name" style={{ flex: 1 }}>{o.ledger}</span>
              <span style={{ fontSize: 12.5, color: SEVERITY.critical.ink, fontWeight: 700 }}>+{inrShort(o.over_by)}</span>
            </button>
          ))}
        </div>
      )}
    </Panel>
  )
}

function BankPanel({ banks, base, navigate }) {
  const today = new Date()
  return (
    <Panel title="Bank reconciliation" subtitle="Statement lines still to match, and when each account was last reconciled" icon={panelIcon(IC.cash)}
      actions={<button className="fin-link" style={{ fontSize: 12.5 }} onClick={() => navigate(`${base}/banking`)}>Reconcile →</button>}>
      {!banks?.length ? <EmptyState title="No bank accounts" /> : banks.map(b => {
        const days = b.reconciled_upto ? Math.round((today - new Date(`${b.reconciled_upto}T00:00:00`)) / 86400000) : null
        const sev = days == null ? 'critical' : days > 45 ? 'warning' : 'good'
        return (
          <button key={b.id} type="button" className="cc-list-row" onClick={() => navigate(`${base}/banking?bank=${b.id}`)}>
            <SeverityIcon severity={sev} size={15} />
            <span style={{ flex: 1, minWidth: 0 }}>
              <span className="cc-row-name" style={{ display: 'block' }}>{b.name}</span>
              <span style={{ fontSize: 11.5, color: MUTED }}>{days == null ? 'Never reconciled' : `Reconciled up to ${shortDate(b.reconciled_upto)} (${days} days ago)`}</span>
            </span>
            {b.unmatched_lines > 0 && <SeverityPill severity="warning">{b.unmatched_lines} to match</SeverityPill>}
          </button>
        )
      })}
    </Panel>
  )
}

function SchedulesPanel({ items, base, navigate }) {
  return (
    <Panel title="Scheduled entries" subtitle="Recurring vouchers and automatic reversals · next 30 days" icon={panelIcon(IC.calendar)}
      actions={<button className="fin-link" style={{ fontSize: 12.5 }} onClick={() => navigate(`${base}/recurring`)}>Manage →</button>}>
      {!items?.length ? <EmptyState title="Nothing scheduled" message="Rent, salaries, EMIs and month-end provisions can post themselves." /> : items.map((it, i) => (
        <div key={i} style={{ display: 'flex', gap: 12, alignItems: 'center', padding: '8px 0', borderBottom: i === items.length - 1 ? 'none' : '1px solid #f1f5f9' }}>
          <span style={{ fontSize: 11.5, color: MUTED, width: 56, flexShrink: 0 }}>{shortDate(it.date)}</span>
          <span style={{ flex: 1, minWidth: 0, fontSize: 13, fontWeight: 600, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{it.name}</span>
          {it.kind === 'reversal' && <span className="fin-kbd">reversal</span>}
          <span className="fin-num" style={{ fontSize: 13, fontWeight: 700 }}>{inrShort(it.amount)}</span>
        </div>
      ))}
    </Panel>
  )
}

function Concentration({ c, base, navigate }) {
  const risky = c.top3_share != null && c.top3_share > 60
  return (
    <Panel id="cc-concentration" title="Customer concentration" subtitle={`${c.customers} customers billed this year · ${inrShort(c.total_sales)}`} icon={panelIcon(IC.users)}
      actions={c.top3_share != null && <SeverityPill severity={risky ? 'warning' : 'good'}>Top 3 = {c.top3_share}%</SeverityPill>}>
      {c.top.length ? (
        <>
          <BarList rows={c.top.map(t => ({ ...t, id: t.ledger_id }))} color={SERIES.blue} onClick={r => navigate(`${base}/ledgers/${r.id}`)} />
          {risky && <p style={{ margin: '10px 0 0', fontSize: 11.5, color: '#8a5a00', lineHeight: 1.45 }}>More than 60% of sales come from three customers — losing one would hurt. Worth widening the customer base.</p>}
        </>
      ) : <EmptyState title="No sales invoices yet" />}
    </Panel>
  )
}
