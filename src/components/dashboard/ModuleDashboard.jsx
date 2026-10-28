// components/dashboard/ModuleDashboard.jsx
// Frame shared by the module dashboards (Purchase, Inventory, Vendors, Engineering, Projects, MRP):
// banner with title and actions, a row of number tiles, then chart cards from components/charts.
// Data comes from useModuleDashboard() (useModuleDashboard.js).
import { Page, PageBanner, StatCard } from '../erp/ErpUI'
import { bannerBtn, bannerBtnGhost } from '../erp/erpTheme'


export function DashboardFrame({ eyebrow, title, subtitle, actions, onRefresh, loading, error, children }) {
  // Same page frame and banner as Finance (components/erp/ErpUI.jsx), so every dashboard looks like the Finance one
  return (
    <Page>
      <PageBanner eyebrow={eyebrow} title={title} subtitle={subtitle}
        actions={(actions || onRefresh) && <>
          {actions}
          {onRefresh && (
            <button type="button" onClick={onRefresh} disabled={loading} style={{ ...bannerBtnGhost, cursor: loading ? 'wait' : 'pointer' }}>
              {loading ? 'Loading…' : 'Refresh'}
            </button>
          )}
        </>} />
      {error ? (
        <div style={{ background: '#fff', border: '1px solid #fecaca', color: '#b42318', borderRadius: 10, padding: '16px 18px', fontSize: 13.5 }}>{error}</div>
      ) : children}
    </Page>
  )
}

export function BannerButton({ children, onClick }) {
  return <button type="button" onClick={onClick} style={bannerBtn}>{children}</button>
}

/** One number tile — Finance's StatCard. tone colours the number only when it means something (overdue, blocked …). */
export function KpiTile({ label, value, sub, tone, onClick, loading }) {
  return <StatCard label={label} value={loading ? '…' : value} sub={sub} tone={tone} onClick={onClick} />
}

export function KpiGrid({ children }) {
  return <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))', gap: 14, marginBottom: 18 }}>{children}</div>
}

/** Responsive chart rows: cols="2:1" → two-thirds / one-third, "1:1", "1:1:1". Stacks on narrow screens. */
export function ChartRow({ cols = '1:1', children }) {
  const tpl = cols.split(':').map(n => `minmax(0, ${n}fr)`).join(' ')
  return (
    <div className="md-chart-row" style={{ display: 'grid', gridTemplateColumns: tpl, gap: 18, marginBottom: 18 }}>
      <style>{'@media (max-width: 1100px) { .md-chart-row { grid-template-columns: minmax(0, 1fr) !important; } }'}</style>
      {children}
    </div>
  )
}
