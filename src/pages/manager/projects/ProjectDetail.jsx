// pages/manager/projects/ProjectDetail.jsx
import { useEffect, useState, useCallback } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import api from '../../../api/axios'

const PRIMARY = '#122C41'
const ACCENT  = '#1e88e5'
const BORDER  = '#e2e8f0'
const FONT    = "'Inter', 'Segoe UI', sans-serif"

const fmt = n => new Intl.NumberFormat('en-IN').format(n ?? 0)
const fmtDate = d => d ? new Date(d).toLocaleDateString() : '—'

const Icon = ({ d, size = 16, color = 'currentColor' }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d={d} /></svg>
)

const ic = {
  arrowLeft: 'M19 12H5M12 19l-7-7 7-7',
  dashboard: 'M3 13h8V3H3zM13 21h8V11h-8zM13 3v6h8V3zM3 21h8v-6H3z',
  layers:    'M12 2l9 5-9 5-9-5 9-5zM3 12l9 5 9-5M3 17l9 5 9-5',
  package:   'M16.5 9.4l-9-5.19M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16zM3.27 6.96L12 12.01l8.73-5.05M12 22.08V12',
  archive:   'M21 8v13H3V8M1 3h22v5H1zM10 12h4',
  shopping:  'M6 2L3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4zM3 6h18M16 10a4 4 0 0 1-8 0',
  dollar:    'M12 2v20M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6',
  flag:      'M4 15s1-1 4-1 5 2 8 2 4-1 4-1V3s-1 1-4 1-5-2-8-2-4 1-4 1z M4 22V15',
  file:      'M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8zM14 2v6h6',
  plus:      'M12 5v14M5 12h14',
  check:     'M20 6L9 17l-5-5',
  x:         'M18 6L6 18M6 6l12 12',
  alertCircle: 'M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20zM12 8v4M12 16h.01',
  alertTriangle: 'M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0zM12 9v4M12 17h.01',
  chevDown:  'M6 9l6 6 6-6',
  chevRight: 'M9 18l6-6-6-6',
  upload:    'M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M17 8l-5-5-5 5M12 3v12',
  download:  'M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M7 10l5 5 5-5M12 15V3',
  trendUp:   'M23 6l-9.5 9.5-5-5L1 18M17 6h6v6',
  refresh:   'M23 4v6h-6M1 20v-6h6M3.51 9a9 9 0 0 1 14.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0 0 20.49 15',
  edit:      'M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z',
  trash:     'M3 6h18M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2m2 0v14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2V6h12z',
  externalLink: 'M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6M15 3h6v6M10 14L21 3',
  building:  'M3 21h18M9 8h1M12 8h1M15 8h1M9 12h1M12 12h1M15 12h1M9 16h1M12 16h1M15 16h1',
  truck:     'M5 20a1 1 0 1 0 0-2 1 1 0 0 0 0 2zM19 20a1 1 0 1 0 0-2 1 1 0 0 0 0 2zM5 16v-4h12v4M14 12V6H5v6M19 12V9h-3M4 6h10',
  clock:     'M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20zM12 6v6l4 2',
}

const STATUS_COLORS = {
  DRAFT: { bg: '#f1f5f9', color: '#475569', dot: '#94a3b8' },
  PLANNING: { bg: '#fffbe6', color: '#c8860a', dot: '#f0a500' },
  ACTIVE: { bg: '#e6fff5', color: '#0a9e6e', dot: '#0fc878' },
  ON_HOLD: { bg: '#fff7ed', color: '#c2660a', dot: '#fb923c' },
  COMPLETED: { bg: '#eff6ff', color: '#2563eb', dot: '#3b82f6' },
  CANCELLED: { bg: '#fff0f0', color: '#d12b2b', dot: '#f04040' },
  // BOM statuses
  PENDING_APPROVAL: { bg: '#fffbe6', color: '#c8860a', dot: '#f0a500' },
  APPROVED: { bg: '#e6fff5', color: '#0a9e6e', dot: '#0fc878' },
  OBSOLETE: { bg: '#f1f5f9', color: '#475569', dot: '#94a3b8' },
  // MRP statuses
  PENDING: { bg: '#f1f5f9', color: '#475569', dot: '#94a3b8' },
  RUNNING: { bg: '#fffbe6', color: '#c8860a', dot: '#f0a500' },
  FAILED: { bg: '#fff0f0', color: '#d12b2b', dot: '#f04040' },
  // Reservation statuses
  REJECTED: { bg: '#fff0f0', color: '#d12b2b', dot: '#f04040' },
  PARTIALLY_ISSUED: { bg: '#fffbe6', color: '#c8860a', dot: '#f0a500' },
  FULLY_ISSUED: { bg: '#eff6ff', color: '#2563eb', dot: '#3b82f6' },
  // Indent / PO statuses
  SUBMITTED: { bg: '#fffbe6', color: '#c8860a', dot: '#f0a500' },
  FULFILLED: { bg: '#eff6ff', color: '#2563eb', dot: '#3b82f6' },
  PENDING_APPROVAL_PO: { bg: '#fffbe6', color: '#c8860a', dot: '#f0a500' },
  SENT: { bg: '#eff6ff', color: '#2563eb', dot: '#3b82f6' },
  PARTIALLY_RECEIVED: { bg: '#fffbe6', color: '#c8860a', dot: '#f0a500' },
  RECEIVED: { bg: '#e6fff5', color: '#0a9e6e', dot: '#0fc878' },
}

const LABELS = {
  DRAFT: 'Draft', PLANNING: 'Planning', ACTIVE: 'Active', ON_HOLD: 'On Hold',
  COMPLETED: 'Completed', CANCELLED: 'Cancelled', PENDING_APPROVAL: 'Pending Approval',
  APPROVED: 'Approved', OBSOLETE: 'Obsolete', PENDING: 'Pending', RUNNING: 'Running',
  FAILED: 'Failed', REJECTED: 'Rejected', PARTIALLY_ISSUED: 'Partially Issued',
  FULLY_ISSUED: 'Fully Issued', SUBMITTED: 'Submitted', FULFILLED: 'Fulfilled',
  SENT: 'Sent to Vendor', PARTIALLY_RECEIVED: 'Partially Received', RECEIVED: 'Received',
}

function StatusBadge({ status, small }) {
  const s = STATUS_COLORS[status] || { bg: '#f1f5f9', color: '#475569', dot: '#94a3b8' }
  return (
    <span style={{
      background: s.bg, color: s.color, padding: small ? '3px 9px' : '4px 12px', borderRadius: 20,
      fontSize: small ? 11 : 12, fontWeight: 600, display: 'inline-flex', alignItems: 'center', gap: 6, whiteSpace: 'nowrap',
    }}>
      <span style={{ width: small ? 6 : 7, height: small ? 6 : 7, borderRadius: '50%', background: s.dot, flexShrink: 0 }} />
      {LABELS[status] || status || '—'}
    </span>
  )
}

const card = {
  background: '#fff', border: `1px solid ${BORDER}`, borderRadius: 14,
  padding: '20px 22px', boxShadow: '0 1px 6px rgba(0,0,0,0.05)',
}

const btnPrimary = {
  background: PRIMARY, color: '#fff', border: 'none', padding: '10px 20px', borderRadius: 9,
  fontSize: 13.5, fontWeight: 700, cursor: 'pointer', fontFamily: FONT,
  display: 'inline-flex', alignItems: 'center', gap: 7,
}

const btnOutline = {
  border: `1.5px solid ${BORDER}`, background: '#fff', color: '#374151', padding: '9px 18px',
  borderRadius: 9, fontSize: 13, fontWeight: 600, cursor: 'pointer', fontFamily: FONT,
  display: 'inline-flex', alignItems: 'center', gap: 7,
}

const TABS = [
  { key: 'dashboard',    label: 'Dashboard',    icon: ic.dashboard },
  { key: 'bom',          label: 'BOM',           icon: ic.layers },
  { key: 'mrp',          label: 'MRP',           icon: ic.package },
  { key: 'reservations', label: 'Reservations',  icon: ic.archive },
  { key: 'procurement',  label: 'Procurement',   icon: ic.shopping },
  { key: 'costs',        label: 'Costs',         icon: ic.dollar },
  { key: 'milestones',   label: 'Milestones',    icon: ic.flag },
  { key: 'documents',    label: 'Documents',     icon: ic.file },
]

// ════════════════════════════════════════════════════════════════════════════
// MAIN COMPONENT
// ════════════════════════════════════════════════════════════════════════════

export default function ProjectDetail() {
  const { id } = useParams()
  const navigate = useNavigate()
  const [project, setProject] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [activeTab, setActiveTab] = useState('dashboard')
  const [statusActionLoading, setStatusActionLoading] = useState(false)

  const loadProject = useCallback(() => {
    setLoading(true)
    setError(null)
    api.get(`/projects/${id}/`)
      .then(r => setProject(r.data))
      .catch(e => { console.error(e); setError('Could not load project.') })
      .finally(() => setLoading(false))
  }, [id])

  useEffect(() => { loadProject() }, [loadProject])

  const handleStatusAction = async (action, extra = {}) => {
    setStatusActionLoading(true)
    try {
      await api.post(`/projects/${id}/${action}/`, extra)
      await loadProject()
    } catch (e) {
      console.error(e)
      alert(e.response?.data?.detail || 'Action failed.')
    } finally {
      setStatusActionLoading(false)
    }
  }

  if (loading) return (
    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: 400, fontFamily: FONT }}>
      <div style={{ width: 36, height: 36, border: `3px solid ${BORDER}`, borderTopColor: PRIMARY, borderRadius: '50%', animation: 'spin .8s linear infinite' }} />
      <style>{`@keyframes spin{to{transform:rotate(360deg)}}`}</style>
    </div>
  )
  if (error || !project) return (
    <div style={{ padding: 60, textAlign: 'center', color: '#9ca3af', fontFamily: FONT }}>
      {error || 'Project not found.'}
    </div>
  )

  return (
    <div style={{ fontFamily: FONT, background: '#f8fafc', minHeight: '100vh' }}>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&display=swap');
        * { box-sizing: border-box; }
        @keyframes spin { to { transform: rotate(360deg); } }
        input:focus, select:focus, textarea:focus { outline:none; border-color:${ACCENT} !important; box-shadow:0 0 0 3px ${ACCENT}18 !important; }
        input, select, textarea { font-family:${FONT} !important; }
        .btn-primary:hover { background:#1a3f5c !important; }
        .btn-outline:hover { background:#f1f5f9 !important; }
        .btn-danger { background:#dc2626; color:#fff; border:none; padding:9px 18px; border-radius:9px; font-size:13px; font-weight:600; cursor:pointer; font-family:${FONT}; display:inline-flex; align-items:center; gap:7px; }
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
            <button onClick={() => navigate('/manager/projects')} className="btn-outline" style={{ ...btnOutline, width: 34, height: 34, padding: 0, justifyContent: 'center' }}>
              <Icon d={ic.arrowLeft} size={16} color="#6b7280" />
            </button>
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <h1 style={{ margin: 0, fontSize: 21, fontWeight: 700, color: PRIMARY }}>{project.name}</h1>
                <StatusBadge status={project.status} />
              </div>
              <p style={{ margin: '4px 0 0', fontSize: 13, color: '#6b7280' }}>
                <span style={{ fontFamily: 'monospace', fontWeight: 600, color: ACCENT }}>{project.project_number}</span>
                {' · '}{project.customer_name}
                {project.sales_order_number && <> · OA/Order ref: {project.sales_order_number}</>}
              </p>
            </div>
          </div>

          {/* STATUS ACTIONS */}
          <div style={{ display: 'flex', gap: 8 }}>
            {(project.status === 'DRAFT' || project.status === 'PLANNING') && (
              <button className="btn-primary" style={btnPrimary} disabled={statusActionLoading} onClick={() => handleStatusAction('start')}>
                <Icon d={ic.check} size={14} color="#fff" /> Start Project
              </button>
            )}
            {project.status === 'ACTIVE' && (
              <>
                <button className="btn-outline" style={btnOutline} disabled={statusActionLoading} onClick={() => handleStatusAction('hold')}>
                  Put On Hold
                </button>
                <button className="btn-primary" style={btnPrimary} disabled={statusActionLoading} onClick={() => handleStatusAction('complete')}>
                  <Icon d={ic.check} size={14} color="#fff" /> Mark Complete
                </button>
              </>
            )}
            {project.status === 'ON_HOLD' && (
              <button className="btn-primary" style={btnPrimary} disabled={statusActionLoading} onClick={() => handleStatusAction('complete')}>
                <Icon d={ic.check} size={14} color="#fff" /> Mark Complete
              </button>
            )}
            {project.status !== 'COMPLETED' && project.status !== 'CANCELLED' && (
              <button
                className="btn-danger"
                disabled={statusActionLoading}
                onClick={() => {
                  const reason = window.prompt('Reason for cancelling this project:')
                  if (reason && reason.trim()) handleStatusAction('cancel', { reason: reason.trim() })
                }}
              >
                <Icon d={ic.x} size={14} color="#fff" /> Cancel
              </button>
            )}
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
        {activeTab === 'dashboard'    && <DashboardTab projectId={id} />}
        {activeTab === 'bom'          && <BomTab project={project} onProjectUpdate={loadProject} />}
        {activeTab === 'mrp'          && <MrpTab project={project} />}
        {activeTab === 'reservations' && <ReservationsTab project={project} />}
        {activeTab === 'procurement'  && <ProcurementTab project={project} />}
        {activeTab === 'costs'        && <CostsTab project={project} onProjectUpdate={loadProject} />}
        {activeTab === 'milestones'   && <MilestonesTab project={project} />}
        {activeTab === 'documents'    && <DocumentsTab project={project} />}
      </div>
    </div>
  )
}

// ════════════════════════════════════════════════════════════════════════════
// SECTION: DASHBOARD TAB
// GET /projects/{id}/dashboard/
// ════════════════════════════════════════════════════════════════════════════

function DashboardTab({ projectId }) {
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  useEffect(() => {
    setLoading(true)
    api.get(`/projects/${projectId}/dashboard/`)
      .then(r => setData(r.data))
      .catch(e => { console.error(e); setError('Could not load dashboard.') })
      .finally(() => setLoading(false))
  }, [projectId])

  if (loading) return <TabLoading label="Loading dashboard..." />
  if (error || !data) return <TabError message={error} />

  const marginColor = data.profitability.margin_pct >= 20 ? '#0a9e6e' : data.profitability.margin_pct >= 0 ? '#c8860a' : '#d12b2b'
  const cost = data.cost_summary

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>

      {/* Top metrics row */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 16 }}>
        <MetricCard label="Contract Value" value={`₹${fmt(data.contract_value)}`} />
        <MetricCard label="Total Cost" value={`₹${fmt(cost.total_cost)}`} />
        <MetricCard label="Gross Profit" value={`₹${fmt(data.profitability.gross_profit)}`} color={data.profitability.gross_profit >= 0 ? '#0a9e6e' : '#d12b2b'} />
        <MetricCard label="Margin %" value={`${data.profitability.margin_pct}%`} color={marginColor} />
      </div>

      {/* Open items row */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 16 }}>
        <AlertCard
          label="MRP Shortages"
          value={data.mrp_shortages}
          tone={data.mrp_shortages > 0 ? 'warning' : 'ok'}
          hint={data.mrp_shortages > 0 ? 'Lines not yet converted to indent' : 'No open shortages'}
        />
        <AlertCard
          label="Open Indents"
          value={data.open_indents}
          tone={data.open_indents > 0 ? 'info' : 'ok'}
          hint="Awaiting approval or fulfillment"
        />
        <AlertCard
          label="Open Purchase Orders"
          value={data.open_pos}
          tone={data.open_pos > 0 ? 'info' : 'ok'}
          hint="Not yet fully received"
        />
      </div>

      {/* Cost breakdown */}
      <div style={card}>
        <h3 style={{ margin: '0 0 16px', fontSize: 14.5, fontWeight: 700, color: PRIMARY }}>Cost Breakdown</h3>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          {[
            ['Procurement', cost.procurement_cost, '#3b82f6'],
            ['Inventory', cost.inventory_cost, '#8b5cf6'],
            ['Labour', cost.labour_cost, '#f59e0b'],
            ['Vendor', cost.vendor_cost, '#ec4899'],
            ['Other', cost.other_cost, '#6b7280'],
          ].map(([label, val, color]) => {
            const pct = cost.total_cost > 0 ? (val / cost.total_cost) * 100 : 0
            return (
              <div key={label}>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13, marginBottom: 4 }}>
                  <span style={{ color: '#374151', fontWeight: 500 }}>{label}</span>
                  <span style={{ fontWeight: 700, color: '#111827' }}>₹{fmt(val)}</span>
                </div>
                <div style={{ height: 7, background: '#f1f5f9', borderRadius: 99, overflow: 'hidden' }}>
                  <div style={{ height: '100%', width: `${pct}%`, background: color, borderRadius: 99 }} />
                </div>
              </div>
            )
          })}
        </div>
      </div>

      {/* Milestones */}
      <div style={card}>
        <h3 style={{ margin: '0 0 14px', fontSize: 14.5, fontWeight: 700, color: PRIMARY }}>Milestones</h3>
        {data.milestones.length === 0 ? (
          <EmptyHint text="No milestones added yet." />
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {data.milestones.map(m => (
              <div key={m.id} style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '8px 0', borderBottom: '1px solid #f9fafb' }}>
                <div style={{
                  width: 18, height: 18, borderRadius: '50%', flexShrink: 0,
                  border: `2px solid ${m.is_completed ? '#0fc878' : '#d1d5db'}`,
                  background: m.is_completed ? '#0fc878' : '#fff',
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                }}>
                  {m.is_completed && <Icon d={ic.check} size={10} color="#fff" />}
                </div>
                <span style={{ flex: 1, fontSize: 13.5, color: m.is_completed ? '#9ca3af' : '#111827', textDecoration: m.is_completed ? 'line-through' : 'none' }}>
                  {m.title}
                </span>
                <span style={{ fontSize: 12, color: '#6b7280' }}>
                  {m.is_completed ? `Completed ${fmtDate(m.completed_date)}` : `Due ${fmtDate(m.due_date)}`}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}

function MetricCard({ label, value, color }) {
  return (
    <div style={card}>
      <p style={{ margin: '0 0 6px', fontSize: 12.5, color: '#6b7280', fontWeight: 500 }}>{label}</p>
      <h2 style={{ margin: 0, fontSize: 24, fontWeight: 700, color: color || PRIMARY, letterSpacing: '-0.3px' }}>{value}</h2>
    </div>
  )
}

function AlertCard({ label, value, tone, hint }) {
  const tones = {
    ok:      { bg: '#f0fdf4', color: '#16a34a', icon: ic.check },
    warning: { bg: '#fef2f2', color: '#dc2626', icon: ic.alertTriangle },
    info:    { bg: '#eff6ff', color: '#2563eb', icon: ic.alertCircle },
  }
  const t = tones[tone] || tones.info
  return (
    <div style={{ ...card, display: 'flex', alignItems: 'center', gap: 14 }}>
      <div style={{ width: 44, height: 44, borderRadius: 12, background: t.bg, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
        <Icon d={t.icon} size={20} color={t.color} />
      </div>
      <div>
        <div style={{ fontSize: 22, fontWeight: 700, color: PRIMARY }}>{value}</div>
        <div style={{ fontSize: 12.5, color: '#6b7280', fontWeight: 500 }}>{label}</div>
        <div style={{ fontSize: 11.5, color: '#9ca3af', marginTop: 1 }}>{hint}</div>
      </div>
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
// SECTION: BOM TAB
// GET /engineering/boms/active-for-item/?item_id=
// GET /engineering/boms/{id}/tree/
// GET /engineering/boms/{id}/explode/
// POST /projects/{id}/assign-bom/
// POST /engineering/boms/{id}/submit-for-approval/
// POST /engineering/boms/{id}/approve/
// POST /engineering/boms/{id}/new-revision/
// ════════════════════════════════════════════════════════════════════════════

function BomTab({ project, onProjectUpdate }) {
  const [bom, setBom] = useState(null)
  const [loading, setLoading] = useState(true)
  const [view, setView] = useState('tree') // 'tree' | 'explode'
  const [explosion, setExplosion] = useState(null)
  const [explosionLoading, setExplosionLoading] = useState(false)
  const [actionLoading, setActionLoading] = useState(false)
  const [assignModalOpen, setAssignModalOpen] = useState(false)
  const [revisionModalOpen, setRevisionModalOpen] = useState(false)

  const loadBom = useCallback(() => {
    if (!project.bom) { setBom(null); setLoading(false); return }
    setLoading(true)
    api.get(`/engineering/boms/${project.bom}/tree/`)
      .then(r => setBom(r.data))
      .catch(e => console.error(e))
      .finally(() => setLoading(false))
  }, [project.bom])

  useEffect(() => { loadBom() }, [loadBom])

  const loadExplosion = () => {
    if (!project.bom) return
    setExplosionLoading(true)
    api.get(`/engineering/boms/${project.bom}/explode/`)
      .then(r => setExplosion(r.data))
      .catch(e => console.error(e))
      .finally(() => setExplosionLoading(false))
  }

  useEffect(() => { if (view === 'explode' && !explosion) loadExplosion() }, [view]) // eslint-disable-line

  const runAction = async (url, opts = {}) => {
    setActionLoading(true)
    try {
      await api.post(url, opts.body || {})
      await loadBom()
      if (opts.onSuccess) opts.onSuccess()
    } catch (e) {
      console.error(e)
      alert(e.response?.data?.detail || 'Action failed.')
    } finally {
      setActionLoading(false)
    }
  }

  if (!project.bom) {
    return (
      <div style={{ ...card, textAlign: 'center', padding: '50px 30px' }}>
        <Icon d={ic.layers} size={36} color="#cbd5e1" />
        <h3 style={{ margin: '14px 0 6px', fontSize: 16, fontWeight: 700, color: PRIMARY }}>No BOM Assigned</h3>
        <p style={{ margin: '0 0 18px', fontSize: 13.5, color: '#6b7280' }}>Assign an approved Engineering BOM to this project to enable MRP.</p>
        <button className="btn-primary" style={btnPrimary} onClick={() => setAssignModalOpen(true)}>
          <Icon d={ic.plus} size={14} color="#fff" /> Assign BOM
        </button>
        {assignModalOpen && (
          <AssignBomModal
            project={project}
            onClose={() => setAssignModalOpen(false)}
            onAssigned={() => { setAssignModalOpen(false); onProjectUpdate(); }}
          />
        )}
      </div>
    )
  }

  if (loading) return <TabLoading label="Loading BOM..." />
  if (!bom) return <TabError message="Could not load BOM." />

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      {/* BOM header */}
      <div style={{ ...card, display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 4 }}>
            <span style={{ fontWeight: 700, color: PRIMARY, fontFamily: 'monospace', fontSize: 14 }}>{bom.bom_number}</span>
            <StatusBadge status={bom.status} small />
            <span style={{ fontSize: 12, color: '#6b7280' }}>v{bom.version}</span>
          </div>
          <div style={{ fontSize: 13.5, color: '#374151', fontWeight: 500 }}>{bom.name}</div>
          {bom.parent_item_code && (
            <div style={{ fontSize: 12, color: '#9ca3af', marginTop: 2 }}>Parent item: {bom.parent_item_code} — {bom.parent_item_name}</div>
          )}
        </div>
        <div style={{ display: 'flex', gap: 8 }}>
          {bom.status === 'DRAFT' && (
            <button className="btn-outline" style={btnOutline} disabled={actionLoading}
              onClick={() => runAction(`/engineering/boms/${bom.id}/submit-for-approval/`)}>
              Submit for Approval
            </button>
          )}
          {bom.status === 'PENDING_APPROVAL' && (
            <button className="btn-primary" style={btnPrimary} disabled={actionLoading}
              onClick={() => runAction(`/engineering/boms/${bom.id}/approve/`)}>
              <Icon d={ic.check} size={14} color="#fff" /> Approve BOM
            </button>
          )}
          {bom.status === 'APPROVED' && (
            <button className="btn-outline" style={btnOutline} disabled={actionLoading} onClick={() => setRevisionModalOpen(true)}>
              <Icon d={ic.refresh} size={14} color="#374151" /> New Revision
            </button>
          )}
        </div>
      </div>

      {/* View toggle */}
      <div style={{ display: 'flex', gap: 8 }}>
        <button
          onClick={() => setView('tree')}
          style={{ ...btnOutline, background: view === 'tree' ? PRIMARY : '#fff', color: view === 'tree' ? '#fff' : '#374151', border: view === 'tree' ? 'none' : `1.5px solid ${BORDER}` }}
        >
          <Icon d={ic.layers} size={14} color={view === 'tree' ? '#fff' : '#374151'} /> Tree View
        </button>
        <button
          onClick={() => setView('explode')}
          style={{ ...btnOutline, background: view === 'explode' ? PRIMARY : '#fff', color: view === 'explode' ? '#fff' : '#374151', border: view === 'explode' ? 'none' : `1.5px solid ${BORDER}` }}
        >
          <Icon d={ic.package} size={14} color={view === 'explode' ? '#fff' : '#374151'} /> Exploded View
        </button>
      </div>

      {view === 'tree' ? (
        <div style={card}>
          {(!bom.lines || bom.lines.length === 0) ? (
            <EmptyHint text="This BOM has no lines yet." />
          ) : (
            <div>
              {bom.lines.map(line => <BomLineRow key={line.id} line={line} depth={0} />)}
            </div>
          )}
        </div>
      ) : (
        <div style={card}>
          {explosion?.warning && (
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '10px 14px', background: '#fffbe6', border: '1px solid #fde68a', borderRadius: 8, color: '#92740a', fontSize: 12.5, marginBottom: 14 }}>
              <Icon d={ic.alertTriangle} size={15} color="#92740a" /> {explosion.warning}
            </div>
          )}
          {explosionLoading ? (
            <TabLoading label="Exploding BOM..." />
          ) : !explosion?.explosion?.length ? (
            <EmptyHint text="No exploded items." />
          ) : (
            <div style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                <thead>
                  <tr>{['Item Code', 'Item Name', 'Class', 'Qty', 'UOM', 'Type', 'Path'].map(h => <th key={h}>{h}</th>)}</tr>
                </thead>
                <tbody>
                  {explosion.explosion.map((row, i) => (
                    <tr key={i}>
                      <td style={{ fontFamily: 'monospace', fontWeight: 600, color: PRIMARY }}>{row.item_code}</td>
                      <td>{row.item_name}</td>
                      <td>{row.item_class}</td>
                      <td style={{ fontWeight: 600 }}>{fmt(row.quantity)}</td>
                      <td>{row.uom}</td>
                      <td>{row.is_assembly ? <span style={{ color: '#3b82f6', fontWeight: 600 }}>Assembly</span> : <span style={{ color: '#6b7280' }}>Component</span>}</td>
                      <td style={{ fontSize: 11.5, color: '#9ca3af' }}>{row.path}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {revisionModalOpen && (
        <NewBomRevisionModal bom={bom} onClose={() => setRevisionModalOpen(false)} onCreated={() => { setRevisionModalOpen(false); onProjectUpdate(); }} />
      )}
    </div>
  )
}

function BomLineRow({ line, depth }) {
  const [expanded, setExpanded] = useState(true)
  const hasChildren = line.children && line.children.length > 0

  return (
    <div>
      <div style={{
        display: 'flex', alignItems: 'center', gap: 8, padding: '9px 6px',
        paddingLeft: depth * 24 + 6, borderBottom: '1px solid #f9fafb',
      }}>
        {hasChildren ? (
          <button onClick={() => setExpanded(e => !e)} style={{ background: 'none', border: 'none', cursor: 'pointer', padding: 0, display: 'flex' }}>
            <Icon d={expanded ? ic.chevDown : ic.chevRight} size={14} color="#9ca3af" />
          </button>
        ) : <span style={{ width: 14 }} />}

        <span style={{ fontFamily: 'monospace', fontWeight: 600, color: PRIMARY, fontSize: 12.5, minWidth: 90 }}>{line.item_code}</span>
        <span style={{ flex: 1, fontSize: 13, color: '#374151' }}>{line.item_name}</span>
        {line.is_phantom && <span style={{ fontSize: 10.5, color: '#9ca3af', fontStyle: 'italic' }}>phantom</span>}
        <span style={{ fontSize: 11, color: '#9ca3af', background: '#f1f5f9', padding: '2px 8px', borderRadius: 8 }}>{line.item_class_display || line.item_class}</span>
        <span style={{ fontSize: 13, fontWeight: 600, minWidth: 70, textAlign: 'right' }}>{fmt(line.quantity)} {line.uom}</span>
      </div>
      {hasChildren && expanded && line.children.map(child => <BomLineRow key={child.id} line={child} depth={depth + 1} />)}
    </div>
  )
}

// ════════════════════════════════════════════════════════════════════════════
// SECTION: MRP TAB
// GET  /mrp/runs/?project=
// POST /mrp/run/            { project_id }
// ════════════════════════════════════════════════════════════════════════════

function MrpTab({ project }) {
  const navigate = useNavigate()
  const [runs, setRuns] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [running, setRunning] = useState(false)
  const [runError, setRunError] = useState(null)

  const loadRuns = useCallback(() => {
    setLoading(true)
    setError(null)
    api.get('/mrp/runs/', { params: { project: project.id } })
      .then(r => setRuns(r.data?.results || r.data || []))
      .catch(e => { console.error(e); setError('Could not load MRP runs.') })
      .finally(() => setLoading(false))
  }, [project.id])

  useEffect(() => { loadRuns() }, [loadRuns])

  const handleRunMrp = async () => {
    setRunning(true)
    setRunError(null)
    try {
      const res = await api.post('/mrp/runs/run/', { project_id: project.id })
      navigate(`/manager/mrp/runs/${res.data.id}`)
    } catch (e) {
      console.error(e)
      setRunError(e.response?.data?.detail || 'Could not start MRP run.')
    } finally {
      setRunning(false)
    }
  }

  if (!project.bom) {
    return (
      <div style={{ ...card, textAlign: 'center', padding: '50px 30px' }}>
        <Icon d={ic.package} size={36} color="#cbd5e1" />
        <h3 style={{ margin: '14px 0 6px', fontSize: 16, fontWeight: 700, color: PRIMARY }}>No BOM Assigned</h3>
        <p style={{ margin: 0, fontSize: 13.5, color: '#6b7280' }}>
          Assign an approved BOM on the BOM tab before running MRP.
        </p>
      </div>
    )
  }

  if (loading) return <TabLoading label="Loading MRP runs..." />
  if (error) return <TabError message={error} />

  const latest = runs[0]

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <div>
          <h3 style={{ margin: 0, fontSize: 15, fontWeight: 700, color: PRIMARY }}>Material Requirements Planning</h3>
          <p style={{ margin: '2px 0 0', fontSize: 12.5, color: '#6b7280' }}>
            Explodes the assigned BOM and compares requirements against available stock.
          </p>
        </div>
        <button className="btn-primary" style={btnPrimary} disabled={running} onClick={handleRunMrp}>
          <Icon d={ic.refresh} size={14} color="#fff" /> {running ? 'Running...' : 'Run MRP'}
        </button>
      </div>

      {runError && (
        <div style={{ padding: '10px 14px', background: '#fef2f2', border: '1px solid #fecaca', borderRadius: 8, color: '#dc2626', fontSize: 12.5 }}>
          {runError}
        </div>
      )}

      {latest && (
        <div style={card}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 14 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <span style={{ fontSize: 11, fontWeight: 600, color: '#9ca3af', textTransform: 'uppercase', letterSpacing: '.04em' }}>Latest Run</span>
              <span style={{ fontFamily: 'monospace', fontWeight: 700, color: PRIMARY, fontSize: 13.5 }}>{latest.run_number}</span>
              <StatusBadge status={latest.status} small />
            </div>
            <button
              className="btn-outline"
              style={{ ...btnOutline, padding: '6px 14px', fontSize: 12.5 }}
              onClick={() => navigate(`/manager/mrp/runs/${latest.id}`)}
            >
              View Details <Icon d={ic.externalLink} size={13} color="#374151" />
            </button>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 14 }}>
            <MiniStat label="Total Items" value={latest.total_items} />
            <MiniStat label="Shortages" value={latest.items_with_shortage} tone={latest.items_with_shortage > 0 ? 'warning' : 'ok'} />
            <MiniStat label="Shortage Value" value={`₹${fmt(latest.total_shortage_value)}`} tone={latest.total_shortage_value > 0 ? 'warning' : 'ok'} />
          </div>
        </div>
      )}

      <div style={card}>
        <h3 style={{ margin: '0 0 14px', fontSize: 14.5, fontWeight: 700, color: PRIMARY }}>Run History</h3>
        {runs.length === 0 ? (
          <EmptyHint text="No MRP runs yet. Click “Run MRP” to generate the first one." />
        ) : (
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse' }}>
              <thead>
                <tr>{['Run Number', 'Status', 'Run At', 'Items', 'Shortages', 'Shortage Value', ''].map(h => <th key={h}>{h}</th>)}</tr>
              </thead>
              <tbody>
                {runs.map(r => (
                  <tr key={r.id} className="row-hover" onClick={() => navigate(`/manager/mrp/runs/${r.id}`)}>
                    <td style={{ fontFamily: 'monospace', fontWeight: 600, color: PRIMARY, fontSize: 12.5 }}>{r.run_number}</td>
                    <td><StatusBadge status={r.status} small /></td>
                    <td style={{ fontSize: 12.5, color: '#6b7280' }}>{fmtDate(r.run_at)}</td>
                    <td>{r.total_items}</td>
                    <td style={{ color: r.items_with_shortage > 0 ? '#dc2626' : '#374151', fontWeight: r.items_with_shortage > 0 ? 700 : 400 }}>
                      {r.items_with_shortage}
                    </td>
                    <td>₹{fmt(r.total_shortage_value)}</td>
                    <td><Icon d={ic.chevRight} size={14} color="#9ca3af" /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  )
}

function MiniStat({ label, value, tone }) {
  const toneColor = tone === 'warning' ? '#dc2626' : tone === 'ok' ? '#16a34a' : PRIMARY
  return (
    <div style={{ background: '#f8fafc', borderRadius: 10, padding: '12px 14px' }}>
      <div style={{ fontSize: 11.5, color: '#6b7280', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '.03em' }}>{label}</div>
      <div style={{ fontSize: 18, fontWeight: 700, color: toneColor, marginTop: 3 }}>{value}</div>
    </div>
  )
}

// ════════════════════════════════════════════════════════════════════════════
// SECTION: RESERVATIONS TAB
// GET /inventory/reservations/?project=
// ════════════════════════════════════════════════════════════════════════════

function ReservationsTab({ project }) {
  const navigate = useNavigate()
  const [reservations, setReservations] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  useEffect(() => {
    setLoading(true)
    setError(null)
    api.get('/inventory/reservations/', { params: { project: project.id } })
      .then(r => setReservations(r.data?.results || r.data || []))
      .catch(e => { console.error(e); setError('Could not load reservations.') })
      .finally(() => setLoading(false))
  }, [project.id])

  if (loading) return <TabLoading label="Loading reservations..." />
  if (error) return <TabError message={error} />

  const pending = reservations.filter(r => r.status === 'PENDING').length

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 16 }}>
        <MetricCard label="Total Reservations" value={reservations.length} />
        <MetricCard label="Awaiting Approval" value={pending} color={pending > 0 ? '#c8860a' : undefined} />
        <MetricCard label="Approved / Issued" value={reservations.filter(r => ['APPROVED', 'PARTIALLY_ISSUED', 'FULLY_ISSUED'].includes(r.status)).length} />
      </div>

      <div style={card}>
        <h3 style={{ margin: '0 0 14px', fontSize: 14.5, fontWeight: 700, color: PRIMARY }}>Stock Reservations</h3>
        {reservations.length === 0 ? (
          <EmptyHint text="No stock reservations linked to this project yet." />
        ) : (
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse' }}>
              <thead>
                <tr>{['Item Code', 'Name', 'Requested', 'Approved', 'Required By', 'Status', ''].map(h => <th key={h}>{h}</th>)}</tr>
              </thead>
              <tbody>
                {reservations.map(r => (
                  <tr key={r.id} className="row-hover" onClick={() => navigate(`/manager/inventory/reservations/${r.id}`)}>
                    <td style={{ fontFamily: 'monospace', fontWeight: 600, color: PRIMARY, fontSize: 12.5 }}>{r.item_code || '—'}</td>
                    <td>{r.item_name || '—'}</td>
                    <td style={{ fontWeight: 600 }}>{fmt(r.requested_qty)}</td>
                    <td>{r.approved_qty ? fmt(r.approved_qty) : '—'}</td>
                    <td style={{ fontSize: 12.5, color: '#6b7280' }}>{r.required_by_date ? fmtDate(r.required_by_date) : '—'}</td>
                    <td><StatusBadge status={r.status} small /></td>
                    <td><Icon d={ic.chevRight} size={14} color="#9ca3af" /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  )
}

// ════════════════════════════════════════════════════════════════════════════
// SECTION: PROCUREMENT TAB
// GET /purchase/indents/?project=
// GET /purchase/purchase-orders/?project=
// ════════════════════════════════════════════════════════════════════════════

function ProcurementTab({ project }) {
  const navigate = useNavigate()
  const [indents, setIndents] = useState([])
  const [pos, setPos] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [section, setSection] = useState('indents') // indents | pos

  useEffect(() => {
    setLoading(true)
    setError(null)
    Promise.all([
      api.get('/purchase/indents/', { params: { project: project.id } }),
      api.get('/purchase/purchase-orders/', { params: { project: project.id } }),
    ])
      .then(([iRes, pRes]) => {
        setIndents(iRes.data?.results || iRes.data || [])
        setPos(pRes.data?.results || pRes.data || [])
      })
      .catch(e => { console.error(e); setError('Could not load procurement data.') })
      .finally(() => setLoading(false))
  }, [project.id])

  if (loading) return <TabLoading label="Loading procurement data..." />
  if (error) return <TabError message={error} />

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 16 }}>
        <MetricCard label="Indents" value={indents.length} />
        <MetricCard label="Open Indents" value={indents.filter(i => !['FULFILLED', 'CANCELLED'].includes(i.status)).length} />
        <MetricCard label="Purchase Orders" value={pos.length} />
        <MetricCard label="Open POs" value={pos.filter(p => !['RECEIVED', 'CANCELLED'].includes(p.status)).length} />
      </div>

      <div style={{ display: 'flex', gap: 4, background: '#fff', border: `1px solid ${BORDER}`, borderRadius: 10, padding: 5, width: 'fit-content' }}>
        {[{ key: 'indents', label: 'Indents' }, { key: 'pos', label: 'Purchase Orders' }].map(t => (
          <button
            key={t.key}
            onClick={() => setSection(t.key)}
            style={{
              padding: '7px 16px', borderRadius: 7, border: 'none', fontSize: 12.5, fontWeight: 600,
              cursor: 'pointer', fontFamily: FONT,
              background: section === t.key ? PRIMARY : 'transparent',
              color: section === t.key ? '#fff' : '#6b7280',
            }}
          >
            {t.label}
          </button>
        ))}
      </div>

      {section === 'indents' ? (
        <div style={card}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
            <h3 style={{ margin: 0, fontSize: 14.5, fontWeight: 700, color: PRIMARY }}>Purchase Indents</h3>
            <button
              className="btn-outline"
              style={{ ...btnOutline, padding: '7px 14px', fontSize: 12.5 }}
              onClick={() => navigate(`/manager/purchase/indents/new?project=${project.id}`)}
            >
              <Icon d={ic.plus} size={13} color="#374151" /> New Indent
            </button>
          </div>
          {indents.length === 0 ? (
            <EmptyHint text="No indents raised for this project yet." />
          ) : (
            <div style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                <thead>
                  <tr>{['Indent No.', 'Type', 'Status', 'Items', 'Required By', 'Created', ''].map(h => <th key={h}>{h}</th>)}</tr>
                </thead>
                <tbody>
                  {indents.map(ind => (
                    <tr key={ind.id} className="row-hover" onClick={() => navigate(`/manager/purchase/indents/${ind.id}`)}>
                      <td style={{ fontFamily: 'monospace', fontWeight: 600, color: PRIMARY, fontSize: 12.5 }}>{ind.indent_number}</td>
                      <td style={{ fontSize: 12.5 }}>{ind.indent_type}</td>
                      <td><StatusBadge status={ind.status} small /></td>
                      <td>{ind.items_count || 0}</td>
                      <td style={{ fontSize: 12.5, color: '#6b7280' }}>{ind.required_by_date ? fmtDate(ind.required_by_date) : '—'}</td>
                      <td style={{ fontSize: 12.5, color: '#6b7280' }}>{fmtDate(ind.created_at)}</td>
                      <td><Icon d={ic.chevRight} size={14} color="#9ca3af" /></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      ) : (
        <div style={card}>
          <h3 style={{ margin: '0 0 14px', fontSize: 14.5, fontWeight: 700, color: PRIMARY }}>Purchase Orders</h3>
          {pos.length === 0 ? (
            <EmptyHint text="No purchase orders linked to this project yet." />
          ) : (
            <div style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                <thead>
                  <tr>{['PO Number', 'Vendor', 'Status', 'Delivery Date', 'Total Value', ''].map(h => <th key={h}>{h}</th>)}</tr>
                </thead>
                <tbody>
                  {pos.map(po => (
                    <tr key={po.id} className="row-hover" onClick={() => navigate(`/manager/purchase/purchase-orders/${po.id}`)}>
                      <td style={{ fontFamily: 'monospace', fontWeight: 600, color: PRIMARY, fontSize: 12.5 }}>{po.po_number}</td>
                      <td style={{ fontSize: 12.5 }}>{po.vendor_name || po.vendor}</td>
                      <td><StatusBadge status={po.status} small /></td>
                      <td style={{ fontSize: 12.5, color: '#6b7280' }}>{po.delivery_date ? fmtDate(po.delivery_date) : '—'}</td>
                      <td style={{ fontWeight: 600 }}>₹{fmt(po.total_value)}</td>
                      <td><Icon d={ic.chevRight} size={14} color="#9ca3af" /></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}
    </div>
  )
}

// ════════════════════════════════════════════════════════════════════════════
// SECTION: COSTS TAB
// GET/POST /projects/{id}/cost-entries/
// ════════════════════════════════════════════════════════════════════════════

function CostsTab({ project, onProjectUpdate }) {
  const [entries, setEntries] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [modalOpen, setModalOpen] = useState(false)

  const loadEntries = useCallback(() => {
    setLoading(true)
    api.get(`/projects/${project.id}/cost-entries/`)
      .then(r => setEntries(r.data?.results || r.data || []))
      .catch(e => { console.error(e); setError('Could not load cost ledger.') })
      .finally(() => setLoading(false))
  }, [project.id])

  useEffect(() => { loadEntries() }, [loadEntries])

  const cost = {
    procurement_cost: project.procurement_cost,
    inventory_cost: project.inventory_cost,
    labour_cost: project.labour_cost,
    vendor_cost: project.vendor_cost,
    other_cost: project.other_cost,
    total_cost: project.total_cost,
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 16 }}>
        <MetricCard label="Contract Value" value={`₹${fmt(project.contract_value)}`} />
        <MetricCard label="Total Cost" value={`₹${fmt(project.total_cost)}`} />
        <MetricCard label="Gross Profit" value={`₹${fmt(project.gross_profit)}`} color={project.gross_profit >= 0 ? '#0a9e6e' : '#d12b2b'} />
        <MetricCard label="Margin %" value={`${project.margin_pct}%`} color={project.margin_pct >= 20 ? '#0a9e6e' : project.margin_pct >= 0 ? '#c8860a' : '#d12b2b'} />
      </div>

      <div style={card}>
        <h3 style={{ margin: '0 0 16px', fontSize: 14.5, fontWeight: 700, color: PRIMARY }}>Cost Breakdown</h3>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          {[
            ['Procurement', cost.procurement_cost, '#3b82f6'],
            ['Inventory', cost.inventory_cost, '#8b5cf6'],
            ['Labour', cost.labour_cost, '#f59e0b'],
            ['Vendor', cost.vendor_cost, '#ec4899'],
            ['Other', cost.other_cost, '#6b7280'],
          ].map(([label, val, color]) => {
            const pct = cost.total_cost > 0 ? (val / cost.total_cost) * 100 : 0
            return (
              <div key={label}>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13, marginBottom: 4 }}>
                  <span style={{ color: '#374151', fontWeight: 500 }}>{label}</span>
                  <span style={{ fontWeight: 700, color: '#111827' }}>₹{fmt(val)}</span>
                </div>
                <div style={{ height: 7, background: '#f1f5f9', borderRadius: 99, overflow: 'hidden' }}>
                  <div style={{ height: '100%', width: `${pct}%`, background: color, borderRadius: 99 }} />
                </div>
              </div>
            )
          })}
        </div>
        <p style={{ fontSize: 11.5, color: '#9ca3af', margin: '14px 0 0' }}>
          Procurement and Inventory costs are kept in sync automatically from POs and material issues.
          Labour, Vendor, and Other costs are recorded manually below.
        </p>
      </div>

      <div style={card}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
          <h3 style={{ margin: 0, fontSize: 14.5, fontWeight: 700, color: PRIMARY }}>Cost Ledger</h3>
          <button className="btn-primary" style={{ ...btnPrimary, padding: '8px 16px', fontSize: 12.5 }} onClick={() => setModalOpen(true)}>
            <Icon d={ic.plus} size={13} color="#fff" /> Add Cost Entry
          </button>
        </div>

        {loading ? <TabLoading label="Loading ledger..." /> : error ? <TabError message={error} /> : entries.length === 0 ? (
          <EmptyHint text="No manual cost entries recorded yet." />
        ) : (
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse' }}>
              <thead>
                <tr>{['Type', 'Amount', 'Description', 'Recorded By', 'Date'].map(h => <th key={h}>{h}</th>)}</tr>
              </thead>
              <tbody>
                {entries.map(e => (
                  <tr key={e.id}>
                    <td>
                      <span style={{ fontSize: 11, fontWeight: 600, padding: '2px 10px', borderRadius: 12, background: '#f1f5f9', color: '#475569' }}>
                        {e.cost_type}
                      </span>
                    </td>
                    <td style={{ fontWeight: 700 }}>₹{fmt(e.amount)}</td>
                    <td style={{ fontSize: 12.5, color: '#374151' }}>{e.description || '—'}</td>
                    <td style={{ fontSize: 12.5, color: '#6b7280' }}>{e.recorded_by_name || '—'}</td>
                    <td style={{ fontSize: 12.5, color: '#6b7280' }}>{fmtDate(e.recorded_at)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {modalOpen && (
        <AddCostEntryModal
          project={project}
          onClose={() => setModalOpen(false)}
          onSaved={() => { setModalOpen(false); loadEntries(); onProjectUpdate(); }}
        />
      )}
    </div>
  )
}

function AddCostEntryModal({ project, onClose, onSaved }) {
  const [costType, setCostType] = useState('LABOUR')
  const [amount, setAmount] = useState('')
  const [description, setDescription] = useState('')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState(null)

  const handleSave = async () => {
    if (!amount || Number(amount) <= 0) { setError('Enter a valid amount.'); return }
    setSaving(true)
    setError(null)
    try {
      await api.post(`/projects/${project.id}/cost-entries/`, {
        cost_type: costType,
        amount: Number(amount),
        description,
      })
      onSaved()
    } catch (e) {
      setError(e.response?.data?.detail || 'Could not save cost entry.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <ModalShell title="Add Cost Entry" onClose={onClose}>
      <FieldGroup label="Cost Type">
        <select value={costType} onChange={e => setCostType(e.target.value)} style={modalInput}>
          <option value="LABOUR">Labour</option>
          <option value="VENDOR">Vendor</option>
          <option value="OTHER">Other</option>
        </select>
      </FieldGroup>
      <FieldGroup label="Amount">
        <input type="number" min="0" step="0.01" value={amount} onChange={e => setAmount(e.target.value)} placeholder="0.00" style={modalInput} />
      </FieldGroup>
      <FieldGroup label="Description">
        <textarea value={description} onChange={e => setDescription(e.target.value)} style={{ ...modalInput, height: 70, resize: 'vertical' }} />
      </FieldGroup>
      {error && <div style={{ color: '#dc2626', fontSize: 13, marginBottom: 12 }}>{error}</div>}
      <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, marginTop: 8 }}>
        <button className="btn-outline" style={btnOutline} onClick={onClose}>Cancel</button>
        <button className="btn-primary" style={btnPrimary} disabled={saving} onClick={handleSave}>
          {saving ? 'Saving...' : 'Save Entry'}
        </button>
      </div>
    </ModalShell>
  )
}

// ════════════════════════════════════════════════════════════════════════════
// SECTION: MILESTONES TAB
// GET/POST /projects/{id}/milestones/
// PATCH    /projects/milestones/{milestoneId}/
// ════════════════════════════════════════════════════════════════════════════

function MilestonesTab({ project }) {
  const [milestones, setMilestones] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [modalOpen, setModalOpen] = useState(false)
  const [togglingId, setTogglingId] = useState(null)

  const loadMilestones = useCallback(() => {
    setLoading(true)
    api.get(`/projects/${project.id}/milestones/`)
      .then(r => setMilestones((r.data?.results || r.data || []).sort((a, b) => new Date(a.due_date) - new Date(b.due_date))))
      .catch(e => { console.error(e); setError('Could not load milestones.') })
      .finally(() => setLoading(false))
  }, [project.id])

  useEffect(() => { loadMilestones() }, [loadMilestones])

  const toggleComplete = async (m) => {
    setTogglingId(m.id)
    try {
      await api.patch(`/projects/milestones/${m.id}/`, { is_completed: !m.is_completed })
      await loadMilestones()
    } catch (e) {
      console.error(e)
      alert('Could not update milestone.')
    } finally {
      setTogglingId(null)
    }
  }

  if (loading) return <TabLoading label="Loading milestones..." />
  if (error) return <TabError message={error} />

  const completedCount = milestones.filter(m => m.is_completed).length
  const overdue = milestones.filter(m => !m.is_completed && m.due_date && new Date(m.due_date) < new Date())

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 16 }}>
        <MetricCard label="Total Milestones" value={milestones.length} />
        <MetricCard label="Completed" value={`${completedCount} / ${milestones.length}`} color="#0a9e6e" />
        <MetricCard label="Overdue" value={overdue.length} color={overdue.length > 0 ? '#d12b2b' : undefined} />
      </div>

      <div style={card}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
          <h3 style={{ margin: 0, fontSize: 14.5, fontWeight: 700, color: PRIMARY }}>Milestones</h3>
          <button className="btn-primary" style={{ ...btnPrimary, padding: '8px 16px', fontSize: 12.5 }} onClick={() => setModalOpen(true)}>
            <Icon d={ic.plus} size={13} color="#fff" /> Add Milestone
          </button>
        </div>

        {milestones.length === 0 ? (
          <EmptyHint text="No milestones added yet." />
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column' }}>
            {milestones.map(m => {
              const isOverdue = !m.is_completed && m.due_date && new Date(m.due_date) < new Date()
              return (
                <div key={m.id} style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '12px 4px', borderBottom: '1px solid #f9fafb' }}>
                  <button
                    onClick={() => toggleComplete(m)}
                    disabled={togglingId === m.id}
                    style={{
                      width: 20, height: 20, borderRadius: '50%', flexShrink: 0, cursor: 'pointer',
                      border: `2px solid ${m.is_completed ? '#0fc878' : '#d1d5db'}`,
                      background: m.is_completed ? '#0fc878' : '#fff',
                      display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 0,
                    }}
                  >
                    {m.is_completed && <Icon d={ic.check} size={11} color="#fff" />}
                  </button>
                  <div style={{ flex: 1 }}>
                    <div style={{ fontSize: 13.5, fontWeight: 500, color: m.is_completed ? '#9ca3af' : '#111827', textDecoration: m.is_completed ? 'line-through' : 'none' }}>
                      {m.title}
                    </div>
                    {m.notes && <div style={{ fontSize: 12, color: '#9ca3af', marginTop: 2 }}>{m.notes}</div>}
                  </div>
                  <span style={{ fontSize: 12, fontWeight: isOverdue ? 700 : 400, color: isOverdue ? '#dc2626' : '#6b7280' }}>
                    {m.is_completed ? `Completed ${fmtDate(m.completed_date)}` : `Due ${fmtDate(m.due_date)}`}
                    {isOverdue && ' · Overdue'}
                  </span>
                </div>
              )
            })}
          </div>
        )}
      </div>

      {modalOpen && (
        <AddMilestoneModal project={project} onClose={() => setModalOpen(false)} onSaved={() => { setModalOpen(false); loadMilestones(); }} />
      )}
    </div>
  )
}

function AddMilestoneModal({ project, onClose, onSaved }) {
  const [title, setTitle] = useState('')
  const [dueDate, setDueDate] = useState('')
  const [notes, setNotes] = useState('')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState(null)

  const handleSave = async () => {
    if (!title.trim()) { setError('Title is required.'); return }
    if (!dueDate) { setError('Due date is required.'); return }
    setSaving(true)
    setError(null)
    try {
      await api.post(`/projects/${project.id}/milestones/`, { title: title.trim(), due_date: dueDate, notes })
      onSaved()
    } catch (e) {
      setError(e.response?.data?.detail || 'Could not create milestone.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <ModalShell title="Add Milestone" onClose={onClose}>
      <FieldGroup label="Title">
        <input value={title} onChange={e => setTitle(e.target.value)} placeholder="e.g. Engineering drawings approved" style={modalInput} />
      </FieldGroup>
      <FieldGroup label="Due Date">
        <input type="date" value={dueDate} onChange={e => setDueDate(e.target.value)} style={modalInput} />
      </FieldGroup>
      <FieldGroup label="Notes (optional)">
        <textarea value={notes} onChange={e => setNotes(e.target.value)} style={{ ...modalInput, height: 70, resize: 'vertical' }} />
      </FieldGroup>
      {error && <div style={{ color: '#dc2626', fontSize: 13, marginBottom: 12 }}>{error}</div>}
      <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, marginTop: 8 }}>
        <button className="btn-outline" style={btnOutline} onClick={onClose}>Cancel</button>
        <button className="btn-primary" style={btnPrimary} disabled={saving} onClick={handleSave}>
          {saving ? 'Saving...' : 'Add Milestone'}
        </button>
      </div>
    </ModalShell>
  )
}

// ════════════════════════════════════════════════════════════════════════════
// SECTION: DOCUMENTS TAB
// GET/POST /projects/{id}/documents/
// DELETE   /projects/documents/{docId}/
// ════════════════════════════════════════════════════════════════════════════

const DOC_TYPE_LABELS = {
  CONTRACT: 'Contract', DRAWING: 'Drawing', SPEC: 'Specification', PO: 'Purchase Order', OTHER: 'Other',
}

function DocumentsTab({ project }) {
  const [documents, setDocuments] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [modalOpen, setModalOpen] = useState(false)
  const [deletingId, setDeletingId] = useState(null)

  const loadDocuments = useCallback(() => {
    setLoading(true)
    api.get(`/projects/${project.id}/documents/`)
      .then(r => setDocuments(r.data?.results || r.data || []))
      .catch(e => { console.error(e); setError('Could not load documents.') })
      .finally(() => setLoading(false))
  }, [project.id])

  useEffect(() => { loadDocuments() }, [loadDocuments])

  const handleDelete = async (docId) => {
    if (!window.confirm('Delete this document?')) return
    setDeletingId(docId)
    try {
      await api.delete(`/projects/documents/${docId}/`)
      await loadDocuments()
    } catch (e) {
      console.error(e)
      alert('Could not delete document.')
    } finally {
      setDeletingId(null)
    }
  }

  if (loading) return <TabLoading label="Loading documents..." />
  if (error) return <TabError message={error} />

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      <div style={card}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
          <h3 style={{ margin: 0, fontSize: 14.5, fontWeight: 700, color: PRIMARY }}>Documents ({documents.length})</h3>
          <button className="btn-primary" style={{ ...btnPrimary, padding: '8px 16px', fontSize: 12.5 }} onClick={() => setModalOpen(true)}>
            <Icon d={ic.upload} size={13} color="#fff" /> Upload Document
          </button>
        </div>

        {documents.length === 0 ? (
          <EmptyHint text="No documents uploaded for this project yet." />
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {documents.map(doc => (
              <div key={doc.id} style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '12px 14px', background: '#f8fafc', borderRadius: 10 }}>
                <div style={{ width: 38, height: 38, borderRadius: 10, background: '#eff6ff', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                  <Icon d={ic.file} size={17} color={ACCENT} />
                </div>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ fontSize: 13.5, fontWeight: 600, color: '#111827', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                    {doc.title}
                  </div>
                  <div style={{ fontSize: 11.5, color: '#9ca3af', marginTop: 1 }}>
                    {DOC_TYPE_LABELS[doc.doc_type] || doc.doc_type} · Uploaded {fmtDate(doc.uploaded_at)}
                    {doc.uploaded_by_name && ` by ${doc.uploaded_by_name}`}
                  </div>
                </div>
                {doc.file && (
                  <a href={doc.file} target="_blank" rel="noopener noreferrer" style={{ ...btnOutline, padding: '6px 12px', fontSize: 12, textDecoration: 'none' }}>
                    <Icon d={ic.download} size={13} color="#374151" /> Download
                  </a>
                )}
                <button
                  onClick={() => handleDelete(doc.id)}
                  disabled={deletingId === doc.id}
                  style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#9ca3af', padding: 6, display: 'flex' }}
                >
                  <Icon d={ic.trash} size={15} color="#9ca3af" />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      {modalOpen && (
        <UploadDocumentModal project={project} onClose={() => setModalOpen(false)} onUploaded={() => { setModalOpen(false); loadDocuments(); }} />
      )}
    </div>
  )
}

function UploadDocumentModal({ project, onClose, onUploaded }) {
  const [docType, setDocType] = useState('OTHER')
  const [title, setTitle] = useState('')
  const [file, setFile] = useState(null)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState(null)

  const handleSave = async () => {
    if (!title.trim()) { setError('Title is required.'); return }
    if (!file) { setError('Please choose a file.'); return }
    setSaving(true)
    setError(null)
    try {
      const formData = new FormData()
      formData.append('doc_type', docType)
      formData.append('title', title.trim())
      formData.append('file', file)
      await api.post(`/projects/${project.id}/documents/`, formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      })
      onUploaded()
    } catch (e) {
      setError(e.response?.data?.detail || 'Could not upload document.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <ModalShell title="Upload Document" onClose={onClose}>
      <FieldGroup label="Document Type">
        <select value={docType} onChange={e => setDocType(e.target.value)} style={modalInput}>
          {Object.entries(DOC_TYPE_LABELS).map(([val, label]) => <option key={val} value={val}>{label}</option>)}
        </select>
      </FieldGroup>
      <FieldGroup label="Title">
        <input value={title} onChange={e => setTitle(e.target.value)} placeholder="e.g. Signed Contract" style={modalInput} />
      </FieldGroup>
      <FieldGroup label="File">
        <input type="file" onChange={e => setFile(e.target.files[0] || null)} style={modalInput} />
      </FieldGroup>
      {error && <div style={{ color: '#dc2626', fontSize: 13, marginBottom: 12 }}>{error}</div>}
      <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, marginTop: 8 }}>
        <button className="btn-outline" style={btnOutline} onClick={onClose}>Cancel</button>
        <button className="btn-primary" style={btnPrimary} disabled={saving} onClick={handleSave}>
          {saving ? 'Uploading...' : 'Upload'}
        </button>
      </div>
    </ModalShell>
  )
}

function AssignBomModal({ project, onClose, onAssigned }) {
  const [bom, setBom] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [assigning, setAssigning] = useState(false)

  useEffect(() => {
    // Looking up the active approved BOM by the project's parent item isn't directly
    // applicable since Project doesn't have a single "item" — this assumes the
    // workflow is: engineering creates+approves a BOM, then PM assigns it here by ID.
    // Since active-for-item requires an item_id, and Projects don't carry one directly,
    // we ask the user for the BOM id/number to assign instead of auto-resolving it.
    setLoading(false)
  }, [])

  const [bomIdInput, setBomIdInput] = useState('')
  const [lookupLoading, setLookupLoading] = useState(false)
  const [foundBom, setFoundBom] = useState(null)

  const handleLookup = async () => {
    if (!bomIdInput.trim()) return
    setLookupLoading(true)
    setError(null)
    setFoundBom(null)
    try {
      const res = await api.get(`/engineering/boms/${bomIdInput.trim()}/tree/`)
      if (res.data.status !== 'APPROVED') {
        setError(`This BOM is ${res.data.status}, not APPROVED. Only approved BOMs can be assigned.`)
      } else {
        setFoundBom(res.data)
      }
    } catch (e) {
      setError('BOM not found. Check the ID and try again.')
    } finally {
      setLookupLoading(false)
    }
  }

  const handleAssign = async () => {
    if (!foundBom) return
    setAssigning(true)
    try {
      await api.post(`/projects/${project.id}/assign-bom/`, { bom_id: foundBom.id })
      onAssigned()
    } catch (e) {
      setError(e.response?.data?.bom_id || 'Could not assign BOM.')
    } finally {
      setAssigning(false)
    }
  }

  return (
    <ModalShell title="Assign BOM" onClose={onClose}>
      <p style={{ fontSize: 13, color: '#6b7280', marginBottom: 16 }}>
        Enter the BOM ID provided by Engineering. Only APPROVED BOMs can be assigned to a project.
      </p>
      <div style={{ display: 'flex', gap: 10, marginBottom: 14 }}>
        <input
          value={bomIdInput}
          onChange={e => setBomIdInput(e.target.value)}
          placeholder="BOM ID (UUID)"
          style={{ flex: 1, padding: '10px 13px', border: `1.5px solid ${BORDER}`, borderRadius: 8, fontSize: 13.5, fontFamily: FONT }}
        />
        <button className="btn-outline" style={btnOutline} onClick={handleLookup} disabled={lookupLoading}>
          {lookupLoading ? 'Looking up...' : 'Look Up'}
        </button>
      </div>

      {error && <div style={{ color: '#dc2626', fontSize: 13, marginBottom: 14 }}>{error}</div>}

      {foundBom && (
        <div style={{ padding: '12px 14px', background: '#f0fdf4', border: '1px solid #bbf7d0', borderRadius: 10, marginBottom: 16 }}>
          <div style={{ fontWeight: 700, color: '#15803d', fontSize: 13.5 }}>{foundBom.bom_number} — {foundBom.name}</div>
          <div style={{ fontSize: 12, color: '#16a34a', marginTop: 2 }}>Version {foundBom.version} · Approved</div>
        </div>
      )}

      <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
        <button className="btn-outline" style={btnOutline} onClick={onClose}>Cancel</button>
        <button className="btn-primary" style={btnPrimary} disabled={!foundBom || assigning} onClick={handleAssign}>
          {assigning ? 'Assigning...' : 'Assign BOM'}
        </button>
      </div>
    </ModalShell>
  )
}

function NewBomRevisionModal({ bom, onClose, onCreated }) {
  const [newVersion, setNewVersion] = useState('')
  const [effectiveDate, setEffectiveDate] = useState(new Date().toISOString().split('T')[0])
  const [description, setDescription] = useState('')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState(null)

  const handleSave = async () => {
    if (!newVersion.trim()) { setError('Version label is required.'); return }
    setSaving(true)
    setError(null)
    try {
      await api.post(`/engineering/boms/${bom.id}/new-revision/`, {
        new_version: newVersion.trim(), effective_date: effectiveDate, description,
      })
      onCreated()
    } catch (e) {
      setError(e.response?.data?.detail || 'Could not create revision.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <ModalShell title="Create New BOM Revision" onClose={onClose}>
      <p style={{ fontSize: 13, color: '#6b7280', marginBottom: 16 }}>
        This clones <strong>{bom.bom_number}</strong> into a new DRAFT revision and marks the current version OBSOLETE once the new one is approved.
      </p>
      <FieldGroup label="New Version Label">
        <input value={newVersion} onChange={e => setNewVersion(e.target.value)} placeholder="e.g. Rev B" style={modalInput} />
      </FieldGroup>
      <FieldGroup label="Effective Date">
        <input type="date" value={effectiveDate} onChange={e => setEffectiveDate(e.target.value)} style={modalInput} />
      </FieldGroup>
      <FieldGroup label="Description (optional)">
        <textarea value={description} onChange={e => setDescription(e.target.value)} style={{ ...modalInput, height: 70, resize: 'vertical' }} />
      </FieldGroup>
      {error && <div style={{ color: '#dc2626', fontSize: 13, marginBottom: 12 }}>{error}</div>}
      <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, marginTop: 8 }}>
        <button className="btn-outline" style={btnOutline} onClick={onClose}>Cancel</button>
        <button className="btn-primary" style={btnPrimary} disabled={saving} onClick={handleSave}>
          {saving ? 'Creating...' : 'Create Revision'}
        </button>
      </div>
    </ModalShell>
  )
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

function ModalShell({ title, onClose, children, maxWidth = 480 }) {
  return (
    <div style={{ position: 'fixed', inset: 0, background: 'rgba(15,23,42,.5)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000, backdropFilter: 'blur(4px)', padding: 16 }}>
      <div style={{ background: '#fff', borderRadius: 16, width: '100%', maxWidth, boxShadow: '0 20px 56px rgba(0,0,0,.18)', maxHeight: '90vh', overflowY: 'auto' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '18px 22px', borderBottom: `1px solid #f3f4f6` }}>
          <h2 style={{ margin: 0, fontSize: 17, fontWeight: 700, color: PRIMARY }}>{title}</h2>
          <button onClick={onClose} style={{ width: 30, height: 30, borderRadius: 8, border: `1.5px solid ${BORDER}`, background: '#fff', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <Icon d={ic.x} size={14} color="#6b7280" />
          </button>
        </div>
        <div style={{ padding: '20px 22px' }}>{children}</div>
      </div>
    </div>
  )
}