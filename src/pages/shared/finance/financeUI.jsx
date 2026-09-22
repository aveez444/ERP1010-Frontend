// pages/shared/finance/financeUI.jsx
// Shared visual building blocks for every Finance page (components only).
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import banner from '../../../assets/dashboard-banner.png'
import {
  ACCENT, BG, BORDER, CR, DATE_PRESETS, DR, FONT, INK, MUTED, PRIMARY, STATUS, VOUCHER_TYPES, evalAmount, financeBase, fmtAmt, fmtDrCr, fyStartISO, ic, todayISO,
} from './financeCore'

export const Icon = ({ d, size = 16, color = 'currentColor', stroke = 1.8 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={stroke} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    {[].concat(d).map((p, i) => <path key={i} d={p} />)}
  </svg>
)
export function FinanceStyles() {
  return (
    <style>{`
      @import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&display=swap');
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
      .fin-dr { color: ${DR}; }
      .fin-cr { color: ${CR}; }
      @media print {
        .fin-no-print { display: none !important; }
        .fin-root { background: #fff !important; }
        .fin-print-only { display: block !important; }
      }
      .fin-print-only { display: none; }
    `}</style>
  )
}

export function Page({ children }) {
  return (
    <div className="fin-root" style={{ background: BG, minHeight: '100%' }}>
      <FinanceStyles />
      <div style={{ maxWidth: 1360, margin: '0 auto', padding: '4px 4px 60px' }}>{children}</div>
    </div>
  )
}

export function PageBanner({ eyebrow = 'Finance & Accounts', title, subtitle, actions, compact = false }) {
  return (
    <div className="fin-no-print" style={{
      backgroundImage: `linear-gradient(120deg, rgba(11,30,45,0.9), rgba(11,30,45,0.6)), url(${banner})`,
      backgroundSize: 'cover', backgroundPosition: 'center', borderRadius: 16,
      padding: compact ? '20px 26px' : '26px 30px', marginBottom: 20,
      display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 16, flexWrap: 'wrap',
    }}>
      <div style={{ minWidth: 0 }}>
        <p style={{ fontSize: 11.5, fontWeight: 600, letterSpacing: 1, color: 'rgba(255,255,255,.65)', margin: '0 0 5px', textTransform: 'uppercase' }}>{eyebrow}</p>
        <h1 style={{ color: '#fff', fontSize: compact ? 22 : 25, margin: 0, fontWeight: 700, letterSpacing: '-0.3px' }}>{title}</h1>
        {subtitle && <p style={{ color: 'rgba(255,255,255,.8)', fontSize: 13.5, margin: '5px 0 0' }}>{subtitle}</p>}
      </div>
      {actions && <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>{actions}</div>}
    </div>
  )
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

export function StatCard({ label, value, sub, tone, onClick, icon }) {
  const toneColor = { good: '#0a9e6e', bad: '#dc2626', warn: '#b45309' }[tone] || PRIMARY
  return (
    <div onClick={onClick} role={onClick ? 'button' : undefined} tabIndex={onClick ? 0 : undefined}
      onKeyDown={e => { if (onClick && e.key === 'Enter') onClick() }}
      style={{ background: '#fff', border: `1px solid ${BORDER}`, borderRadius: 12, padding: '16px 18px', boxShadow: '0 4px 12px rgba(0,0,0,0.06)', cursor: onClick ? 'pointer' : 'default', minWidth: 0 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
        <p style={{ margin: 0, fontSize: 11.5, color: MUTED, fontWeight: 600, textTransform: 'uppercase', letterSpacing: '.04em' }}>{label}</p>
        {icon && <span style={{ color: '#94a3b8' }}>{icon}</span>}
      </div>
      <p className="fin-num" style={{ margin: '6px 0 0', fontSize: 22, fontWeight: 700, color: toneColor, letterSpacing: '-0.4px', textAlign: 'left', overflow: 'hidden', textOverflow: 'ellipsis' }}>{value}</p>
      {sub && <p style={{ margin: '3px 0 0', fontSize: 12, color: MUTED }}>{sub}</p>}
    </div>
  )
}

export function Grid({ min = 200, gap = 14, children, style }) {
  return <div style={{ display: 'grid', gridTemplateColumns: `repeat(auto-fit, minmax(${min}px, 1fr))`, gap, ...style }}>{children}</div>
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

export function StatusBadge({ status, label }) {
  const s = STATUS[status] || STATUS.DRAFT
  return (
    <span style={{ background: s.bg, color: s.color, padding: '3px 10px', borderRadius: 20, fontSize: 12, fontWeight: 600, display: 'inline-flex', alignItems: 'center', gap: 6, whiteSpace: 'nowrap' }}>
      <span style={{ width: 7, height: 7, borderRadius: '50%', background: s.dot, flexShrink: 0 }} />
      {label || s.label}
    </span>
  )
}

export function TypeBadge({ type }) {
  const t = VOUCHER_TYPES[type] || { label: type, color: MUTED, bg: '#f1f5f9' }
  return <span style={{ background: t.bg, color: t.color, padding: '3px 9px', borderRadius: 6, fontSize: 11.5, fontWeight: 700, whiteSpace: 'nowrap', letterSpacing: '.01em' }}>{t.label}</span>
}

export function Amount({ value, drcr = false, strong = false, blankZero = false, style }) {
  const n = Number(value || 0)
  if (blankZero && Math.abs(n) < 0.005) return <span className="fin-num" style={style} />
  return (
    <span className="fin-num" style={{ fontWeight: strong ? 700 : 500, color: drcr ? (n > 0 ? DR : n < 0 ? CR : MUTED) : undefined, ...style }}>
      {drcr ? fmtDrCr(n) : fmtAmt(n)}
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

export function EmptyState({ title, message, action }) {
  return (
    <div style={{ textAlign: 'center', padding: '44px 20px' }}>
      <div style={{ width: 46, height: 46, borderRadius: 12, background: '#f1f5f9', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', color: '#94a3b8', marginBottom: 12 }}>
        <Icon d={ic.book} size={22} />
      </div>
      <p style={{ margin: 0, fontWeight: 700, color: INK, fontSize: 14.5 }}>{title}</p>
      {message && <p style={{ margin: '5px auto 0', color: MUTED, fontSize: 13, maxWidth: 420 }}>{message}</p>}
      {action && <div style={{ marginTop: 14 }}>{action}</div>}
    </div>
  )
}

export function Alert({ tone = 'error', title, children, onClose }) {
  const t = {
    error: { bg: '#fef2f2', border: '#fecaca', color: '#991b1b' },
    warn: { bg: '#fffbeb', border: '#fde68a', color: '#92400e' },
    info: { bg: '#eff6ff', border: '#bfdbfe', color: '#1e40af' },
    success: { bg: '#ecfdf3', border: '#abefc6', color: '#067647' },
  }[tone]
  return (
    <div role={tone === 'error' ? 'alert' : 'status'} style={{ background: t.bg, border: `1px solid ${t.border}`, color: t.color, borderRadius: 10, padding: '11px 14px', fontSize: 13, display: 'flex', gap: 10, alignItems: 'flex-start', animation: 'fin-fade .2s ease' }}>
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
    if (!open) return
    const onKey = e => { if (e.key === 'Escape') { e.stopPropagation(); onClose?.() } }
    window.addEventListener('keydown', onKey, true)
    return () => window.removeEventListener('keydown', onKey, true)
  }, [open, onClose])
  if (!open) return null
  return createPortal(
    <div className="fin-root" onMouseDown={e => { if (e.target === e.currentTarget) onClose?.() }}
      style={{ position: 'fixed', inset: 0, background: 'rgba(15,23,42,0.45)', zIndex: 1500, display: 'flex', alignItems: 'flex-start', justifyContent: 'center', padding: '6vh 16px', overflowY: 'auto' }}>
      <FinanceStyles />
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

export function ReasonModal({ open, title, subtitle, confirmLabel, danger, onClose, onConfirm }) {
  const [reason, setReason] = useState('')
  const [busy, setBusy] = useState(false)
  useEffect(() => { if (open) setReason('') }, [open])
  const confirm = async () => {
    if (!reason.trim()) return
    setBusy(true)
    try { await onConfirm(reason.trim()) } finally { setBusy(false) }
  }
  return (
    <Modal open={open} title={title} subtitle={subtitle} onClose={onClose} width={480}
      footer={<>
        <button className="fin-btn fin-btn-outline" onClick={onClose}>Back</button>
        <button className={`fin-btn ${danger ? 'fin-btn-danger' : 'fin-btn-primary'}`} disabled={!reason.trim() || busy} onClick={confirm}>{busy ? 'Working…' : confirmLabel}</button>
      </>}>
      <Field label="Reason" required>
        <textarea id="fin-reason" autoFocus className="fin-input" rows={3} value={reason} onChange={e => setReason(e.target.value)}
          onKeyDown={e => { if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) confirm() }} />
      </Field>
    </Modal>
  )
}

export function LedgerPicker({ ledgers, value, onChange, filter, placeholder = 'Type to search ledgers', autoFocus, onCreate, disabled, id, invalid, compact }) {
  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState('')
  const [active, setActive] = useState(0)
  const [rect, setRect] = useState(null)
  const inputRef = useRef(null)
  const listRef = useRef(null)
  const selected = ledgers.find(l => l.id === value)

  const options = useMemo(() => {
    const q = query.trim().toLowerCase()
    return ledgers
      .filter(l => !filter || filter(l))
      .filter(l => !q || l.name.toLowerCase().includes(q) || (l.alias || '').toLowerCase().includes(q) || (l.code || '').toLowerCase().includes(q) || (l.group_name || '').toLowerCase().includes(q))
      .sort((a, b) => {
        const as = a.name.toLowerCase().startsWith(q) ? 0 : 1
        const bs = b.name.toLowerCase().startsWith(q) ? 0 : 1
        return as - bs || a.name.localeCompare(b.name)
      })
      .slice(0, 60)
  }, [ledgers, filter, query])

  const place = () => { if (inputRef.current) setRect(inputRef.current.getBoundingClientRect()) }
  useLayoutEffect(() => {
    if (!open) return
    place()
    const onScroll = () => place()
    window.addEventListener('scroll', onScroll, true)
    window.addEventListener('resize', onScroll)
    return () => { window.removeEventListener('scroll', onScroll, true); window.removeEventListener('resize', onScroll) }
  }, [open])
  useEffect(() => {
    const el = listRef.current?.querySelector(`[data-idx="${active}"]`)
    el?.scrollIntoView({ block: 'nearest' })
  }, [active])

  const choose = l => {
    onChange(l.id, l)
    setOpen(false)
    setQuery('')
  }

  const onKeyDown = e => {
    if (e.key === 'ArrowDown') { e.preventDefault(); setOpen(true); setActive(a => Math.min(a + 1, options.length - 1)) }
    else if (e.key === 'ArrowUp') { e.preventDefault(); setActive(a => Math.max(a - 1, 0)) }
    else if (e.key === 'Enter' && open) {
      if (options[active]) { e.preventDefault(); choose(options[active]) }
    } else if (e.key === 'Escape' && open) { e.stopPropagation(); setOpen(false); setQuery('') }
    else if (e.key === 'Tab' && open && query && options[active]) { choose(options[active]) }
  }

  return (
    <div style={{ position: 'relative', minWidth: 0 }}>
      <input
        id={id} ref={inputRef} className="fin-input" autoFocus={autoFocus} disabled={disabled}
        value={open ? query : (selected?.name || '')}
        placeholder={selected ? selected.name : placeholder}
        onFocus={() => { setOpen(true); setQuery(''); setActive(0) }}
        onChange={e => { setQuery(e.target.value); setActive(0); setOpen(true) }}
        onBlur={() => setTimeout(() => { setOpen(false); setQuery('') }, 150)}
        onKeyDown={onKeyDown}
        role="combobox" aria-expanded={open} aria-autocomplete="list"
        style={{ padding: compact ? '7px 10px' : undefined, fontWeight: selected ? 600 : 400, borderColor: invalid ? '#fca5a5' : undefined }}
        autoComplete="off"
      />
      {open && rect && createPortal(
        <div className="fin-root" style={{
          position: 'fixed', top: Math.min(rect.bottom + 4, window.innerHeight - 280), left: rect.left,
          width: Math.max(rect.width, 340), zIndex: 1600, background: '#fff', border: `1px solid ${BORDER}`,
          borderRadius: 10, boxShadow: '0 12px 32px rgba(15,23,42,0.18)', overflow: 'hidden',
        }} onMouseDown={e => e.preventDefault()}>
          <FinanceStyles />
          <div ref={listRef} role="listbox" style={{ maxHeight: 250, overflowY: 'auto' }}>
            {options.length === 0 && <div style={{ padding: '12px 14px', fontSize: 13, color: MUTED }}>No matching ledger.</div>}
            {options.map((l, i) => (
              <div key={l.id} data-idx={i} role="option" aria-selected={i === active}
                onMouseEnter={() => setActive(i)} onClick={() => choose(l)}
                style={{ padding: '8px 14px', cursor: 'pointer', background: i === active ? '#eff6ff' : '#fff', display: 'flex', justifyContent: 'space-between', gap: 12, borderBottom: '1px solid #f8fafc' }}>
                <div style={{ minWidth: 0 }}>
                  <div style={{ fontSize: 13, fontWeight: 600, color: INK, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{l.name}</div>
                  <div style={{ fontSize: 11.5, color: MUTED }}>{l.group_name}</div>
                </div>
                <span className="fin-num" style={{ fontSize: 12, color: Number(l.balance) > 0 ? DR : Number(l.balance) < 0 ? CR : '#94a3b8', alignSelf: 'center' }}>{fmtDrCr(l.balance)}</span>
              </div>
            ))}
          </div>
          {onCreate && (
            <button type="button" onClick={() => { setOpen(false); onCreate(query) }}
              style={{ width: '100%', textAlign: 'left', padding: '9px 14px', border: 'none', borderTop: `1px solid ${BORDER}`, background: '#f8fafc', color: ACCENT, fontWeight: 600, fontSize: 12.5, cursor: 'pointer', display: 'flex', justifyContent: 'space-between' }}>
              <span>+ Create ledger{query ? ` "${query}"` : ''}</span><span className="fin-kbd">Alt+C</span>
            </button>
          )}
        </div>,
        document.body,
      )}
    </div>
  )
}

export function AmountInput({ value, onChange, placeholder = '0.00', compact, invalid, ...rest }) {
  const [text, setText] = useState(value ?? '')
  const [focused, setFocused] = useState(false)
  const commit = () => {
    const v = evalAmount(text)
    if (v === null) { setText(value ?? ''); return }
    onChange(v)
    setText(v)
  }
  return (
    <input {...rest} className="fin-input fin-num" inputMode="decimal" value={focused ? text : (value ? fmtAmt(value) : '')}
      placeholder={placeholder}
      onFocus={e => { setFocused(true); setText(value ?? ''); requestAnimationFrame(() => e.target.select()) }}
      onChange={e => setText(e.target.value)}
      onBlur={() => { setFocused(false); commit() }}
      onKeyDown={e => { if (e.key === 'Enter') commit(); rest.onKeyDown?.(e) }}
      style={{ textAlign: 'right', padding: compact ? '7px 10px' : undefined, borderColor: invalid ? '#fca5a5' : undefined, ...rest.style }} />
  )
}

const iso = d => d.toLocaleDateString('en-CA')

export function DateRangeBar({ from, to, onChange, single = false, label = 'As on' }) {
  if (single) {
    return (
      <div style={{ display: 'flex', gap: 10, alignItems: 'flex-end', flexWrap: 'wrap' }}>
        <Field label={label} style={{ width: 170 }}>
          <input id="fin-as-of" type="date" className="fin-input" value={to} onChange={e => onChange(from, e.target.value)} />
        </Field>
        <button className="fin-chip" onClick={() => onChange(from, todayISO())}>Today</button>
        <button className="fin-chip" onClick={() => { const s = new Date(fyStartISO()); onChange(from, iso(new Date(s.getFullYear(), 2, 31))) }}>Last FY end</button>
      </div>
    )
  }
  return (
    <div style={{ display: 'flex', gap: 10, alignItems: 'flex-end', flexWrap: 'wrap' }}>
      <Field label="From" style={{ width: 160 }}>
        <input id="fin-from" type="date" className="fin-input" value={from} max={to} onChange={e => onChange(e.target.value, to)} />
      </Field>
      <Field label="To" style={{ width: 160 }}>
        <input id="fin-to" type="date" className="fin-input" value={to} min={from} onChange={e => onChange(from, e.target.value)} />
      </Field>
      <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', paddingBottom: 3 }}>
        {Object.entries(DATE_PRESETS).map(([name, fn]) => {
          const [f, t] = fn()
          const on = f === from && t === to
          return <button key={name} className={`fin-chip ${on ? 'fin-chip-on' : ''}`} onClick={() => onChange(f, t)}>{name}</button>
        })}
      </div>
    </div>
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

export function SetupRequired({ role, navigate }) {
  return (
    <Card>
      <EmptyState
        title="Finance isn't set up for this company yet"
        message={role === 'manager'
          ? 'Setup creates the chart of accounts, tax ledgers, the current financial year and approval rules. It takes a few seconds.'
          : 'Ask a manager to open Finance → Settings and run setup.'}
        action={role === 'manager' && <button className="fin-btn fin-btn-primary" onClick={() => navigate(`${financeBase(role)}/settings`)}>Open Finance settings</button>}
      />
    </Card>
  )
}
