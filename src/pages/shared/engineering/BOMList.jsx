// pages/shared/engineering/BOMList.jsx
import { useEffect, useState, useCallback } from 'react'
import { useNavigate } from 'react-router-dom'
import api from '../../../api/axios'
import banner from '../../../assets/dashboard-banner.png'

const PRIMARY = '#122C41'
const ACCENT = '#1e88e5'
const BORDER = '#e2e8f0'
const FONT = "'Inter', 'Segoe UI', sans-serif"

const fmt = n => new Intl.NumberFormat('en-IN').format(n ?? 0)

const STATUS_COLORS = {
  DRAFT: { bg: '#f1f5f9', color: '#475569', dot: '#94a3b8' },
  PENDING_APPROVAL: { bg: '#fffbe6', color: '#c8860a', dot: '#f0a500' },
  APPROVED: { bg: '#e6fff5', color: '#0a9e6e', dot: '#0fc878' },
  OBSOLETE: { bg: '#f1f5f9', color: '#475569', dot: '#94a3b8' },
}

const STATUS_LABELS = {
  DRAFT: 'Draft',
  PENDING_APPROVAL: 'Pending Approval',
  APPROVED: 'Approved',
  OBSOLETE: 'Obsolete',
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
  { label: 'Total BOMs', key: 'total' },
  { label: 'Approved', key: 'approved' },
  { label: 'Pending Approval', key: 'pending' },
  { label: 'Draft', key: 'draft' },
]

function StatCard({ label, value }) {
  return (
    <div style={{
      background: '#fff', border: `1px solid ${BORDER}`, borderRadius: 12,
      padding: '20px 22px', boxShadow: '0 4px 12px rgba(0,0,0,0.08)',
    }}>
      <p style={{ margin: 0, fontSize: 12.5, color: '#64748b', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '.04em' }}>{label}</p>
      <h2 style={{ margin: '6px 0 0', fontSize: 30, fontWeight: 700, color: PRIMARY, letterSpacing: '-0.5px' }}>{fmt(value)}</h2>
    </div>
  )
}

export default function BOMList({ role = 'employee' }) {
  const navigate = useNavigate()
  const isManager = role === 'manager'

  const [boms, setBoms] = useState([])
  const [stats, setStats] = useState({ total: 0, approved: 0, pending: 0, draft: 0 })
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('')
  const [activeFilter, setActiveFilter] = useState('')

  const fetchBoms = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const params = {}
      if (search) params.search = search
      if (statusFilter) params.status = statusFilter
      if (activeFilter) params.is_active = activeFilter

      const res = await api.get('/engineering/boms/', { params })
      const data = res.data?.results || res.data || []
      setBoms(data)

      setStats({
        total: data.length,
        approved: data.filter(b => b.status === 'APPROVED').length,
        pending: data.filter(b => b.status === 'PENDING_APPROVAL').length,
        draft: data.filter(b => b.status === 'DRAFT').length,
      })
    } catch (err) {
      console.error('Error fetching BOMs:', err)
      setError('Could not load BOMs.')
    } finally {
      setLoading(false)
    }
  }, [search, statusFilter, activeFilter])

  useEffect(() => { fetchBoms() }, [fetchBoms])

  const clearFilters = () => { setSearch(''); setStatusFilter(''); setActiveFilter('') }
  const hasFilters = search || statusFilter || activeFilter

  return (
    <div style={{ fontFamily: FONT, background: '#f8fafc', minHeight: '100vh' }}>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&display=swap');
        * { box-sizing: border-box; }
        @keyframes spin { to { transform: rotate(360deg); } }

        .filter-input {
          border: 1.5px solid ${BORDER}; border-radius: 8px; padding: 10px 14px;
          font-size: 13px; font-family: ${FONT}; width: 100%; background: #fff;
          color: #1e293b; outline: none; transition: border-color 0.15s, box-shadow 0.15s;
          box-sizing: border-box;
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
          display: inline-flex; align-items: center; gap: 7px; transition: background 0.15s;
        }
        .btn-primary:hover { background: #1a3f5c; }

        .btn-secondary {
          background: #e2e8f0; color: #334155; border: none; padding: 10px 20px; border-radius: 8px;
          font-size: 13px; font-weight: 600; cursor: pointer; font-family: ${FONT};
          display: inline-flex; align-items: center; gap: 7px; transition: background 0.15s;
        }
        .btn-secondary:hover { background: #cbd5e1; }

        .tag-chip {
          display: inline-flex; align-items: center; gap: 6px; background: #eff6ff; color: #2563eb;
          border: 1px solid #bfdbfe; border-radius: 20px; padding: 4px 12px; font-size: 12px; font-weight: 500;
        }
        .tag-chip button { background: none; border: none; cursor: pointer; color: #93c5fd; font-size: 14px; padding: 0; display: flex; align-items: center; }
        .tag-chip button:hover { color: #2563eb; }

        thead th {
          background: ${PRIMARY}; color: #e2e8f0; font-size: 11.5px; font-weight: 600;
          text-transform: uppercase; letter-spacing: 0.04em; padding: 12px 16px;
          text-align: left; white-space: nowrap;
        }
        thead th:first-child { border-radius: 8px 0 0 0; }
        thead th:last-child { border-radius: 0 8px 0 0; }

        tbody td { padding: 12px 16px; font-size: 13px; color: #374151; border-bottom: 1px solid #f1f5f9; }
        tbody tr:last-child td { border-bottom: none; }
        .row-hover { transition: background 0.15s; }
        .row-hover:hover { background: #f8fafc; cursor: pointer; }
      `}</style>

      <div style={{ maxWidth: 1320, margin: '0 auto', padding: '24px 20px 60px' }}>

        {/* ── BANNER ── */}
        <div style={{
          backgroundImage: `linear-gradient(120deg, rgba(11,30,45,0.86), rgba(11,30,45,0.55)), url(${banner})`,
          backgroundSize: 'cover',
          backgroundPosition: 'center',
          borderRadius: 16,
          padding: '28px 32px 105px',
          position: 'relative',
          marginBottom: 72,
        }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', position: 'relative', zIndex: 2 }}>
            <div>
              <p style={{ fontSize: 12, fontWeight: 600, letterSpacing: 1, color: 'rgba(255,255,255,.65)', margin: '0 0 6px', textTransform: 'uppercase' }}>
                Engineering
              </p>
              <h1 style={{ color: '#fff', fontSize: 26, margin: 0, fontWeight: 700, letterSpacing: '-0.3px' }}>
                Bill of Materials
              </h1>
              <p style={{ color: 'rgba(255,255,255,.8)', fontSize: 14, margin: '6px 0 0' }}>
                Manage engineering BOMs, versions, and approvals
              </p>
            </div>
            {isManager && (
              <div style={{ display: 'flex', gap: 10 }}>
                <button
                  onClick={() => navigate('/manager/engineering/boms/new')}
                  style={{
                    background: '#fff',
                    border: 'none',
                    padding: '10px 22px',
                    borderRadius: 9,
                    fontWeight: 700,
                    fontSize: 13.5,
                    cursor: 'pointer',
                    color: PRIMARY,
                    fontFamily: FONT,
                    boxShadow: '0 2px 8px rgba(0,0,0,0.15)',
                    display: 'flex',
                    alignItems: 'center',
                    gap: 8,
                  }}
                >
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
                    <path d="M12 5v14M5 12h14" />
                  </svg>
                  New BOM
                </button>
              </div>
            )}
          </div>

          {/* ── STAT CARDS ── */}
          <div style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(4, 1fr)',
            gap: 16,
            position: 'absolute',
            bottom: -50,
            left: 32,
            right: 32,
          }}>
            {STAT_CARDS.map((card, i) => (
              <StatCard key={i} label={card.label} value={stats[card.key]} />
            ))}
          </div>
        </div>

        {/* TABLE CARD */}
        <div style={{
          background: '#fff', border: `1px solid ${BORDER}`, borderRadius: 14,
          padding: '22px 24px', boxShadow: '0 1px 6px rgba(0,0,0,0.05)',
        }}>
          {/* FILTERS */}
          <div style={{ display: 'grid', gridTemplateColumns: '2fr 1.2fr 1fr auto auto', gap: 12, marginBottom: 16, alignItems: 'end' }}>
            <div style={{ position: 'relative' }}>
              <span className="filter-label">Search</span>
              <input
                className="filter-input"
                placeholder="Name, BOM number, or parent item..."
                value={search}
                onChange={e => setSearch(e.target.value)}
              />
            </div>
            <div style={{ position: 'relative' }}>
              <span className="filter-label">Status</span>
              <select className="filter-input" value={statusFilter} onChange={e => setStatusFilter(e.target.value)}>
                <option value="">All Statuses</option>
                <option value="DRAFT">Draft</option>
                <option value="PENDING_APPROVAL">Pending Approval</option>
                <option value="APPROVED">Approved</option>
                <option value="OBSOLETE">Obsolete</option>
              </select>
            </div>
            <div style={{ position: 'relative' }}>
              <span className="filter-label">Active</span>
              <select className="filter-input" value={activeFilter} onChange={e => setActiveFilter(e.target.value)}>
                <option value="">All</option>
                <option value="true">Active</option>
                <option value="false">Inactive</option>
              </select>
            </div>
            <button className="btn-primary" onClick={fetchBoms}>
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                <circle cx="11" cy="11" r="8" /><path d="M21 21l-4.35-4.35" />
              </svg>
              Search
            </button>
            <button className="btn-secondary" onClick={clearFilters}>
              Clear
            </button>
          </div>

          {hasFilters && (
            <div style={{ display: 'flex', gap: 8, marginBottom: 16, flexWrap: 'wrap' }}>
              {search && <span className="tag-chip">Search: {search}<button onClick={() => setSearch('')}>×</button></span>}
              {statusFilter && <span className="tag-chip">Status: {STATUS_LABELS[statusFilter]}<button onClick={() => setStatusFilter('')}>×</button></span>}
              {activeFilter && <span className="tag-chip">
                {activeFilter === 'true' ? 'Active' : 'Inactive'}
                <button onClick={() => setActiveFilter('')}>×</button>
              </span>}
            </div>
          )}

          <div style={{ marginBottom: 12, fontSize: 13, color: '#64748b' }}>
            Showing {boms.length} BOM{boms.length !== 1 ? 's' : ''}
          </div>

          {error && (
            <div style={{ padding: '12px 16px', background: '#fef2f2', border: '1px solid #fecaca', borderRadius: 10, color: '#dc2626', fontSize: 13, marginBottom: 16 }}>
              {error}
            </div>
          )}

          <div style={{ overflowX: 'auto', borderRadius: 10, border: `1px solid ${BORDER}` }}>
            <table style={{ width: '100%', borderCollapse: 'collapse' }}>
              <thead>
                <tr>
                  {['BOM Number', 'Name', 'Parent Item', 'Version', 'Status', 'Lines', 'Effective Date', 'Actions'].map(h => (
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
                        Loading BOMs...
                      </div>
                    </td>
                  </tr>
                ) : boms.length === 0 ? (
                  <tr>
                    <td colSpan={8} style={{ padding: 56, textAlign: 'center', color: '#94a3b8' }}>
                      <div>No BOMs found.</div>
                    </td>
                  </tr>
                ) : boms.map((bom) => (
                  <tr
                    key={bom.id}
                    className="row-hover"
                    onClick={() => navigate(`/${role}/engineering/boms/${bom.id}`)}
                  >
                    <td style={{ fontFamily: 'monospace', fontWeight: 600, color: PRIMARY, fontSize: 12.5 }}>
                      {bom.bom_number}
                    </td>
                    <td style={{ fontWeight: 500 }}>{bom.name}</td>
                    <td>
                      <div style={{ fontSize: 12.5 }}>{bom.parent_item_code}</div>
                      <div style={{ fontSize: 11, color: '#6b7280' }}>{bom.parent_item_name}</div>
                    </td>
                    <td>{bom.version}</td>
                    <td><StatusBadge status={bom.status} /></td>
                    <td style={{ textAlign: 'center' }}>{bom.line_count || 0}</td>
                    <td style={{ fontSize: 12, color: '#6b7280' }}>{bom.effective_date ? new Date(bom.effective_date).toLocaleDateString() : '—'}</td>
                    <td>
                      {bom.is_active ? (
                        <span style={{ color: '#16a34a', fontSize: 12, fontWeight: 600 }}>Active</span>
                      ) : (
                        <span style={{ color: '#9ca3af', fontSize: 12 }}>Inactive</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  )
}