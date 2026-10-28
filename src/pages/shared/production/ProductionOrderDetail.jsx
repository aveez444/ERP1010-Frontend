// pages/shared/production/ProductionOrderDetail.jsx
//
// Unit-level detail for one ProductionOrder: routing/operations, the daily
// confirmation audit trail, documents, and sub-orders (if any).
//
// Usage in router.jsx:
//   { path: 'production/orders/:id', element: <ProductionOrderDetail role="manager"  /> }  // under /manager
//   { path: 'production/orders/:id', element: <ProductionOrderDetail role="employee" /> }  // under /employee
//
// Talks to apps/production:
//   GET  /production/orders/{id}/                 (ProductionOrderDetailSerializer — operations + sub_orders nested)
//   POST /production/operations/{id}/log-progress/
//   POST /production/operations/{id}/hold/
//   POST /production/operations/{id}/holds/{holdId}/resolve/
//   GET  /production/documents/?production_order={id}
//   POST /production/documents/                    (multipart)

import { useEffect, useState, useCallback, useMemo } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import api from '../../../api/axios'

const PRIMARY = '#122C41'
const ACCENT  = '#1e88e5'
const BORDER  = '#e2e8f0'
const FONT    = "'Inter', 'Segoe UI', sans-serif"
const PRODUCTION_BASE = '/production'

const fmt = n => new Intl.NumberFormat('en-IN').format(n ?? 0)
const fmtDate = d => d ? new Date(d).toLocaleDateString() : '—'
const fmtDateTime = d => d ? new Date(d).toLocaleString() : '—'

const Icon = ({ d, size = 16, color = 'currentColor' }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d={d} /></svg>
)
const ic = {
  arrowLeft: 'M19 12H5M12 19l-7-7 7-7',
  layers: 'M12 2l9 5-9 5-9-5 9-5zM3 12l9 5 9-5M3 17l9 5 9-5',
  clock: 'M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20zM12 6v6l4 2',
  file: 'M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8zM14 2v6h6',
  archive: 'M21 8v13H3V8M1 3h22v5H1zM10 12h4',
  check: 'M20 6L9 17l-5-5',
  x: 'M18 6L6 18M6 6l12 12',
  plus: 'M12 5v14M5 12h14',
  alertTriangle: 'M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0zM12 9v4M12 17h.01',
  alertCircle: 'M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20zM12 8v4M12 16h.01',
  lock: 'M19 11H5a2 2 0 0 0-2 2v7a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7a2 2 0 0 0-2-2zM7 11V7a5 5 0 0 1 10 0v4',
  upload: 'M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M17 8l-5-5-5 5M12 3v12',
  download: 'M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M7 10l5 5 5-5M12 15V3',
  refresh: 'M23 4v6h-6M1 20v-6h6M3.51 9a9 9 0 0 1 14.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0 0 20.49 15',
}

const STATUS_COLORS = {
  PLANNING: { bg: '#fffbe6', color: '#c8860a', dot: '#f0a500' },
  RELEASED: { bg: '#eff6ff', color: '#2563eb', dot: '#3b82f6' },
  IN_PROGRESS: { bg: '#fffbe6', color: '#c8860a', dot: '#f0a500' },
  ON_HOLD: { bg: '#fff0f0', color: '#d12b2b', dot: '#f04040' },
  COMPLETED: { bg: '#e6fff5', color: '#0a9e6e', dot: '#0fc878' },
  NOT_STARTED: { bg: '#f1f5f9', color: '#475569', dot: '#94a3b8' },
}
const STATUS_LABELS = {
  PLANNING: 'Planning', RELEASED: 'Released', IN_PROGRESS: 'In Progress',
  ON_HOLD: 'On Hold', COMPLETED: 'Completed', NOT_STARTED: 'Not Started',
}

const HOLD_REASONS = [
  { value: 'MATERIAL_SHORTAGE', label: 'Material Shortage' },
  { value: 'DRAWING_QUERY', label: 'Drawing Query' },
  { value: 'QC_REJECT', label: 'QC Reject' },
  { value: 'MACHINE_BREAKDOWN', label: 'Machine Breakdown' },
  { value: 'MANPOWER_SHORTAGE', label: 'Manpower Shortage' },
  { value: 'OTHER', label: 'Other' },
]
const DOC_TYPES = [
  { value: 'MTC', label: 'Material Test Certificate' },
  { value: 'NDE_REPORT', label: 'NDE Report' },
  { value: 'WELD_LOG', label: 'Weld Log' },
  { value: 'PHOTO', label: 'Progress Photo' },
  { value: 'DRAWING', label: 'Drawing' },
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

const card = { background: '#fff', border: `1px solid ${BORDER}`, borderRadius: 14, padding: '20px 22px', boxShadow: '0 1px 6px rgba(0,0,0,0.05)' }
const btnPrimary = { background: PRIMARY, color: '#fff', border: 'none', padding: '9px 16px', borderRadius: 9, fontSize: 13, fontWeight: 700, cursor: 'pointer', fontFamily: FONT, display: 'inline-flex', alignItems: 'center', gap: 7 }
const btnOutline = { border: `1.5px solid ${BORDER}`, background: '#fff', color: '#374151', padding: '8px 15px', borderRadius: 9, fontSize: 12.5, fontWeight: 600, cursor: 'pointer', fontFamily: FONT, display: 'inline-flex', alignItems: 'center', gap: 7 }
const modalInput = { width: '100%', padding: '10px 13px', border: `1.5px solid ${BORDER}`, borderRadius: 8, fontSize: 13.5, fontFamily: FONT, color: '#111827', background: '#fff', boxSizing: 'border-box' }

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
    <div style={{ position: 'fixed', bottom: 24, right: 24, background: tone.bg, color: tone.color, border: `1.5px solid ${tone.border}`, borderRadius: 10, padding: '12px 18px', fontSize: 13.5, fontWeight: 600, fontFamily: FONT, boxShadow: '0 8px 24px rgba(0,0,0,.12)', zIndex: 1200 }}>
      {toast.message}
    </div>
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
function EmptyHint({ text }) {
  return <div style={{ padding: '24px 0', textAlign: 'center', color: '#9ca3af', fontSize: 13 }}>{text}</div>
}

// ════════════════════════════════════════════════════════════════════════════
// MAIN COMPONENT
// ════════════════════════════════════════════════════════════════════════════

export default function ProductionOrderDetail({ role = 'employee' }) {
  const { id } = useParams()
  const navigate = useNavigate()
  const [order, setOrder] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [activeTab, setActiveTab] = useState('routing')
  const [toast, setToast] = useState(null)

  const [logModalOp, setLogModalOp] = useState(null)
  const [holdModalOp, setHoldModalOp] = useState(null)

  const canManageHolds = role === 'manager'
  const backPath = role === 'manager' ? '/manager/production/orders' : '/employee/production/orders'

  const showToast = (message, type = 'success') => {
    setToast({ message, type })
    setTimeout(() => setToast(null), 3200)
  }

  const loadOrder = useCallback(() => {
    setLoading(true)
    setError(null)
    api.get(`${PRODUCTION_BASE}/orders/${id}/`)
      .then(r => setOrder(r.data))
      .catch(e => { console.error(e); setError('Could not load this production order.') })
      .finally(() => setLoading(false))
  }, [id])

  useEffect(() => { loadOrder() }, [loadOrder])

  const handleLogProgress = async (op, payload) => {
    try {
      await api.post(`${PRODUCTION_BASE}/operations/${op.id}/log-progress/`, payload)
      showToast('Progress logged.')
      setLogModalOp(null)
      loadOrder()
    } catch (e) {
      showToast(e.response?.data?.detail || 'Could not log progress.', 'error')
    }
  }
  const handleRaiseHold = async (op, payload) => {
    try {
      await api.post(`${PRODUCTION_BASE}/operations/${op.id}/hold/`, payload)
      showToast('Hold raised.')
      setHoldModalOp(null)
      loadOrder()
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
      loadOrder()
    } catch (e) {
      if (e.response?.status === 403) showToast("You don't have permission to resolve holds.", 'error')
      else showToast(e.response?.data?.detail || 'Could not resolve hold.', 'error')
    }
  }

  const [releasing, setReleasing] = useState(false)
  const [populating, setPopulating] = useState(false)

  const handleReleaseOrder = async () => {
    setReleasing(true)
    try {
      await api.post(`${PRODUCTION_BASE}/orders/${id}/release/`)
      showToast(`Order ${order.production_order_number} released to shop floor!`)
      loadOrder()
    } catch (e) {
      showToast(e.response?.data?.detail || 'Could not release order.', 'error')
    } finally {
      setReleasing(false)
    }
  }

  const handlePopulateRouting = async () => {
    setPopulating(true)
    try {
      await api.post(`${PRODUCTION_BASE}/orders/${id}/populate-routing/`)
      showToast('Routing operations populated successfully!')
      loadOrder()
    } catch (e) {
      showToast(e.response?.data?.detail || 'Could not populate routing operations.', 'error')
    } finally {
      setPopulating(false)
    }
  }

  const TABS = useMemo(() => {
    const t = [
      { key: 'routing', label: 'Routing', icon: ic.layers },
      { key: 'log', label: 'Daily Log', icon: ic.clock },
      { key: 'documents', label: 'Documents', icon: ic.file },
    ]
    if (order?.sub_orders?.length) t.push({ key: 'suborders', label: `Sub-Orders (${order.sub_orders.length})`, icon: ic.archive })
    return t
  }, [order])

  if (loading) return <div style={{ fontFamily: FONT }}><TabLoading label="Loading production order..." /></div>
  if (error || !order) return <div style={{ fontFamily: FONT, padding: 40 }}><TabError message={error || 'Order not found.'} /></div>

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
        tbody tr.row-hover:hover { background:#f8fafc; cursor:pointer; }
        thead th { background:${PRIMARY}; color:#e2e8f0; font-size:11.5px; font-weight:600; text-transform:uppercase; letter-spacing:.04em; padding:11px 14px; text-align:left; white-space:nowrap; }
        thead th:first-child { border-radius:8px 0 0 0; }
        thead th:last-child { border-radius:0 8px 0 0; }
        tbody td { padding:11px 14px; font-size:13px; color:#374151; border-bottom:1px solid #f1f5f9; }
        tbody tr:last-child td { border-bottom:none; }
      `}</style>

      <div style={{ maxWidth: 1320, margin: '0 auto', padding: '24px 20px 60px' }}>

        {/* ── HEADER ── */}
        <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', marginBottom: 18 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <button onClick={() => navigate(backPath)} style={{ ...btnOutline, width: 34, height: 34, padding: 0, justifyContent: 'center' }}>
              <Icon d={ic.arrowLeft} size={16} color="#6b7280" />
            </button>
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <h1 style={{ margin: 0, fontSize: 20, fontWeight: 700, color: PRIMARY, fontFamily: 'monospace' }}>{order.production_order_number}</h1>
                <StatusBadge status={order.status} />
                {order.open_holds_count > 0 && (
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5, background: '#fff0f0', color: '#d12b2b', padding: '3px 10px', borderRadius: 20, fontSize: 11.5, fontWeight: 700 }}>
                    <Icon d={ic.alertTriangle} size={11} color="#d12b2b" /> {order.open_holds_count} open hold{order.open_holds_count > 1 ? 's' : ''}
                  </span>
                )}
              </div>
              <p style={{ margin: '4px 0 0', fontSize: 13, color: '#6b7280' }}>
                {order.item_name} {order.unit_serial && <>· <span style={{ fontFamily: 'monospace' }}>{order.unit_serial}</span></>}
                {' · '}<span style={{ color: ACCENT, fontFamily: 'monospace' }}>{order.project_number}</span>
                {' · qty '}{fmt(order.quantity)}
              </p>
            </div>
          </div>
          <div style={{ display: 'flex', gap: 10 }}>
            {role === 'manager' && order.status === 'PLANNING' && (
              <button
                className="btn-primary"
                style={{ ...btnPrimary, background: '#16a34a' }}
                onClick={handleReleaseOrder}
                disabled={releasing}
              >
                <Icon d={ic.check} size={14} color="#fff" /> {releasing ? 'Releasing...' : 'Release Order'}
              </button>
            )}
            <button className="btn-outline" style={btnOutline} onClick={loadOrder}>
              <Icon d={ic.refresh} size={14} color="#6b7280" /> Refresh
            </button>
          </div>
        </div>

        {/* ── SUMMARY ROW ── */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 14, marginBottom: 18 }}>
          <div style={card}>
            <p style={{ margin: '0 0 8px', fontSize: 12, color: '#6b7280', fontWeight: 500 }}>Progress</p>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <div style={{ flex: 1, height: 8, background: '#f1f5f9', borderRadius: 99, overflow: 'hidden' }}>
                <div style={{ height: '100%', width: `${order.progress_pct}%`, background: ACCENT, borderRadius: 99 }} />
              </div>
              <span style={{ fontSize: 14, fontWeight: 700, color: PRIMARY }}>{order.progress_pct}%</span>
            </div>
          </div>
          <div style={card}>
            <p style={{ margin: '0 0 6px', fontSize: 12, color: '#6b7280', fontWeight: 500 }}>Operations</p>
            <h2 style={{ margin: 0, fontSize: 22, fontWeight: 700, color: PRIMARY }}>
              {order.operations?.filter(o => o.status === 'COMPLETED').length ?? 0} / {order.operations?.length ?? 0}
            </h2>
          </div>
          <div style={card}>
            <p style={{ margin: '0 0 6px', fontSize: 12, color: '#6b7280', fontWeight: 500 }}>Planned Start → End</p>
            <h2 style={{ margin: 0, fontSize: 14, fontWeight: 700, color: PRIMARY }}>{fmtDate(order.planned_start)} → {fmtDate(order.planned_end)}</h2>
          </div>
          <div style={card}>
            <p style={{ margin: '0 0 6px', fontSize: 12, color: '#6b7280', fontWeight: 500 }}>Actual Start → End</p>
            <h2 style={{ margin: 0, fontSize: 14, fontWeight: 700, color: PRIMARY }}>{fmtDate(order.actual_start)} → {fmtDate(order.actual_end)}</h2>
          </div>
        </div>

        {/* ── TAB NAV ── */}
        <div style={{ display: 'flex', gap: 4, marginBottom: 18, background: '#fff', border: `1px solid ${BORDER}`, borderRadius: 12, padding: 6, overflowX: 'auto' }}>
          {TABS.map(t => (
            <button
              key={t.key}
              className={`tab-btn${activeTab === t.key ? ' active' : ''}`}
              onClick={() => setActiveTab(t.key)}
              style={{
                display: 'flex', alignItems: 'center', gap: 7, padding: '9px 16px', borderRadius: 8,
                border: 'none', background: activeTab === t.key ? PRIMARY : 'transparent',
                color: activeTab === t.key ? '#fff' : '#6b7280', fontSize: 13, fontWeight: 600,
                cursor: 'pointer', fontFamily: FONT, whiteSpace: 'nowrap',
              }}
            >
              <Icon d={t.icon} size={15} color={activeTab === t.key ? '#fff' : '#9ca3af'} />
              {t.label}
            </button>
          ))}
        </div>

        {/* ── TAB CONTENT ── */}
        {activeTab === 'routing' && (
          <RoutingTab
            operations={order.operations || []}
            canManageHolds={canManageHolds}
            onLogProgress={op => setLogModalOp(op)}
            onRaiseHold={op => setHoldModalOp(op)}
            onResolveHold={handleResolveHold}
            onPopulateRouting={handlePopulateRouting}
            canPopulate={role === 'manager'}
            populating={populating}
          />
        )}
        {activeTab === 'log' && <DailyLogTab operations={order.operations || []} />}
        {activeTab === 'documents' && <DocumentsTab orderId={order.id} showToast={showToast} />}
        {activeTab === 'suborders' && <SubOrdersTab subOrders={order.sub_orders || []} onOpen={sid => navigate(`${role === 'manager' ? '/manager' : '/employee'}/production/orders/${sid}`)} />}
      </div>

      {logModalOp && <LogProgressModal op={logModalOp} onClose={() => setLogModalOp(null)} onSubmit={payload => handleLogProgress(logModalOp, payload)} />}
      {holdModalOp && <RaiseHoldModal op={holdModalOp} onClose={() => setHoldModalOp(null)} onSubmit={payload => handleRaiseHold(holdModalOp, payload)} />}
      <Toast toast={toast} />
    </div>
  )
}

// ════════════════════════════════════════════════════════════════════════════
// ROUTING TAB
// ════════════════════════════════════════════════════════════════════════════

function RoutingTab({ operations, canManageHolds, onLogProgress, onRaiseHold, onResolveHold, onPopulateRouting, canPopulate, populating }) {
  if (operations.length === 0) {
    return (
      <div style={{ ...card, textAlign: 'center', padding: '40px 20px' }}>
        <p style={{ margin: '0 0 14px', fontSize: 13.5, color: '#6b7280' }}>
          No operations on this order yet — the routing template may have had no steps when this order was created.
        </p>
        {canPopulate && (
          <button className="btn-primary" style={btnPrimary} onClick={onPopulateRouting} disabled={populating}>
            <Icon d={ic.refresh} size={14} color="#fff" /> {populating ? 'Applying...' : 'Apply Routing Template Steps'}
          </button>
        )}
      </div>
    )
  }

  const sorted = [...operations].sort((a, b) => a.sequence - b.sequence)

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
      {sorted.map(op => {
        const blocked = op.depends_on && op.depends_on_status !== 'COMPLETED'
        const onHold = op.status === 'ON_HOLD'
        const pct = op.planned_qty > 0 ? Math.min(100, (Number(op.completed_qty) / Number(op.planned_qty)) * 100) : 0

        return (
          <div key={op.id} style={{ ...card, padding: '16px 20px', opacity: blocked ? 0.75 : 1 }}>
            <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 16, flexWrap: 'wrap' }}>
              <div style={{ minWidth: 220 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <span style={{ fontSize: 14.5, fontWeight: 700, color: PRIMARY }}>{op.sequence}. {op.name}</span>
                  <StatusBadge status={op.status} small />
                </div>
                <div style={{ fontSize: 12, color: '#6b7280', marginTop: 3 }}>{op.work_center_name}</div>
                {op.depends_on && (
                  <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 11.5, fontWeight: 600, marginTop: 6, color: blocked ? '#c2660a' : '#16a34a' }}>
                    <Icon d={blocked ? ic.lock : ic.check} size={12} color={blocked ? '#c2660a' : '#16a34a'} />
                    {blocked ? `Waiting on "${op.depends_on_name}"` : `Predecessor "${op.depends_on_name}" completed`}
                  </div>
                )}
              </div>

              <div style={{ flex: 1, minWidth: 180 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, color: '#6b7280', marginBottom: 4 }}>
                  <span>{fmt(op.completed_qty)} / {fmt(op.planned_qty)} qty{Number(op.rejected_qty) > 0 && ` (${fmt(op.rejected_qty)} rejected)`}</span>
                  <span>{fmt(op.actual_hours)} / {fmt(op.planned_hours)} hrs</span>
                </div>
                <div style={{ height: 6, background: '#f1f5f9', borderRadius: 99, overflow: 'hidden' }}>
                  <div style={{ height: '100%', width: `${pct}%`, background: STATUS_COLORS[op.status]?.dot || PRIMARY, borderRadius: 99 }} />
                </div>
              </div>

              <div style={{ display: 'flex', gap: 8, alignSelf: 'center' }}>
                <button className="btn-primary" style={{ ...btnPrimary, padding: '8px 14px', fontSize: 12.5 }} disabled={blocked || onHold} onClick={() => onLogProgress(op)}>
                  <Icon d={ic.clock} size={13} color="#fff" /> Log
                </button>
                <button className="btn-outline" style={{ ...btnOutline, padding: '8px 14px', fontSize: 12.5 }} disabled={onHold || blocked} onClick={() => onRaiseHold(op)}>
                  <Icon d={ic.plus} size={13} color="#374151" /> Hold
                </button>
              </div>
            </div>

            {onHold && op.open_hold && (
              <div style={{ display: 'flex', alignItems: 'flex-start', gap: 8, background: '#fef2f2', border: '1px solid #fecaca', borderRadius: 8, padding: '8px 10px', marginTop: 12 }}>
                <Icon d={ic.alertTriangle} size={14} color="#dc2626" />
                <div style={{ flex: 1 }}>
                  <div style={{ fontSize: 12.5, fontWeight: 700, color: '#dc2626' }}>{op.open_hold.reason?.replaceAll('_', ' ') || 'On hold'}</div>
                  {op.open_hold.notes && <div style={{ fontSize: 12, color: '#7f1d1d', marginTop: 2 }}>{op.open_hold.notes}</div>}
                </div>
                {canManageHolds && (
                  <button className="btn-outline" style={{ ...btnOutline, padding: '4px 10px', fontSize: 11.5 }} onClick={() => onResolveHold(op)}>Resolve</button>
                )}
              </div>
            )}
          </div>
        )
      })}
    </div>
  )
}

function DailyLogTab({ operations }) {
  const rows = useMemo(() => {
    const all = []
    for (const op of operations) {
      for (const entry of op.log_entries || []) all.push({ ...entry, operation_name: op.name })
    }
    return all.sort((a, b) => new Date(b.date) - new Date(a.date))
  }, [operations])

  if (rows.length === 0) return <div style={card}><EmptyHint text="No progress logged yet." /></div>

  return (
    <div style={{ ...card, padding: 0, overflow: 'hidden' }}>
      <table style={{ width: '100%', borderCollapse: 'collapse' }}>
        <thead><tr>
          <th>Date</th><th>Operation</th><th>Logged By</th><th>Hours</th><th>Qty Done</th><th>Qty Rejected</th><th>Notes</th>
        </tr></thead>
        <tbody>
          {rows.map(r => (
            <tr key={r.id}>
              <td>{fmtDate(r.date)}</td>
              <td>{r.operation_name}</td>
              <td>{r.logged_by_name || '—'}</td>
              <td>{fmt(r.hours_logged)}</td>
              <td>{fmt(r.qty_completed_today)}</td>
              <td>{Number(r.qty_rejected_today) > 0 ? <span style={{ color: '#dc2626', fontWeight: 600 }}>{fmt(r.qty_rejected_today)}</span> : fmt(r.qty_rejected_today)}</td>
              <td>{r.notes || '—'}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

function DocumentsTab({ orderId, showToast }) {
  const [docs, setDocs] = useState([])
  const [loading, setLoading] = useState(true)
  const [modalOpen, setModalOpen] = useState(false)

  const load = useCallback(() => {
    setLoading(true)
    api.get(`${PRODUCTION_BASE}/documents/`, { params: { production_order: orderId } })
      .then(r => setDocs(Array.isArray(r.data) ? r.data : r.data.results || []))
      .catch(e => console.error(e))
      .finally(() => setLoading(false))
  }, [orderId])

  useEffect(() => { load() }, [load])

  if (loading) return <TabLoading label="Loading documents..." />

  return (
    <div style={card}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
        <h3 style={{ margin: 0, fontSize: 14.5, fontWeight: 700, color: PRIMARY }}>Documents</h3>
        <button className="btn-primary" style={{ ...btnPrimary, padding: '8px 16px', fontSize: 12.5 }} onClick={() => setModalOpen(true)}>
          <Icon d={ic.upload} size={13} color="#fff" /> Upload
        </button>
      </div>
      {docs.length === 0 ? <EmptyHint text="No documents uploaded yet." /> : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          {docs.map(d => (
            <div key={d.id} style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '10px 0', borderBottom: '1px solid #f9fafb' }}>
              <Icon d={ic.file} size={16} color="#9ca3af" />
              <div style={{ flex: 1 }}>
                <div style={{ fontSize: 13.5, fontWeight: 600, color: '#111827' }}>
                  {DOC_TYPES.find(t => t.value === d.doc_type)?.label || d.doc_type}
                  {d.description && <span style={{ color: '#6b7280', fontWeight: 400 }}> — {d.description}</span>}
                </div>
                <div style={{ fontSize: 11.5, color: '#9ca3af', marginTop: 2 }}>
                  {d.uploaded_by_name || 'Unknown'} · {fmtDateTime(d.uploaded_at)}
                </div>
              </div>
              {d.file && (
                <a href={d.file} target="_blank" rel="noreferrer" style={{ ...btnOutline, padding: '6px 12px', fontSize: 12, textDecoration: 'none' }}>
                  <Icon d={ic.download} size={13} color="#374151" /> Open
                </a>
              )}
            </div>
          ))}
        </div>
      )}
      {modalOpen && (
        <UploadDocumentModal
          orderId={orderId}
          onClose={() => setModalOpen(false)}
          onUploaded={() => { setModalOpen(false); load(); showToast('Document uploaded.') }}
        />
      )}
    </div>
  )
}

function UploadDocumentModal({ orderId, onClose, onUploaded }) {
  const [docType, setDocType] = useState(DOC_TYPES[0].value)
  const [description, setDescription] = useState('')
  const [file, setFile] = useState(null)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState(null)

  const handleSave = async () => {
    if (!file) { setError('Choose a file to upload.'); return }
    setSaving(true)
    setError(null)
    try {
      const form = new FormData()
      form.append('production_order', orderId)
      form.append('doc_type', docType)
      form.append('description', description)
      form.append('file', file)
      await api.post(`${PRODUCTION_BASE}/documents/`, form, { headers: { 'Content-Type': 'multipart/form-data' } })
      onUploaded()
    } catch (e) {
      setError(e.response?.data?.detail || 'Could not upload document.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <ModalShell title="Upload Document" onClose={onClose}>
      <FieldGroup label="Type">
        <select value={docType} onChange={e => setDocType(e.target.value)} style={modalInput}>
          {DOC_TYPES.map(t => <option key={t.value} value={t.value}>{t.label}</option>)}
        </select>
      </FieldGroup>
      <FieldGroup label="Description (optional)">
        <input value={description} onChange={e => setDescription(e.target.value)} style={modalInput} />
      </FieldGroup>
      <FieldGroup label="File">
        <input type="file" onChange={e => setFile(e.target.files?.[0] || null)} style={modalInput} />
      </FieldGroup>
      {error && <div style={{ color: '#dc2626', fontSize: 13, marginBottom: 12 }}>{error}</div>}
      <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, marginTop: 8 }}>
        <button className="btn-outline" style={btnOutline} onClick={onClose}>Cancel</button>
        <button className="btn-primary" style={btnPrimary} disabled={saving} onClick={handleSave}>{saving ? 'Uploading...' : 'Upload'}</button>
      </div>
    </ModalShell>
  )
}

function SubOrdersTab({ subOrders, onOpen }) {
  if (subOrders.length === 0) return <div style={card}><EmptyHint text="No sub-orders." /></div>
  return (
    <div style={{ ...card, padding: 0, overflow: 'hidden' }}>
      <table style={{ width: '100%', borderCollapse: 'collapse' }}>
        <thead><tr><th>Order #</th><th>Item</th><th>Unit Serial</th><th>Status</th><th>Progress</th></tr></thead>
        <tbody>
          {subOrders.map(o => (
            <tr key={o.id} className="row-hover" onClick={() => onOpen(o.id)}>
              <td style={{ fontFamily: 'monospace', color: ACCENT }}>{o.production_order_number}</td>
              <td>{o.item_name}</td>
              <td>{o.unit_serial || '—'}</td>
              <td><StatusBadge status={o.status} small /></td>
              <td>{o.progress_pct}%</td>
            </tr>
          ))}
        </tbody>
      </table>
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
    setSaving(true); setError(null)
    try {
      await onSubmit({ date, hours_logged: Number(hours), qty_completed_today: Number(qtyDone || 0), qty_rejected_today: Number(qtyRejected || 0), notes })
    } catch { setError('Could not log progress.') } finally { setSaving(false) }
  }

  return (
    <ModalShell title={`Log Progress — ${op.name}`} onClose={onClose}>
      <div style={{ fontSize: 12.5, color: '#6b7280', marginBottom: 14 }}>
        {fmt(remaining)} of {fmt(op.planned_qty)} remaining. Completing the full planned quantity auto-closes this operation.
      </div>
      <FieldGroup label="Date"><input type="date" value={date} onChange={e => setDate(e.target.value)} style={modalInput} /></FieldGroup>
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 10 }}>
        <FieldGroup label="Hours Logged"><input type="number" min="0" step="0.5" value={hours} onChange={e => setHours(e.target.value)} placeholder="8.0" style={modalInput} /></FieldGroup>
        <FieldGroup label="Qty Completed"><input type="number" min="0" value={qtyDone} onChange={e => setQtyDone(e.target.value)} placeholder="0" style={modalInput} /></FieldGroup>
        <FieldGroup label="Qty Rejected"><input type="number" min="0" value={qtyRejected} onChange={e => setQtyRejected(e.target.value)} style={modalInput} /></FieldGroup>
      </div>
      <FieldGroup label="Notes (optional)"><textarea value={notes} onChange={e => setNotes(e.target.value)} style={{ ...modalInput, height: 70, resize: 'vertical' }} /></FieldGroup>
      {error && <div style={{ color: '#dc2626', fontSize: 13, marginBottom: 12 }}>{error}</div>}
      <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, marginTop: 8 }}>
        <button className="btn-outline" style={btnOutline} onClick={onClose}>Cancel</button>
        <button className="btn-primary" style={btnPrimary} disabled={saving} onClick={handleSave}>{saving ? 'Saving...' : 'Log Progress'}</button>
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
    setSaving(true); setError(null)
    try { await onSubmit({ reason, notes, ncr_id: null }) } catch { setError('Could not raise hold.') } finally { setSaving(false) }
  }

  return (
    <ModalShell title={`Raise Hold — ${op.name}`} onClose={onClose}>
      <FieldGroup label="Reason">
        <select value={reason} onChange={e => setReason(e.target.value)} style={modalInput}>
          {HOLD_REASONS.map(r => <option key={r.value} value={r.value}>{r.label}</option>)}
        </select>
      </FieldGroup>
      <FieldGroup label="Notes (optional)"><textarea value={notes} onChange={e => setNotes(e.target.value)} placeholder="What's blocking this operation?" style={{ ...modalInput, height: 80, resize: 'vertical' }} /></FieldGroup>
      {error && <div style={{ color: '#dc2626', fontSize: 13, marginBottom: 12 }}>{error}</div>}
      <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, marginTop: 8 }}>
        <button className="btn-outline" style={btnOutline} onClick={onClose}>Cancel</button>
        <button className="btn-danger" disabled={saving} onClick={handleSave}>{saving ? 'Raising...' : 'Raise Hold'}</button>
      </div>
    </ModalShell>
  )
}
