// pages/manager/projects/ProjectList.jsx
import { useEffect, useState, useCallback } from 'react'
import { useNavigate } from 'react-router-dom'
import api from '../../../api/axios'
import CreateProjectModal from '../../../components/modals/CreateProjectModal'
import banner from '../../../assets/dashboard-banner.png'

const PRIMARY = '#122C41'
const ACCENT  = '#1e88e5'
const BORDER  = '#e2e8f0'
const FONT    = "'Inter', 'Segoe UI', sans-serif"

const fmt = n => new Intl.NumberFormat('en-IN').format(n ?? 0)

const STATUS_COLORS = {
  DRAFT:     { bg: '#f1f5f9', color: '#475569', dot: '#94a3b8' },
  PLANNING:  { bg: '#fffbe6', color: '#c8860a', dot: '#f0a500' },
  ACTIVE:    { bg: '#e6fff5', color: '#0a9e6e', dot: '#0fc878' },
  ON_HOLD:   { bg: '#fff7ed', color: '#c2660a', dot: '#fb923c' },
  COMPLETED: { bg: '#eff6ff', color: '#2563eb', dot: '#3b82f6' },
  CANCELLED: { bg: '#fff0f0', color: '#d12b2b', dot: '#f04040' },
}

const STATUS_LABELS = {
  DRAFT: 'Draft', PLANNING: 'Planning', ACTIVE: 'Active',
  ON_HOLD: 'On Hold', COMPLETED: 'Completed', CANCELLED: 'Cancelled',
}

function StatusBadge({ status }) {
  const s = STATUS_COLORS[status] || { bg: '#f1f5f9', color: '#475569', dot: '#94a3b8' }
  return (
    <span style={{
      background: s.bg, color: s.color, padding: '4px 12px', borderRadius: 20,
      fontSize: 12, fontWeight: 600, display: 'inline-flex', alignItems: 'center', gap: 6, whiteSpace: 'nowrap',
    }}>
      <span style={{ width: 7, height: 7, borderRadius: '50%', background: s.dot, flexShrink: 0 }} />
      {STATUS_LABELS[status] || status || '—'}
    </span>
  )
}

const STAT_CARDS = [
  { label: 'Total Projects', key: 'total' },
  { label: 'Active', key: 'active' },
  { label: 'On Hold', key: 'on_hold' },
  { label: 'Completed', key: 'completed' },
]

function StatCard({ label, value }) {
  return (
    <div style={{
      background: '#fff', border: `1px solid ${BORDER}`, borderRadius: 12, padding: '20px 22px',
      display: 'flex', flexDirection: 'column', gap: 6, boxShadow: '0 1px 4px rgba(0,0,0,0.06)',
    }}>
      <p style={{ margin: 0, fontSize: 13, color: '#64748b', fontWeight: 500 }}>{label}</p>
      <h2 style={{ margin: 0, fontSize: 32, fontWeight: 700, color: PRIMARY, letterSpacing: '-0.5px' }}>
        {typeof value === 'number' ? fmt(value) : value}
      </h2>
    </div>
  )
}

export default function ProjectList() {
  const navigate = useNavigate()
  const [projects, setProjects] = useState([])
  const [stats, setStats] = useState({ total: 0, active: 0, on_hold: 0, completed: 0 })
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('')
  const [showCreateModal, setShowCreateModal] = useState(false)

  const fetchProjects = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const params = {}
      if (search) params.search = search
      if (statusFilter) params.status = statusFilter

      const res = await api.get('/projects/', { params })
      
      // Handle different response formats
      let data = []
      if (res.data) {
        if (Array.isArray(res.data)) {
          data = res.data
        } else if (res.data.results && Array.isArray(res.data.results)) {
          data = res.data.results
        } else if (res.data.data && Array.isArray(res.data.data)) {
          data = res.data.data
        } else if (typeof res.data === 'object') {
          // If it's a single object, wrap it in an array
          data = [res.data]
        }
      }
      
      setProjects(data)

      setStats({
        total: data.length,
        active: data.filter(p => p.status === 'ACTIVE').length,
        on_hold: data.filter(p => p.status === 'ON_HOLD').length,
        completed: data.filter(p => p.status === 'COMPLETED').length,
      })
    } catch (err) {
      console.error('Error fetching projects:', err)
      setError('Could not load projects. Please try again.')
      setProjects([]) // Reset to empty array on error
    } finally {
      setLoading(false)
    }
  }, [search, statusFilter])

  useEffect(() => { fetchProjects() }, [fetchProjects])

  const clearFilters = () => { setSearch(''); setStatusFilter('') }
  const hasFilters = search || statusFilter

  const handleExport = () => {
    if (!projects.length) return
    
    const headers = ['Project No.', 'Name', 'Customer', 'Status', 'Contract Value', 'Currency', 'Margin %', 'Project Manager', 'Start Date']
    const rows = projects.map(p => [
      p.project_number, p.name, p.customer_name, STATUS_LABELS[p.status] || p.status,
      p.contract_value, p.currency, p.margin_pct, p.project_manager_name || '', p.start_date || '',
    ])
    const csv = [headers, ...rows].map(r => r.map(cell => `"${cell ?? ''}"`).join(',')).join('\n')
    const a = document.createElement('a')
    a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv' }))
    a.download = `projects_${new Date().toISOString().split('T')[0]}.csv`
    a.click()
  }

  const handlePrint = () => window.print()

  return (
    <div style={{ fontFamily: FONT, background: '#f8fafc', minHeight: '100vh' }}>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&display=swap');
        * { box-sizing: border-box; }
        @keyframes spin { to { transform: rotate(360deg); } }

        .filter-input {
          border: 1.5px solid ${BORDER}; border-radius: 8px; padding: 10px 14px;
          font-size: 13px; font-family: ${FONT}; width: 100%; background: #fff; color: #1e293b;
          outline: none; transition: border-color 0.15s, box-shadow 0.15s; box-sizing: border-box;
        }
        .filter-input:focus { border-color: ${PRIMARY}; box-shadow: 0 0 0 3px rgba(18,44,65,0.08); }
        .filter-input::placeholder { color: #94a3b8; }

        .filter-label {
          position: absolute; top: -9px; left: 12px; background: #fff; padding: 0 4px;
          font-size: 11px; color: #64748b; font-weight: 500; pointer-events: none;
        }

        .btn-outline {
          border: 1.5px solid ${BORDER}; background: #fff; color: #374151; padding: 9px 18px;
          border-radius: 8px; font-size: 13px; font-weight: 600; cursor: pointer; font-family: ${FONT};
          display: inline-flex; align-items: center; gap: 7px; transition: all 0.15s; white-space: nowrap;
        }
        .btn-outline:hover { background: #f1f5f9; border-color: #cbd5e1; }

        .btn-primary {
          background: ${PRIMARY}; color: #fff; border: none; padding: 10px 20px; border-radius: 8px;
          font-size: 13px; font-weight: 600; cursor: pointer; font-family: ${FONT};
          display: inline-flex; align-items: center; gap: 7px; transition: background 0.15s; white-space: nowrap;
        }
        .btn-primary:hover { background: #1a3f5c; }

        .btn-secondary {
          background: #e2e8f0; color: #334155; border: none; padding: 10px 20px; border-radius: 8px;
          font-size: 13px; font-weight: 600; cursor: pointer; font-family: ${FONT};
          display: inline-flex; align-items: center; gap: 7px; transition: background 0.15s; white-space: nowrap;
        }
        .btn-secondary:hover { background: #cbd5e1; }

        .tag-chip {
          display: inline-flex; align-items: center; gap: 6px; background: #eff6ff; color: #2563eb;
          border: 1px solid #bfdbfe; border-radius: 20px; padding: 4px 12px; font-size: 12px; font-weight: 500;
        }
        .tag-chip button { background: none; border: none; cursor: pointer; color: #93c5fd; font-size: 14px; line-height: 1; padding: 0; display: flex; align-items: center; }
        .tag-chip button:hover { color: #2563eb; }

        thead th {
          background: ${PRIMARY}; color: #e2e8f0; font-size: 12px; font-weight: 600; text-transform: uppercase;
          letter-spacing: 0.04em; padding: 13px 16px; text-align: left; white-space: nowrap;
        }
        thead th:first-child { border-radius: 8px 0 0 0; }
        thead th:last-child { border-radius: 0 8px 0 0; }

        tbody td { padding: 13px 16px; font-size: 13px; color: #374151; border-bottom: 1px solid #f1f5f9; white-space: nowrap; }
        tbody tr:last-child td { border-bottom: none; }
        .row-hover { transition: background 0.15s; }
        .row-hover:hover { background: #f8fafc; cursor: pointer; }
        .row-hover:hover td { border-color: #e2e8f0; }

        @media print {
          .no-print { display: none !important; }
          .filter-input, .filter-label, .btn-primary, .btn-secondary, .btn-outline { display: none !important; }
          thead th { background: #122C41 !important; color: #fff !important; -webkit-print-color-adjust: exact !important; print-color-adjust: exact !important; }
          .row-hover:hover { background: transparent !important; cursor: default !important; }
          body { background: #fff !important; }
        }
      `}</style>

      <div style={{ maxWidth: 1320, margin: '0 auto', padding: '0 20px 60px' }}>

        {/* BANNER */}
        <div style={{
          backgroundImage: `linear-gradient(120deg, rgba(11,30,45,0.86), rgba(11,30,45,0.55)), url(${banner})`,
          backgroundSize: 'cover',
          backgroundPosition: 'center',
          borderRadius: 16,
          padding: '28px 32px 110px',
          position: 'relative',
          marginBottom: 72,
          marginTop: 24,
        }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', position: 'relative', zIndex: 2 }}>
            <div>
              <p style={{ fontSize: 12, fontWeight: 600, letterSpacing: 1, color: 'rgba(255,255,255,.6)', marginBottom: 6, textTransform: 'uppercase' }}>
                Engineering &amp; Projects
              </p>
              <h1 style={{ color: '#fff', fontSize: 26, margin: 0, fontWeight: 700, letterSpacing: '-0.3px' }}>
                Project Management
              </h1>
              <p style={{ color: 'rgba(255,255,255,.8)', fontSize: 14, marginTop: 6 }}>
                Track every engineered order from kickoff to closure
              </p>
            </div>
            <button
              className="no-print"
              onClick={() => setShowCreateModal(true)}
              style={{
                background: '#fff', border: 'none', padding: '11px 22px', borderRadius: 10, fontWeight: 700,
                fontSize: 14, cursor: 'pointer', color: PRIMARY, fontFamily: FONT,
                boxShadow: '0 2px 8px rgba(0,0,0,0.15)', display: 'flex', alignItems: 'center', gap: 8,
              }}
            >
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M12 5v14M5 12h14" />
              </svg>
              New Project
            </button>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4,1fr)', gap: 16, position: 'absolute', bottom: -52, left: 32, right: 32, zIndex: 3 }}>
            {STAT_CARDS.map((card, i) => <StatCard key={i} label={card.label} value={stats[card.key]} />)}
          </div>
        </div>

        {/* MAIN TABLE CARD */}
        <div style={{ background: '#fff', border: `1px solid ${BORDER}`, borderRadius: 14, padding: '24px 24px 20px', boxShadow: '0 1px 6px rgba(0,0,0,0.05)' }}>

          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
            <h3 style={{ margin: 0, fontSize: 16, fontWeight: 700, color: PRIMARY }}>Project List</h3>
            <div style={{ display: 'flex', gap: 10 }} className="no-print">
              <button className="btn-outline" onClick={handlePrint}>
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M6 9V2h12v7M6 18H4a2 2 0 01-2-2v-5a2 2 0 012-2h16a2 2 0 012 2v5a2 2 0 01-2 2h-2M6 14h12v8H6z" />
                </svg>
                Print
              </button>
              <button className="btn-outline" onClick={handleExport} disabled={!projects.length}>
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <rect x="3" y="3" width="18" height="18" rx="2" /><path d="M3 9h18M3 15h18M9 3v18" />
                </svg>
                Export to Excel
              </button>
            </div>
          </div>

          {/* FILTERS */}
          <div className="no-print" style={{ display: 'grid', gridTemplateColumns: '2fr 1.2fr auto auto', gap: 12, marginBottom: 16, alignItems: 'end' }}>
            <div style={{ position: 'relative' }}>
              <span className="filter-label">Search</span>
              <input
                className="filter-input"
                placeholder="Name, customer, or enquiry no..."
                value={search}
                onChange={e => setSearch(e.target.value)}
              />
            </div>
            <div style={{ position: 'relative' }}>
              <span className="filter-label">Status</span>
              <select className="filter-input" value={statusFilter} onChange={e => setStatusFilter(e.target.value)}>
                <option value="">All</option>
                {Object.entries(STATUS_LABELS).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
              </select>
            </div>
            <button className="btn-primary" onClick={fetchProjects}>
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                <circle cx="11" cy="11" r="8" /><path d="M21 21l-4.35-4.35" />
              </svg>
              Search
            </button>
            <button className="btn-secondary" onClick={clearFilters}>
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <line x1="4" y1="4" x2="20" y2="20" /><line x1="4" y1="20" x2="20" y2="4" />
              </svg>
              Clear
            </button>
          </div>

          {hasFilters && (
            <div className="no-print" style={{ display: 'flex', gap: 8, marginBottom: 16, flexWrap: 'wrap' }}>
              {search && <span className="tag-chip">Search: {search}<button onClick={() => setSearch('')}>×</button></span>}
              {statusFilter && <span className="tag-chip">Status: {STATUS_LABELS[statusFilter]}<button onClick={() => setStatusFilter('')}>×</button></span>}
            </div>
          )}

          <div style={{ marginBottom: 12, fontSize: 13, color: '#64748b' }}>
            Showing {Array.isArray(projects) ? projects.length : 0} project{Array.isArray(projects) && projects.length !== 1 ? 's' : ''}
          </div>

          {error && (
            <div style={{ padding: '12px 16px', background: '#fef2f2', border: '1px solid #fecaca', borderRadius: 10, color: '#dc2626', fontSize: 13, marginBottom: 16 }}>
              {error}
            </div>
          )}

          <div style={{ overflowX: 'auto', borderRadius: 10, border: `1px solid ${BORDER}` }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
              <thead>
                <tr>
                  {['Project No.', 'Name', 'Customer', 'Status', 'Contract Value', 'Margin', 'Project Manager', 'Start Date'].map(h => (
                    <th key={h}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {loading ? (
                  <tr>
                    <td colSpan={8} style={{ padding: 40, textAlign: 'center', color: '#94a3b8' }}>
                      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 10 }}>
                        <div style={{ width: 18, height: 18, border: `2px solid ${BORDER}`, borderTopColor: PRIMARY, borderRadius: '50%', animation: 'spin .8s linear infinite' }} />
                        Loading projects...
                      </div>
                    </td>
                  </tr>
                ) : !Array.isArray(projects) || projects.length === 0 ? (
                  <tr>
                    <td colSpan={8} style={{ padding: 56, textAlign: 'center' }}>
                      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 10, color: '#94a3b8' }}>
                        <svg width="36" height="36" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
                          <path d="M3 21h18M9 8h1M12 8h1M15 8h1M9 12h1M12 12h1M15 12h1M9 16h1M12 16h1M15 16h1" />
                        </svg>
                        <div style={{ fontSize: 14, fontWeight: 600, color: '#64748b' }}>No projects found</div>
                        <div style={{ fontSize: 13 }}>
                          Click <span onClick={() => setShowCreateModal(true)} style={{ color: ACCENT, cursor: 'pointer', fontWeight: 600, textDecoration: 'underline' }}>"New Project"</span> to create one from a confirmed order.
                        </div>
                      </div>
                    </td>
                  </tr>
                ) : projects.map((p) => {
                  const marginColor = p.margin_pct >= 20 ? '#0a9e6e' : p.margin_pct >= 0 ? '#c8860a' : '#d12b2b'
                  return (
                    <tr key={p.id} className="row-hover" onClick={() => navigate(`/manager/projects/${p.id}`)}>
                      <td style={{ fontWeight: 600, color: PRIMARY, fontFamily: 'monospace', fontSize: 12 }}>{p.project_number}</td>
                      <td style={{ fontWeight: 500, maxWidth: 260, overflow: 'hidden', textOverflow: 'ellipsis' }}>{p.name}</td>
                      <td>{p.customer_name || '—'}</td>
                      <td><StatusBadge status={p.status} /></td>
                      <td style={{ fontWeight: 600 }}>{p.currency} {fmt(p.contract_value)}</td>
                      <td style={{ fontWeight: 700, color: marginColor }}>{p.margin_pct != null ? `${p.margin_pct}%` : '—'}</td>
                      <td>{p.project_manager_name || <span style={{ color: '#9ca3af' }}>Unassigned</span>}</td>
                      <td>{p.start_date ? new Date(p.start_date).toLocaleDateString() : '—'}</td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* CREATE PROJECT MODAL */}
      {showCreateModal && (
        <CreateProjectModal
          open={showCreateModal}
          onClose={() => setShowCreateModal(false)}
          onSuccess={(newProject) => {
            setShowCreateModal(false)
            fetchProjects()
            if (newProject?.id) {
              navigate(`/manager/projects/${newProject.id}`)
            }
          }}
        />
      )}
    </div>
  )
}