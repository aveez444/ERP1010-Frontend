// components/erp/ErpUI.jsx
// The Finance module's page design as building blocks for every ERP module (components only; tokens in erpTheme.js).
// Finance's own financeUI.jsx re-exports these, so Finance and the other modules always look the same.
//
//   <Page>                         page background, width and the shared .fin-* styles
//   <PageBanner title actions />   dark banner with the module name above the title (list, landing and dashboard pages)
//   <PageHeader title back />      compact header for detail and create pages
//   <Grid><StatCard/>…</Grid>      KPI tiles under the banner
//   <Card title actions>           white panel; padded={false} for a panel that holds a table
//   <FilterBar>, <Tabs>, <SearchInput>, <Field>, <StatusBadge>, <Alert>, <Modal>, <Spinner>, <EmptyState>, <Pagination>
//   CSS classes: fin-btn fin-btn-primary|outline|danger|success|ghost fin-btn-sm, fin-input, fin-table, fin-row, fin-chip,
//   fin-chip-on, fin-tab, fin-tab-active, fin-count, fin-link, fin-num, fin-kbd
import { useEffect } from 'react'
import { createPortal } from 'react-dom'
import { useNavigate } from 'react-router-dom'
import banner from '../../assets/dashboard-banner.png'
import { ACCENT, BG, BORDER, FONT, INK, MUTED, PRIMARY, TONES, ic, prettyStatus, statusTone, useModuleLabel } from './erpTheme'

export const Icon = ({ d, size = 16, color = 'currentColor', stroke = 1.8 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={stroke} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    {[].concat(d).map((p, i) => <path key={i} d={p} />)}
  </svg>
)

export function ErpStyles() {
  return (
    <style>{`
      .fin-root, .fin-root * { box-sizing: border-box; }
      .fin-root { font-family: ${FONT}; color: ${INK}; }
      .fin-root input, .fin-root select, .fin-root textarea, .fin-root button { font-family: ${FONT}; }
      .fin-root input:focus, .fin-root select:focus, .fin-root textarea:focus { outline: none; border-color: ${ACCENT} !important; box-shadow: 0 0 0 3px ${ACCENT}22 !important; }
      .fin-root button:focus-visible, .fin-root a:focus-visible { outline: 2px solid ${ACCENT}; outline-offset: 2px; }
      @keyframes fin-spin { to { transform: rotate(360deg); } }
      @keyframes fin-fade { from { opacity: 0; transform: translateY(-6px); } to { opacity: 1; transform: none; } }
      .fin-num { font-variant-numeric: tabular-nums; text-align: right; white-space: nowrap; }
      .fin-input { width: 100%; border: 1.5px solid ${BORDER}; border-radius: 8px; padding: 9px 12px; font-size: 13.5px; color: ${INK}; background: #fff; transition: border-color .15s, box-shadow .15s; }
      .fin-input:disabled { background: #f8fafc; color: ${MUTED}; }
      .fin-input::placeholder { color: #94a3b8; }
      .fin-btn { display: inline-flex; align-items: center; gap: 7px; padding: 9px 16px; border-radius: 8px; font-size: 13px; font-weight: 600; cursor: pointer; border: 1.5px solid transparent; transition: all .15s; white-space: nowrap; line-height: 1.2; }
      .fin-btn:disabled { opacity: .55; cursor: not-allowed; }
      .fin-btn-primary { background: ${PRIMARY}; color: #fff; }
      .fin-btn-primary:hover:not(:disabled) { background: #1a3f5c; }
      .fin-btn-outline { background: #fff; color: #374151; border-color: ${BORDER}; }
      .fin-btn-outline:hover:not(:disabled) { background: #f1f5f9; border-color: #cbd5e1; }
      .fin-btn-danger { background: #fff; color: #dc2626; border-color: #fecaca; }
      .fin-btn-danger:hover:not(:disabled) { background: #fef2f2; }
      .fin-btn-success { background: #0a9e6e; color: #fff; }
      .fin-btn-success:hover:not(:disabled) { background: #08875e; }
      .fin-btn-ghost { background: transparent; color: ${MUTED}; padding: 6px 8px; }
      .fin-btn-ghost:hover:not(:disabled) { background: #f1f5f9; color: ${INK}; }
      .fin-btn-sm { padding: 6px 11px; font-size: 12.5px; }
      .fin-table { width: 100%; border-collapse: separate; border-spacing: 0; }
      .fin-table thead th { background: ${PRIMARY}; color: #e2e8f0; font-size: 11px; font-weight: 600; text-transform: uppercase; letter-spacing: .04em; padding: 11px 14px; text-align: left; white-space: nowrap; position: sticky; top: 0; z-index: 1; }
      .fin-table thead th:first-child { border-radius: 8px 0 0 0; }
      .fin-table thead th:last-child { border-radius: 0 8px 0 0; }
      .fin-table tbody td { padding: 10px 14px; font-size: 13px; color: #334155; border-bottom: 1px solid #f1f5f9; vertical-align: middle; }
      .fin-table tbody tr:last-child td { border-bottom: none; }
      .fin-table tfoot td { padding: 11px 14px; font-size: 13px; font-weight: 700; color: ${PRIMARY}; background: #f1f5f9; border-top: 2px solid ${BORDER}; }
      .fin-row { transition: background .12s; }
      .fin-row-click { cursor: pointer; }
      .fin-row:hover { background: #f8fafc; }
      .fin-kbd { display: inline-block; font-size: 10.5px; font-weight: 600; padding: 1px 6px; border-radius: 4px; border: 1px solid ${BORDER}; border-bottom-width: 2px; background: #fff; color: #475569; font-family: 'Cascadia Mono', Consolas, monospace; line-height: 1.5; white-space: nowrap; }
      .fin-tab { padding: 9px 14px; font-size: 13px; font-weight: 600; color: ${MUTED}; background: none; border: none; border-bottom: 2.5px solid transparent; cursor: pointer; display: inline-flex; align-items: center; gap: 7px; white-space: nowrap; }
      .fin-tab:hover { color: ${INK}; }
      .fin-tab-active { color: ${PRIMARY}; border-bottom-color: ${PRIMARY}; }
      .fin-count { font-size: 11px; font-weight: 700; padding: 1px 7px; border-radius: 10px; background: #e2e8f0; color: #475569; }
      .fin-chip { display: inline-flex; align-items: center; gap: 6px; padding: 5px 11px; font-size: 12.5px; font-weight: 600; border-radius: 20px; border: 1.5px solid ${BORDER}; background: #fff; color: #475569; cursor: pointer; white-space: nowrap; }
      .fin-chip-on { background: ${PRIMARY}; color: #fff; border-color: ${PRIMARY}; }
      .fin-link { color: ${ACCENT}; background: none; border: none; padding: 0; cursor: pointer; font-weight: 600; font-size: inherit; text-align: left; }
      .fin-link:hover { text-decoration: underline; }
      .fin-dr { color: #0f766e; }
      .fin-cr { color: #b42318; }
      .fin-scroll { overflow-x: auto; }

      /* Older module pages name their controls btn-primary, filter-input, filter-label… Inside <Page> they get the
         Finance look (".fin-root .x" outranks the page's own ".x" rules, so no page has to be rewritten for it). */
      .fin-root .btn-primary, .fin-root .btn-outline, .fin-root .btn-secondary, .fin-root .btn-success, .fin-root .btn-danger {
        display: inline-flex; align-items: center; justify-content: center; gap: 7px; padding: 9px 16px; border-radius: 8px; font-size: 13px;
        font-weight: 600; cursor: pointer; border: 1.5px solid transparent; transition: all .15s; white-space: nowrap; line-height: 1.2; font-family: ${FONT}; }
      .fin-root .btn-primary { background: ${PRIMARY}; color: #fff; }
      .fin-root .btn-primary:hover:not(:disabled) { background: #1a3f5c; }
      .fin-root .btn-outline, .fin-root .btn-secondary { background: #fff; color: #374151; border-color: ${BORDER}; }
      .fin-root .btn-outline:hover:not(:disabled), .fin-root .btn-secondary:hover:not(:disabled) { background: #f1f5f9; border-color: #cbd5e1; }
      .fin-root .btn-success { background: #0a9e6e; color: #fff; }
      .fin-root .btn-success:hover:not(:disabled) { background: #08875e; }
      .fin-root .btn-danger { background: #fff; color: #dc2626; border-color: #fecaca; }
      .fin-root .btn-danger:hover:not(:disabled) { background: #fef2f2; }
      .fin-root .btn-primary:disabled, .fin-root .btn-outline:disabled, .fin-root .btn-secondary:disabled, .fin-root .btn-success:disabled, .fin-root .btn-danger:disabled { opacity: .55; cursor: not-allowed; }
      .fin-root .filter-input { width: 100%; border: 1.5px solid ${BORDER}; border-radius: 8px; padding: 9px 12px; font-size: 13.5px; color: ${INK}; background: #fff; height: auto; }
      .fin-root input.filter-input, .fin-root select.filter-input { height: 40px; }
      .fin-root .filter-input::placeholder { color: #94a3b8; }
      .fin-root .filter-label { position: static; display: block; background: none; padding: 0; margin: 0 0 5px; font-size: 11.5px; font-weight: 600;
        color: #475569; letter-spacing: .02em; text-transform: none; pointer-events: none; }
      .fin-root .tag-chip { display: inline-flex; align-items: center; gap: 6px; padding: 4px 6px 4px 11px; font-size: 12.5px; font-weight: 600; border-radius: 20px;
        border: 1.5px solid ${BORDER}; background: #f8fafc; color: #334155; }
      .fin-root .tag-chip button { background: none; border: none; cursor: pointer; color: #94a3b8; font-size: 15px; padding: 0 3px; display: flex; align-items: center; }
      .fin-root .tag-chip button:hover { color: #dc2626; }
      .fin-root .row-hover { transition: background .12s; cursor: pointer; }
      .fin-root .row-hover:hover { background: #f8fafc; }
      @media print {
        .fin-no-print { display: none !important; }
        .fin-root { background: #fff !important; }
        .fin-print-only { display: block !important; }
      }
      .fin-print-only { display: none; }
    `}</style>
  )
}

export function Page({ children, wide = false, style }) {
  return (
    <div className="fin-root" style={{ background: BG, minHeight: '100%', ...style }}>
      <ErpStyles />
      <div style={{ maxWidth: wide ? 1680 : 1360, margin: '0 auto', padding: '4px 4px 60px' }}>{children}</div>
    </div>
  )
}

export function PageBanner({ eyebrow, title, subtitle, actions, compact = false, children }) {
  const moduleLabel = useModuleLabel()
  return (
    <div className="fin-no-print" style={{
      backgroundImage: `linear-gradient(120deg, rgba(11,30,45,0.9), rgba(11,30,45,0.6)), url(${banner})`,
      backgroundSize: 'cover', backgroundPosition: 'center', borderRadius: 16,
      padding: compact ? '20px 26px' : '26px 30px', marginBottom: 20,
    }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 16, flexWrap: 'wrap' }}>
        <div style={{ minWidth: 0 }}>
          <p style={{ fontSize: 11.5, fontWeight: 600, letterSpacing: 1, color: 'rgba(255,255,255,.65)', margin: '0 0 5px', textTransform: 'uppercase' }}>{eyebrow ?? moduleLabel}</p>
          <h1 style={{ color: '#fff', fontSize: compact ? 22 : 25, margin: 0, fontWeight: 700, letterSpacing: '-0.3px' }}>{title}</h1>
          {subtitle && <p style={{ color: 'rgba(255,255,255,.8)', fontSize: 13.5, margin: '5px 0 0' }}>{subtitle}</p>}
        </div>
        {actions && <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>{actions}</div>}
      </div>
      {children}
    </div>
  )
}

/**
 * Compact header for detail, create and edit pages (Finance's voucher pages): back button, module name, title,
 * optional badges next to the title and actions on the right. back = a path, -1 (browser back) or a function.
 */
export function PageHeader({ eyebrow, title, subtitle, badges, actions, back, style }) {
  const navigate = useNavigate()
  const moduleLabel = useModuleLabel()
  const goBack = () => (typeof back === 'function' ? back() : navigate(back === true ? -1 : back))
  return (
    <div className="fin-no-print" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 16, flexWrap: 'wrap', marginBottom: 18, ...style }}>
      <div style={{ display: 'flex', gap: 12, alignItems: 'flex-start', minWidth: 0 }}>
        {back !== undefined && back !== null && back !== false && (
          <button type="button" className="fin-btn fin-btn-outline" style={{ padding: 8, marginTop: 4 }} onClick={goBack} aria-label="Back">
            <Icon d={ic.arrowLeft} size={16} />
          </button>
        )}
        <div style={{ minWidth: 0 }}>
          <p style={{ margin: 0, fontSize: 11.5, fontWeight: 600, letterSpacing: 1, color: MUTED, textTransform: 'uppercase' }}>{eyebrow ?? moduleLabel}</p>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap', marginTop: 2 }}>
            <h1 style={{ margin: 0, fontSize: 22, fontWeight: 700, color: PRIMARY, letterSpacing: '-0.3px' }}>{title}</h1>
            {badges}
          </div>
          {subtitle && <p style={{ margin: '4px 0 0', fontSize: 13, color: MUTED }}>{subtitle}</p>}
        </div>
      </div>
      {actions && <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>{actions}</div>}
    </div>
  )
}

/** The module name above a detail page's title (Finance's "NEW VOUCHER" line). */
export function ModuleEyebrow({ label, style }) {
  const moduleLabel = useModuleLabel()
  return <p className="fin-no-print" style={{ margin: '0 0 3px', fontSize: 11.5, fontWeight: 600, letterSpacing: 1, color: MUTED, textTransform: 'uppercase', ...style }}>{label ?? moduleLabel}</p>
}

export function Card({ title, subtitle, actions, children, style, bodyStyle, padded = true, className }) {
  return (
    <section className={className} style={{ background: '#fff', border: `1px solid ${BORDER}`, borderRadius: 14, boxShadow: '0 1px 6px rgba(0,0,0,0.05)', ...style }}>
      {(title || actions) && (
        <header style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12, padding: '14px 20px', borderBottom: `1px solid ${BORDER}`, flexWrap: 'wrap' }}>
          <div>
            {title && <h2 style={{ margin: 0, fontSize: 15, fontWeight: 700, color: PRIMARY }}>{title}</h2>}
            {subtitle && <p style={{ margin: '2px 0 0', fontSize: 12.5, color: MUTED }}>{subtitle}</p>}
          </div>
          {actions && <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>{actions}</div>}
        </header>
      )}
      <div style={{ padding: padded ? '16px 20px' : 0, ...bodyStyle }}>{children}</div>
    </section>
  )
}

export function StatCard({ label, value, sub, tone, onClick, icon, active }) {
  const toneColor = { good: '#0a9e6e', bad: '#dc2626', warn: '#b45309', info: '#1d4ed8' }[tone] || PRIMARY
  return (
    <div onClick={onClick} role={onClick ? 'button' : undefined} tabIndex={onClick ? 0 : undefined}
      onKeyDown={e => { if (onClick && e.key === 'Enter') onClick() }}
      style={{ background: '#fff', border: `1px solid ${active ? PRIMARY : BORDER}`, borderRadius: 12, padding: '16px 18px', boxShadow: active ? `0 0 0 2px ${PRIMARY}22` : '0 4px 12px rgba(0,0,0,0.06)', cursor: onClick ? 'pointer' : 'default', minWidth: 0 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
        <p style={{ margin: 0, fontSize: 11.5, color: MUTED, fontWeight: 600, textTransform: 'uppercase', letterSpacing: '.04em' }}>{label}</p>
        {icon && <span style={{ color: '#94a3b8', display: 'flex' }}>{icon}</span>}
      </div>
      <p className="fin-num" style={{ margin: '6px 0 0', fontSize: 22, fontWeight: 700, color: toneColor, letterSpacing: '-0.4px', textAlign: 'left', overflow: 'hidden', textOverflow: 'ellipsis' }}>{value}</p>
      {sub && <div style={{ margin: '3px 0 0', fontSize: 12, color: MUTED }}>{sub}</div>}
    </div>
  )
}

export function Grid({ min = 200, gap = 14, children, style }) {
  return <div style={{ display: 'grid', gridTemplateColumns: `repeat(auto-fit, minmax(${min}px, 1fr))`, gap, ...style }}>{children}</div>
}

/** KPI row under the banner. */
export function StatGrid({ children, min = 190, style }) {
  return <Grid min={min} style={{ marginBottom: 20, ...style }}>{children}</Grid>
}

export function Field({ label, hint, required, children, style, error }) {
  return (
    <label style={{ display: 'block', minWidth: 0, ...style }}>
      <span style={{ display: 'block', fontSize: 11.5, fontWeight: 600, color: '#475569', marginBottom: 5, letterSpacing: '.02em' }}>
        {label}{required && <span style={{ color: '#dc2626' }}> *</span>}
      </span>
      {children}
      {error ? <span style={{ display: 'block', fontSize: 11.5, color: '#dc2626', marginTop: 4 }}>{error}</span>
        : hint && <span style={{ display: 'block', fontSize: 11.5, color: '#94a3b8', marginTop: 4 }}>{hint}</span>}
    </label>
  )
}

/** Row of filters inside a Card (Finance's filter strip). */
export function FilterBar({ children, style }) {
  return (
    <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap', padding: '14px 18px', alignItems: 'flex-end', borderBottom: `1px solid ${BORDER}`, ...style }}>
      {children}
    </div>
  )
}

export function SearchInput({ value, onChange, placeholder = 'Search', style, onEnter, id }) {
  return (
    <div style={{ flex: '1 1 240px', minWidth: 200, position: 'relative', ...style }}>
      <span style={{ position: 'absolute', left: 11, top: 11, color: '#94a3b8', display: 'flex' }}><Icon d={ic.search} size={15} /></span>
      <input id={id} className="fin-input" style={{ paddingLeft: 34 }} placeholder={placeholder} value={value}
        onChange={e => onChange(e.target.value)} onKeyDown={e => { if (e.key === 'Enter') onEnter?.() }} />
    </div>
  )
}

/** Finance-style underline tabs. tabs = [{ key, label, count }] */
export function Tabs({ tabs, value, onChange, style }) {
  return (
    <div role="tablist" style={{ display: 'flex', gap: 2, padding: '0 12px', borderBottom: `1px solid ${BORDER}`, overflowX: 'auto', ...style }}>
      {tabs.map(t => (
        <button key={t.key} type="button" role="tab" aria-selected={value === t.key} className={`fin-tab ${value === t.key ? 'fin-tab-active' : ''}`} onClick={() => onChange(t.key)}>
          {t.label}
          {t.count !== undefined && t.count !== null && <span className="fin-count" style={t.countTone ? { background: TONES[t.countTone].bg, color: TONES[t.countTone].color } : undefined}>{t.count}</span>}
        </button>
      ))}
    </div>
  )
}

/** Status pill with a dot; the colour follows the meaning of the status (see statusTone). */
export function StatusBadge({ status, label, tone }) {
  const t = TONES[tone || statusTone(status ?? label)] || TONES.neutral
  return (
    <span style={{ background: t.bg, color: t.color, padding: '3px 10px', borderRadius: 20, fontSize: 12, fontWeight: 600, display: 'inline-flex', alignItems: 'center', gap: 6, whiteSpace: 'nowrap' }}>
      <span style={{ width: 7, height: 7, borderRadius: '50%', background: t.dot, flexShrink: 0 }} />
      {label || prettyStatus(status)}
    </span>
  )
}

export function Spinner({ size = 22, label }) {
  return (
    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 10, padding: 36, color: MUTED, fontSize: 13 }}>
      <span style={{ width: size, height: size, border: `2.5px solid ${BORDER}`, borderTopColor: PRIMARY, borderRadius: '50%', animation: 'fin-spin .8s linear infinite' }} />
      {label}
    </div>
  )
}

export function EmptyState({ title, message, action, icon = ic.book }) {
  return (
    <div style={{ textAlign: 'center', padding: '44px 20px' }}>
      <div style={{ width: 46, height: 46, borderRadius: 12, background: '#f1f5f9', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', color: '#94a3b8', marginBottom: 12 }}>
        <Icon d={icon} size={22} />
      </div>
      <p style={{ margin: 0, fontWeight: 700, color: INK, fontSize: 14.5 }}>{title}</p>
      {message && <p style={{ margin: '5px auto 0', color: MUTED, fontSize: 13, maxWidth: 420 }}>{message}</p>}
      {action && <div style={{ marginTop: 14 }}>{action}</div>}
    </div>
  )
}

export function Alert({ tone = 'error', title, children, onClose, style }) {
  const t = {
    error: { bg: '#fef2f2', border: '#fecaca', color: '#991b1b' },
    warn: { bg: '#fffbeb', border: '#fde68a', color: '#92400e' },
    info: { bg: '#eff6ff', border: '#bfdbfe', color: '#1e40af' },
    success: { bg: '#ecfdf3', border: '#abefc6', color: '#067647' },
  }[tone]
  return (
    <div role={tone === 'error' ? 'alert' : 'status'} style={{ background: t.bg, border: `1px solid ${t.border}`, color: t.color, borderRadius: 10, padding: '11px 14px', fontSize: 13, display: 'flex', gap: 10, alignItems: 'flex-start', animation: 'fin-fade .2s ease', ...style }}>
      <span style={{ marginTop: 1, flexShrink: 0 }}><Icon d={ic.alert} size={16} /></span>
      <div style={{ flex: 1, minWidth: 0 }}>
        {title && <p style={{ margin: '0 0 3px', fontWeight: 700 }}>{title}</p>}
        {children}
      </div>
      {onClose && <button className="fin-btn-ghost fin-btn" style={{ padding: 2, color: t.color }} onClick={onClose} aria-label="Dismiss"><Icon d={ic.x} size={14} /></button>}
    </div>
  )
}

export function Modal({ open, title, subtitle, onClose, children, footer, width = 560 }) {
  useEffect(() => {
    if (!open) return undefined
    const onKey = e => { if (e.key === 'Escape') { e.stopPropagation(); onClose?.() } }
    window.addEventListener('keydown', onKey, true)
    return () => window.removeEventListener('keydown', onKey, true)
  }, [open, onClose])
  if (!open) return null
  return createPortal(
    <div className="fin-root" onMouseDown={e => { if (e.target === e.currentTarget) onClose?.() }}
      style={{ position: 'fixed', inset: 0, background: 'rgba(15,23,42,0.45)', zIndex: 1500, display: 'flex', alignItems: 'flex-start', justifyContent: 'center', padding: '6vh 16px', overflowY: 'auto' }}>
      <ErpStyles />
      <div role="dialog" aria-modal="true" aria-label={title} style={{ background: '#fff', borderRadius: 14, width: '100%', maxWidth: width, boxShadow: '0 24px 60px rgba(0,0,0,0.25)', animation: 'fin-fade .18s ease' }}>
        <div style={{ padding: '16px 20px', borderBottom: `1px solid ${BORDER}`, display: 'flex', justifyContent: 'space-between', gap: 12 }}>
          <div>
            <h3 style={{ margin: 0, fontSize: 16, fontWeight: 700, color: PRIMARY }}>{title}</h3>
            {subtitle && <p style={{ margin: '3px 0 0', fontSize: 12.5, color: MUTED }}>{subtitle}</p>}
          </div>
          <button className="fin-btn fin-btn-ghost" onClick={onClose} aria-label="Close"><Icon d={ic.x} size={16} /></button>
        </div>
        <div style={{ padding: '18px 20px' }}>{children}</div>
        {footer && <div style={{ padding: '12px 20px', borderTop: `1px solid ${BORDER}`, display: 'flex', justifyContent: 'flex-end', gap: 10, background: '#f8fafc', borderRadius: '0 0 14px 14px' }}>{footer}</div>}
      </div>
    </div>,
    document.body,
  )
}

export function Pagination({ page, count, pageSize = 20, onPage }) {
  const pages = Math.max(1, Math.ceil((count || 0) / pageSize))
  if (pages <= 1) return null
  return (
    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '12px 16px', borderTop: `1px solid ${BORDER}`, fontSize: 13, color: MUTED, flexWrap: 'wrap', gap: 8 }}>
      <span>Page {page} of {pages} · {count} records</span>
      <div style={{ display: 'flex', gap: 6 }}>
        <button className="fin-btn fin-btn-outline fin-btn-sm" disabled={page <= 1} onClick={() => onPage(page - 1)}><Icon d={ic.chevL} size={14} /> Previous</button>
        <button className="fin-btn fin-btn-outline fin-btn-sm" disabled={page >= pages} onClick={() => onPage(page + 1)}>Next <Icon d={ic.chevR} size={14} /></button>
      </div>
    </div>
  )
}
