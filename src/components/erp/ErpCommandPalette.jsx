// components/erp/ErpCommandPalette.jsx — Ctrl+K on every ERP page, like Finance's palette: type a few letters, jump to any
// page in the menu. Finance and HR pages keep their own Ctrl+K (they also search vouchers, ledgers and people), so this
// one stays quiet there. The page list is the sidebar's own menu, so people only see pages they may open.
import { useEffect, useMemo, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { useLocation, useNavigate } from 'react-router-dom'
import { FONT, INK, MUTED } from './erpTheme'

const OWN_PALETTE = /^\/(manager|employee)\/(finance|hr)(\/|$)/

function flatten(modules) {
  const out = []
  modules.forEach(m => m.items.forEach(item => {
    if (item.children) item.children.forEach(c => out.push({ label: c.label, hint: `${m.moduleLabel} · ${item.label}`, path: c.path }))
    else out.push({ label: item.label, hint: m.moduleLabel, path: item.path })
  }))
  const seen = new Set()
  return out.filter(p => !p.path.includes(':') && !seen.has(p.path) && seen.add(p.path))
}

export default function ErpCommandPalette({ modules }) {
  const navigate = useNavigate()
  const { pathname } = useLocation()
  const [open, setOpen] = useState(false)
  const [q, setQ] = useState('')
  const [active, setActive] = useState(0)
  const inputRef = useRef(null)
  const listRef = useRef(null)
  const pages = useMemo(() => flatten(modules), [modules])
  const ownPalette = OWN_PALETTE.test(pathname)

  useEffect(() => {
    const onKey = e => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k' && !ownPalette) {
        e.preventDefault()
        setOpen(o => !o)
      }
    }
    const onOpen = () => setOpen(true)
    window.addEventListener('keydown', onKey)
    window.addEventListener('erp-open-palette', onOpen)
    return () => { window.removeEventListener('keydown', onKey); window.removeEventListener('erp-open-palette', onOpen) }
  }, [ownPalette])
  useEffect(() => { if (open) { setQ(''); setActive(0); setTimeout(() => inputRef.current?.focus(), 0) } }, [open])
  useEffect(() => { setOpen(false) }, [pathname])

  const items = useMemo(() => {
    const words = q.trim().toLowerCase().split(/\s+/).filter(Boolean)
    if (!words.length) return pages.slice(0, 14)
    return pages
      .map(p => {
        const hay = `${p.label} ${p.hint}`.toLowerCase()
        if (!words.every(w => hay.includes(w))) return null
        return { ...p, score: p.label.toLowerCase().startsWith(words[0]) ? 0 : p.label.toLowerCase().includes(words[0]) ? 1 : 2 }
      })
      .filter(Boolean)
      .sort((a, b) => a.score - b.score)
      .slice(0, 30)
  }, [q, pages])

  useEffect(() => { setActive(0) }, [q])
  useEffect(() => { listRef.current?.querySelector(`[data-idx="${active}"]`)?.scrollIntoView({ block: 'nearest' }) }, [active])

  if (!open) return null
  const go = it => { setOpen(false); navigate(it.path) }
  const onKey = e => {
    if (e.key === 'ArrowDown') { e.preventDefault(); setActive(a => Math.min(a + 1, items.length - 1)) }
    else if (e.key === 'ArrowUp') { e.preventDefault(); setActive(a => Math.max(a - 1, 0)) }
    else if (e.key === 'Enter' && items[active]) { e.preventDefault(); go(items[active]) }
    else if (e.key === 'Escape') { e.preventDefault(); setOpen(false) }
  }
  return createPortal(
    <div onMouseDown={e => { if (e.target === e.currentTarget) setOpen(false) }} role="presentation"
      style={{ position: 'fixed', inset: 0, background: 'rgba(15,23,42,0.45)', zIndex: 2500, display: 'flex', justifyContent: 'center', alignItems: 'flex-start', paddingTop: '12vh', fontFamily: FONT }}>
      <div role="dialog" aria-modal="true" aria-label="Jump to a page" style={{ width: 'min(640px, 92vw)', background: '#fff', borderRadius: 14, boxShadow: '0 24px 60px rgba(0,0,0,0.3)', overflow: 'hidden' }}>
        <input ref={inputRef} value={q} onChange={e => setQ(e.target.value)} onKeyDown={onKey} aria-label="Search pages"
          placeholder="Jump to… (e.g. purchase orders, new indent, stock ledger)"
          style={{ width: '100%', border: 'none', borderBottom: '1px solid #e2e8f0', padding: '16px 18px', fontSize: 15, outline: 'none', color: INK, boxSizing: 'border-box', fontFamily: FONT }} />
        <div ref={listRef} role="listbox" style={{ maxHeight: 400, overflowY: 'auto' }}>
          {items.length === 0 && <div style={{ padding: 18, fontSize: 13, color: MUTED }}>No page matches “{q}”.</div>}
          {items.map((it, i) => (
            <div key={it.path} data-idx={i} role="option" aria-selected={i === active} onMouseEnter={() => setActive(i)} onClick={() => go(it)}
              style={{ display: 'flex', gap: 10, alignItems: 'center', padding: '10px 18px', cursor: 'pointer', background: i === active ? '#eff6ff' : '#fff' }}>
              <span style={{ fontSize: 10.5, fontWeight: 700, color: '#475569', background: '#f1f5f9', padding: '2px 7px', borderRadius: 6, minWidth: 52, textAlign: 'center' }}>Go to</span>
              <span style={{ flex: 1, minWidth: 0 }}>
                <span style={{ display: 'block', fontSize: 13.5, fontWeight: 600, color: INK, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{it.label}</span>
                <span style={{ display: 'block', fontSize: 11.5, color: MUTED, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{it.hint}</span>
              </span>
            </div>
          ))}
        </div>
        <div style={{ padding: '8px 18px', borderTop: '1px solid #f1f5f9', fontSize: 11.5, color: MUTED, display: 'flex', gap: 14 }}>
          <span>↑ ↓ to move</span><span>Enter to open</span><span>Esc to close</span>
        </div>
      </div>
    </div>,
    document.body,
  )
}
