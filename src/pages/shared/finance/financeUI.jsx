// pages/shared/finance/financeUI.jsx
// Finance's visual building blocks (components only). The page frame, banner, cards, tiles, fields, alerts, modals and
// pager are the ERP-wide kit in components/erp/ErpUI.jsx — the Finance design shared by every module — re-exported here.
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import {
  Alert, Card, EmptyState, ErpStyles, Field, Grid, Icon, Modal, Page, PageBanner, PageHeader, Pagination, Spinner, StatCard,
} from '../../../components/erp/ErpUI'
import {
  ACCENT, BORDER, CR, DATE_PRESETS, DR, INK, MUTED, PRIMARY, STATUS, VOUCHER_TYPES, evalAmount, financeBase, fmtAmt, fmtDrCr, fyStartISO, todayISO,
} from './financeCore'

export { Alert, Card, EmptyState, Field, Grid, Icon, Modal, Page, PageBanner, PageHeader, Pagination, Spinner, StatCard }
export const FinanceStyles = ErpStyles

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
