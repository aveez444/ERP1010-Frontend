// pages/shared/production/ProductionOrders.jsx
//
// Filterable master list of production orders + a "New Order" modal.
//
// Route: { path: 'production/orders', element: <ProductionOrders /> }  // under /manager or /employee
//
// Talks to apps/production:
//   GET  /production/orders/?project=&status=&top_level_only=true&page=   (paginated, PAGE_SIZE=20)
//   POST /production/orders/create/
//   GET  /production/routing-templates/                                  (for the create-order template picker)

import { useEffect, useState, useCallback } from 'react'
import { useNavigate } from 'react-router-dom'
import api from '../../../api/axios'

const PRIMARY = '#122C41'
const ACCENT  = '#1e88e5'
const BORDER  = '#e2e8f0'
const FONT    = "'Inter', 'Segoe UI', sans-serif"
const PRODUCTION_BASE = '/production'

const fmt = n => new Intl.NumberFormat('en-IN').format(n ?? 0)
const fmtDate = d => d ? new Date(d).toLocaleDateString() : '—'

const Icon = ({ d, size = 16, color = 'currentColor' }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d={d} /></svg>
)
const ic = {
  plus: 'M12 5v14M5 12h14',
  x: 'M18 6L6 18M6 6l12 12',
  refresh: 'M23 4v6h-6M1 20v-6h6M3.51 9a9 9 0 0 1 14.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0 0 20.49 15',
  chevLeft: 'M15 18l-6-6 6-6',
  chevRight: 'M9 18l6-6-6-6',
  alertTriangle: 'M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0zM12 9v4M12 17h.01',
  alertCircle: 'M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20zM12 8v4M12 16h.01',
  package: 'M16.5 9.4l-9-5.19M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16zM3.27 6.96L12 12.01l8.73-5.05M12 22.08V12',
}

const STATUS_COLORS = {
  PLANNING: { bg: '#fffbe6', color: '#c8860a', dot: '#f0a500' },
  RELEASED: { bg: '#eff6ff', color: '#2563eb', dot: '#3b82f6' },
  IN_PROGRESS: { bg: '#fffbe6', color: '#c8860a', dot: '#f0a500' },
  ON_HOLD: { bg: '#fff0f0', color: '#d12b2b', dot: '#f04040' },
  COMPLETED: { bg: '#e6fff5', color: '#0a9e6e', dot: '#0fc878' },
  CANCELLED: { bg: '#f1f5f9', color: '#64748b', dot: '#94a3b8' },
}
const STATUS_LABELS = { PLANNING: 'Planning', RELEASED: 'Released', IN_PROGRESS: 'In Progress', ON_HOLD: 'On Hold', COMPLETED: 'Completed', CANCELLED: 'Cancelled' }
const STATUS_OPTIONS = ['PLANNING', 'RELEASED', 'IN_PROGRESS', 'ON_HOLD', 'COMPLETED', 'CANCELLED']

function StatusBadge({ status, small }) {
  const s = STATUS_COLORS[status] || { bg: '#f1f5f9', color: '#475569', dot: '#94a3b8' }
  return (
    <span style={{ background: s.bg, color: s.color, padding: small ? '3px 9px' : '4px 12px', borderRadius: 20, fontSize: small ? 11 : 12, fontWeight: 600, display: 'inline-flex', alignItems: 'center', gap: 6, whiteSpace: 'nowrap' }}>
      <span style={{ width: small ? 6 : 7, height: small ? 6 : 7, borderRadius: '50%', background: s.dot, flexShrink: 0 }} />
      {STATUS_LABELS[status] || status || '—'}
    </span>
  )
}

const card = { background: '#fff', border: `1px solid ${BORDER}`, borderRadius: 14, boxShadow: '0 1px 6px rgba(0,0,0,0.05)' }
const btnPrimary = { background: PRIMARY, color: '#fff', border: 'none', padding: '9px 16px', borderRadius: 9, fontSize: 13, fontWeight: 700, cursor: 'pointer', fontFamily: FONT, display: 'inline-flex', alignItems: 'center', gap: 7 }
const btnOutline = { border: `1.5px solid ${BORDER}`, background: '#fff', color: '#374151', padding: '8px 15px', borderRadius: 9, fontSize: 12.5, fontWeight: 600, cursor: 'pointer', fontFamily: FONT, display: 'inline-flex', alignItems: 'center', gap: 7 }
const modalInput = { width: '100%', padding: '10px 13px', border: `1.5px solid ${BORDER}`, borderRadius: 8, fontSize: 13.5, fontFamily: FONT, color: '#111827', background: '#fff', boxSizing: 'border-box' }
const filterInput = { padding: '9px 12px', border: `1.5px solid ${BORDER}`, borderRadius: 8, fontSize: 13, fontFamily: FONT, color: '#111827', background: '#fff' }

function FieldGroup({ label, children }) {
  return (
    <div style={{ marginBottom: 14 }}>
      <label style={{ fontSize: 11, fontWeight: 600, color: '#9ca3af', letterSpacing: '.05em', textTransform: 'uppercase', display: 'block', marginBottom: 6 }}>{label}</label>
      {children}
    </div>
  )
}
function ModalShell({ title, onClose, children, maxWidth = 520 }) {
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
function TabLoading({ label }) {
  return (
    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 10, padding: 60, color: '#94a3b8' }}>
      <div style={{ width: 18, height: 18, border: `2px solid ${BORDER}`, borderTopColor: PRIMARY, borderRadius: '50%', animation: 'spin .8s linear infinite' }} />
      {label}
    </div>
  )
}
function EmptyState({ text }) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 10, padding: '48px 20px', color: '#9ca3af' }}>
      <Icon d={ic.package} size={26} color="#cbd5e1" />
      <span style={{ fontSize: 13.5 }}>{text}</span>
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

export default function ProductionOrders({ role = 'manager' }) {
  const navigate = useNavigate()

  const [orders, setOrders] = useState([])
  const [count, setCount] = useState(0)
  const [page, setPage] = useState(1)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  const [projects, setProjects] = useState([])
  const [projectFilter, setProjectFilter] = useState('')
  const [statusFilter, setStatusFilter] = useState('')
  const [topLevelOnly, setTopLevelOnly] = useState(true)

  const [createOpen, setCreateOpen] = useState(false)

  const basePath = role === 'employee' ? '/employee' : '/manager'

  useEffect(() => {
    fetchAllPages('/projects/', { status: 'ACTIVE' })
      .then(setProjects)
      .catch(() => setProjects([]))
  }, [])

  const load = useCallback(() => {
    setLoading(true)
    setError(null)
    const params = { page }
    if (projectFilter) params.project = projectFilter
    if (statusFilter) params.status = statusFilter
    if (topLevelOnly) params.top_level_only = 'true'

    api.get(`${PRODUCTION_BASE}/orders/`, { params })
      .then(r => {
        const data = r.data
        setOrders(Array.isArray(data) ? data : data.results || [])
        setCount(Array.isArray(data) ? data.length : data.count || 0)
      })
      .catch(e => { console.error(e); setError('Could not load production orders.') })
      .finally(() => setLoading(false))
  }, [page, projectFilter, statusFilter, topLevelOnly])

  useEffect(() => { load() }, [load])
  useEffect(() => { setPage(1) }, [projectFilter, statusFilter, topLevelOnly])

  const pageSize = 20
  const totalPages = Math.max(1, Math.ceil(count / pageSize))

  return (
    <div style={{ fontFamily: FONT, background: '#f8fafc', minHeight: '100vh' }}>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&display=swap');
        * { box-sizing: border-box; }
        @keyframes spin { to { transform: rotate(360deg); } }
        input:focus, select:focus { outline:none; border-color:${ACCENT} !important; box-shadow:0 0 0 3px ${ACCENT}18 !important; }
        input, select { font-family:${FONT} !important; }
        .btn-primary:hover { background:#1a3f5c !important; }
        .btn-outline:hover:not(:disabled) { background:#f1f5f9 !important; }
        .btn-outline:disabled { opacity:.4; cursor:not-allowed; }
        tbody tr.row-hover:hover { background:#f8fafc; cursor:pointer; }
        thead th { background:${PRIMARY}; color:#e2e8f0; font-size:11.5px; font-weight:600; text-transform:uppercase; letter-spacing:.04em; padding:11px 14px; text-align:left; white-space:nowrap; }
        tbody td { padding:11px 14px; font-size:13px; color:#374151; border-bottom:1px solid #f1f5f9; }
        tbody tr:last-child td { border-bottom:none; }
        .checkbox-label { display:flex; align-items:center; gap:7px; font-size:12.5px; color:#374151; cursor:pointer; }
      `}</style>

      <div style={{ maxWidth: 1320, margin: '0 auto', padding: '24px 20px 60px' }}>
        {/* ── HEADER ── */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 18, flexWrap: 'wrap', gap: 12 }}>
          <div>
            <h1 style={{ margin: 0, fontSize: 21, fontWeight: 700, color: PRIMARY }}>Production Orders</h1>
            <p style={{ margin: '4px 0 0', fontSize: 13, color: '#6b7280' }}>{fmt(count)} order{count === 1 ? '' : 's'}</p>
          </div>
          <button className="btn-primary" style={btnPrimary} onClick={() => setCreateOpen(true)}>
            <Icon d={ic.plus} size={14} color="#fff" /> New Order
          </button>
        </div>

        {/* ── FILTERS ── */}
        <div style={{ display: 'flex', gap: 10, alignItems: 'center', marginBottom: 16, flexWrap: 'wrap' }}>
          <select value={projectFilter} onChange={e => setProjectFilter(e.target.value)} style={filterInput}>
            <option value="">All Projects</option>
            {projects.map(p => <option key={p.id} value={p.id}>{p.project_number} — {p.name}</option>)}
          </select>
          <select value={statusFilter} onChange={e => setStatusFilter(e.target.value)} style={filterInput}>
            <option value="">All Statuses</option>
            {STATUS_OPTIONS.map(s => <option key={s} value={s}>{STATUS_LABELS[s]}</option>)}
          </select>
          <label className="checkbox-label">
            <input type="checkbox" checked={topLevelOnly} onChange={e => setTopLevelOnly(e.target.checked)} />
            Top-level orders only
          </label>
          <button className="btn-outline" style={{ ...btnOutline, marginLeft: 'auto' }} onClick={load} disabled={loading}>
            <Icon d={ic.refresh} size={14} color="#6b7280" /> Refresh
          </button>
        </div>

        {/* ── TABLE ── */}
        {loading ? <TabLoading label="Loading orders..." /> : error ? (
          <div style={{ ...card, padding: 20, color: '#dc2626', display: 'flex', alignItems: 'center', gap: 10 }}>
            <Icon d={ic.alertCircle} size={18} color="#dc2626" /> {error}
          </div>
        ) : orders.length === 0 ? (
          <div style={card}><EmptyState text="No production orders match these filters." /></div>
        ) : (
          <div style={{ ...card, padding: 0, overflow: 'hidden' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse' }}>
              <thead><tr>
                <th>Order #</th><th>Project</th><th>Item</th><th>Unit Serial</th><th>Qty</th>
                <th>Status</th><th>Progress</th><th>Planned End</th><th>Holds</th>
              </tr></thead>
              <tbody>
                {orders.map(o => (
                  <tr key={o.id} className="row-hover" onClick={() => navigate(`${basePath}/production/orders/${o.id}`)}>
                    <td style={{ fontFamily: 'monospace', color: ACCENT, fontWeight: 600 }}>{o.production_order_number}</td>
                    <td style={{ fontFamily: 'monospace' }}>{o.project_number}</td>
                    <td>{o.item_name}</td>
                    <td>{o.unit_serial || '—'}</td>
                    <td>{fmt(o.quantity)}</td>
                    <td><StatusBadge status={o.status} small /></td>
                    <td>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                        <div style={{ width: 60, height: 6, background: '#f1f5f9', borderRadius: 99, overflow: 'hidden' }}>
                          <div style={{ height: '100%', width: `${o.progress_pct}%`, background: ACCENT, borderRadius: 99 }} />
                        </div>
                        <span style={{ fontSize: 12, color: '#6b7280' }}>{o.progress_pct}%</span>
                      </div>
                    </td>
                    <td>{fmtDate(o.planned_end)}</td>
                    <td>
                      {o.open_holds_count > 0 ? (
                        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4, color: '#dc2626', fontWeight: 700, fontSize: 12.5 }}>
                          <Icon d={ic.alertTriangle} size={12} color="#dc2626" /> {o.open_holds_count}
                        </span>
                      ) : '—'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>

            {/* ── PAGINATION ── */}
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'flex-end', gap: 10, padding: '14px 18px', borderTop: `1px solid ${BORDER}` }}>
              <span style={{ fontSize: 12.5, color: '#6b7280', marginRight: 6 }}>Page {page} of {totalPages}</span>
              <button className="btn-outline" style={{ ...btnOutline, padding: '6px 10px' }} disabled={page <= 1} onClick={() => setPage(p => p - 1)}>
                <Icon d={ic.chevLeft} size={14} color="#6b7280" />
              </button>
              <button className="btn-outline" style={{ ...btnOutline, padding: '6px 10px' }} disabled={page >= totalPages} onClick={() => setPage(p => p + 1)}>
                <Icon d={ic.chevRight} size={14} color="#6b7280" />
              </button>
            </div>
          </div>
        )}
      </div>

      {createOpen && (
        <CreateOrderModal
          projects={projects}
          onClose={() => setCreateOpen(false)}
          onCreated={(order) => { setCreateOpen(false); navigate(`${basePath}/production/orders/${order.id}`) }}
        />
      )}
    </div>
  )
}

function ItemSearchSelect({ value, label, onChange }) {
  const [query, setQuery] = useState('')
  const [results, setResults] = useState([])
  const [open, setOpen] = useState(false)
  const [searching, setSearching] = useState(false)

  useEffect(() => {
    if (!query.trim()) { setResults([]); return }
    setSearching(true)
    const t = setTimeout(() => {
      api.get('/inventory/items/', { params: { search: query, is_active: 'true' } })
        .then(r => setResults(Array.isArray(r.data) ? r.data : r.data.results || []))
        .catch(() => setResults([]))
        .finally(() => setSearching(false))
    }, 300)
    return () => clearTimeout(t)
  }, [query])

  if (value) {
    return (
      <div style={{ display: 'flex', alignItems: 'center', gap: 8, ...modalInput }}>
        <span style={{ flex: 1, fontWeight: 600 }}>{label}</span>
        <button type="button" onClick={() => onChange('', '')} style={{ border: 'none', background: 'none', cursor: 'pointer', color: '#9ca3af', padding: 0 }}>
          <Icon d={ic.x} size={14} color="#9ca3af" />
        </button>
      </div>
    )
  }

  return (
    <div style={{ position: 'relative' }}>
      <input
        value={query}
        onChange={e => { setQuery(e.target.value); setOpen(true) }}
        onFocus={() => setOpen(true)}
        placeholder="Search by item code or name…"
        style={modalInput}
      />
      {open && query.trim() && (
        <div style={{ position: 'absolute', top: '100%', left: 0, right: 0, marginTop: 4, background: '#fff', border: `1.5px solid ${BORDER}`, borderRadius: 8, boxShadow: '0 8px 24px rgba(0,0,0,.1)', maxHeight: 220, overflowY: 'auto', zIndex: 20 }}>
          {searching ? (
            <div style={{ padding: 12, fontSize: 12.5, color: '#9ca3af' }}>Searching…</div>
          ) : results.length === 0 ? (
            <div style={{ padding: 12, fontSize: 12.5, color: '#9ca3af' }}>No items found.</div>
          ) : results.map(item => (
            <div
              key={item.id}
              onClick={() => { onChange(item.id, `${item.item_code} — ${item.name}`); setOpen(false); setQuery('') }}
              style={{ padding: '9px 12px', fontSize: 13, cursor: 'pointer', borderBottom: '1px solid #f3f4f6' }}
              onMouseDown={e => e.preventDefault()}
            >
              <span style={{ fontFamily: 'monospace', color: ACCENT, marginRight: 8 }}>{item.item_code}</span>{item.name}
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

// ════════════════════════════════════════════════════════════════════════════
// CREATE ORDER MODAL — POST /production/orders/create/
// ════════════════════════════════════════════════════════════════════════════

function CreateOrderModal({ projects, onClose, onCreated }) {
  const [templates, setTemplates] = useState([])
  const [projectId, setProjectId] = useState('')
  const [itemId, setItemId] = useState('')
  const [itemLabel, setItemLabel] = useState('')
  const [templateId, setTemplateId] = useState('')
  const [unitSerial, setUnitSerial] = useState('')
  const [quantity, setQuantity] = useState(1)
  const [plannedStart, setPlannedStart] = useState('')
  const [plannedEnd, setPlannedEnd] = useState('')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState(null)

  useEffect(() => {
    fetchAllPages(`${PRODUCTION_BASE}/routing-templates/`)
      .then(setTemplates)
      .catch(() => setTemplates([]))
  }, [])

  const handleSave = async () => {
    if (!projectId) { setError('Project is required.'); return }
    if (!itemId) { setError('Item is required.'); return }
    setSaving(true)
    setError(null)
    try {
      const res = await api.post(`${PRODUCTION_BASE}/orders/create/`, {
        project_id: projectId,
        item_id: itemId,
        routing_template_id: templateId || null,
        unit_serial: unitSerial,
        quantity: Number(quantity) || 1,
        planned_start: plannedStart || null,
        planned_end: plannedEnd || null,
      })
      onCreated(res.data)
    } catch (e) {
      setError(e.response?.data?.detail || 'Could not create order — check the fields and try again.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <ModalShell title="New Production Order" onClose={onClose}>
      <FieldGroup label="Project">
        <select value={projectId} onChange={e => setProjectId(e.target.value)} style={modalInput}>
          <option value="">Select a project…</option>
          {projects.map(p => <option key={p.id} value={p.id}>{p.project_number} — {p.name}</option>)}
        </select>
      </FieldGroup>
      <FieldGroup label="Item">
        <ItemSearchSelect value={itemId} label={itemLabel} onChange={(id, label) => { setItemId(id); setItemLabel(label) }} />
      </FieldGroup>
      <FieldGroup label="Routing Template (optional — auto-resolved from the item if left blank)">
        <select value={templateId} onChange={e => setTemplateId(e.target.value)} style={modalInput}>
          <option value="">Auto-resolve from item</option>
          {templates.map(t => <option key={t.id} value={t.id}>{t.name} ({t.item_name || t.item_category})</option>)}
        </select>
      </FieldGroup>
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
        <FieldGroup label="Unit Serial (optional)"><input value={unitSerial} onChange={e => setUnitSerial(e.target.value)} style={modalInput} /></FieldGroup>
        <FieldGroup label="Quantity"><input type="number" min="1" value={quantity} onChange={e => setQuantity(e.target.value)} style={modalInput} /></FieldGroup>
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
        <FieldGroup label="Planned Start"><input type="date" value={plannedStart} onChange={e => setPlannedStart(e.target.value)} style={modalInput} /></FieldGroup>
        <FieldGroup label="Planned End"><input type="date" value={plannedEnd} onChange={e => setPlannedEnd(e.target.value)} style={modalInput} /></FieldGroup>
      </div>
      {error && <div style={{ color: '#dc2626', fontSize: 13, marginBottom: 12 }}>{error}</div>}
      <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, marginTop: 8 }}>
        <button className="btn-outline" style={btnOutline} onClick={onClose}>Cancel</button>
        <button className="btn-primary" style={btnPrimary} disabled={saving} onClick={handleSave}>{saving ? 'Creating...' : 'Create Order'}</button>
      </div>
    </ModalShell>
  )
}
