// pages/shared/production/ShopFloorBoard.jsx
//
// Employee/supervisor "board" view: pick a work center, see the queue of
// operations ready for work there, log daily progress or raise a hold.
//
// Usage in router.jsx:
//   { path: 'production/shop-floor', element: <ShopFloorBoard role="employee" /> }   // under /employee
//   { path: 'production/shop-floor', element: <ShopFloorBoard role="manager"  /> }   // under /manager
//
// Talks to apps/production directly:
//   GET  /production/work-centers/
//   GET  /production/operations/?work_center=<id>
//   GET  /production/operations/{id}/
//   GET  /production/orders/{id}/
//   POST /production/operations/{id}/log-progress/
//   POST /production/operations/{id}/hold/
//   POST /production/operations/{id}/holds/{holdId}/resolve/

import { useEffect, useState, useCallback, useRef } from 'react'
import api from '../../../api/axios'

const PRIMARY = '#122C41'
const ACCENT  = '#1e88e5'
const BORDER  = '#e2e8f0'
const FONT    = "'Inter', 'Segoe UI', sans-serif"

const PRODUCTION_BASE = '/production'

const fmt = n => new Intl.NumberFormat('en-IN').format(n ?? 0)

const Icon = ({ d, size = 16, color = 'currentColor' }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d={d} /></svg>
)
const ic = {
  refresh: 'M23 4v6h-6M1 20v-6h6M3.51 9a9 9 0 0 1 14.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0 0 20.49 15',
  clock: 'M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20zM12 6v6l4 2',
  check: 'M20 6L9 17l-5-5',
  x: 'M18 6L6 18M6 6l12 12',
  plus: 'M12 5v14M5 12h14',
  alertTriangle: 'M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0zM12 9v4M12 17h.01',
  alertCircle: 'M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20zM12 8v4M12 16h.01',
  package: 'M16.5 9.4l-9-5.19M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16zM3.27 6.96L12 12.01l8.73-5.05M12 22.08V12',
  lock: 'M19 11H5a2 2 0 0 0-2 2v7a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7a2 2 0 0 0-2-2zM7 11V7a5 5 0 0 1 10 0v4',
  userCheck: 'M16 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8M17 11l2 2 4-4',
}

const STATUS_COLORS = {
  NOT_STARTED: { bg: '#f1f5f9', color: '#475569', dot: '#94a3b8' },
  IN_PROGRESS: { bg: '#fffbe6', color: '#c8860a', dot: '#f0a500' },
  ON_HOLD:     { bg: '#fff0f0', color: '#d12b2b', dot: '#f04040' },
  COMPLETED:   { bg: '#e6fff5', color: '#0a9e6e', dot: '#0fc878' },
}
const STATUS_LABELS = {
  NOT_STARTED: 'Not Started', IN_PROGRESS: 'In Progress', ON_HOLD: 'On Hold', COMPLETED: 'Completed',
}

const HOLD_REASONS = [
  { value: 'MATERIAL_SHORTAGE', label: 'Material Shortage' },
  { value: 'DRAWING_QUERY', label: 'Drawing Query' },
  { value: 'QC_REJECT', label: 'QC Reject / NCR' },
  { value: 'CUSTOMER_HOLD', label: 'Customer Hold' },
  { value: 'MANPOWER', label: 'Manpower Shortage' },
  { value: 'OTHER', label: 'Other' },
]

function StatusBadge({ status, small }) {
  const s = STATUS_COLORS[status] || { bg: '#f1f5f9', color: '#475569', dot: '#94a3b8' }
  return (
    <span style={{
      background: s.bg, color: s.color, padding: small ? '3px 9px' : '4px 12px', borderRadius: 20,
      fontSize: small ? 11 : 12, fontWeight: 600, display: 'inline-flex', alignItems: 'center', gap: 6, whiteSpace: 'nowrap',
    }}>
      <span style={{ width: small ? 6 : 7, height: small ? 6 : 7, borderRadius: '50%', background: s.dot, flexShrink: 0 }} />
      {STATUS_LABELS[status] || status || '—'}
    </span>
  )
}

const card = {
  background: '#fff', border: `1px solid ${BORDER}`, borderRadius: 14,
  padding: '18px 20px', boxShadow: '0 1px 6px rgba(0,0,0,0.05)',
}
const btnPrimary = {
  background: PRIMARY, color: '#fff', border: 'none', padding: '9px 16px', borderRadius: 9,
  fontSize: 13, fontWeight: 700, cursor: 'pointer', fontFamily: FONT,
  display: 'inline-flex', alignItems: 'center', gap: 7,
}
const btnOutline = {
  border: `1.5px solid ${BORDER}`, background: '#fff', color: '#374151', padding: '8px 15px',
  borderRadius: 9, fontSize: 12.5, fontWeight: 600, cursor: 'pointer', fontFamily: FONT,
  display: 'inline-flex', alignItems: 'center', gap: 7,
}
const modalInput = {
  width: '100%', padding: '10px 13px', border: `1.5px solid ${BORDER}`, borderRadius: 8,
  fontSize: 13.5, fontFamily: FONT, color: '#111827', background: '#fff', boxSizing: 'border-box',
}

function FieldGroup({ label, children }) {
  return (
    <div style={{ marginBottom: 14 }}>
      <label style={{ fontSize: 11, fontWeight: 600, color: '#9ca3af', letterSpacing: '.05em', textTransform: 'uppercase', display: 'block', marginBottom: 6 }}>{label}</label>
      {children}
    </div>
  )
}

function ModalShell({ title, onClose, children, maxWidth = 460 }) {
  return (
    <div style={{ position: 'fixed', inset: 0, background: 'rgba(15,23,42,.5)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000, backdropFilter: 'blur(4px)', padding: 16 }}>
      <div style={{ background: '#fff', borderRadius: 16, width: '100%', maxWidth, boxShadow: '0 20px 56px rgba(0,0,0,.18)', maxHeight: '90vh', overflowY: 'auto' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '18px 22px', borderBottom: `1px solid #f3f4f6` }}>
          <h2 style={{ margin: 0, fontSize: 16.5, fontWeight: 700, color: PRIMARY }}>{title}</h2>
          <button onClick={onClose} style={{ width: 30, height: 30, borderRadius: 8, border: `1.5px solid ${BORDER}`, background: '#fff', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <Icon d={ic.x} size={14} color="#6b7280" />
          </button>
        </div>
        <div style={{ padding: '20px 22px' }}>{children}</div>
      </div>
    </div>
  )
}

function Toast({ toast }) {
  if (!toast) return null
  const tone = toast.type === 'error' ? { bg: '#fef2f2', color: '#dc2626', border: '#fecaca' } : { bg: '#f0fdf4', color: '#16a34a', border: '#bbf7d0' }
  return (
    <div style={{
      position: 'fixed', bottom: 24, right: 24, background: tone.bg, color: tone.color,
      border: `1.5px solid ${tone.border}`, borderRadius: 10, padding: '12px 18px', fontSize: 13.5,
      fontWeight: 600, fontFamily: FONT, boxShadow: '0 8px 24px rgba(0,0,0,.12)', zIndex: 1200,
    }}>
      {toast.message}
    </div>
  )
}

async function fetchAllPages(url, params) {
  let next = url
  let cfg = { params }
  const results = []
  while (next) {
    const res = await api.get(next, cfg)
    const data = res.data
    results.push(...(Array.isArray(data) ? data : data.results || []))
    next = Array.isArray(data) ? null : data.next
    cfg = undefined
  }
  return results
}

// ════════════════════════════════════════════════════════════════════════════
// MAIN COMPONENT
// ════════════════════════════════════════════════════════════════════════════

export default function ShopFloorBoard({ role = 'employee' }) {
  const [workCenters, setWorkCenters] = useState([])
  const [activeWC, setActiveWC] = useState(null)
  const [operations, setOperations] = useState([])
  const [loadingWC, setLoadingWC] = useState(true)
  const [loadingOps, setLoadingOps] = useState(false)
  const [error, setError] = useState(null)
  const [toast, setToast] = useState(null)

  const [logModalOp, setLogModalOp] = useState(null)
  const [holdModalOp, setHoldModalOp] = useState(null)
  const [assignModalWC, setAssignModalWC] = useState(null)

  const toastTimer = useRef(null)
  const showToast = (message, type = 'success') => {
    clearTimeout(toastTimer.current)
    setToast({ message, type })
    toastTimer.current = setTimeout(() => setToast(null), 3200)
  }

  const canManageHolds = role === 'manager'
  const activeWcObj = workCenters.find(w => w.id === activeWC)

  const loadWorkCenters = useCallback(() => {
    setLoadingWC(true)
    api.get(`${PRODUCTION_BASE}/work-centers/`)
      .then(async r => {
        const list = (Array.isArray(r.data) ? r.data : r.data.results || []).filter(w => w.is_active)
        setWorkCenters(list)
        if (list.length && !activeWC) setActiveWC(list[0].id)
      })
      .catch(e => { console.error(e); setError('Could not load work centers.') })
      .finally(() => setLoadingWC(false))
  }, [])

  useEffect(() => { loadWorkCenters() }, [loadWorkCenters])

  const loadOperations = useCallback(async (wcId) => {
    if (!wcId) return
    setLoadingOps(true)
    setError(null)
    try {
      const all = await fetchAllPages(`${PRODUCTION_BASE}/operations/`, { work_center: wcId })
      const open = all.filter(op => op.status !== 'COMPLETED').sort((a, b) => a.sequence - b.sequence)
      setOperations(open)
    } catch (e) {
      console.error(e)
      setError('Could not load the operation queue for this station.')
    } finally {
      setLoadingOps(false)
    }
  }, [])

  useEffect(() => { if (activeWC) loadOperations(activeWC) }, [activeWC])

  const refresh = () => activeWC && loadOperations(activeWC)

  const handleLogProgress = async (op, payload) => {
    try {
      await api.post(`${PRODUCTION_BASE}/operations/${op.id}/log-progress/`, payload)
      showToast('Progress logged.')
      setLogModalOp(null)
      refresh()
    } catch (e) {
      showToast(e.response?.data?.detail || 'Could not log progress.', 'error')
    }
  }

  const handleRaiseHold = async (op, payload) => {
    try {
      await api.post(`${PRODUCTION_BASE}/operations/${op.id}/hold/`, payload)
      showToast('Hold raised.')
      setHoldModalOp(null)
      refresh()
    } catch (e) {
      if (e.response?.status === 403) showToast("You don't have permission to raise a hold.", 'error')
      else showToast(e.response?.data?.detail || 'Could not raise hold.', 'error')
    }
  }

  const handleResolveHold = async (op) => {
    if (!op.open_hold) return
    if (!window.confirm(`Resolve the open hold on "${op.name}"?`)) return
    try {
      await api.post(`${PRODUCTION_BASE}/operations/${op.id}/holds/${op.open_hold.id}/resolve/`)
      showToast('Hold resolved.')
      refresh()
    } catch (e) {
      if (e.response?.status === 403) showToast("You don't have permission to resolve holds.", 'error')
      else showToast(e.response?.data?.detail || 'Could not resolve hold.', 'error')
    }
  }

  return (
    <div style={{ fontFamily: FONT, background: '#f8fafc', minHeight: '100vh' }}>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&display=swap');
        * { box-sizing: border-box; }
        @keyframes spin { to { transform: rotate(360deg); } }
        input:focus, select:focus, textarea:focus { outline:none; border-color:${ACCENT} !important; box-shadow:0 0 0 3px ${ACCENT}18 !important; }
        input, select, textarea { font-family:${FONT} !important; }
        .btn-primary:hover { background:#1a3f5c !important; }
        .btn-primary:disabled { opacity:.55; cursor:not-allowed; }
        .btn-outline:hover:not(:disabled) { background:#f1f5f9 !important; }
        .btn-outline:disabled { opacity:.5; cursor:not-allowed; }
        .btn-danger { background:#dc2626; color:#fff; border:none; padding:8px 15px; border-radius:9px; font-size:12.5px; font-weight:600; cursor:pointer; font-family:${FONT}; display:inline-flex; align-items:center; gap:7px; }
        .btn-danger:hover { background:#b91c1c; }
        .tab-btn { transition: all .15s; }
        .tab-btn:hover:not(.active) { background:#f1f5f9 !important; color:#374151 !important; }
        .op-card { transition: box-shadow .15s, transform .15s; }
        .op-card:hover { box-shadow: 0 4px 16px rgba(0,0,0,.08); }
      `}</style>

      <div style={{ maxWidth: 1320, margin: '0 auto', padding: '24px 20px 60px' }}>

        {/* ── HEADER ── */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 18 }}>
          <div>
            <h1 style={{ margin: 0, fontSize: 21, fontWeight: 700, color: PRIMARY }}>Shop Floor Board</h1>
            <p style={{ margin: '4px 0 0', fontSize: 13, color: '#6b7280' }}>Pick a station, log today's work, flag anything stuck.</p>
          </div>
          <button className="btn-outline" style={btnOutline} onClick={refresh} disabled={loadingOps}>
            <Icon d={ic.refresh} size={14} color="#6b7280" /> Refresh
          </button>
        </div>

        {/* ── STATION TABS ── */}
        {loadingWC ? (
          <TabLoading label="Loading stations..." />
        ) : workCenters.length === 0 ? (
          <EmptyState icon={ic.package} text="No active work centers configured yet." />
        ) : (
          <div style={{ display: 'flex', gap: 4, marginBottom: 18, background: '#fff', border: `1px solid ${BORDER}`, borderRadius: 12, padding: 6, overflowX: 'auto' }}>
            {workCenters.map(wc => (
              <button
                key={wc.id}
                className={`tab-btn${activeWC === wc.id ? ' active' : ''}`}
                onClick={() => setActiveWC(wc.id)}
                style={{
                  display: 'flex', alignItems: 'center', gap: 7, padding: '9px 16px', borderRadius: 8,
                  border: 'none', background: activeWC === wc.id ? PRIMARY : 'transparent',
                  color: activeWC === wc.id ? '#fff' : '#6b7280', fontSize: 13, fontWeight: 600,
                  cursor: 'pointer', fontFamily: FONT, whiteSpace: 'nowrap',
                }}
              >
                {wc.name}
                {activeWC === wc.id && (
                  <span style={{ background: 'rgba(255,255,255,.18)', borderRadius: 20, padding: '1px 8px', fontSize: 11.5 }}>
                    {operations.length}
                  </span>
                )}
              </button>
            ))}
          </div>
        )}

        {/* ── STATION INFO & ASSIGN OPERATOR ── */}
        {activeWcObj && (
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', background: '#fff', border: `1px solid ${BORDER}`, borderRadius: 12, padding: '12px 18px', marginBottom: 18, flexWrap: 'wrap', gap: 10 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
              <div style={{ fontWeight: 700, color: PRIMARY, fontSize: 14 }}>
                {activeWcObj.name} <span style={{ color: '#6b7280', fontWeight: 500 }}>({activeWcObj.code})</span>
              </div>
              <div style={{ fontSize: 12.5, color: '#6b7280' }}>
                Assigned Operator(s):{' '}
                <span style={{ fontWeight: 600, color: PRIMARY }}>
                  {activeWcObj.operators?.length > 0
                    ? activeWcObj.operators.map(o => o.username).join(', ')
                    : 'None assigned'}
                </span>
              </div>
            </div>
            {role === 'manager' && (
              <button className="btn-outline" style={{ ...btnOutline, borderColor: ACCENT, color: ACCENT }} onClick={() => setAssignModalWC(activeWcObj)}>
                <Icon d={ic.userCheck} size={14} color={ACCENT} /> Assign Operator
              </button>
            )}
          </div>
        )}

        {/* ── QUEUE ── */}
        {loadingOps ? (
          <TabLoading label="Loading queue..." />
        ) : error ? (
          <TabError message={error} />
        ) : operations.length === 0 ? (
          <EmptyState icon={ic.check} text="Nothing queued at this station right now." />
        ) : (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(320px, 1fr))', gap: 14 }}>
            {operations.map(op => (
              <OperationCard
                key={op.id}
                op={op}
                canManageHolds={canManageHolds}
                onLogProgress={() => setLogModalOp(op)}
                onRaiseHold={() => setHoldModalOp(op)}
                onResolveHold={() => handleResolveHold(op)}
              />
            ))}
          </div>
        )}
      </div>

      {logModalOp && (
        <LogProgressModal op={logModalOp} onClose={() => setLogModalOp(null)} onSubmit={payload => handleLogProgress(logModalOp, payload)} />
      )}
      {holdModalOp && (
        <RaiseHoldModal op={holdModalOp} onClose={() => setHoldModalOp(null)} onSubmit={payload => handleRaiseHold(holdModalOp, payload)} />
      )}
      {assignModalWC && (
        <AssignOperatorModal
          workCenter={assignModalWC}
          onClose={() => setAssignModalWC(null)}
          onAssigned={() => loadWorkCenters()}
          showToast={showToast}
        />
      )}

      <Toast toast={toast} />
    </div>
  )
}

function OperationCard({ op, canManageHolds, onLogProgress, onRaiseHold, onResolveHold }) {
  const blocked = op.depends_on && op.depends_on_status !== 'COMPLETED'
  const onHold = op.status === 'ON_HOLD'
  const pct = op.planned_qty > 0 ? Math.min(100, (Number(op.completed_qty) / Number(op.planned_qty)) * 100) : 0

  return (
    <div className="op-card" style={{ ...card, padding: '16px 18px', opacity: blocked ? 0.7 : 1 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 8 }}>
        <div>
          <div style={{ fontSize: 11, fontWeight: 600, color: '#9ca3af', letterSpacing: '.03em' }}>
            <span style={{ fontFamily: 'monospace', color: ACCENT }}>{op.production_order_number}</span>
            {op.unit_serial ? ` · ${op.unit_serial}` : ''}
          </div>
          <div style={{ fontSize: 14.5, fontWeight: 700, color: PRIMARY, marginTop: 2 }}>
            {op.sequence}. {op.name}
          </div>
          {op.item_name && <div style={{ fontSize: 12, color: '#6b7280', marginTop: 1 }}>{op.item_name}</div>}
        </div>
        <StatusBadge status={op.status} small />
      </div>

      {op.depends_on && (
        <div style={{
          display: 'flex', alignItems: 'center', gap: 6, fontSize: 12, fontWeight: 600, marginBottom: 10,
          color: blocked ? '#c2660a' : '#16a34a',
        }}>
          <Icon d={blocked ? ic.lock : ic.check} size={13} color={blocked ? '#c2660a' : '#16a34a'} />
          {blocked
            ? `Waiting on "${op.depends_on_name}" (${STATUS_LABELS[op.depends_on_status] || op.depends_on_status})`
            : `Predecessor "${op.depends_on_name}" completed`}
        </div>
      )}

      {onHold && op.open_hold && (
        <div style={{
          display: 'flex', alignItems: 'flex-start', gap: 8, background: '#fef2f2', border: '1px solid #fecaca',
          borderRadius: 8, padding: '8px 10px', marginBottom: 10,
        }}>
          <Icon d={ic.alertTriangle} size={14} color="#dc2626" />
          <div style={{ flex: 1 }}>
            <div style={{ fontSize: 12.5, fontWeight: 700, color: '#dc2626' }}>
              {op.open_hold.reason?.replaceAll('_', ' ') || 'On hold'}
            </div>
            {op.open_hold.notes && <div style={{ fontSize: 12, color: '#7f1d1d', marginTop: 2 }}>{op.open_hold.notes}</div>}
          </div>
          {canManageHolds && (
            <button className="btn-outline" style={{ ...btnOutline, padding: '4px 10px', fontSize: 11.5 }} onClick={onResolveHold}>
              Resolve
            </button>
          )}
        </div>
      )}

      <div style={{ marginBottom: 12 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, color: '#6b7280', marginBottom: 4 }}>
          <span>{fmt(op.completed_qty)} / {fmt(op.planned_qty)} qty</span>
          <span>{fmt(op.actual_hours)} / {fmt(op.planned_hours)} hrs</span>
        </div>
        <div style={{ height: 6, background: '#f1f5f9', borderRadius: 99, overflow: 'hidden' }}>
          <div style={{ height: '100%', width: `${pct}%`, background: STATUS_COLORS[op.status]?.dot || PRIMARY, borderRadius: 99 }} />
        </div>
      </div>

      <div style={{ display: 'flex', gap: 8 }}>
        <button
          className="btn-primary" style={{ ...btnPrimary, flex: 1, justifyContent: 'center', padding: '8px 12px', fontSize: 12.5 }}
          disabled={blocked || onHold}
          onClick={onLogProgress}
        >
          <Icon d={ic.clock} size={13} color="#fff" /> Log Progress
        </button>
        <button
          className="btn-outline" style={{ ...btnOutline, padding: '8px 12px', fontSize: 12.5 }}
          disabled={onHold || blocked}
          onClick={onRaiseHold}
        >
          <Icon d={ic.plus} size={13} color="#374151" /> Hold
        </button>
      </div>
    </div>
  )
}

function LogProgressModal({ op, onClose, onSubmit }) {
  const today = new Date().toISOString().slice(0, 10)
  const [date, setDate] = useState(today)
  const [hours, setHours] = useState('')
  const [qtyDone, setQtyDone] = useState('')
  const [qtyRejected, setQtyRejected] = useState('0')
  const [notes, setNotes] = useState('')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState(null)

  const remaining = Math.max(0, Number(op.planned_qty) - Number(op.completed_qty))

  const handleSave = async () => {
    if (!date) { setError('Date is required.'); return }
    if (hours === '' || Number(hours) < 0) { setError('Hours logged is required.'); return }
    setSaving(true)
    setError(null)
    try {
      await onSubmit({
        date,
        hours_logged: Number(hours),
        qty_completed_today: Number(qtyDone || 0),
        qty_rejected_today: Number(qtyRejected || 0),
        notes,
      })
    } catch (e) {
      setError('Could not log progress.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <ModalShell title={`Log Progress — ${op.name}`} onClose={onClose}>
      <div style={{ fontSize: 12.5, color: '#6b7280', marginBottom: 14 }}>
        {fmt(remaining)} of {fmt(op.planned_qty)} remaining. Completing the full planned quantity auto-closes this operation.
      </div>
      <FieldGroup label="Date">
        <input type="date" value={date} onChange={e => setDate(e.target.value)} style={modalInput} />
      </FieldGroup>
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 10 }}>
        <FieldGroup label="Hours Logged">
          <input type="number" min="0" step="0.5" value={hours} onChange={e => setHours(e.target.value)} placeholder="8.0" style={modalInput} />
        </FieldGroup>
        <FieldGroup label="Qty Completed">
          <input type="number" min="0" value={qtyDone} onChange={e => setQtyDone(e.target.value)} placeholder="0" style={modalInput} />
        </FieldGroup>
        <FieldGroup label="Qty Rejected">
          <input type="number" min="0" value={qtyRejected} onChange={e => setQtyRejected(e.target.value)} style={modalInput} />
        </FieldGroup>
      </div>
      <FieldGroup label="Notes (optional)">
        <textarea value={notes} onChange={e => setNotes(e.target.value)} style={{ ...modalInput, height: 70, resize: 'vertical' }} />
      </FieldGroup>
      {error && <div style={{ color: '#dc2626', fontSize: 13, marginBottom: 12 }}>{error}</div>}
      <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, marginTop: 8 }}>
        <button className="btn-outline" style={btnOutline} onClick={onClose}>Cancel</button>
        <button className="btn-primary" style={btnPrimary} disabled={saving} onClick={handleSave}>
          {saving ? 'Saving...' : 'Log Progress'}
        </button>
      </div>
    </ModalShell>
  )
}

function RaiseHoldModal({ op, onClose, onSubmit }) {
  const [reason, setReason] = useState(HOLD_REASONS[0].value)
  const [notes, setNotes] = useState('')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState(null)

  const handleSave = async () => {
    setSaving(true)
    setError(null)
    try {
      await onSubmit({ reason, notes, ncr_id: null })
    } catch (e) {
      setError('Could not raise hold.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <ModalShell title={`Raise Hold — ${op.name}`} onClose={onClose}>
      <FieldGroup label="Reason">
        <select value={reason} onChange={e => setReason(e.target.value)} style={modalInput}>
          {HOLD_REASONS.map(r => <option key={r.value} value={r.value}>{r.label}</option>)}
        </select>
      </FieldGroup>
      <FieldGroup label="Notes (optional)">
        <textarea value={notes} onChange={e => setNotes(e.target.value)} placeholder="What's blocking this operation?" style={{ ...modalInput, height: 80, resize: 'vertical' }} />
      </FieldGroup>
      {error && <div style={{ color: '#dc2626', fontSize: 13, marginBottom: 12 }}>{error}</div>}
      <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, marginTop: 8 }}>
        <button className="btn-outline" style={btnOutline} onClick={onClose}>Cancel</button>
        <button className="btn-danger" disabled={saving} onClick={handleSave}>
          {saving ? 'Raising...' : 'Raise Hold'}
        </button>
      </div>
    </ModalShell>
  )
}

function TabLoading({ label }) {
  return (
    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 10, padding: 60, color: '#94a3b8' }}>
      <div style={{ width: 18, height: 18, border: `2px solid ${BORDER}`, borderTopColor: PRIMARY, borderRadius: '50%', animation: 'spin .8s linear infinite' }} />
      {label}
    </div>
  )
}
function TabError({ message }) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 10, padding: 60, color: '#dc2626' }}>
      <Icon d={ic.alertCircle} size={28} color="#dc2626" />
      <span style={{ fontSize: 13.5 }}>{message || 'Something went wrong.'}</span>
    </div>
  )
}
function EmptyState({ icon, text }) {
  return (
    <div style={{ ...card, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 10, padding: '48px 20px', color: '#9ca3af' }}>
      <Icon d={icon} size={26} color="#cbd5e1" />
      <span style={{ fontSize: 13.5 }}>{text}</span>
    </div>
  )
}

function AssignOperatorModal({ workCenter, onClose, onAssigned, showToast }) {
  const [users, setUsers] = useState([])
  const [selectedUser, setSelectedUser] = useState('')
  const [loadingUsers, setLoadingUsers] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState(null)

  useEffect(() => {
    api.get('/accounts/users/?role=all')
      .then(res => {
        const list = res.data?.results || res.data || []
        setUsers(list)
        if (list.length) setSelectedUser(list[0].id)
      })
      .catch(err => {
        console.error(err)
        setError('Could not load users.')
      })
      .finally(() => setLoadingUsers(false))
  }, [])

  const handleAssign = async () => {
    if (!selectedUser) return
    setSaving(true)
    setError(null)
    try {
      await api.post(`${PRODUCTION_BASE}/work-centers/${workCenter.id}/assign-operator/`, {
        user_id: selectedUser,
      })
      showToast('Operator assigned successfully!')
      onAssigned()
      onClose()
    } catch (err) {
      setError(err.response?.data?.detail || 'Could not assign operator.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <ModalShell title={`Assign Operator — ${workCenter.name}`} onClose={onClose}>
      <div style={{ fontSize: 12.5, color: '#6b7280', marginBottom: 14 }}>
        Assign a user to <strong>{workCenter.name} ({workCenter.code})</strong>. Open operations at this station will appear in their "My Tasks" queue.
      </div>
      <FieldGroup label="Currently Assigned Operator(s)">
        <div style={{ fontSize: 13, fontWeight: 600, color: PRIMARY }}>
          {workCenter.operators?.length > 0
            ? workCenter.operators.map(o => o.username).join(', ')
            : 'No operator assigned yet'}
        </div>
      </FieldGroup>
      <FieldGroup label="Select Operator User">
        {loadingUsers ? (
          <div style={{ fontSize: 13, color: '#6b7280' }}>Loading user accounts...</div>
        ) : (
          <select value={selectedUser} onChange={e => setSelectedUser(e.target.value)} style={modalInput}>
            {users.map(u => (
              <option key={u.id} value={u.id}>
                {u.username} {u.email ? `(${u.email})` : ''} {u.role ? `— ${u.role}` : ''}
              </option>
            ))}
          </select>
        )}
      </FieldGroup>
      {error && <div style={{ color: '#dc2626', fontSize: 13, marginBottom: 12 }}>{error}</div>}
      <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, marginTop: 8 }}>
        <button className="btn-outline" style={btnOutline} onClick={onClose}>Cancel</button>
        <button className="btn-primary" style={btnPrimary} disabled={saving || loadingUsers} onClick={handleAssign}>
          {saving ? 'Assigning...' : 'Assign Operator'}
        </button>
      </div>
    </ModalShell>
  )
}
