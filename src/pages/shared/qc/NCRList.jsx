// src/pages/shared/qc/NCRList.jsx
import { useEffect, useState, useCallback } from 'react'
import { useNavigate } from 'react-router-dom'
import api from '../../../api/axios'
import banner from '../../../assets/dashboard-banner.png'

const PRIMARY = '#122C41'
const ACCENT = '#1e88e5'
const BORDER = '#e2e8f0'
const FONT = "'Inter', 'Segoe UI', sans-serif"

const fmtDate = d => (d ? new Date(d).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }) : '—')

const Icon = ({ d, size = 16, color = 'currentColor' }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
    <path d={d} />
  </svg>
)

const ic = {
  search: 'M21 21l-4.35-4.35M17 11A6 6 0 1 1 5 11a6 6 0 0 1 12 0z',
  filter: 'M22 3H2l8 9.46V19l4 2v-8.54z',
  refresh: 'M23 4v6h-6M1 20v-6h6M3.51 9a9 9 0 0 1 14.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0 0 20.49 15',
  alertCircle: 'M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20zM12 8v4M12 16h.01',
  alertTriangle: 'M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0zM12 9v4M12 17h.01',
  clock: 'M12 8v4l3 3M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20z',
  checkCircle: 'M22 11.08V12a10 10 0 1 1-5.93-9.14M22 4L12 14.01l-3-3',
  arrowRight: 'M5 12h14M12 5l7 7-7 7',
  user: 'M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2M12 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8z',
}

const STATUS_MAP = {
  OPEN: { label: 'Open', bg: '#fef2f2', color: '#dc2626', dot: '#dc2626' },
  UNDER_REVIEW: { label: 'Under Review', bg: '#fffbe6', color: '#c8860a', dot: '#f0a500' },
  CLOSED: { label: 'Closed', bg: '#e6fff5', color: '#0a9e6e', dot: '#0fc878' },
}

const DISPOSITION_MAP = {
  RETURN_TO_VENDOR: { label: 'Return to Vendor', color: '#dc2626' },
  SCRAP: { label: 'Scrap', color: '#991b1b' },
  REWORK: { label: 'Rework', color: '#ea580c' },
  ACCEPT_DEVIATION: { label: 'Accept with Deviation', color: '#0284c7' },
}

function StatCard({ label, value, icon, color = PRIMARY }) {
  return (
    <div
      style={{
        background: '#fff',
        border: `1px solid ${BORDER}`,
        borderRadius: 12,
        padding: '18px 20px',
        boxShadow: '0 4px 12px rgba(0,0,0,0.08)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
      }}
    >
      <div>
        <p style={{ margin: 0, fontSize: 12, color: '#64748b', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '.04em' }}>{label}</p>
        <h2 style={{ margin: '6px 0 0', fontSize: 26, fontWeight: 700, color: color === '#dc2626' ? '#dc2626' : PRIMARY, letterSpacing: '-0.5px' }}>{value}</h2>
      </div>
      <div
        style={{
          width: 42,
          height: 42,
          borderRadius: 10,
          background: `${color}14`,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          flexShrink: 0,
        }}
      >
        <Icon d={icon} size={20} color={color} />
      </div>
    </div>
  )
}

export default function NCRList({ role = 'employee' }) {
  const navigate = useNavigate()

  const [ncrs, setNcrs] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  // Filters
  const [statusFilter, setStatusFilter] = useState('')
  const [dispFilter, setDispFilter] = useState('')
  const [search, setSearch] = useState('')
  const [dateFrom, setDateFrom] = useState('')
  const [dateTo, setDateTo] = useState('')

  const fetchNCRs = useCallback(async () => {
    try {
      setLoading(true)
      setError(null)
      const params = {}
      if (statusFilter) params.status = statusFilter
      if (dispFilter) params.disposition = dispFilter
      if (dateFrom) params.date_from = dateFrom
      if (dateTo) params.date_to = dateTo

      const res = await api.get('/qc/ncr/', { params })
      const list = Array.isArray(res.data) ? res.data : res.data.results || []
      setNcrs(list)
    } catch (err) {
      console.error('Failed to load NCR list:', err)
      setError(err.response?.data?.detail || 'Failed to load Non-Conformance Reports.')
    } finally {
      setLoading(false)
    }
  }, [statusFilter, dispFilter, dateFrom, dateTo])

  useEffect(() => {
    fetchNCRs()
  }, [fetchNCRs])

  const filteredNcrs = ncrs.filter((n) => {
    if (!search) return true
    const q = search.toLowerCase()
    return (
      (n.ncr_number && n.ncr_number.toLowerCase().includes(q)) ||
      (n.qc_number && n.qc_number.toLowerCase().includes(q)) ||
      (n.item_code && n.item_code.toLowerCase().includes(q)) ||
      (n.vendor_name && n.vendor_name.toLowerCase().includes(q)) ||
      (n.description && n.description.toLowerCase().includes(q))
    )
  })

  // Calculations
  const totalCount = ncrs.length
  const openCount = ncrs.filter((n) => n.status === 'OPEN').length
  const underReviewCount = ncrs.filter((n) => n.status === 'UNDER_REVIEW').length
  const closedCount = ncrs.filter((n) => n.status === 'CLOSED').length

  const getAgeDays = (createdAt) => {
    if (!createdAt) return 0
    const diff = Date.now() - new Date(createdAt).getTime()
    return Math.floor(diff / (1000 * 60 * 60 * 24))
  }

  const resetFilters = () => {
    setStatusFilter('')
    setDispFilter('')
    setSearch('')
    setDateFrom('')
    setDateTo('')
  }

  const hasActiveFilters = Boolean(statusFilter || dispFilter || search || dateFrom || dateTo)

  return (
    <div style={{ fontFamily: FONT, background: '#f8fafc', minHeight: '100vh' }}>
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
                Quality Control & CAPA
              </p>
              <h1 style={{ color: '#fff', fontSize: 26, margin: 0, fontWeight: 700, letterSpacing: '-0.3px' }}>
                Non-Conformance Reports (NCR)
              </h1>
              <p style={{ color: 'rgba(255,255,255,.8)', fontSize: 14, margin: '6px 0 0' }}>
                Tracking defect issues, root cause analysis, CAPA, and manager disposition resolutions
              </p>
            </div>
            <div style={{ display: 'flex', gap: 10 }}>
              <button
                onClick={fetchNCRs}
                style={{
                  background: 'rgba(255,255,255,0.15)',
                  border: '1px solid rgba(255,255,255,0.3)',
                  padding: '10px 18px',
                  borderRadius: 9,
                  fontWeight: 600,
                  fontSize: 13,
                  cursor: 'pointer',
                  color: '#fff',
                  fontFamily: FONT,
                  display: 'flex',
                  alignItems: 'center',
                  gap: 8,
                  backdropFilter: 'blur(4px)',
                }}
              >
                <Icon d={ic.refresh} size={14} color="#fff" /> Refresh
              </button>
              <button
                onClick={() => navigate(`/${role}/qc/inspections`)}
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
                <Icon d={ic.checkCircle} size={15} color={PRIMARY} /> QC Inspections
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
            <StatCard label="Total NCRs" value={totalCount} icon={ic.alertCircle} color={PRIMARY} />
            <StatCard label="Active Open" value={openCount} icon={ic.alertTriangle} color="#dc2626" />
            <StatCard label="Under Review" value={underReviewCount} icon={ic.clock} color="#f0a500" />
            <StatCard label="Resolved / Closed" value={closedCount} icon={ic.checkCircle} color="#0fc878" />
          </div>
        </div>

      {/* ── FILTERS BAR ── */}
      <div
        style={{
          background: '#fff',
          border: `1px solid ${BORDER}`,
          borderRadius: 12,
          padding: '16px 20px',
          marginBottom: 18,
          boxShadow: '0 1px 3px rgba(0,0,0,0.04)',
        }}
      >
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12, alignItems: 'center' }}>
          {/* Search Box */}
          <div
            style={{
              position: 'relative',
              flex: '1 1 240px',
              display: 'flex',
              alignItems: 'center',
            }}
          >
            <span style={{ position: 'absolute', left: 12, color: '#94a3b8' }}>
              <Icon d={ic.search} size={16} />
            </span>
            <input
              type="text"
              placeholder="Search NCR #, QC #, Item, Vendor, Reason..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              style={{
                width: '100%',
                padding: '9px 12px 9px 36px',
                border: `1px solid ${BORDER}`,
                borderRadius: 8,
                fontSize: 13,
                fontFamily: FONT,
                outline: 'none',
              }}
            />
          </div>

          {/* Status Filter */}
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            style={{
              padding: '9px 12px',
              border: `1px solid ${BORDER}`,
              borderRadius: 8,
              fontSize: 13,
              fontFamily: FONT,
              background: '#fff',
              outline: 'none',
              cursor: 'pointer',
            }}
          >
            <option value="">All Statuses</option>
            <option value="OPEN">Open</option>
            <option value="UNDER_REVIEW">Under Review</option>
            <option value="CLOSED">Closed</option>
          </select>

          {/* Disposition Filter */}
          <select
            value={dispFilter}
            onChange={(e) => setDispFilter(e.target.value)}
            style={{
              padding: '9px 12px',
              border: `1px solid ${BORDER}`,
              borderRadius: 8,
              fontSize: 13,
              fontFamily: FONT,
              background: '#fff',
              outline: 'none',
              cursor: 'pointer',
            }}
          >
            <option value="">All Dispositions</option>
            <option value="RETURN_TO_VENDOR">Return to Vendor</option>
            <option value="SCRAP">Scrap</option>
            <option value="REWORK">Rework</option>
            <option value="ACCEPT_DEVIATION">Accept with Deviation</option>
          </select>

          {/* Date from */}
          <input
            type="date"
            value={dateFrom}
            onChange={(e) => setDateFrom(e.target.value)}
            title="Date from"
            style={{
              padding: '8px 10px',
              border: `1px solid ${BORDER}`,
              borderRadius: 8,
              fontSize: 12.5,
              fontFamily: FONT,
            }}
          />

          {/* Date to */}
          <input
            type="date"
            value={dateTo}
            onChange={(e) => setDateTo(e.target.value)}
            title="Date to"
            style={{
              padding: '8px 10px',
              border: `1px solid ${BORDER}`,
              borderRadius: 8,
              fontSize: 12.5,
              fontFamily: FONT,
            }}
          />

          {hasActiveFilters && (
            <button
              onClick={resetFilters}
              style={{
                border: 'none',
                background: '#f1f5f9',
                color: '#475569',
                padding: '8px 12px',
                borderRadius: 8,
                fontSize: 12.5,
                fontWeight: 600,
                cursor: 'pointer',
              }}
            >
              Reset
            </button>
          )}
        </div>
      </div>

      {/* ── TABLE / LIST ── */}
      <div
        style={{
          background: '#fff',
          border: `1px solid ${BORDER}`,
          borderRadius: 12,
          overflow: 'hidden',
          boxShadow: '0 1px 4px rgba(0,0,0,0.04)',
        }}
      >
        {loading ? (
          <div style={{ padding: '50px 0', textAlign: 'center', color: '#64748b' }}>
            <Icon d={ic.refresh} size={28} color="#94a3b8" />
            <p style={{ marginTop: 10, fontSize: 14 }}>Loading NCR reports...</p>
          </div>
        ) : error ? (
          <div style={{ padding: '40px', textAlign: 'center', color: '#dc2626' }}>
            <p style={{ fontWeight: 600 }}>{error}</p>
            <button
              onClick={fetchNCRs}
              style={{
                marginTop: 10,
                padding: '8px 16px',
                background: PRIMARY,
                color: '#fff',
                border: 'none',
                borderRadius: 6,
                cursor: 'pointer',
              }}
            >
              Retry
            </button>
          </div>
        ) : filteredNcrs.length === 0 ? (
          <div style={{ padding: '60px 0', textAlign: 'center', color: '#94a3b8' }}>
            <Icon d={ic.checkCircle} size={36} color="#cbd5e1" />
            <p style={{ marginTop: 12, fontSize: 15, fontWeight: 600, color: '#475569' }}>No Non-Conformance Reports</p>
            <p style={{ margin: '4px 0 0', fontSize: 13, color: '#94a3b8' }}>
              {hasActiveFilters ? 'Try adjusting your filters.' : 'NCRs are generated automatically when QC inspections fail.'}
            </p>
          </div>
        ) : (
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: 13 }}>
              <thead>
                <tr style={{ background: '#f8fafc', borderBottom: `1px solid ${BORDER}` }}>
                  <th style={{ padding: '12px 18px', fontWeight: 600, color: '#475569' }}>NCR #</th>
                  <th style={{ padding: '12px 16px', fontWeight: 600, color: '#475569' }}>QC Order #</th>
                  <th style={{ padding: '12px 16px', fontWeight: 600, color: '#475569' }}>Item Code</th>
                  <th style={{ padding: '12px 16px', fontWeight: 600, color: '#475569' }}>Vendor / Origin</th>
                  <th style={{ padding: '12px 16px', fontWeight: 600, color: '#475569' }}>Age (Days)</th>
                  <th style={{ padding: '12px 16px', fontWeight: 600, color: '#475569' }}>Raised By</th>
                  <th style={{ padding: '12px 16px', fontWeight: 600, color: '#475569' }}>Status</th>
                  <th style={{ padding: '12px 16px', fontWeight: 600, color: '#475569' }}>Disposition</th>
                  <th style={{ padding: '12px 16px', fontWeight: 600, color: '#475569' }}>Created</th>
                  <th style={{ padding: '12px 18px', fontWeight: 600, color: '#475569', textAlign: 'right' }}>Action</th>
                </tr>
              </thead>
              <tbody>
                {filteredNcrs.map((ncr) => {
                  const s = STATUS_MAP[ncr.status] || { label: ncr.status, bg: '#f1f5f9', color: '#475569', dot: '#94a3b8' }
                  const disp = DISPOSITION_MAP[ncr.disposition]
                  const age = getAgeDays(ncr.created_at)

                  return (
                    <tr
                      key={ncr.id}
                      onClick={() => navigate(`/${role}/qc/ncrs/${ncr.id}`)}
                      style={{
                        borderBottom: `1px solid ${BORDER}`,
                        cursor: 'pointer',
                        transition: 'background 0.12s',
                      }}
                      onMouseEnter={(e) => (e.currentTarget.style.background = '#f8fafc')}
                      onMouseLeave={(e) => (e.currentTarget.style.background = '#fff')}
                    >
                      <td style={{ padding: '14px 18px', fontWeight: 700, color: PRIMARY }}>
                        {ncr.ncr_number}
                      </td>
                      <td style={{ padding: '14px 16px', color: '#0369a1', fontWeight: 600 }}>
                        {ncr.qc_number || '—'}
                      </td>
                      <td style={{ padding: '14px 16px', fontWeight: 600, color: '#1e293b' }}>
                        {ncr.item_code || '—'}
                      </td>
                      <td style={{ padding: '14px 16px', color: '#334155' }}>
                        {ncr.vendor_name || '—'}
                      </td>
                      <td style={{ padding: '14px 16px' }}>
                        <span
                          style={{
                            background: age > 30 ? '#fee2e2' : age > 7 ? '#fef3c7' : '#f1f5f9',
                            color: age > 30 ? '#dc2626' : age > 7 ? '#d97706' : '#475569',
                            padding: '2px 8px',
                            borderRadius: 10,
                            fontSize: 11.5,
                            fontWeight: 700,
                          }}
                        >
                          {age} {age === 1 ? 'day' : 'days'}
                        </span>
                      </td>
                      <td style={{ padding: '14px 16px', color: '#64748b' }}>
                        {ncr.raised_by_name || 'System'}
                      </td>
                      <td style={{ padding: '14px 16px' }}>
                        <span
                          style={{
                            background: s.bg,
                            color: s.color,
                            padding: '3px 10px',
                            borderRadius: 20,
                            fontSize: 11.5,
                            fontWeight: 600,
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: 5,
                          }}
                        >
                          <span style={{ width: 6, height: 6, borderRadius: '50%', background: s.dot }} />
                          {s.label}
                        </span>
                      </td>
                      <td style={{ padding: '14px 16px' }}>
                        {disp ? (
                          <span style={{ color: disp.color, fontWeight: 600, fontSize: 12 }}>
                            {disp.label}
                          </span>
                        ) : (
                          <span style={{ color: '#94a3b8' }}>Pending</span>
                        )}
                      </td>
                      <td style={{ padding: '14px 16px', color: '#64748b', fontSize: 12.5 }}>
                        {fmtDate(ncr.created_at)}
                      </td>
                      <td style={{ padding: '14px 18px', textAlign: 'right' }}>
                        <button
                          onClick={(e) => {
                            e.stopPropagation()
                            navigate(`/${role}/qc/ncrs/${ncr.id}`)
                          }}
                          style={{
                            background: ncr.status === 'OPEN' ? '#dc2626' : '#fff',
                            color: ncr.status === 'OPEN' ? '#fff' : PRIMARY,
                            border: `1px solid ${ncr.status === 'OPEN' ? '#dc2626' : BORDER}`,
                            padding: '6px 12px',
                            borderRadius: 7,
                            fontSize: 12,
                            fontWeight: 600,
                            cursor: 'pointer',
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: 5,
                          }}
                        >
                          {ncr.status === 'OPEN' && role === 'manager' ? 'Resolve' : 'View'} <Icon d={ic.arrowRight} size={13} />
                        </button>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  </div>
  )
}
