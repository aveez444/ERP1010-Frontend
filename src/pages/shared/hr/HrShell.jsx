// pages/shared/hr/HrShell.jsx — layout route for every HR page inside the ERP (see hrRoutes.jsx).
// The ERP's own sidebar and top bar stay; this adds what the standalone HR layout gave its pages:
// HR state (HrProvider), toasts, a people search on Ctrl+K and the HR notifications bell.
import { Suspense, useEffect, useRef, useState } from 'react'
import { Outlet, useLocation, useNavigate } from 'react-router-dom'
import { ago, hr, HrProvider, useHr } from './hrCore'
import { HrErrorBoundary, HrLoading } from './hrFallbacks'
import { ic } from './hrIcons'
import { Avatar, Icon, Toaster } from './hrUI'

const toolBtn = {
  display: 'flex', alignItems: 'center', gap: 8, border: '1px solid #e2e8f0', background: '#fff', color: '#475569',
  borderRadius: 8, padding: '6px 10px', fontSize: 12.5, cursor: 'pointer', fontFamily: 'inherit',
}

function Notifications() {
  const { me, reloadMe, base } = useHr()
  const [open, setOpen] = useState(false)
  const [items, setItems] = useState(null)
  const navigate = useNavigate()
  const ref = useRef(null)
  const unread = me?.unread || 0
  useEffect(() => {
    if (!open) return undefined
    hr.get('notifications/').then(setItems).catch(() => setItems([]))
    const close = e => { if (ref.current && !ref.current.contains(e.target)) setOpen(false) }
    document.addEventListener('mousedown', close)
    return () => document.removeEventListener('mousedown', close)
  }, [open])
  useEffect(() => {
    const t = setInterval(reloadMe, 90000)
    return () => clearInterval(t)
  }, [reloadMe])
  const go = async n => {
    setOpen(false)
    if (!n.is_read) { await hr.post('notifications/', { id: n.id }).catch(() => {}); reloadMe() }
    if (n.link) navigate(`${base}/${n.link}`)
  }
  return (
    <div ref={ref} style={{ position: 'relative' }}>
      <button type="button" aria-label={`HR notifications${unread ? ` (${unread} new)` : ''}`} onClick={() => setOpen(o => !o)} style={{ ...toolBtn, position: 'relative' }}>
        <Icon d={ic.bell} size={15} /> HR alerts
        {unread > 0 && <span style={{ background: '#dc2626', color: '#fff', fontSize: 10, fontWeight: 700, borderRadius: 10, padding: '1px 6px' }}>{unread > 99 ? '99+' : unread}</span>}
      </button>
      {open && (
        <div style={{ position: 'absolute', right: 0, top: 40, width: 'min(380px, calc(100vw - 24px))', background: '#fff', border: '1px solid #e2e8f0', borderRadius: 12, boxShadow: '0 16px 40px rgba(15,23,42,.18)', zIndex: 2000, overflow: 'hidden' }}>
          <div style={{ padding: '12px 14px', borderBottom: '1px solid #eef2f6', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <b style={{ fontSize: 14, color: '#122C41' }}>HR notifications</b>
            {unread > 0 && (
              <button type="button" style={{ fontSize: 12.5, color: '#1e88e5', background: 'none', border: 'none', cursor: 'pointer', fontWeight: 600 }}
                onClick={async () => { await hr.post('notifications/', {}); reloadMe(); setItems(x => (x || []).map(n => ({ ...n, is_read: true }))) }}>Mark all read</button>
            )}
          </div>
          <div style={{ maxHeight: 420, overflowY: 'auto' }}>
            {items === null && <p style={{ padding: 18, fontSize: 13, color: '#64748b' }}>Loading…</p>}
            {items?.length === 0 && <p style={{ padding: 18, fontSize: 13, color: '#64748b' }}>Nothing new.</p>}
            {items?.map(n => (
              <button key={n.id} type="button" onClick={() => go(n)} style={{ display: 'block', width: '100%', textAlign: 'left', border: 'none', borderBottom: '1px solid #f1f5f9',
                background: n.is_read ? '#fff' : '#f0f7ff', padding: '10px 14px', cursor: 'pointer', fontFamily: 'inherit' }}>
                <span style={{ display: 'block', fontSize: 13, fontWeight: n.is_read ? 500 : 700, color: '#0f172a' }}>{n.title}</span>
                {n.body && <span style={{ display: 'block', fontSize: 12.5, color: '#475569', marginTop: 2 }}>{n.body}</span>}
                <span style={{ display: 'block', fontSize: 11, color: '#94a3b8', marginTop: 3 }}>{ago(n.created_at)}</span>
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}

const QUICK_PAGES = [['Apply leave', 'leave'], ['My payslips', 'me/pay'], ['Punch attendance', 'attendance'], ['My goals', 'performance'],
  ['Team attendance', 'attendance/team'], ['Payroll runs', 'payroll'], ['Add employee', 'people/new'], ['HR Command Centre', 'dashboard']]

function QuickSearch({ open, setOpen }) {
  const { base } = useHr()
  const [q, setQ] = useState('')
  const [rows, setRows] = useState([])
  const navigate = useNavigate()
  useEffect(() => {
    if (q.trim().length < 2) { setRows([]); return undefined }
    const t = setTimeout(() => hr.get('search/', { q }).then(setRows).catch(() => setRows([])), 200)
    return () => clearTimeout(t)
  }, [q])
  if (!open) return null
  const close = () => { setOpen(false); setQ('') }
  const pages = QUICK_PAGES.filter(([l]) => !q || l.toLowerCase().includes(q.toLowerCase()))
  const rowBtn = { display: 'flex', gap: 10, alignItems: 'center', width: '100%', border: 'none', background: 'none', padding: '8px 12px', borderRadius: 8, cursor: 'pointer', textAlign: 'left', fontFamily: 'inherit' }
  return (
    <div onMouseDown={e => { if (e.target === e.currentTarget) close() }} style={{ position: 'fixed', inset: 0, background: 'rgba(15,23,42,.45)', zIndex: 3500, display: 'flex', justifyContent: 'center', alignItems: 'flex-start', paddingTop: '12vh' }}>
      <div role="dialog" aria-modal="true" aria-label="Search people" style={{ width: 'min(560px, calc(100vw - 24px))', background: '#fff', borderRadius: 14, boxShadow: '0 24px 60px rgba(0,0,0,.3)', overflow: 'hidden' }}>
        <input autoFocus value={q} onChange={e => setQ(e.target.value)} onKeyDown={e => { if (e.key === 'Escape') close() }} placeholder="Search people or jump to an HR page…"
          style={{ width: '100%', border: 'none', borderBottom: '1px solid #e2e8f0', padding: '16px 18px', fontSize: 15, outline: 'none', fontFamily: 'inherit' }} />
        <div style={{ maxHeight: 400, overflowY: 'auto', padding: 6 }}>
          {rows.map(r => (
            <button key={r.id} type="button" style={rowBtn} onClick={() => { close(); navigate(`${base}/people/${r.id}`) }}
              onMouseEnter={e => { e.currentTarget.style.background = '#f1f5f9' }} onMouseLeave={e => { e.currentTarget.style.background = 'none' }}>
              <Avatar name={r.name} photo={r.photo} size={30} />
              <span><b style={{ fontSize: 13.5, color: '#0f172a' }}>{r.name}</b><span style={{ display: 'block', fontSize: 12, color: '#64748b' }}>{r.code} · {r.designation} · {r.department}</span></span>
            </button>
          ))}
          {pages.map(([l, p]) => (
            <button key={p} type="button" style={{ ...rowBtn, fontSize: 13.5, color: '#334155' }} onClick={() => { close(); navigate(`${base}/${p}`) }}
              onMouseEnter={e => { e.currentTarget.style.background = '#f1f5f9' }} onMouseLeave={e => { e.currentTarget.style.background = 'none' }}>
              <Icon d={ic.chevR} size={14} />{l}
            </button>
          ))}
        </div>
      </div>
    </div>
  )
}

function HrFrame() {
  const hrState = useHr()
  const { pathname } = useLocation()
  const [searchOpen, setSearchOpen] = useState(false)
  useEffect(() => {
    const on = e => { if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); setSearchOpen(o => !o) } }
    window.addEventListener('keydown', on)
    return () => window.removeEventListener('keydown', on)
  }, [])
  if (hrState.error) {
    return (
      <div style={{ padding: 32, background: '#fff', border: '1px solid #e2e8f0', borderRadius: 14, maxWidth: 640 }}>
        <h2 style={{ color: '#122C41', margin: 0, fontSize: 18 }}>HR could not load</h2>
        <p style={{ color: '#64748b', margin: '8px 0 0', fontSize: 14 }}>{hrState.error}</p>
      </div>
    )
  }
  return (
    <>
      <div className="hr-no-print" style={{ display: 'flex', justifyContent: 'flex-end', alignItems: 'center', gap: 8, marginBottom: 10, flexWrap: 'wrap' }}>
        {hrState.me?.is_demo && <span style={{ fontSize: 11, fontWeight: 700, background: '#fef3c7', color: '#92400e', padding: '3px 8px', borderRadius: 6 }}>HR DEMO DATA</span>}
        <button type="button" style={toolBtn} onClick={() => setSearchOpen(true)} aria-label="Search people">
          <Icon d={ic.search} size={14} /> Search people
          <kbd style={{ fontSize: 10.5, border: '1px solid #cbd5e1', borderRadius: 4, padding: '0 5px', background: '#f8fafc' }}>Ctrl K</kbd>
        </button>
        <Notifications />
      </div>
      <HrErrorBoundary key={pathname}>
        <Suspense fallback={<HrLoading />}>
          <Outlet />
        </Suspense>
      </HrErrorBoundary>
      <QuickSearch open={searchOpen} setOpen={setSearchOpen} />
      <Toaster />
    </>
  )
}

export default function HrShell({ role }) {
  return (
    <HrProvider role={role === 'manager' ? 'manager' : 'employee'}>
      <HrFrame />
    </HrProvider>
  )
}
