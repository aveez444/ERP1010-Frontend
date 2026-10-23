// pages/manager/production/ProductionDashboard.jsx
//
// Manager Production Control Center — KPI strip, work-center load, open
// holds/bottlenecks table, and an optional per-project rollup.
//
// Route: { path: 'production/dashboard', element: <ProductionDashboard /> }  // under /manager
//
// Talks to apps/production:
//   GET /production/dashboard/holds/?project=<uuid>            (tenant-wide if project omitted)
//   GET /production/dashboard/rollup/?project=<uuid>           (project REQUIRED by the view)
//   GET /production/dashboard/work-center-load/
//   GET /production/orders/?top_level_only=true&project=<uuid> (paginated — used for Active Orders / Avg Progress KPIs)
//   GET /production/fat/                                       (paginated — used for Upcoming FATs KPI)
//   POST /production/operations/{id}/holds/{holdId}/resolve/
//
// Confirmed: apps/projects/urls.py registers ProjectViewSet at its router
// root, so the project picker calls GET /projects/ (assuming that's the
// mount prefix — same convention as /production/ and /inventory/). Shape
// expected per row: { id, project_number, name }, from ProjectListSerializer.

import { useEffect, useState, useCallback, useMemo } from 'react'
import { useNavigate } from 'react-router-dom'
import api from '../../../api/axios'
import { ChartCard, ChartEmpty, DonutRing, GradientBars, ProgressCards, SERIES } from '../../../components/charts'

const PRIMARY = '#122C41'
const ACCENT = '#1e88e5'
const BORDER = '#e2e8f0'
const FONT = "'Inter', 'Segoe UI', sans-serif"
const PRODUCTION_BASE = '/production'

const fmt = n => new Intl.NumberFormat('en-IN').format(n ?? 0)
const fmtDate = d => d ? new Date(d).toLocaleDateString() : '—'
const timeAgo = (iso) => {
    if (!iso) return '—'
    const mins = Math.floor((Date.now() - new Date(iso).getTime()) / 60000)
    if (mins < 60) return `${mins}m ago`
    if (mins < 1440) return `${Math.floor(mins / 60)}h ago`
    return `${Math.floor(mins / 1440)}d ago`
}

const Icon = ({ d, size = 16, color = 'currentColor' }) => (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d={d} /></svg>
)
const ic = {
    refresh: 'M23 4v6h-6M1 20v-6h6M3.51 9a9 9 0 0 1 14.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0 0 20.49 15',
    layers: 'M12 2l9 5-9 5-9-5 9-5zM3 12l9 5 9-5M3 17l9 5 9-5',
    alertTriangle: 'M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0zM12 9v4M12 17h.01',
    alertCircle: 'M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20zM12 8v4M12 16h.01',
    trendingUp: 'M23 6l-9.5 9.5-5-5L1 18M17 6h6v6',
    calendar: 'M8 2v4M16 2v4M3 10h18M5 4h14a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2z',
    grid: 'M3 3h7v7H3zM14 3h7v7h-7zM14 14h7v7h-7zM3 14h7v7H3z',
    check: 'M20 6L9 17l-5-5',
}

const STATUS_COLORS = {
    PLANNING: { bg: '#fffbe6', color: '#c8860a', dot: '#f0a500' },
    RELEASED: { bg: '#eff6ff', color: '#2563eb', dot: '#3b82f6' },
    IN_PROGRESS: { bg: '#fffbe6', color: '#c8860a', dot: '#f0a500' },
    COMPLETED: { bg: '#e6fff5', color: '#0a9e6e', dot: '#0fc878' },
}
const STATUS_LABELS = { PLANNING: 'Planning', RELEASED: 'Released', IN_PROGRESS: 'In Progress', COMPLETED: 'Completed' }
const STATUS_CHART_COLORS = { PLANNING: SERIES[3], RELEASED: SERIES[1], IN_PROGRESS: SERIES[2], COMPLETED: SERIES[0] }

function StatusBadge({ status, small }) {
    const s = STATUS_COLORS[status] || { bg: '#f1f5f9', color: '#475569', dot: '#94a3b8' }
    return (
        <span style={{ background: s.bg, color: s.color, padding: small ? '3px 9px' : '4px 12px', borderRadius: 20, fontSize: small ? 11 : 12, fontWeight: 600, display: 'inline-flex', alignItems: 'center', gap: 6, whiteSpace: 'nowrap' }}>
            <span style={{ width: small ? 6 : 7, height: small ? 6 : 7, borderRadius: '50%', background: s.dot, flexShrink: 0 }} />
            {STATUS_LABELS[status] || status || '—'}
        </span>
    )
}

const card = { background: '#fff', border: `1px solid ${BORDER}`, borderRadius: 14, padding: '18px 20px', boxShadow: '0 1px 6px rgba(0,0,0,0.05)' }
const btnOutline = { border: `1.5px solid ${BORDER}`, background: '#fff', color: '#374151', padding: '8px 15px', borderRadius: 9, fontSize: 12.5, fontWeight: 600, cursor: 'pointer', fontFamily: FONT, display: 'inline-flex', alignItems: 'center', gap: 7 }
const modalInput = { padding: '9px 12px', border: `1.5px solid ${BORDER}`, borderRadius: 8, fontSize: 13, fontFamily: FONT, color: '#111827', background: '#fff' }

function TabLoading({ label }) {
    return (
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 10, padding: 50, color: '#94a3b8' }}>
            <div style={{ width: 18, height: 18, border: `2px solid ${BORDER}`, borderTopColor: PRIMARY, borderRadius: '50%', animation: 'spin .8s linear infinite' }} />
            {label}
        </div>
    )
}
function EmptyHint({ text }) {
    return <div style={{ padding: '24px 0', textAlign: 'center', color: '#9ca3af', fontSize: 13 }}>{text}</div>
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

export default function ProductionDashboard({ role = 'manager' }) {
    const navigate = useNavigate()

    const [projects, setProjects] = useState([])
    const [projectId, setProjectId] = useState('')

    const [holds, setHolds] = useState([])
    const [wcLoad, setWcLoad] = useState([])
    const [orders, setOrders] = useState([])
    const [fats, setFats] = useState([])
    const [rollup, setRollup] = useState([])

    const [loading, setLoading] = useState(true)
    const [error, setError] = useState(null)

    useEffect(() => {
        fetchAllPages('/projects/', { status: 'ACTIVE' })
            .then(setProjects)
            .catch(() => setProjects([]))
    }, [])

    const load = useCallback(async () => {
        setLoading(true)
        setError(null)
        try {
            const params = projectId ? { project: projectId } : {}

            const [holdsRes, wcLoadRes, ordersAll, fatsAll] = await Promise.all([
                api.get(`${PRODUCTION_BASE}/dashboard/holds/`, { params }),
                api.get(`${PRODUCTION_BASE}/dashboard/work-center-load/`),
                fetchAllPages(`${PRODUCTION_BASE}/orders/`, { top_level_only: 'true', ...params }),
                fetchAllPages(`${PRODUCTION_BASE}/fat/`, projectId ? {} : {}),
            ])

            setHolds(holdsRes.data)
            setWcLoad(wcLoadRes.data)
            setOrders(ordersAll)
            setFats(fatsAll)

            if (projectId) {
                const rollupRes = await api.get(`${PRODUCTION_BASE}/dashboard/rollup/`, { params: { project: projectId } })
                setRollup(rollupRes.data)
            } else {
                setRollup([])
            }
        } catch (e) {
            console.error(e)
            setError('Could not load the dashboard.')
        } finally {
            setLoading(false)
        }
    }, [projectId])

    useEffect(() => { load() }, [load])

    const handleResolveHold = async (hold) => {
        if (!window.confirm(`Resolve the "${hold.reason?.replaceAll('_', ' ')}" hold on ${hold.production_order_number}?`)) return
        try {
            await api.post(`${PRODUCTION_BASE}/operations/${hold.operation}/holds/${hold.id}/resolve/`)
            load()
        } catch (e) {
            alert(e.response?.data?.detail || 'Could not resolve hold.')
        }
    }

    const activeOrders = useMemo(() => orders.filter(o => o.status !== 'COMPLETED'), [orders])
    const avgProgress = useMemo(() => {
        if (activeOrders.length === 0) return 0
        return Math.round(activeOrders.reduce((s, o) => s + Number(o.progress_pct), 0) / activeOrders.length)
    }, [activeOrders])
    const upcomingFats = useMemo(() => {
        const now = Date.now()
        const in7d = now + 7 * 86400000
        return fats.filter(f => !f.actual_date && f.scheduled_date && new Date(f.scheduled_date).getTime() <= in7d)
    }, [fats])

    const basePath = role === 'employee' ? '/employee' : '/manager'

    return (
        <div style={{ fontFamily: FONT, background: '#f8fafc', minHeight: '100vh' }}>
            <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&display=swap');
        * { box-sizing: border-box; }
        @keyframes spin { to { transform: rotate(360deg); } }
        select:focus { outline:none; border-color:${ACCENT} !important; box-shadow:0 0 0 3px ${ACCENT}18 !important; }
        .btn-outline:hover { background:#f1f5f9 !important; }
        tbody tr.row-hover:hover { background:#f8fafc; cursor:pointer; }
        thead th { background:${PRIMARY}; color:#e2e8f0; font-size:11.5px; font-weight:600; text-transform:uppercase; letter-spacing:.04em; padding:11px 14px; text-align:left; white-space:nowrap; }
        thead th:first-child { border-radius:8px 0 0 0; }
        thead th:last-child { border-radius:0 8px 0 0; }
        tbody td { padding:11px 14px; font-size:13px; color:#374151; border-bottom:1px solid #f1f5f9; }
        tbody tr:last-child td { border-bottom:none; }
      `}</style>

            <div style={{ maxWidth: 1320, margin: '0 auto', padding: '24px 20px 60px' }}>
                {/* ── HEADER ── */}
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 18, flexWrap: 'wrap', gap: 12 }}>
                    <div>
                        <h1 style={{ margin: 0, fontSize: 21, fontWeight: 700, color: PRIMARY }}>Production Control Center</h1>
                        <p style={{ margin: '4px 0 0', fontSize: 13, color: '#6b7280' }}>Plant-wide status, bottlenecks, and load.</p>
                    </div>
                    <div style={{ display: 'flex', gap: 10 }}>
                        <select value={projectId} onChange={e => setProjectId(e.target.value)} style={modalInput}>
                            <option value="">All Projects</option>
                            {projects.map(p => <option key={p.id} value={p.id}>{p.project_number} — {p.name}</option>)}
                        </select>
                        <button className="btn-outline" style={btnOutline} onClick={load} disabled={loading}>
                            <Icon d={ic.refresh} size={14} color="#6b7280" /> Refresh
                        </button>
                    </div>
                </div>

                {loading ? <TabLoading label="Loading dashboard..." /> : error ? (
                    <div style={{ ...card, color: '#dc2626', display: 'flex', alignItems: 'center', gap: 10 }}>
                        <Icon d={ic.alertCircle} size={18} color="#dc2626" /> {error}
                    </div>
                ) : (
                    <>
                        {/* ── KPI STRIP ── */}
                        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 14, marginBottom: 18 }}>
                            <KpiCard icon={ic.layers} label="Active Orders" value={fmt(activeOrders.length)} color={ACCENT} />
                            <KpiCard icon={ic.alertTriangle} label="Open Holds" value={fmt(holds.length)} color="#dc2626" />
                            <KpiCard icon={ic.trendingUp} label="Avg. Progress" value={`${avgProgress}%`} color="#0a9e6e" />
                            <KpiCard icon={ic.calendar} label="Upcoming FATs (7d)" value={fmt(upcomingFats.length)} color="#c8860a" />
                        </div>

                        <div style={{ display: 'grid', gridTemplateColumns: '1.1fr 1fr', gap: 16, marginBottom: 18 }}>
                            {/* ── WORK CENTER LOAD ── */}
                            <div style={card}>
                                <h3 style={{ margin: '0 0 14px', fontSize: 14.5, fontWeight: 700, color: PRIMARY, display: 'flex', alignItems: 'center', gap: 8 }}>
                                    <Icon d={ic.grid} size={16} color={PRIMARY} /> Work Center Load
                                </h3>
                                {wcLoad.length === 0 ? <EmptyHint text="No operations in progress anywhere right now." /> : (
                                    <GradientBars horizontal colorBy="category" height={Math.max(150, wcLoad.length * 44)} categoryWidth={140}
                                        data={wcLoad.map((w, i) => ({ name: w.work_center__name, ops: w.operations_in_progress, color: SERIES[(i + 3) % SERIES.length] }))}
                                        xKey="name" series={[{ key: 'ops', label: 'Operations in progress' }]} />
                                )}
                            </div>

                            {/* ── UPCOMING FATS ── */}
                            <div style={card}>
                                <h3 style={{ margin: '0 0 14px', fontSize: 14.5, fontWeight: 700, color: PRIMARY, display: 'flex', alignItems: 'center', gap: 8 }}>
                                    <Icon d={ic.calendar} size={16} color={PRIMARY} /> Upcoming FATs
                                </h3>
                                {upcomingFats.length === 0 ? <EmptyHint text="Nothing scheduled in the next 7 days." /> : (
                                    <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                                        {upcomingFats.map(f => (
                                            <div key={f.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', paddingBottom: 8, borderBottom: '1px solid #f9fafb' }}>
                                                <span style={{ fontSize: 13, fontWeight: 600, color: '#111827' }}>{f.production_order_number || f.production_order}</span>
                                                <span style={{ fontSize: 12.5, color: '#6b7280' }}>{fmtDate(f.scheduled_date)}</span>
                                            </div>
                                        ))}
                                    </div>
                                )}
                            </div>
                        </div>

                        {/* ── CHARTS: status mix, order progress, holds by reason ── */}
                        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(340px, 1fr))', gap: 16, marginBottom: 18 }}>
                            <ChartCard title="Orders by status" subtitle={projectId ? 'Selected project' : 'All projects'}
                                onOpen={() => navigate(`${basePath}/production/orders`)} openLabel="Open production orders">
                                {orders.length === 0 ? <ChartEmpty height={190} text="No production orders yet" /> : (
                                    <DonutRing size={190} thickness={30} centerSub="orders"
                                        items={Object.keys(STATUS_LABELS).map(k => ({ label: STATUS_LABELS[k], value: orders.filter(o => o.status === k).length, color: STATUS_CHART_COLORS[k] }))} />
                                )}
                            </ChartCard>
                            <ChartCard title="Order progress" subtitle="Active orders, earliest planned end first">
                                <ProgressCards maxHeight={260} empty="No active orders"
                                    onRowClick={r => navigate(`${basePath}/production/orders?search=${r.key}`)}
                                    rows={[...activeOrders].sort((a, b) => String(a.planned_end || '9999').localeCompare(String(b.planned_end || '9999'))).slice(0, 8).map(o => ({
                                        key: o.production_order_number, name: `${o.production_order_number} · ${o.item_name || ''}`,
                                        badge: o.planned_end ? `due ${fmtDate(o.planned_end)}` : STATUS_LABELS[o.status],
                                        value: Number(o.progress_pct) || 0, max: 100, valueText: `${Number(o.progress_pct) || 0}%`, maxText: '100%',
                                    }))} />
                            </ChartCard>
                            <ChartCard title="Holds by reason" subtitle="Open holds blocking operations">
                                {holds.length === 0 ? <ChartEmpty height={190} text="No open holds — nothing is blocked" /> : (() => {
                                    const by = {}
                                    holds.forEach(h => { const k = (h.reason || 'OTHER').replaceAll('_', ' '); by[k] = (by[k] || 0) + 1 })
                                    const rows = Object.entries(by).sort((a, b) => b[1] - a[1]).map(([reason, n]) => ({ reason, n }))
                                    return <GradientBars horizontal height={Math.max(150, rows.length * 42)} categoryWidth={130} data={rows} xKey="reason"
                                        series={[{ key: 'n', label: 'Open holds', color: '#C2185B' }]} />
                                })()}
                            </ChartCard>
                        </div>

                        {/* ── OPEN HOLDS & BOTTLENECKS ── */}
                        <div style={{ ...card, padding: 0, overflow: 'hidden', marginBottom: 18 }}>
                            <div style={{ padding: '16px 20px 0' }}>
                                <h3 style={{ margin: '0 0 12px', fontSize: 14.5, fontWeight: 700, color: PRIMARY, display: 'flex', alignItems: 'center', gap: 8 }}>
                                    <Icon d={ic.alertTriangle} size={16} color="#dc2626" /> Open Holds & Bottlenecks
                                </h3>
                            </div>
                            {holds.length === 0 ? <EmptyHint text="No open holds — the floor is clear." /> : (
                                <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                                    <thead><tr><th>Order #</th><th>Operation</th><th>Reason</th><th>Notes</th><th>Raised By</th><th>Age</th><th></th></tr></thead>
                                    <tbody>
                                        {holds.map(h => (
                                            <tr key={h.id}>
                                                <td style={{ fontFamily: 'monospace', color: ACCENT }}>{h.production_order_number}</td>
                                                <td>{h.operation_name}</td>
                                                <td><span style={{ fontWeight: 600, color: '#dc2626' }}>{h.reason?.replaceAll('_', ' ')}</span></td>
                                                <td>{h.notes || '—'}</td>
                                                <td>{h.raised_by_name || '—'}</td>
                                                <td>{timeAgo(h.raised_at)}</td>
                                                <td><button className="btn-outline" style={{ ...btnOutline, padding: '5px 12px', fontSize: 11.5 }} onClick={() => handleResolveHold(h)}>Resolve</button></td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            )}
                        </div>

                        {/* ── PROJECT ROLLUP (only when a project is selected) ── */}
                        {projectId && (
                            <div style={{ ...card, padding: 0, overflow: 'hidden' }}>
                                <div style={{ padding: '16px 20px 0' }}>
                                    <h3 style={{ margin: '0 0 12px', fontSize: 14.5, fontWeight: 700, color: PRIMARY, display: 'flex', alignItems: 'center', gap: 8 }}>
                                        <Icon d={ic.check} size={16} color={PRIMARY} /> Project Rollup
                                    </h3>
                                </div>
                                {rollup.length === 0 ? <EmptyHint text="No top-level orders on this project yet." /> : (
                                    <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                                        <thead><tr><th>Order #</th><th>Item</th><th>Status</th><th>Progress</th><th>Planned End</th><th>Open Holds</th></tr></thead>
                                        <tbody>
                                            {rollup.map(r => (
                                                <tr key={r.production_order_number} className="row-hover" onClick={() => navigate(`${basePath}/production/orders?search=${r.production_order_number}`)}>
                                                    <td style={{ fontFamily: 'monospace', color: ACCENT }}>{r.production_order_number}</td>
                                                    <td>{r.item_name}</td>
                                                    <td><StatusBadge status={r.status} small /></td>
                                                    <td>{r.progress_pct}%</td>
                                                    <td>{fmtDate(r.planned_end)}</td>
                                                    <td>{r.open_holds > 0 ? <span style={{ color: '#dc2626', fontWeight: 700 }}>{r.open_holds}</span> : '0'}</td>
                                                </tr>
                                            ))}
                                        </tbody>
                                    </table>
                                )}
                            </div>
                        )}
                    </>
                )}
            </div>
        </div>
    )
}

function KpiCard({ icon, label, value, color }) {
    return (
        <div style={card}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 10 }}>
                <div style={{ width: 34, height: 34, borderRadius: 9, background: `${color}18`, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                    <Icon d={icon} size={16} color={color} />
                </div>
                <span style={{ fontSize: 12, color: '#6b7280', fontWeight: 500 }}>{label}</span>
            </div>
            <h2 style={{ margin: 0, fontSize: 24, fontWeight: 700, color: PRIMARY }}>{value}</h2>
        </div>
    )
}