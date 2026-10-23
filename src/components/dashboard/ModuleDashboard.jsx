// components/dashboard/ModuleDashboard.jsx
// Frame shared by the module dashboards (Purchase, Inventory, Vendors, Engineering, Projects, MRP):
// banner with title and actions, a row of number tiles, then chart cards from components/charts.
// Data comes from useModuleDashboard() (useModuleDashboard.js).
import banner from '../../assets/dashboard-banner.png'
import { FONT, INK, MUTED } from '../charts'


export function DashboardFrame({ eyebrow, title, subtitle, actions, onRefresh, loading, error, children }) {
  return (
    <div style={{ fontFamily: FONT, padding: '22px 24px 48px', background: '#F5F6F8', minHeight: '100%' }}>
      <div style={{ borderRadius: 14, padding: '24px 28px', color: '#fff', marginBottom: 20,
        backgroundImage: `linear-gradient(120deg, rgba(11,30,45,0.93), rgba(18,44,65,0.78)), url(${banner})`, backgroundSize: 'cover',
        backgroundPosition: 'center', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 16, flexWrap: 'wrap' }}>
        <div style={{ minWidth: 0 }}>
          {eyebrow && <div style={{ fontSize: 11, fontWeight: 700, letterSpacing: '0.12em', textTransform: 'uppercase', color: '#93c5fd', marginBottom: 6 }}>{eyebrow}</div>}
          <h1 style={{ margin: 0, fontSize: 25, fontWeight: 700, letterSpacing: '-0.01em' }}>{title}</h1>
          {subtitle && <p style={{ margin: '6px 0 0', fontSize: 13.5, color: '#cbd5e1', maxWidth: 680 }}>{subtitle}</p>}
        </div>
        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
          {actions}
          {onRefresh && (
            <button type="button" onClick={onRefresh} disabled={loading}
              style={{ background: 'rgba(255,255,255,0.12)', color: '#fff', border: '1px solid rgba(255,255,255,0.3)', borderRadius: 8,
                padding: '9px 16px', fontSize: 13, fontWeight: 600, cursor: loading ? 'wait' : 'pointer', fontFamily: FONT }}>
              {loading ? 'Loading…' : 'Refresh'}
            </button>
          )}
        </div>
      </div>
      {error ? (
        <div style={{ background: '#fff', border: '1px solid #fecaca', color: '#b42318', borderRadius: 10, padding: '16px 18px', fontSize: 13.5 }}>{error}</div>
      ) : children}
    </div>
  )
}

export function BannerButton({ children, onClick }) {
  return (
    <button type="button" onClick={onClick}
      style={{ background: '#fff', color: '#122C41', border: 'none', borderRadius: 8, padding: '9px 16px', fontSize: 13, fontWeight: 700,
        cursor: 'pointer', boxShadow: '0 2px 8px rgba(0,0,0,0.1)', fontFamily: FONT }}>
      {children}
    </button>
  )
}

const TONES = { good: '#067647', bad: '#B42318', warn: '#B54708' }

/** One number tile. tone colours the number only when it means something (overdue, blocked …). */
export function KpiTile({ label, value, sub, tone, onClick, loading }) {
  return (
    <div onClick={onClick} role={onClick ? 'button' : undefined} tabIndex={onClick ? 0 : undefined}
      onKeyDown={e => { if (onClick && e.key === 'Enter') onClick() }}
      style={{ background: '#fff', border: '1px solid #E3E6EB', borderRadius: 10, padding: '15px 17px', cursor: onClick ? 'pointer' : 'default',
        minWidth: 0, boxShadow: '0 1px 2px rgba(16,24,40,0.04)' }}>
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
    <div className="md-chart-row" style={{ display: 'grid', gridTemplateColumns: tpl, gap: 18, marginBottom: 18 }}>
      <style>{'@media (max-width: 1100px) { .md-chart-row { grid-template-columns: minmax(0, 1fr) !important; } }'}</style>
      {children}
    </div>
  )
}
