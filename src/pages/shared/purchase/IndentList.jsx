import { useEffect, useState, useCallback } from 'react'
import { useNavigate } from 'react-router-dom'
import api from '../../../api/axios'
import banner from '../../../assets/dashboard-banner.png'
import IndentCreate from './IndentCreate'

const PRIMARY = '#122C41'
const ACCENT = '#1e88e5'
const BORDER = '#e2e8f0'
const FONT = "'Inter', 'Segoe UI', sans-serif"

const fmt = n => new Intl.NumberFormat('en-IN').format(n ?? 0)
const fmtDate = d => d ? new Date(d).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }) : '—'

const Icon = ({ d, size = 16, color = 'currentColor' }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
    <path d={d} />
  </svg>
)

const ic = {
  search: 'M21 21l-4.35-4.35M17 11A6 6 0 1 1 5 11a6 6 0 0 1 12 0z',
  filter: 'M22 3H2l8 9.46V19l4 2v-8.54z',
  chevR: 'M9 18l6-6-6-6',
  chevL: 'M15 18l-6-6 6-6',
  refresh: 'M23 4v6h-6M1 20v-6h6M3.51 9a9 9 0 0 1 14.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0 0 20.49 15',
  plus: 'M12 5v14M5 12h14',
  package: 'M16.5 9.4l-9-5.19M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16zM3.27 6.96L12 12.01l8.73-5.05M12 22.08V12',
  eye: 'M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8zM12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6z',
}

const STATUS_COLORS = {
  DRAFT: { bg: '#f1f5f9', color: '#475569', dot: '#94a3b8' },
  SUBMITTED: { bg: '#fffbe6', color: '#c8860a', dot: '#f0a500' },
  APPROVED: { bg: '#e6fff5', color: '#0a9e6e', dot: '#0fc878' },
  FULFILLED: { bg: '#eff6ff', color: '#2563eb', dot: '#3b82f6' },
  CANCELLED: { bg: '#fef2f2', color: '#dc2626', dot: '#dc2626' },
}

const STATUS_LABELS = {
  DRAFT: 'Draft',
  SUBMITTED: 'Submitted',
  APPROVED: 'Approved',
  FULFILLED: 'Fulfilled',
  CANCELLED: 'Cancelled',
}

const INDENT_TYPE_LABELS = {
  PRODUCTION: 'Production',
  MAINTENANCE: 'Maintenance',
  GENERAL: 'General',
  PROJECT: 'Project',
}

function StatusBadge({ status }) {
  const s = STATUS_COLORS[status] || { bg: '#f1f5f9', color: '#475569', dot: '#94a3b8' }
  return (
    <span style={{
      background: s.bg, color: s.color, padding: '4px 12px', borderRadius: 20,
      fontSize: 12, fontWeight: 600, display: 'inline-flex', alignItems: 'center', gap: 6,
    }}>
      <span style={{ width: 7, height: 7, borderRadius: '50%', background: s.dot, flexShrink: 0 }} />
      {STATUS_LABELS[status] || status}
    </span>
  )
}

const STAT_CARDS = [
  { label: 'Total Indents', key: 'total' },
  { label: 'Pending Approval', key: 'pending' },
  { label: 'Approved', key: 'approved' },
  { label: 'Fulfilled', key: 'fulfilled' },
]

function StatCard({ label, value }) {
  return (
    <div style={{
      background: '#fff', border: `1px solid ${BORDER}`, borderRadius: 12,
      padding: '20px 22px', boxShadow: '0 4px 12px rgba(0,0,0,0.08)',
    }}>
      <p style={{ margin: 0, fontSize: 12.5, color: '#64748b', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '.04em' }}>{label}</p>
      <h2 style={{ margin: '6px 0 0', fontSize: 30, fontWeight: 700, color: PRIMARY, letterSpacing: '-0.5px' }}>{value}</h2>
    </div>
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

function FloatInput({ label, value, onChange, placeholder, type = 'text' }) {
  return (
    <div style={{ position: 'relative', flex: '1 1 180px', minWidth: 150 }}>
      <span style={{
        position: 'absolute', top: -9, left: 10, background: '#fff',
        padding: '0 4px', fontSize: 11, fontWeight: 600, color: '#9ca3af',
        fontFamily: FONT, zIndex: 1, letterSpacing: '.04em', textTransform: 'uppercase',
      }}>
        {label}
      </span>
      <input
        type={type}
        value={value}
        onChange={e => onChange(e.target.value)}
        placeholder={placeholder}
        style={{
          width: '100%', padding: '10px 14px',
          border: `1.5px solid ${BORDER}`, borderRadius: 8,
          fontSize: 13.5, fontFamily: FONT, color: '#111827',
          background: '#fff', boxSizing: 'border-box',
        }}
      />
    </div>
  )
}

export default function IndentList({ role = 'employee' }) {
  const navigate = useNavigate()
  const isManager = role === 'manager'

  const [indents, setIndents] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [stats, setStats] = useState({ total: 0, pending: 0, approved: 0, fulfilled: 0 })
  const [showCreateModal, setShowCreateModal] = useState(false)

  // Filters
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('')
  const [typeFilter, setTypeFilter] = useState('')
  const [dateFrom, setDateFrom] = useState('')
  const [dateTo, setDateTo] = useState('')

  // Pagination
  const [page, setPage] = useState(1)
  const [totalPages, setTotalPages] = useState(1)
  const PAGE_SIZE = 20

  const fetchIndents = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const params = {}
      if (search) params.search = search
      if (statusFilter) params.status = statusFilter
      if (typeFilter) params.indent_type = typeFilter
      if (dateFrom) params.date_from = dateFrom
      if (dateTo) params.date_to = dateTo
      params.page = page
      params.page_size = PAGE_SIZE

      const res = await api.get('/purchase/indents/', { params })
      const data = res.data?.results || res.data || []
      setIndents(data)

      // Calculate stats
      if (res.data?.results) {
        setStats({
          total: res.data.count || data.length,
          pending: data.filter(i => i.status === 'SUBMITTED').length,
          approved: data.filter(i => i.status === 'APPROVED').length,
          fulfilled: data.filter(i => i.status === 'FULFILLED').length,
        })
      } else {
        setStats({
          total: data.length,
          pending: data.filter(i => i.status === 'SUBMITTED').length,
          approved: data.filter(i => i.status === 'APPROVED').length,
          fulfilled: data.filter(i => i.status === 'FULFILLED').length,
        })
      }

      setTotalPages(res.data?.total_pages || Math.ceil(data.length / PAGE_SIZE) || 1)
    } catch (err) {
      console.error('Error fetching indents:', err)
      setError('Could not load indents.')
    } finally {
      setLoading(false)
    }
  }, [search, statusFilter, typeFilter, dateFrom, dateTo, page])

  useEffect(() => {
    fetchIndents()
  }, [fetchIndents])

  const clearFilters = () => {
    setSearch('')
    setStatusFilter('')
    setTypeFilter('')
    setDateFrom('')
    setDateTo('')
    setPage(1)
  }

  const hasFilters = search || statusFilter || typeFilter || dateFrom || dateTo

  return (
    <div style={{ fontFamily: FONT, background: '#f8fafc', minHeight: '100vh' }}>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&display=swap');
        * { box-sizing: border-box; }
        @keyframes spin { to { transform: rotate(360deg); } }
        input:focus, select:focus { outline:none; border-color:${ACCENT} !important; box-shadow:0 0 0 3px ${ACCENT}18 !important; }
        input, select { font-family:${FONT} !important; }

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
          background: ${PRIMARY}; color: #e2e8f0; font-size: 11px; font-weight: 600;
          text-transform: uppercase; letter-spacing: 0.04em; padding: 12px 16px;
          text-align: left; white-space: nowrap;
        }
        thead th:first-child { border-radius: 8px 0 0 0; }
        thead th:last-child { border-radius: 0 8px 0 0; }

        tbody td { padding: 12px 16px; font-size: 13px; color: #374151; border-bottom: 1px solid #f1f5f9; }
        tbody tr:last-child td { border-bottom: none; }
        .row-hover { transition: background 0.15s; cursor: pointer; }
        .row-hover:hover { background: #f8fafc; }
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
                Procurement
              </p>
              <h1 style={{ color: '#fff', fontSize: 26, margin: 0, fontWeight: 700, letterSpacing: '-0.3px' }}>
                Purchase Indents
              </h1>
              <p style={{ color: 'rgba(255,255,255,.8)', fontSize: 14, margin: '6px 0 0' }}>
                Material requisitions from MRP and project departments
              </p>
            </div>
            <div style={{ display: 'flex', gap: 10 }}>
              <button
                onClick={() => setShowCreateModal(true)}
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
                <Icon d={ic.plus} size={15} color={PRIMARY} /> New Indent
              </button>
            </div>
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

        {/* ── TABLE CARD ── */}
        <div style={card}>
          {/* ── FILTERS ── */}
          <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr 1fr 1fr 1fr auto auto', gap: 12, marginBottom: 16, alignItems: 'end' }}>
            <div style={{ position: 'relative' }}>
              <span className="filter-label">Search</span>
              <input
                className="filter-input"
                placeholder="Indent number, project..."
                value={search}
                onChange={e => { setSearch(e.target.value); setPage(1) }}
              />
            </div>
            <div style={{ position: 'relative' }}>
              <span className="filter-label">Status</span>
              <select
                className="filter-input"
                value={statusFilter}
                onChange={e => { setStatusFilter(e.target.value); setPage(1) }}
              >
                <option value="">All Statuses</option>
                {Object.entries(STATUS_LABELS).map(([key, label]) => (
                  <option key={key} value={key}>{label}</option>
                ))}
              </select>
            </div>
            <div style={{ position: 'relative' }}>
              <span className="filter-label">Type</span>
              <select
                className="filter-input"
                value={typeFilter}
                onChange={e => { setTypeFilter(e.target.value); setPage(1) }}
              >
                <option value="">All Types</option>
                {Object.entries(INDENT_TYPE_LABELS).map(([key, label]) => (
                  <option key={key} value={key}>{label}</option>
                ))}
              </select>
            </div>
            <div style={{ position: 'relative' }}>
              <span className="filter-label">From Date</span>
              <input
                type="date"
                className="filter-input"
                value={dateFrom}
                onChange={e => { setDateFrom(e.target.value); setPage(1) }}
              />
            </div>
            <div style={{ position: 'relative' }}>
              <span className="filter-label">To Date</span>
              <input
                type="date"
                className="filter-input"
                value={dateTo}
                onChange={e => { setDateTo(e.target.value); setPage(1) }}
              />
            </div>
            <button className="btn-primary" onClick={fetchIndents}>
              <Icon d={ic.search} size={14} color="#fff" /> Search
            </button>
            <button className="btn-secondary" onClick={clearFilters}>
              Clear
            </button>
          </div>

          {/* ── FILTER TAGS ── */}
          {hasFilters && (
            <div style={{ display: 'flex', gap: 8, marginBottom: 16, flexWrap: 'wrap' }}>
              {search && <span className="tag-chip">Search: {search}<button onClick={() => setSearch('')}>×</button></span>}
              {statusFilter && <span className="tag-chip">Status: {STATUS_LABELS[statusFilter]}<button onClick={() => setStatusFilter('')}>×</button></span>}
              {typeFilter && <span className="tag-chip">Type: {INDENT_TYPE_LABELS[typeFilter]}<button onClick={() => setTypeFilter('')}>×</button></span>}
              {dateFrom && <span className="tag-chip">From: {dateFrom}<button onClick={() => setDateFrom('')}>×</button></span>}
              {dateTo && <span className="tag-chip">To: {dateTo}<button onClick={() => setDateTo('')}>×</button></span>}
            </div>
          )}

          <div style={{ marginBottom: 12, fontSize: 13, color: '#64748b' }}>
            Showing {indents.length} indent{indents.length !== 1 ? 's' : ''}
          </div>

          {error && (
            <div style={{
              padding: '12px 16px', background: '#fef2f2',
              border: '1px solid #fecaca', borderRadius: 10,
              color: '#dc2626', fontSize: 13, marginBottom: 16,
            }}>
              {error}
            </div>
          )}

          {/* ── TABLE ── */}
          <div style={{ overflowX: 'auto', borderRadius: 10, border: `1px solid ${BORDER}` }}>
            <table style={{ width: '100%', borderCollapse: 'collapse' }}>
              <thead>
                <tr>
                  {['Indent No.', 'Type', 'Project', 'Status', 'Items', 'Raised By', 'Created', 'Actions'].map(h => (
                    <th key={h}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {loading ? (
                  <tr>
                    <td colSpan={8} style={{ padding: 40, textAlign: 'center', color: '#94a3b8' }}>
                      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 10 }}>
                        <div style={{
                          width: 18, height: 18,
                          border: `2px solid ${BORDER}`,
                          borderTopColor: PRIMARY,
                          borderRadius: '50%',
                          animation: 'spin .8s linear infinite',
                        }} />
                        Loading indents...
                      </div>
                    </td>
                  </tr>
                ) : indents.length === 0 ? (
                  <tr>
                    <td colSpan={8} style={{ padding: 56, textAlign: 'center' }}>
                      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 10, color: '#94a3b8' }}>
                        <Icon d={ic.package} size={36} color="#cbd5e1" />
                        <div style={{ fontSize: 14, fontWeight: 600, color: '#64748b' }}>No indents found</div>
                        <div style={{ fontSize: 13 }}>Indents are created from MRP or manually.</div>
                      </div>
                    </td>
                  </tr>
                ) : indents.map((indent) => (
                  <tr
                    key={indent.id}
                    className="row-hover"
                    onClick={() => navigate(`/${role}/purchase/indents/${indent.id}`)}
                  >
                    <td style={{ fontFamily: 'monospace', fontWeight: 600, color: PRIMARY, fontSize: 12.5 }}>
                      {indent.indent_number}
                    </td>
                    <td>
                      <span style={{
                        fontSize: 11, fontWeight: 600,
                        padding: '2px 10px', borderRadius: 12,
                        background: '#f1f5f9', color: '#475569',
                      }}>
                        {INDENT_TYPE_LABELS[indent.indent_type] || indent.indent_type}
                      </span>
                    </td>
                    <td style={{ fontSize: 12.5 }}>
                      {indent.project_name || '—'}
                    </td>
                    <td><StatusBadge status={indent.status} /></td>
                    <td style={{ textAlign: 'center' }}>{indent.items_count || 0}</td>
                    <td style={{ fontSize: 12.5 }}>{indent.raised_by_name || '—'}</td>
                    <td style={{ fontSize: 12.5, color: '#6b7280' }}>
                      {fmtDate(indent.created_at)}
                    </td>
                    <td>
                      <button
                        className="btn-outline"
                        style={{ ...btnOutline, padding: '5px 12px', fontSize: 12 }}
                        onClick={(e) => {
                          e.stopPropagation()
                          navigate(`/${role}/purchase/indents/${indent.id}`)
                        }}
                      >
                        <Icon d={ic.eye} size={14} color="#374151" /> View
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* ── PAGINATION ── */}
          {totalPages > 1 && (
            <div style={{
              display: 'flex', alignItems: 'center',
              justifyContent: 'space-between', padding: '13px 0 0',
              borderTop: `1px solid ${BORDER}`, marginTop: 16,
            }}>
              <span style={{ fontSize: 13, color: '#6b7280' }}>
                Page {page} of {totalPages}
              </span>
              <div style={{ display: 'flex', gap: 6 }}>
                <button
                  onClick={() => setPage(p => Math.max(1, p - 1))}
                  disabled={page === 1}
                  style={{
                    minWidth: 34, height: 34, borderRadius: 7,
                    border: `1.5px solid ${BORDER}`,
                    background: '#fff', color: page === 1 ? '#d1d5db' : '#4b5563',
                    fontSize: 13, fontWeight: 600, cursor: page === 1 ? 'not-allowed' : 'pointer',
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                    fontFamily: FONT, opacity: page === 1 ? 0.5 : 1,
                  }}
                >
                  <Icon d={ic.chevL} size={14} />
                </button>
                {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
                  let pg = page
                  if (page <= 3) pg = i + 1
                  else if (page >= totalPages - 2) pg = totalPages - 4 + i
                  else pg = page - 2 + i
                  if (pg < 1 || pg > totalPages) return null
                  return (
                    <button
                      key={pg}
                      onClick={() => setPage(pg)}
                      style={{
                        minWidth: 34, height: 34, borderRadius: 7,
                        border: `1.5px solid ${page === pg ? PRIMARY : BORDER}`,
                        background: page === pg ? PRIMARY : '#fff',
                        color: page === pg ? '#fff' : '#4b5563',
                        fontSize: 13, fontWeight: 600, cursor: 'pointer',
                        display: 'flex', alignItems: 'center', justifyContent: 'center',
                        fontFamily: FONT,
                      }}
                    >
                      {pg}
                    </button>
                  )
                })}
                <button
                  onClick={() => setPage(p => Math.min(totalPages, p + 1))}
                  disabled={page === totalPages}
                  style={{
                    minWidth: 34, height: 34, borderRadius: 7,
                    border: `1.5px solid ${BORDER}`,
                    background: '#fff', color: page === totalPages ? '#d1d5db' : '#4b5563',
                    fontSize: 13, fontWeight: 600, cursor: page === totalPages ? 'not-allowed' : 'pointer',
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                    fontFamily: FONT, opacity: page === totalPages ? 0.5 : 1,
                  }}
                >
                  <Icon d={ic.chevR} size={14} />
                </button>
              </div>
            </div>
          )}
        </div>
      </div>

      {showCreateModal && (
        <IndentCreate
          role={role}
          onClose={() => setShowCreateModal(false)}
          onSuccess={() => {
            setShowCreateModal(false)
            fetchIndents()
          }}
        />
      )}
    </div>
  )
}