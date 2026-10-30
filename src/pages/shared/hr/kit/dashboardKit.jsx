// pages/shared/hr/kit/dashboardKit.jsx — frame for the HR Command Centre: the HR banner, number tiles and chart rows.
// Private to HR (the ERP's own dashboards are not touched).
import { Page, PageBanner } from '../hrUI'
import { FONT, INK, MUTED } from './charts'

export function DashboardFrame({ eyebrow, title, subtitle, actions, onRefresh, loading, error, children }) {
  return (
    <Page wide>
      <PageBanner eyebrow={eyebrow} title={title} subtitle={subtitle}
        actions={(actions || onRefresh) && <>
          {actions}
          {onRefresh && (
            <button type="button" className="hr-btn hr-btn-glass" onClick={onRefresh} disabled={loading}>{loading ? 'Loading…' : 'Refresh'}</button>
          )}
        </>} />
      {error
        ? <div style={{ background: '#fff', border: '1px solid #fecaca', color: '#b42318', borderRadius: 10, padding: '16px 18px', fontSize: 13.5 }}>{error}</div>
        : children}
    </Page>
  )
}

export function BannerButton({ children, onClick }) {
  return <button type="button" className="hr-btn hr-btn-white" onClick={onClick}>{children}</button>
}

const TONES = { good: '#067647', bad: '#B42318', warn: '#B54708' }

/** One number tile. tone colours the number only when it means something (overdue, blocked …). */
export function KpiTile({ label, value, sub, tone, onClick, loading }) {
  return (
    <div onClick={onClick} role={onClick ? 'button' : undefined} tabIndex={onClick ? 0 : undefined}
      onKeyDown={e => { if (onClick && e.key === 'Enter') onClick() }} className={onClick ? 'hr-card-hover' : undefined}
      style={{ background: '#fff', border: '1px solid #E3E6EB', borderRadius: 10, padding: '15px 17px', cursor: onClick ? 'pointer' : 'default',
        minWidth: 0, boxShadow: '0 1px 2px rgba(16,24,40,0.04)', fontFamily: FONT }}>
      <div style={{ fontSize: 11, fontWeight: 700, color: MUTED, textTransform: 'uppercase', letterSpacing: '0.06em' }}>{label}</div>
      <div style={{ fontSize: 24, fontWeight: 600, color: TONES[tone] || INK, marginTop: 6, fontVariantNumeric: 'tabular-nums',
        whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{loading ? '…' : value}</div>
      {sub && <div style={{ fontSize: 12, color: MUTED, marginTop: 4 }}>{sub}</div>}
    </div>
  )
}

export function KpiGrid({ children }) {
  return <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))', gap: 14, marginBottom: 18 }}>{children}</div>
}

/** Responsive chart rows: cols="2:1" → two-thirds / one-third, "1:1", "1:1:1". Stacks on narrow screens. */
export function ChartRow({ cols = '1:1', children }) {
  const tpl = cols.split(':').map(n => `minmax(0, ${n}fr)`).join(' ')
  return (
    <div className="hr-chart-row" style={{ display: 'grid', gridTemplateColumns: tpl, gap: 18, marginBottom: 18 }}>
      <style>{'@media (max-width: 1100px) { .hr-chart-row { grid-template-columns: minmax(0, 1fr) !important; } }'}</style>
      {children}
    </div>
  )
}
