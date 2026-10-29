// pages/shared/hr/hrUI.jsx — the visual kit every HR page uses (same look as the Finance module and the ERP).
import { useEffect, useId, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import banner from '../../../assets/dashboard-banner.png'
import { ACCENT, BORDER, FONT, INK, MUTED, PRIMARY, initials, tone, useHr } from './hrCore'
import { ic } from './hrIcons'


export const Icon = ({ d, size = 16, color = 'currentColor', stroke = 1.8, fill = 'none' }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill={fill} stroke={color} strokeWidth={stroke} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" style={{ flexShrink: 0 }}>
    {[].concat(d).map((p, i) => <path key={i} d={p} />)}
  </svg>
)

export function HrStyles() {
  return (
    <style>{`
      .hr-root, .hr-root * { box-sizing: border-box; }
      .hr-root { font-family: ${FONT}; color: ${INK}; }
      .hr-root input, .hr-root select, .hr-root textarea, .hr-root button { font-family: ${FONT}; }
      .hr-root input:focus, .hr-root select:focus, .hr-root textarea:focus { outline: none; border-color: ${ACCENT} !important; box-shadow: 0 0 0 3px ${ACCENT}22 !important; }
      .hr-root button:focus-visible, .hr-root a:focus-visible { outline: 2px solid ${ACCENT}; outline-offset: 2px; }
      @keyframes hr-spin { to { transform: rotate(360deg); } }
      @keyframes hr-fade { from { opacity: 0; transform: translateY(-6px); } to { opacity: 1; transform: none; } }
      @keyframes hr-slide { from { transform: translateX(30px); opacity: 0; } to { transform: none; opacity: 1; } }
      @keyframes hr-pulse { 0% { box-shadow: 0 0 0 0 rgba(18,183,106,.55); } 70% { box-shadow: 0 0 0 10px rgba(18,183,106,0); } 100% { box-shadow: 0 0 0 0 rgba(18,183,106,0); } }
      .hr-num { font-variant-numeric: tabular-nums; white-space: nowrap; }
      .hr-input { width: 100%; border: 1.5px solid ${BORDER}; border-radius: 8px; padding: 9px 12px; font-size: 13.5px; color: ${INK}; background: #fff; transition: border-color .15s, box-shadow .15s; }
      .hr-input:disabled { background: #f8fafc; color: ${MUTED}; }
      .hr-input::placeholder { color: #94a3b8; }
      textarea.hr-input { resize: vertical; min-height: 72px; line-height: 1.45; }
      .hr-btn { display: inline-flex; align-items: center; justify-content: center; gap: 7px; padding: 9px 16px; border-radius: 8px; font-size: 13px; font-weight: 600; cursor: pointer; border: 1.5px solid transparent; transition: all .15s; white-space: nowrap; line-height: 1.2; text-decoration: none; }
      .hr-btn:disabled { opacity: .55; cursor: not-allowed; }
      .hr-btn-primary { background: ${PRIMARY}; color: #fff; }
      .hr-btn-primary:hover:not(:disabled) { background: #1a3f5c; }
      .hr-btn-outline { background: #fff; color: #374151; border-color: ${BORDER}; }
      .hr-btn-outline:hover:not(:disabled) { background: #f1f5f9; border-color: #cbd5e1; }
      .hr-btn-danger { background: #fff; color: #dc2626; border-color: #fecaca; }
      .hr-btn-danger:hover:not(:disabled) { background: #fef2f2; }
      .hr-btn-success { background: #0a9e6e; color: #fff; }
      .hr-btn-success:hover:not(:disabled) { background: #08875e; }
      .hr-btn-ghost { background: transparent; color: ${MUTED}; padding: 6px 8px; }
      .hr-btn-ghost:hover:not(:disabled) { background: #f1f5f9; color: ${INK}; }
      .hr-btn-sm { padding: 6px 11px; font-size: 12.5px; }
      .hr-btn-lg { padding: 13px 22px; font-size: 15px; border-radius: 10px; }
      .hr-btn-white { background: #fff; color: ${PRIMARY}; box-shadow: 0 2px 8px rgba(0,0,0,.12); }
      .hr-btn-white:hover:not(:disabled) { background: #f1f5f9; }
      .hr-btn-glass { background: rgba(255,255,255,.12); color: #fff; border-color: rgba(255,255,255,.3); }
      .hr-btn-glass:hover:not(:disabled) { background: rgba(255,255,255,.2); }
      .hr-table { width: 100%; border-collapse: separate; border-spacing: 0; }
      .hr-table thead th { background: ${PRIMARY}; color: #e2e8f0; font-size: 11px; font-weight: 600; text-transform: uppercase; letter-spacing: .04em; padding: 11px 14px; text-align: left; white-space: nowrap; position: sticky; top: 0; z-index: 1; }
      .hr-table thead th:first-child { border-radius: 8px 0 0 0; }
      .hr-table thead th:last-child { border-radius: 0 8px 0 0; }
      .hr-table tbody td { padding: 10px 14px; font-size: 13px; color: #334155; border-bottom: 1px solid #f1f5f9; vertical-align: middle; }
      .hr-table tbody tr:last-child td { border-bottom: none; }
      .hr-table tfoot td { padding: 11px 14px; font-size: 13px; font-weight: 700; color: ${PRIMARY}; background: #f1f5f9; border-top: 2px solid ${BORDER}; }
      .hr-row:hover { background: #f8fafc; }
      .hr-row-click { cursor: pointer; }
      .hr-tab { padding: 10px 14px; font-size: 13px; font-weight: 600; color: ${MUTED}; background: none; border: none; border-bottom: 2.5px solid transparent; cursor: pointer; display: inline-flex; align-items: center; gap: 7px; white-space: nowrap; }
      .hr-tab:hover { color: ${INK}; }
      .hr-tab-active { color: ${PRIMARY}; border-bottom-color: ${PRIMARY}; }
      .hr-count { font-size: 11px; font-weight: 700; padding: 1px 7px; border-radius: 10px; background: #e2e8f0; color: #475569; }
      .hr-count-hot { background: #fee4e2; color: #b42318; }
      .hr-chip { display: inline-flex; align-items: center; gap: 6px; padding: 5px 11px; font-size: 12.5px; font-weight: 600; border-radius: 20px; border: 1.5px solid ${BORDER}; background: #fff; color: #475569; cursor: pointer; white-space: nowrap; }
      .hr-chip-on { background: ${PRIMARY}; color: #fff; border-color: ${PRIMARY}; }
      .hr-link { color: ${ACCENT}; background: none; border: none; padding: 0; cursor: pointer; font-weight: 600; font-size: inherit; text-align: left; text-decoration: none; }
      .hr-link:hover { text-decoration: underline; }
      .hr-scroll-x { overflow-x: auto; -webkit-overflow-scrolling: touch; }
      .hr-card-hover { transition: box-shadow .15s, transform .15s; }
      .hr-card-hover:hover { box-shadow: 0 8px 24px rgba(15,23,42,.10); transform: translateY(-1px); }
      @media print { .hr-no-print { display: none !important; } .hr-root { background: #fff !important; } }
      @media (max-width: 700px) { .hr-hide-sm { display: none !important; } .hr-stack-sm { flex-direction: column !important; align-items: stretch !important; } }
    `}</style>
  )
}

export function Page({ children, wide }) {
  return (
    <div className="hr-root" style={{ minHeight: '100%' }}>
      <HrStyles />
      <div style={{ maxWidth: wide ? 1600 : 1380, margin: '0 auto', padding: '2px 2px 60px' }}>{children}</div>
    </div>
  )
}

export function PageBanner({ eyebrow = 'HR & People', title, subtitle, actions, compact = false, children }) {
  return (
    <div className="hr-no-print" style={{
      backgroundImage: `linear-gradient(120deg, rgba(11,30,45,0.93), rgba(18,44,65,0.70)), url(${banner})`,
      backgroundSize: 'cover', backgroundPosition: 'center', borderRadius: 16, color: '#fff',
      padding: compact ? '18px 24px' : '24px 28px', marginBottom: 18,
    }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 16, flexWrap: 'wrap' }}>
        <div style={{ minWidth: 0 }}>
          <p style={{ fontSize: 11, fontWeight: 700, letterSpacing: '.12em', color: '#93c5fd', margin: '0 0 6px', textTransform: 'uppercase' }}>{eyebrow}</p>
          <h1 style={{ fontSize: compact ? 21 : 25, margin: 0, fontWeight: 700, letterSpacing: '-0.3px' }}>{title}</h1>
          {subtitle && <p style={{ color: '#cbd5e1', fontSize: 13.5, margin: '6px 0 0', maxWidth: 760 }}>{subtitle}</p>}
        </div>
        {actions && <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>{actions}</div>}
      </div>
      {children}
    </div>
  )
}

export function Card({ title, subtitle, actions, children, style, bodyStyle, padded = true, className, id }) {
  return (
    <section id={id} className={className} style={{ background: '#fff', border: `1px solid ${BORDER}`, borderRadius: 14, boxShadow: '0 1px 6px rgba(0,0,0,0.04)', minWidth: 0, ...style }}>
      {(title || actions) && (
        <header style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12, padding: '14px 18px', borderBottom: `1px solid ${BORDER}`, flexWrap: 'wrap' }}>
          <div style={{ minWidth: 0 }}>
            {title && <h2 style={{ margin: 0, fontSize: 15, fontWeight: 700, color: PRIMARY }}>{title}</h2>}
            {subtitle && <p style={{ margin: '2px 0 0', fontSize: 12.5, color: MUTED }}>{subtitle}</p>}
          </div>
          {actions && <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>{actions}</div>}
        </header>
      )}
      <div style={{ padding: padded ? '16px 18px' : 0, ...bodyStyle }}>{children}</div>
    </section>
  )
}

export function Stat({ label, value, sub, tone: t, onClick, icon, accent }) {
  const color = { good: '#067647', bad: '#b42318', warn: '#b54708' }[t] || PRIMARY
  return (
    <div onClick={onClick} role={onClick ? 'button' : undefined} tabIndex={onClick ? 0 : undefined} className={onClick ? 'hr-card-hover' : undefined}
      onKeyDown={e => { if (onClick && e.key === 'Enter') onClick() }}
      style={{ background: '#fff', border: `1px solid ${BORDER}`, borderRadius: 12, padding: '15px 17px', boxShadow: '0 1px 3px rgba(16,24,40,0.04)',
        cursor: onClick ? 'pointer' : 'default', minWidth: 0, borderTop: accent ? `3px solid ${accent}` : undefined }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
        <p style={{ margin: 0, fontSize: 11, color: MUTED, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '.06em' }}>{label}</p>
        {icon && <span style={{ color: '#94a3b8' }}>{icon}</span>}
      </div>
      <p className="hr-num" style={{ margin: '6px 0 0', fontSize: 24, fontWeight: 700, color, letterSpacing: '-0.4px', overflow: 'hidden', textOverflow: 'ellipsis' }}>{value}</p>
      {sub && <p style={{ margin: '3px 0 0', fontSize: 12, color: MUTED }}>{sub}</p>}
    </div>
  )
}

export function Grid({ min = 200, gap = 14, children, style }) {
  return <div style={{ display: 'grid', gridTemplateColumns: `repeat(auto-fit, minmax(min(${min}px, 100%), 1fr))`, gap, ...style }}>{children}</div>
}

export function Cols({ cols = '1:1', gap = 16, children, style, breakAt = 1000 }) {
  const cls = `hr-cols-${useId().replace(/[^a-zA-Z0-9]/g, '')}`
  const tpl = cols.split(':').map(n => `minmax(0, ${n}fr)`).join(' ')
  return (
    <div className={cls} style={{ display: 'grid', gridTemplateColumns: tpl, gap, ...style }}>
      <style>{`@media (max-width: ${breakAt}px) { .${cls} { grid-template-columns: minmax(0, 1fr) !important; } }`}</style>
      {children}
    </div>
  )
}

export function Field({ label, hint, required, children, style, error }) {
  return (
    <label style={{ display: 'block', minWidth: 0, ...style }}>
      {label && <span style={{ display: 'block', fontSize: 11.5, fontWeight: 600, color: '#475569', marginBottom: 5, letterSpacing: '.02em' }}>
        {label}{required && <span style={{ color: '#dc2626' }}> *</span>}
      </span>}
      {children}
      {error ? <span style={{ display: 'block', fontSize: 11.5, color: '#dc2626', marginTop: 4 }}>{error}</span>
        : hint && <span style={{ display: 'block', fontSize: 11.5, color: '#94a3b8', marginTop: 4 }}>{hint}</span>}
    </label>
  )
}

/** <Input value onChange(value)> */
export function Input({ value, onChange, type = 'text', ...rest }) {
  return <input className="hr-input" type={type} value={value ?? ''} onChange={e => onChange(type === 'checkbox' ? e.target.checked : e.target.value)} {...rest} />
}
export function Select({ value, onChange, options, placeholder, ...rest }) {
  return (
    <select className="hr-input" value={value ?? ''} onChange={e => onChange(e.target.value)} {...rest}>
      {placeholder !== undefined && <option value="">{placeholder}</option>}
      {(options || []).map(o => Array.isArray(o)
        ? <option key={o[0]} value={o[0]}>{o[1]}</option>
        : <option key={o.value ?? o.id} value={o.value ?? o.id}>{o.label ?? o.name}</option>)}
    </select>
  )
}
export function Textarea({ value, onChange, rows = 3, ...rest }) {
  return <textarea className="hr-input" rows={rows} value={value ?? ''} onChange={e => onChange(e.target.value)} {...rest} />
}
export function Check({ checked, onChange, label, hint }) {
  return (
    <label style={{ display: 'flex', gap: 9, alignItems: 'flex-start', cursor: 'pointer', fontSize: 13, color: '#334155' }}>
      <input type="checkbox" checked={!!checked} onChange={e => onChange(e.target.checked)} style={{ marginTop: 2, width: 16, height: 16, accentColor: PRIMARY }} />
      <span>{label}{hint && <span style={{ display: 'block', fontSize: 11.5, color: '#94a3b8', marginTop: 2 }}>{hint}</span>}</span>
    </label>
  )
}

export function Badge({ status, label, small }) {
  const t = tone(status)
  return (
    <span style={{ background: t.bg, color: t.color, padding: small ? '2px 8px' : '3px 10px', borderRadius: 20, fontSize: small ? 11 : 12, fontWeight: 600,
      display: 'inline-flex', alignItems: 'center', gap: 6, whiteSpace: 'nowrap' }}>
      <span style={{ width: 6, height: 6, borderRadius: '50%', background: t.dot, flexShrink: 0 }} />
      {label || String(status || '').replace(/_/g, ' ').toLowerCase().replace(/^./, c => c.toUpperCase())}
    </span>
  )
}

export function Pill({ children, color = '#475569', bg = '#f1f5f9', style }) {
  return <span style={{ background: bg, color, padding: '2px 9px', borderRadius: 6, fontSize: 11.5, fontWeight: 700, whiteSpace: 'nowrap', ...style }}>{children}</span>
}

export function Avatar({ name, photo, size = 34, color }) {
  const palette = ['#122C41', '#2E9E4A', '#7B1FA2', '#E8710A', '#1565C0', '#0097A7', '#C2185B']
  const bg = color || palette[(name || '').split('').reduce((s, c) => s + c.charCodeAt(0), 0) % palette.length]
  if (photo) return <img src={photo} alt="" style={{ width: size, height: size, borderRadius: '50%', objectFit: 'cover', flexShrink: 0 }} />
  return (
    <span aria-hidden="true" style={{ width: size, height: size, borderRadius: '50%', background: bg, color: '#fff', display: 'inline-grid', placeItems: 'center',
      fontSize: size * 0.38, fontWeight: 700, flexShrink: 0, letterSpacing: '.02em' }}>{initials(name)}</span>
  )
}

export function Person({ name, sub, photo, size = 32, onClick }) {
  return (
    <span onClick={onClick} style={{ display: 'inline-flex', alignItems: 'center', gap: 10, minWidth: 0, cursor: onClick ? 'pointer' : undefined }}>
      <Avatar name={name} photo={photo} size={size} />
      <span style={{ minWidth: 0 }}>
        <span style={{ display: 'block', fontWeight: 600, color: INK, fontSize: 13, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{name}</span>
        {sub && <span style={{ display: 'block', fontSize: 11.5, color: MUTED, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{sub}</span>}
      </span>
    </span>
  )
}

export function Spinner({ label, size = 22 }) {
  return (
    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 10, padding: 36, color: MUTED, fontSize: 13 }}>
      <span style={{ width: size, height: size, border: `2.5px solid ${BORDER}`, borderTopColor: PRIMARY, borderRadius: '50%', animation: 'hr-spin .8s linear infinite' }} />
      {label}
    </div>
  )
}

export function Empty({ title, message, action, icon = ic.info }) {
  return (
    <div style={{ textAlign: 'center', padding: '40px 20px' }}>
      <div style={{ width: 46, height: 46, borderRadius: 12, background: '#f1f5f9', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', color: '#94a3b8', marginBottom: 12 }}>
        <Icon d={icon} size={22} />
      </div>
      <p style={{ margin: 0, fontWeight: 700, color: INK, fontSize: 14.5 }}>{title}</p>
      {message && <p style={{ margin: '5px auto 0', color: MUTED, fontSize: 13, maxWidth: 440 }}>{message}</p>}
      {action && <div style={{ marginTop: 14 }}>{action}</div>}
    </div>
  )
}

export function Alert({ tone: t = 'error', title, children, onClose, style }) {
  const c = { error: ['#fef2f2', '#fecaca', '#991b1b'], warn: ['#fffbeb', '#fde68a', '#92400e'], info: ['#eff6ff', '#bfdbfe', '#1e40af'],
    success: ['#ecfdf3', '#abefc6', '#067647'] }[t]
  return (
    <div role={t === 'error' ? 'alert' : 'status'} style={{ background: c[0], border: `1px solid ${c[1]}`, color: c[2], borderRadius: 10, padding: '11px 14px', fontSize: 13, display: 'flex', gap: 10, alignItems: 'flex-start', ...style }}>
      <span style={{ marginTop: 1 }}><Icon d={t === 'success' ? ic.check : t === 'info' ? ic.info : ic.alert} size={16} /></span>
      <div style={{ flex: 1, minWidth: 0 }}>
        {title && <p style={{ margin: '0 0 3px', fontWeight: 700 }}>{title}</p>}
        {children}
      </div>
      {onClose && <button className="hr-btn hr-btn-ghost" style={{ padding: 2, color: c[2] }} onClick={onClose} aria-label="Dismiss"><Icon d={ic.x} size={14} /></button>}
    </div>
  )
}

export function Modal({ open, title, subtitle, onClose, children, footer, width = 560 }) {
  useEffect(() => {
    if (!open) return
    const onKey = e => { if (e.key === 'Escape') { e.stopPropagation(); onClose?.() } }
    window.addEventListener('keydown', onKey, true)
    return () => window.removeEventListener('keydown', onKey, true)
  }, [open, onClose])
  if (!open) return null
  return createPortal(
    <div className="hr-root" onMouseDown={e => { if (e.target === e.currentTarget) onClose?.() }}
      style={{ position: 'fixed', inset: 0, background: 'rgba(15,23,42,0.45)', zIndex: 3000, display: 'flex', alignItems: 'flex-start', justifyContent: 'center', padding: '5vh 12px', overflowY: 'auto' }}>
      <HrStyles />
      <div role="dialog" aria-modal="true" aria-label={title} style={{ background: '#fff', borderRadius: 14, width: '100%', maxWidth: width, boxShadow: '0 24px 60px rgba(0,0,0,0.25)', animation: 'hr-fade .18s ease' }}>
        <div style={{ padding: '15px 20px', borderBottom: `1px solid ${BORDER}`, display: 'flex', justifyContent: 'space-between', gap: 12 }}>
          <div>
            <h3 style={{ margin: 0, fontSize: 16, fontWeight: 700, color: PRIMARY }}>{title}</h3>
            {subtitle && <p style={{ margin: '3px 0 0', fontSize: 12.5, color: MUTED }}>{subtitle}</p>}
          </div>
          <button className="hr-btn hr-btn-ghost" onClick={onClose} aria-label="Close"><Icon d={ic.x} size={16} /></button>
        </div>
        <div style={{ padding: '18px 20px' }}>{children}</div>
        {footer && <div style={{ padding: '12px 20px', borderTop: `1px solid ${BORDER}`, display: 'flex', justifyContent: 'flex-end', gap: 10, background: '#f8fafc', borderRadius: '0 0 14px 14px', flexWrap: 'wrap' }}>{footer}</div>}
      </div>
    </div>,
    document.body,
  )
}

export function Drawer({ open, title, subtitle, onClose, children, footer, width = 560 }) {
  useEffect(() => {
    if (!open) return
    const onKey = e => { if (e.key === 'Escape') onClose?.() }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open, onClose])
  if (!open) return null
  return createPortal(
    <div className="hr-root" onMouseDown={e => { if (e.target === e.currentTarget) onClose?.() }}
      style={{ position: 'fixed', inset: 0, background: 'rgba(15,23,42,0.35)', zIndex: 2500, display: 'flex', justifyContent: 'flex-end' }}>
      <HrStyles />
      <aside role="dialog" aria-label={title} style={{ width: '100%', maxWidth: width, height: '100%', background: '#fff', display: 'flex', flexDirection: 'column', animation: 'hr-slide .18s ease', boxShadow: '-12px 0 40px rgba(0,0,0,.15)' }}>
        <div style={{ padding: '16px 20px', borderBottom: `1px solid ${BORDER}`, display: 'flex', justifyContent: 'space-between', gap: 12 }}>
          <div style={{ minWidth: 0 }}>
            <h3 style={{ margin: 0, fontSize: 16, fontWeight: 700, color: PRIMARY }}>{title}</h3>
            {subtitle && <p style={{ margin: '3px 0 0', fontSize: 12.5, color: MUTED }}>{subtitle}</p>}
          </div>
          <button className="hr-btn hr-btn-ghost" onClick={onClose} aria-label="Close"><Icon d={ic.x} size={16} /></button>
        </div>
        <div style={{ flex: 1, overflowY: 'auto', padding: '18px 20px' }}>{children}</div>
        {footer && <div style={{ padding: '12px 20px', borderTop: `1px solid ${BORDER}`, display: 'flex', justifyContent: 'flex-end', gap: 10, background: '#f8fafc', flexWrap: 'wrap' }}>{footer}</div>}
      </aside>
    </div>,
    document.body,
  )
}

export function Tabs({ tabs, value, onChange, style }) {
  return (
    <div className="hr-scroll-x hr-no-print" role="tablist" style={{ display: 'flex', gap: 2, borderBottom: `1px solid ${BORDER}`, marginBottom: 16, ...style }}>
      {tabs.filter(Boolean).map(t => (
        <button key={t.value} role="tab" aria-selected={value === t.value} className={`hr-tab ${value === t.value ? 'hr-tab-active' : ''}`} onClick={() => onChange(t.value)}>
          {t.label}{t.count !== undefined && t.count !== null && <span className={`hr-count ${t.hot && t.count ? 'hr-count-hot' : ''}`}>{t.count}</span>}
        </button>
      ))}
    </div>
  )
}

export function Chips({ options, value, onChange }) {
  return (
    <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
      {options.map(o => {
        const [v, l] = Array.isArray(o) ? o : [o.value, o.label]
        return <button key={v} type="button" className={`hr-chip ${value === v ? 'hr-chip-on' : ''}`} onClick={() => onChange(v)}>{l}</button>
      })}
    </div>
  )
}

/** columns: [{key, label, render(row), align, width, nowrap}] */
export function Table({ columns, rows, onRow, empty = 'Nothing to show yet.', footer, maxHeight, rowKey = r => r.id, dense }) {
  if (!rows) return <Spinner />
  return (
    <div className="hr-scroll-x" style={{ maxHeight, overflowY: maxHeight ? 'auto' : undefined }}>
      <table className="hr-table">
        <thead><tr>{columns.map(c => <th key={c.key} style={{ textAlign: c.align || 'left', width: c.width }}>{c.label}</th>)}</tr></thead>
        <tbody>
          {rows.length === 0 && <tr><td colSpan={columns.length} style={{ textAlign: 'center', color: MUTED, padding: 28 }}>{empty}</td></tr>}
          {rows.map((r, i) => (
            <tr key={rowKey(r) ?? i} className={`hr-row ${onRow ? 'hr-row-click' : ''}`} onClick={onRow ? () => onRow(r) : undefined}>
              {columns.map(c => (
                <td key={c.key} style={{ textAlign: c.align || 'left', whiteSpace: c.nowrap ? 'nowrap' : undefined, padding: dense ? '7px 12px' : undefined }}
                  className={c.align === 'right' ? 'hr-num' : undefined}>{c.render ? c.render(r) : r[c.key]}</td>
              ))}
            </tr>
          ))}
        </tbody>
        {footer && <tfoot>{footer}</tfoot>}
      </table>
    </div>
  )
}

export function Progress({ value, max = 100, color = PRIMARY, height = 8, label, track = '#e5e7eb' }) {
  const p = Math.max(0, Math.min(100, (Number(value) / Number(max || 1)) * 100))
  return (
    <div title={label}>
      <div style={{ height, background: track, borderRadius: height, overflow: 'hidden' }} role="progressbar" aria-valuenow={Math.round(p)} aria-valuemin={0} aria-valuemax={100}>
        <div style={{ width: `${p}%`, height: '100%', background: color, borderRadius: height, transition: 'width .4s ease' }} />
      </div>
    </div>
  )
}

export function KV({ items, cols = 2 }) {
  return (
    <dl style={{ display: 'grid', gridTemplateColumns: `repeat(auto-fit, minmax(min(${cols === 1 ? 400 : 200}px, 100%), 1fr))`, gap: '12px 22px', margin: 0 }}>
      {items.filter(Boolean).map(([k, v]) => (
        <div key={k} style={{ minWidth: 0 }}>
          <dt style={{ fontSize: 11, color: MUTED, fontWeight: 600, textTransform: 'uppercase', letterSpacing: '.05em' }}>{k}</dt>
          <dd style={{ margin: '3px 0 0', fontSize: 13.5, color: INK, overflowWrap: 'anywhere' }}>{v === '' || v === null || v === undefined ? '—' : v}</dd>
        </div>
      ))}
    </dl>
  )
}

/** Searchable employee picker using the lookups already loaded. */
export function EmployeePicker({ value, onChange, placeholder = 'Choose employee', filter, allowEmpty = true, disabled }) {
  const { lookups } = useHr()
  const [q, setQ] = useState('')
  const [open, setOpen] = useState(false)
  const ref = useRef(null)
  const list = (lookups?.employees || []).filter(e => !filter || filter(e))
  const sel = list.find(e => String(e.id) === String(value))
  const shown = list.filter(e => !q || `${e.name} ${e.code} ${e.designation}`.toLowerCase().includes(q.toLowerCase())).slice(0, 50)
  useEffect(() => {
    const close = e => { if (ref.current && !ref.current.contains(e.target)) setOpen(false) }
    document.addEventListener('mousedown', close)
    return () => document.removeEventListener('mousedown', close)
  }, [])
  return (
    <div ref={ref} style={{ position: 'relative' }}>
      <input className="hr-input" disabled={disabled} value={open ? q : (sel ? `${sel.name} (${sel.code})` : '')} placeholder={placeholder}
        onFocus={() => { setOpen(true); setQ('') }} onChange={e => { setQ(e.target.value); setOpen(true) }} autoComplete="off" />
      {open && (
        <div style={{ position: 'absolute', left: 0, right: 0, top: '100%', marginTop: 4, background: '#fff', border: `1px solid ${BORDER}`, borderRadius: 10,
          boxShadow: '0 12px 32px rgba(15,23,42,.16)', zIndex: 3100, maxHeight: 260, overflowY: 'auto' }}>
          {allowEmpty && <div onMouseDown={() => { onChange(''); setOpen(false) }} style={{ padding: '8px 12px', fontSize: 13, color: MUTED, cursor: 'pointer' }}>— None —</div>}
          {shown.map(e => (
            <div key={e.id} onMouseDown={() => { onChange(e.id); setOpen(false) }}
              style={{ padding: '8px 12px', cursor: 'pointer', display: 'flex', gap: 10, alignItems: 'center', background: String(e.id) === String(value) ? '#eff6ff' : '#fff' }}>
              <Avatar name={e.name} size={26} />
              <span><span style={{ fontSize: 13, fontWeight: 600 }}>{e.name}</span><span style={{ display: 'block', fontSize: 11.5, color: MUTED }}>{e.code} · {e.designation}</span></span>
            </div>
          ))}
          {shown.length === 0 && <div style={{ padding: 12, fontSize: 13, color: MUTED }}>No match.</div>}
        </div>
      )}
    </div>
  )
}

export function Toaster() {
  const [items, setItems] = useState([])
  useEffect(() => {
    const on = e => {
      const it = e.detail
      setItems(x => [...x.slice(-3), it])
      setTimeout(() => setItems(x => x.filter(y => y.id !== it.id)), it.tone === 'error' ? 6500 : 3800)
    }
    window.addEventListener('hr-toast', on)
    return () => window.removeEventListener('hr-toast', on)
  }, [])
  return createPortal(
    <div style={{ position: 'fixed', right: 16, bottom: 80, zIndex: 4000, display: 'grid', gap: 8, maxWidth: 'min(420px, calc(100vw - 32px))' }}>
      {items.map(it => (
        <div key={it.id} role="status" style={{ background: it.tone === 'error' ? '#7f1d1d' : it.tone === 'info' ? PRIMARY : '#065f46', color: '#fff', padding: '11px 15px',
          borderRadius: 10, fontSize: 13.5, boxShadow: '0 10px 30px rgba(0,0,0,.25)', animation: 'hr-fade .2s ease', fontFamily: FONT, display: 'flex', gap: 9, alignItems: 'flex-start' }}>
          <Icon d={it.tone === 'error' ? ic.alert : ic.check} size={16} />{it.message}
        </div>
      ))}
    </div>,
    document.body,
  )
}

export function SectionTitle({ children, action }) {
  return (
    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', margin: '4px 0 10px', gap: 10 }}>
      <h3 style={{ margin: 0, fontSize: 13, fontWeight: 700, color: '#475569', textTransform: 'uppercase', letterSpacing: '.06em' }}>{children}</h3>
      {action}
    </div>
  )
}

export function Stars({ value, onChange, max = 5, size = 20 }) {
  const v = Number(value || 0)
  return (
    <span style={{ display: 'inline-flex', gap: 2 }}>
      {Array.from({ length: max }, (_, i) => i + 1).map(n => (
        <button key={n} type="button" disabled={!onChange} onClick={() => onChange?.(n === v ? n - 0.5 : n)} aria-label={`${n} of ${max}`}
          style={{ border: 'none', background: 'none', padding: 0, cursor: onChange ? 'pointer' : 'default', color: n <= v ? '#f59e0b' : n - 0.5 === v ? '#fbbf24' : '#d1d5db' }}>
          <Icon d={ic.star} size={size} fill={n <= v ? '#f59e0b' : n - 0.5 === v ? '#fde68a' : 'none'} stroke={1.5} />
        </button>
      ))}
    </span>
  )
}

export function Confirm({ open, title, message, confirmLabel = 'Yes', danger, onClose, onConfirm, children }) {
  const [busy, setBusy] = useState(false)
  return (
    <Modal open={open} title={title} onClose={onClose} width={460}
      footer={<>
        <button className="hr-btn hr-btn-outline" onClick={onClose}>Back</button>
        <button className={`hr-btn ${danger ? 'hr-btn-danger' : 'hr-btn-primary'}`} disabled={busy}
          onClick={async () => { setBusy(true); try { await onConfirm() } finally { setBusy(false) } }}>{busy ? 'Working…' : confirmLabel}</button>
      </>}>
      {message && <p style={{ margin: 0, fontSize: 13.5, color: '#334155', lineHeight: 1.55 }}>{message}</p>}
      {children}
    </Modal>
  )
}

export function MonthPicker({ year, month, onChange }) {
  const opts = []
  const now = new Date()
  for (let i = -18; i <= 2; i++) {
    const d = new Date(now.getFullYear(), now.getMonth() + i, 1)
    opts.push([`${d.getFullYear()}-${d.getMonth() + 1}`, d.toLocaleDateString('en-IN', { month: 'long', year: 'numeric' })])
  }
  return (
    <select className="hr-input" style={{ width: 190 }} value={`${year}-${month}`} onChange={e => { const [y, m] = e.target.value.split('-'); onChange(Number(y), Number(m)) }}>
      {opts.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
    </select>
  )
}
