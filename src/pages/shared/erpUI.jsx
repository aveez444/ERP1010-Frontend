// pages/shared/erpUI.jsx — the shared visual kit for the Purchase and Stock screens.
// Same look as Sales, Logistics and HR: banner header, white cards, navy table headers, dot badges.
// Data helpers (money, dates, vendors, item picker…) are re-used from engUI so behaviour is unchanged.
import banner from '../../assets/dashboard-banner.png'
import { BORDER, FONT, PRIMARY } from './engineering/engUI'

export {
  PRIMARY, BORDER, FONT, LABEL, TEXT, money, qty, dateIN, today, errorText, useVendors, useWarehouses, ItemPicker,
} from './engineering/engUI'

const INK = '#1e293b'
const MUTED = '#64748b'

// ── icons ───────────────────────────────────────────────────────────────────
export const Icon = ({ d, size = 15, color = 'currentColor', stroke = 1.9 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={stroke} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" style={{ flexShrink: 0 }}>
    {[].concat(d).map((p, i) => <path key={i} d={p} />)}
  </svg>
)

export const ic = {
  back: 'M19 12H5M12 19l-7-7 7-7',
  plus: 'M12 5v14M5 12h14',
  save: ['M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2z', 'M17 21v-8H7v8M7 3v5h8'],
  send: ['M22 2L11 13', 'M22 2l-7 20-4-9-9-4 20-7z'],
  check: 'M20 6L9 17l-5-5',
  x: 'M18 6L6 18M6 6l12 12',
  truck: ['M1 3h15v13H1z', 'M16 8h4l3 3v5h-7V8z', 'M5.5 21a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5zM18.5 21a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5z'],
  box: ['M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z', 'M3.27 6.96L12 12.01l8.73-5.05M12 22.08V12'],
  file: ['M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z', 'M14 2v6h6M16 13H8M16 17H8M10 9H8'],
  scale: ['M12 3v18M5 7h14', 'M5 7l-3 7a4 4 0 0 0 6 0L5 7zM19 7l-3 7a4 4 0 0 0 6 0l-3-7z'],
  rupee: 'M6 3h12M6 8h12M6 13l8.5 8M6 13h3a5 5 0 0 0 0-10',
  undo: ['M3 7v6h6', 'M21 17a9 9 0 0 0-9-9 9 9 0 0 0-6 2.3L3 13'],
  inbox: ['M22 12h-6l-2 3h-4l-2-3H2', 'M5.45 5.11L2 12v6a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-6l-3.45-6.89A2 2 0 0 0 16.76 4H7.24a2 2 0 0 0-1.79 1.11z'],
  alert: ['M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z', 'M12 9v4M12 17h.01'],
}

// ── styles ──────────────────────────────────────────────────────────────────
function ErpStyles() {
  return (
    <style>{`
      @import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&display=swap');
      .erp-root, .erp-root * { box-sizing: border-box; }
      .erp-root { font-family: ${FONT}; color: ${INK}; }
      .erp-root input, .erp-root select, .erp-root textarea, .erp-root button { font-family: ${FONT}; }
      .erp-root input:focus, .erp-root select:focus, .erp-root textarea:focus { outline: none; border-color: ${PRIMARY} !important; box-shadow: 0 0 0 3px rgba(18,44,65,0.08) !important; }
      .erp-root input:disabled, .erp-root select:disabled, .erp-root textarea:disabled { background: #f8fafc !important; color: ${MUTED}; }
      .erp-root button:focus-visible { outline: 2px solid #1a7fd4; outline-offset: 2px; }

      .erp-btn { display: inline-flex; align-items: center; justify-content: center; gap: 7px; padding: 9px 16px; border-radius: 8px; font-size: 13px; font-weight: 600; cursor: pointer; border: 1.5px solid transparent; transition: all .15s; white-space: nowrap; line-height: 1.2; }
      .erp-btn:disabled { opacity: .55; cursor: not-allowed; }
      .erp-btn-primary { background: ${PRIMARY}; color: #fff; }
      .erp-btn-primary:hover:not(:disabled) { background: #1a3f5c; }
      .erp-btn-outline { background: #fff; color: #374151; border-color: ${BORDER}; }
      .erp-btn-outline:hover:not(:disabled) { background: #f1f5f9; border-color: #cbd5e1; }
      .erp-btn-danger { background: #fff; color: #dc2626; border-color: #fecaca; }
      .erp-btn-danger:hover:not(:disabled) { background: #fef2f2; }
      .erp-btn-success { background: #0a9e6e; color: #fff; }
      .erp-btn-success:hover:not(:disabled) { background: #08875e; }
      .erp-btn-white { background: #fff; color: ${PRIMARY}; font-weight: 700; box-shadow: 0 2px 8px rgba(0,0,0,.15); padding: 10px 20px; border-radius: 10px; }
      .erp-btn-white:hover:not(:disabled) { background: #f1f5f9; }
      .erp-btn-glass { background: rgba(255,255,255,.12); color: #fff; border-color: rgba(255,255,255,.3); }
      .erp-btn-glass:hover:not(:disabled) { background: rgba(255,255,255,.22); }
      .erp-btn-glass-danger { background: rgba(239,68,68,.16); color: #fecaca; border-color: rgba(252,165,165,.45); }
      .erp-btn-glass-danger:hover:not(:disabled) { background: rgba(239,68,68,.28); color: #fff; }
      .erp-btn-sm { padding: 6px 11px; font-size: 12.5px; }

      .erp-tab { background: transparent; border: none; padding: 8px 18px; font-size: 13px; font-weight: 500; color: ${MUTED}; cursor: pointer; border-radius: 8px; transition: all .15s; white-space: nowrap; }
      .erp-tab:hover { background: #f1f5f9; color: ${PRIMARY}; }
      .erp-tab-active, .erp-tab-active:hover { background: ${PRIMARY}; color: #fff; font-weight: 600; }

      .erp-check { display: inline-flex; align-items: center; gap: 7px; padding: 8px 13px; border: 1.5px solid ${BORDER}; border-radius: 8px; background: #fff; font-size: 13px; font-weight: 500; color: #374151; cursor: pointer; user-select: none; white-space: nowrap; transition: all .15s; }
      .erp-check:hover { border-color: #cbd5e1; background: #f8fafc; }
      .erp-check-on { border-color: ${PRIMARY}; background: #eef3f8; color: ${PRIMARY}; font-weight: 600; }
      .erp-check input { width: 15px; height: 15px; margin: 0; accent-color: ${PRIMARY}; cursor: pointer; }
      .erp-sub { font-size: 13px; font-weight: 700; color: ${PRIMARY}; margin: 0 0 10px; display: flex; align-items: center; gap: 8px; }
      .erp-sub::before { content: ''; width: 4px; height: 14px; border-radius: 2px; background: ${PRIMARY}; display: inline-block; }

      .erp-table-wrap { overflow-x: auto; border-radius: 10px; }
      .erp-table { width: 100%; border-collapse: separate; border-spacing: 0; }
      .erp-table thead th { background: ${PRIMARY}; color: #e2e8f0; font-size: 11.5px; font-weight: 600; text-transform: uppercase; letter-spacing: .04em; padding: 12px 14px; text-align: left; white-space: nowrap; }
      .erp-table thead th:first-child { border-radius: 8px 0 0 0; }
      .erp-table thead th:last-child { border-radius: 0 8px 0 0; }
      .erp-table tbody td { padding: 12px 14px; font-size: 13px; color: #374151; border-bottom: 1px solid #f1f5f9; vertical-align: middle; }
      .erp-table tbody tr:last-child td { border-bottom: none; }
      .erp-row { transition: background .15s; }
      .erp-row:hover { background: #f8fafc; }
      .erp-row-click { cursor: pointer; }
      .erp-num { font-variant-numeric: tabular-nums; white-space: nowrap; }
      .erp-link { color: ${PRIMARY}; font-weight: 600; cursor: pointer; text-decoration: underline; text-underline-offset: 2px; }
      @keyframes erp-spin { to { transform: rotate(360deg); } }
      @keyframes erp-fade { from { opacity: 0; transform: translateY(-6px); } to { opacity: 1; transform: none; } }
      @media (max-width: 760px) { .erp-banner-row { flex-direction: column; align-items: flex-start !important; } }
    `}</style>
  )
}

// ── layout ──────────────────────────────────────────────────────────────────
export function Page({ children }) {
  return (
    <div className="erp-root" style={{ minHeight: '100%', paddingBottom: 40 }}>
      <ErpStyles />
      {children}
    </div>
  )
}

export function PageBanner({ eyebrow, title, subtitle, actions, children }) {
  return (
    <div style={{
      backgroundImage: `linear-gradient(120deg, rgba(11,30,45,0.88), rgba(11,30,45,0.55)), url(${banner})`,
      backgroundSize: 'cover', backgroundPosition: 'center', borderRadius: 16, color: '#fff',
      padding: '26px 30px', marginBottom: 22, boxShadow: '0 4px 18px rgba(11,30,45,.12)',
    }}>
      <div className="erp-banner-row" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 18 }}>
        <div style={{ minWidth: 0 }}>
          {eyebrow && <p style={{ fontSize: 12, fontWeight: 600, letterSpacing: 1, color: 'rgba(255,255,255,.6)', margin: '0 0 6px', textTransform: 'uppercase' }}>{eyebrow}</p>}
          <h1 style={{ color: '#fff', fontSize: 26, margin: 0, fontWeight: 700, letterSpacing: '-0.3px', display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>{title}</h1>
          {subtitle && <p style={{ color: 'rgba(255,255,255,.8)', fontSize: 13, margin: '6px 0 0', maxWidth: 720 }}>{subtitle}</p>}
        </div>
        {actions && <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', justifyContent: 'flex-end' }}>{actions}</div>}
      </div>
      {children}
    </div>
  )
}

export function Card({ title, subtitle, actions, children, padded = true, style, bodyStyle }) {
  return (
    <section style={{ background: '#fff', border: `1px solid ${BORDER}`, borderRadius: 14, boxShadow: '0 1px 6px rgba(0,0,0,0.05)', marginBottom: 20, minWidth: 0, ...style }}>
      {(title || actions) && (
        <header style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12, padding: '14px 20px', borderBottom: `1px solid ${BORDER}`, flexWrap: 'wrap' }}>
          <div style={{ minWidth: 0 }}>
            {title && <h2 style={{ margin: 0, fontSize: 15, fontWeight: 700, color: PRIMARY }}>{title}</h2>}
            {subtitle && <p style={{ margin: '2px 0 0', fontSize: 12.5, color: MUTED }}>{subtitle}</p>}
          </div>
          {actions && <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>{actions}</div>}
        </header>
      )}
      <div style={{ padding: padded ? 20 : 0, ...bodyStyle }}>{children}</div>
    </section>
  )
}

/** Status tabs + extra filters, sitting at the top of a list card (same as Logistics lists). */
export function FilterBar({ tabs, value, onChange, children }) {
  return (
    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12, flexWrap: 'wrap', borderBottom: `1px solid ${BORDER}`, paddingBottom: 12, marginBottom: 18 }}>
      <div style={{ display: 'flex', gap: 4, flexWrap: 'wrap' }}>
        {tabs.map(([key, label]) => (
          <button key={key} type="button" className={`erp-tab ${value === key ? 'erp-tab-active' : ''}`} onClick={() => onChange(key)}>{label}</button>
        ))}
      </div>
      {children && <div style={{ display: 'flex', gap: 10, alignItems: 'center', flexWrap: 'wrap' }}>{children}</div>}
    </div>
  )
}

/** A row of filters (search, selects, checkboxes) with an optional right-hand summary. */
export function Toolbar({ children, right }) {
  return (
    <div style={{ display: 'flex', gap: 10, alignItems: 'center', flexWrap: 'wrap', marginBottom: 16 }}>
      {children}
      {right && <div style={{ marginLeft: 'auto', display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>{right}</div>}
    </div>
  )
}

/** Checkbox shown as a toggle chip. */
export function Check({ checked, onChange, children }) {
  return (
    <label className={`erp-check${checked ? ' erp-check-on' : ''}`}>
      <input type="checkbox" checked={checked} onChange={onChange} />{children}
    </label>
  )
}

/** Small summary chip, e.g. "12 items" or "Stock value ₹4,500". */
export function Chip({ label, value }) {
  return (
    <span style={{ display: 'inline-flex', alignItems: 'baseline', gap: 6, padding: '7px 12px', borderRadius: 8, background: '#f1f5f9', fontSize: 12.5, color: MUTED, whiteSpace: 'nowrap' }}>
      {label}<b className="erp-num" style={{ color: PRIMARY, fontSize: 13.5 }}>{value}</b>
    </span>
  )
}

/** Section heading inside a card or modal. */
export const SubHeading = ({ children }) => <h4 className="erp-sub">{children}</h4>

export function Btn({ variant = 'outline', small, icon, children, ...rest }) {
  return (
    <button type="button" className={`erp-btn erp-btn-${variant}${small ? ' erp-btn-sm' : ''}`} {...rest}>
      {icon && <Icon d={icon} size={small ? 13 : 15} />}{children}
    </button>
  )
}

// ── tables ──────────────────────────────────────────────────────────────────
/** scroll=false keeps dropdowns inside cells (e.g. the item picker) from being clipped. */
export function Table({ head, children, scroll = true }) {
  return (
    <div className="erp-table-wrap" style={scroll ? undefined : { overflow: 'visible' }}>
      <table className="erp-table">
        <thead><tr>{head}</tr></thead>
        <tbody>{children}</tbody>
      </table>
    </div>
  )
}

export function Row({ onClick, children }) {
  return <tr className={`erp-row${onClick ? ' erp-row-click' : ''}`} onClick={onClick}>{children}</tr>
}

export function EmptyRow({ cols, text, hint }) {
  return (
    <tr>
      <td colSpan={cols} style={{ textAlign: 'center', padding: '42px 16px', borderBottom: 'none' }}>
        <div style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center', width: 46, height: 46, borderRadius: '50%', background: '#f1f5f9', color: '#94a3b8', marginBottom: 10 }}>
          <Icon d={ic.inbox} size={22} />
        </div>
        <div style={{ fontSize: 14, fontWeight: 600, color: '#475569' }}>{text}</div>
        {hint && <div style={{ fontSize: 12.5, color: '#94a3b8', marginTop: 3 }}>{hint}</div>}
      </td>
    </tr>
  )
}

export function LoadingRow({ cols }) {
  return (
    <tr>
      <td colSpan={cols} style={{ textAlign: 'center', padding: '42px 16px', color: '#94a3b8', borderBottom: 'none' }}>
        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 10 }}>
          <span style={{ width: 18, height: 18, border: '2.5px solid #e2e8f0', borderTopColor: PRIMARY, borderRadius: '50%', animation: 'erp-spin .8s linear infinite' }} />
          Loading…
        </span>
      </td>
    </tr>
  )
}

export function Pager({ page, count, size = 20, onChange }) {
  const pages = Math.max(1, Math.ceil((count || 0) / size))
  if (pages <= 1) return null
  return (
    <div style={{ display: 'flex', gap: 10, justifyContent: 'space-between', alignItems: 'center', fontSize: 13, color: MUTED, borderTop: `1px solid ${BORDER}`, marginTop: 14, paddingTop: 14 }}>
      <span>{count} records · page {page} of {pages}</span>
      <div style={{ display: 'flex', gap: 8 }}>
        <Btn small disabled={page <= 1} onClick={() => onChange(page - 1)}>Previous</Btn>
        <Btn small disabled={page >= pages} onClick={() => onChange(page + 1)}>Next</Btn>
      </div>
    </div>
  )
}

// ── form bits ───────────────────────────────────────────────────────────────
export const input = {
  width: '100%', padding: '9px 12px', border: `1.5px solid ${BORDER}`, borderRadius: 8,
  fontSize: 13, fontFamily: FONT, color: INK, background: '#fff', boxSizing: 'border-box', transition: 'border-color .15s, box-shadow .15s',
}

export function Field({ label, children, hint }) {
  return (
    <div style={{ marginBottom: 14, minWidth: 0 }}>
      <label style={{ display: 'block', fontSize: 11.5, fontWeight: 600, color: '#475569', marginBottom: 5, letterSpacing: '.02em' }}>{label}</label>
      {children}
      {hint && <div style={{ fontSize: 11.5, color: '#94a3b8', marginTop: 4 }}>{hint}</div>}
    </div>
  )
}

export function Modal({ title, onClose, children, width = 560 }) {
  return (
    <div onClick={onClose} style={{ position: 'fixed', inset: 0, background: 'rgba(15,23,42,.5)', zIndex: 1000, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 16 }}>
      <div className="erp-root" onClick={e => e.stopPropagation()}
        style={{ background: '#fff', borderRadius: 16, width, maxWidth: '100%', maxHeight: '90vh', overflow: 'auto', boxShadow: '0 20px 50px rgba(0,0,0,.25)', animation: 'erp-fade .18s ease' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '16px 22px', background: PRIMARY, color: '#fff', borderRadius: '16px 16px 0 0' }}>
          <h3 style={{ margin: 0, fontSize: 16, fontWeight: 700 }}>{title}</h3>
          <button type="button" onClick={onClose} aria-label="Close" style={{ background: 'rgba(255,255,255,.12)', border: 'none', width: 30, height: 30, borderRadius: 8, cursor: 'pointer', color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <Icon d={ic.x} size={16} />
          </button>
        </div>
        <div style={{ padding: 22 }}>{children}</div>
      </div>
    </div>
  )
}

// ── status badge ────────────────────────────────────────────────────────────
const TONE = {
  gray: { bg: '#f1f5f9', color: '#475569', dot: '#94a3b8' },
  amber: { bg: '#fffbe6', color: '#c8860a', dot: '#f0a500' },
  blue: { bg: '#e6f0ff', color: '#1a7fd4', dot: '#1a7fd4' },
  indigo: { bg: '#eef2ff', color: '#4338ca', dot: '#6366f1' },
  orange: { bg: '#fff7ed', color: '#c2410c', dot: '#f97316' },
  green: { bg: '#e6fff5', color: '#0a9e6e', dot: '#0fc878' },
  red: { bg: '#fef2f2', color: '#dc2626', dot: '#ef4444' },
}
const STATUS_TONE = {
  DRAFT: 'gray', PENDING_APPROVAL: 'amber', APPROVED: 'blue', SENT: 'indigo', PARTIALLY_RECEIVED: 'orange', RECEIVED: 'green',
  CANCELLED: 'red', QC_PENDING: 'amber', STOCK_UPDATED: 'green', PENDING: 'gray', MATCHED: 'green', MISMATCH: 'red',
  OPEN: 'amber', ADJUSTED: 'green', UNPAID: 'red', PAID: 'green', PARTIAL: 'orange',
  ACTIVE: 'green', OBSOLETE: 'gray',
}
const prettify = v => String(v || '—').replaceAll('_', ' ').toLowerCase().replace(/^./, c => c.toUpperCase())

export function Pill({ value, label }) {
  const t = TONE[STATUS_TONE[value]] || TONE.gray
  return (
    <span style={{ background: t.bg, color: t.color, padding: '4px 12px', borderRadius: 20, fontSize: 12, fontWeight: 600, display: 'inline-flex', alignItems: 'center', gap: 6, whiteSpace: 'nowrap', letterSpacing: 0 }}>
      <span style={{ width: 7, height: 7, borderRadius: '50%', background: t.dot, display: 'inline-block' }} />
      {label || prettify(value)}
    </span>
  )
}

// ── misc ────────────────────────────────────────────────────────────────────
export function Loading() {
  return (
    <Page>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 10, padding: 80, color: '#94a3b8', fontSize: 14 }}>
        <span style={{ width: 20, height: 20, border: '2.5px solid #e2e8f0', borderTopColor: PRIMARY, borderRadius: '50%', animation: 'erp-spin .8s linear infinite' }} />
        Loading…
      </div>
    </Page>
  )
}

export function Notice({ tone = 'amber', children }) {
  const t = { amber: ['#fffbeb', '#fde68a', '#92400e'], red: ['#fef2f2', '#fecaca', '#b91c1c'], green: ['#f0fdf4', '#bbf7d0', '#15803d'] }[tone]
  return (
    <div style={{ display: 'flex', gap: 10, alignItems: 'flex-start', background: t[0], border: `1px solid ${t[1]}`, color: t[2], borderRadius: 12, padding: '12px 16px', fontSize: 13, marginBottom: 20 }}>
      <span style={{ marginTop: 1 }}><Icon d={ic.alert} size={16} /></span><div>{children}</div>
    </div>
  )
}

/** Small labelled value used in summary strips. */
export function Info({ label, children }) {
  return (
    <div style={{ minWidth: 0 }}>
      <div style={{ fontSize: 11, fontWeight: 700, color: MUTED, textTransform: 'uppercase', letterSpacing: '.05em', marginBottom: 4 }}>{label}</div>
      <div style={{ fontSize: 13.5, color: INK }}>{children}</div>
    </div>
  )
}

/** KPI tile (Logistics dashboard style). highlight = navy filled; tone = red | amber | green (bad = red). */
export function Stat({ label, value, sub, highlight, tone }) {
  const toneColor = { bad: '#dc2626', red: '#dc2626', amber: '#c2410c', green: '#0a9e6e' }[tone]
  const accent = { bad: '#ef4444', red: '#ef4444', amber: '#f0a500', green: '#0fc878' }[tone]
  const color = highlight ? '#fff' : toneColor || PRIMARY
  return (
    <div style={{ background: highlight ? PRIMARY : '#fff', border: `1px solid ${highlight ? PRIMARY : BORDER}`, borderTop: accent && !highlight ? `3px solid ${accent}` : undefined,
      borderRadius: 12, padding: '14px 16px', boxShadow: '0 1px 3px rgba(16,24,40,0.04)', minWidth: 0 }}>
      <div style={{ fontSize: 11, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '.05em', color: highlight ? '#cbd5e1' : MUTED }}>{label}</div>
      <div className="erp-num" style={{ fontSize: 22, fontWeight: 700, color, marginTop: 6, letterSpacing: '-0.3px' }}>{value}</div>
      {sub && <div style={{ fontSize: 12, color: highlight ? '#cbd5e1' : '#94a3b8', marginTop: 3 }}>{sub}</div>}
    </div>
  )
}

/** Responsive grid of Stat tiles. */
export function StatGrid({ children, min = 170 }) {
  return <div style={{ display: 'grid', gridTemplateColumns: `repeat(auto-fit, minmax(${min}px, 1fr))`, gap: 14, marginBottom: 20 }}>{children}</div>
}

// ── style objects (drop-in themed versions of the engUI names, for screens that style tables inline) ──
export const th = {
  padding: '12px 14px', textAlign: 'left', fontSize: 11.5, fontWeight: 600, color: '#e2e8f0', background: PRIMARY,
  textTransform: 'uppercase', letterSpacing: '.04em', whiteSpace: 'nowrap', borderBottom: 'none',
}
export const td = { padding: '11px 14px', fontSize: 13, color: '#374151', borderBottom: '1px solid #f1f5f9', verticalAlign: 'middle' }
export const card = { background: '#fff', border: `1px solid ${BORDER}`, borderRadius: 14, boxShadow: '0 1px 6px rgba(0,0,0,0.05)', marginBottom: 20 }
const btnBase = { padding: '9px 16px', borderRadius: 8, fontSize: 13, fontWeight: 600, cursor: 'pointer', fontFamily: FONT, border: '1.5px solid transparent', whiteSpace: 'nowrap' }
export const primaryBtn = { ...btnBase, background: PRIMARY, color: '#fff' }
export const outlineBtn = { ...btnBase, background: '#fff', color: '#374151', borderColor: BORDER }
export const dangerBtn = { ...btnBase, background: '#fff', color: '#dc2626', borderColor: '#fecaca' }
export const successBtn = { ...btnBase, background: '#0a9e6e', color: '#fff' }

/** Pill tabs (same as FilterBar, without extra filters). tabs: [[key, label], ...] */
export function Tabs({ tabs, value, onChange }) {
  return <FilterBar tabs={tabs} value={value} onChange={onChange} />
}
