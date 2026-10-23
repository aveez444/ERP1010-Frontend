// pages/shared/finance/CommandPalette.jsx — Ctrl+K on any Finance page: jump to a page, start a voucher, find a voucher or ledger, or ask the books.
import { Suspense, useEffect, useMemo, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { Outlet, useNavigate } from 'react-router-dom'
import { financeApi } from './financeApi'
import { VOUCHER_TYPES, fmtAmt, fmtDate } from './financeCore'
import { buildFinanceNav } from './financeNav'
import PageSkeleton from '../../../components/PageSkeleton'

const INK = '#0f172a'
const MUTED = '#64748b'

function flatten(nav) {
  const out = []
  nav.items.forEach(i => {
    if (i.children) i.children.forEach(c => out.push({ kind: 'page', label: c.label, hint: i.label, path: c.path }))
    else out.push({ kind: 'page', label: i.label, hint: 'Page', path: i.path })
  })
  return out
}

/** Layout route for every Finance page: the page itself plus Ctrl+K (only on Finance pages, not the rest of the ERP). */
export function FinanceShell({ role }) {
  return (
    <>
      <Suspense fallback={<PageSkeleton />}>
        <Outlet />
      </Suspense>
      <CommandPalette role={role} />
    </>
  )
}

export default function CommandPalette({ role }) {
  const navigate = useNavigate()
  const [open, setOpen] = useState(false)
  const [q, setQ] = useState('')
  const [active, setActive] = useState(0)
  const [found, setFound] = useState({ vouchers: [], ledgers: [] })
  const inputRef = useRef(null)
  const listRef = useRef(null)
  const r = role === 'manager' ? 'manager' : 'employee'
  const base = `/${r}/finance`
  const pages = useMemo(() => [
    ...flatten(buildFinanceNav(r)),
    { kind: 'page', label: 'Finance Settings → Automation & AI', hint: 'Settings', path: `${base}/settings?tab=automation` },
    { kind: 'page', label: 'Finance Settings → Users & roles', hint: 'Settings', path: `${base}/settings?tab=users` },
    { kind: 'page', label: 'Ledger seal (tamper check)', hint: 'Audit & integrity', path: `${base}/audit?tab=integrity` },
    { kind: 'page', label: 'Finance Settings → Branches & GSTINs', hint: 'Settings', path: `${base}/settings?tab=branches` },
    { kind: 'page', label: 'Finance Settings → Analysis tags (department, project)', hint: 'Settings', path: `${base}/settings?tab=tags` },
    { kind: 'page', label: 'Finance Settings → Phone & group link code', hint: 'Settings', path: `${base}/settings?tab=phone` },
    { kind: 'page', label: 'Pay suppliers (payment run + bank file)', hint: 'Cheques & bank payments', path: `${base}/payments?tab=pay` },
    { kind: 'page', label: 'Cheque register / print a cheque', hint: 'Cheques & bank payments', path: `${base}/payments?tab=cheques` },
    { kind: 'page', label: 'Stock items', hint: 'Inventory', path: `${base}/inventory?tab=items` },
    { kind: 'page', label: 'Closing stock valuation', hint: 'Inventory', path: `${base}/inventory?tab=valuation` },
    { kind: 'page', label: 'Phone home screen', hint: 'Mobile', path: `${base}/m` },
  ], [r, base])

  useEffect(() => {
    const onKey = e => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        setOpen(o => !o)
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])
  useEffect(() => { if (open) { setQ(''); setActive(0); setFound({ vouchers: [], ledgers: [] }); setTimeout(() => inputRef.current?.focus(), 0) } }, [open])
  useEffect(() => {
    if (!open || q.trim().length < 2) { setFound({ vouchers: [], ledgers: [] }); return }
    const t = setTimeout(() => financeApi.search(q.trim()).then(setFound).catch(() => {}), 180)
    return () => clearTimeout(t)
  }, [q, open])

  const items = useMemo(() => {
    const s = q.trim().toLowerCase()
    const match = p => !s || p.label.toLowerCase().includes(s) || (p.hint || '').toLowerCase().includes(s)
    const pageHits = pages.filter(match).slice(0, s ? 7 : 12)
    const vouchers = found.vouchers.map(v => ({ kind: 'voucher', label: `${v.number} · ${v.party || VOUCHER_TYPES[v.type]?.label || v.type}`,
      hint: `${fmtDate(v.date)} · ₹${fmtAmt(v.amount)}${v.narration ? ` · ${v.narration}` : ''}`, path: `${base}/vouchers/${v.id}` }))
    const ledgers = found.ledgers.map(l => ({ kind: 'ledger', label: l.name, hint: l.group, path: `${base}/ledgers/${l.id}` }))
    const ask = s.length >= 3 ? [{ kind: 'ask', label: `Ask your books: “${q.trim()}”`, hint: 'Answered from the ledger', path: `${base}/ask?q=${encodeURIComponent(q.trim())}` }] : []
    return [...vouchers, ...ledgers, ...pageHits, ...ask]
  }, [q, pages, found, base])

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
  const badge = { page: ['Go to', '#475569', '#f1f5f9'], voucher: ['Voucher', '#026aa2', '#f0f9ff'], ledger: ['Ledger', '#067647', '#ecfdf3'], ask: ['Ask', '#6941c6', '#f4f3ff'] }
  return createPortal(
    <div onMouseDown={e => { if (e.target === e.currentTarget) setOpen(false) }} role="presentation"
      style={{ position: 'fixed', inset: 0, background: 'rgba(15,23,42,0.45)', zIndex: 2500, display: 'flex', justifyContent: 'center', alignItems: 'flex-start', paddingTop: '12vh', fontFamily: "'Inter', 'Segoe UI', sans-serif" }}>
      <div role="dialog" aria-modal="true" aria-label="Search and jump" style={{ width: 'min(640px, 92vw)', background: '#fff', borderRadius: 14, boxShadow: '0 24px 60px rgba(0,0,0,0.3)', overflow: 'hidden' }}>
        <input ref={inputRef} value={q} onChange={e => setQ(e.target.value)} onKeyDown={onKey} aria-label="Search pages, vouchers, ledgers or ask a question"
          placeholder="Search pages, vouchers, ledgers — or type a question…"
          style={{ width: '100%', border: 'none', borderBottom: '1px solid #e2e8f0', padding: '16px 18px', fontSize: 15, outline: 'none', color: INK, boxSizing: 'border-box' }} />
        <div ref={listRef} role="listbox" style={{ maxHeight: 400, overflowY: 'auto' }}>
          {items.length === 0 && <div style={{ padding: 18, fontSize: 13, color: MUTED }}>Nothing found.</div>}
          {items.map((it, i) => {
            const [label, color, bg] = badge[it.kind]
            return (
              <div key={`${it.kind}-${it.path}`} data-idx={i} role="option" aria-selected={i === active} onMouseEnter={() => setActive(i)} onClick={() => go(it)}
                style={{ display: 'flex', gap: 10, alignItems: 'center', padding: '10px 18px', cursor: 'pointer', background: i === active ? '#eff6ff' : '#fff' }}>
                <span style={{ fontSize: 10.5, fontWeight: 700, color, background: bg, padding: '2px 7px', borderRadius: 6, minWidth: 52, textAlign: 'center' }}>{label}</span>
                <span style={{ flex: 1, minWidth: 0 }}>
                  <span style={{ display: 'block', fontSize: 13.5, fontWeight: 600, color: INK, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{it.label}</span>
                  {it.hint && <span style={{ display: 'block', fontSize: 11.5, color: MUTED, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{it.hint}</span>}
                </span>
              </div>
            )
          })}
        </div>
        <div style={{ display: 'flex', gap: 14, padding: '8px 18px', borderTop: '1px solid #e2e8f0', fontSize: 11.5, color: MUTED, background: '#f8fafc' }}>
          <span>↑ ↓ move</span><span>Enter open</span><span>Esc close</span><span style={{ marginLeft: 'auto' }}>Ctrl+K anywhere</span>
        </div>
      </div>
    </div>,
    document.body,
  )
}
