// src/pages/shared/qc/Inspections.jsx
import { useEffect, useState, useCallback } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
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
  eye: 'M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8zM12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6z',
  clipboard: 'M9 5H7a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V7a2 2 0 0 0-2-2h-2M9 5a2 2 0 0 0 2 2h2a2 2 0 0 0 2-2M9 5a2 2 0 0 1 2-2h2a2 2 0 0 1 2 2',
  checkCircle: 'M22 11.08V12a10 10 0 1 1-5.93-9.14M22 4L12 14.01l-3-3',
  alertTriangle: 'M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0zM12 9v4M12 17h.01',
  clock: 'M12 8v4l3 3M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20z',
  user: 'M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2M12 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8z',
  arrowRight: 'M5 12h14M12 5l7 7-7 7',
}

const STATUS_MAP = {
  PENDING: { label: 'Pending', bg: '#fffbe6', color: '#c8860a', dot: '#f0a500' },
  IN_PROGRESS: { label: 'In Progress', bg: '#eff6ff', color: '#1d4ed8', dot: '#3b82f6' },
  COMPLETED: { label: 'Completed', bg: '#e6fff5', color: '#0a9e6e', dot: '#0fc878' },
}

const OUTCOME_MAP = {
  PASS: { label: 'Passed', bg: '#e6fff5', color: '#0a9e6e', dot: '#0fc878' },
  FAIL: { label: 'Failed', bg: '#fef2f2', color: '#dc2626', dot: '#dc2626' },
  HOLD: { label: 'On Hold', bg: '#fff7ed', color: '#c2410c', dot: '#f97316' },
}

const QC_TYPE_MAP = {
  INWARD: 'Inward (GRN)',
  IN_PROCESS: 'In-Process',
  FINAL: 'Final / Pre-Dispatch',
  RETURN: 'Customer Return',
}

function StatusBadge({ status, map = STATUS_MAP, defaultLabel = '—' }) {
  const s = map[status] || { label: status || defaultLabel, bg: '#f1f5f9', color: '#475569', dot: '#94a3b8' }
  return (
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
      <span style={{ width: 6, height: 6, borderRadius: '50%', background: s.dot, flexShrink: 0 }} />
      {s.label}
    </span>
  )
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

export default function Inspections({ role = 'employee' }) {
  const navigate = useNavigate()
  const [searchParams, setSearchParams] = useSearchParams()
  const refIdFilter = searchParams.get('reference_id')

  const [orders, setOrders] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  // Filters
  const [statusFilter, setStatusFilter] = useState('')
  const [qcTypeFilter, setQcTypeFilter] = useState('')
  const [outcomeFilter, setOutcomeFilter] = useState('')
  const [search, setSearch] = useState('')
  const [dateFrom, setDateFrom] = useState('')
  const [dateTo, setDateTo] = useState('')

  const fetchOrders = useCallback(async () => {
    try {
      setLoading(true)
      setError(null)
      const params = {}
      if (statusFilter) params.status = statusFilter
      if (qcTypeFilter) params.qc_type = qcTypeFilter
      if (outcomeFilter) params.outcome = outcomeFilter
      if (dateFrom) params.date_from = dateFrom
      if (dateTo) params.date_to = dateTo
      if (refIdFilter) params.reference_id = refIdFilter

      const res = await api.get('/qc/inspection-orders/', { params })
      const list = Array.isArray(res.data) ? res.data : res.data.results || []
      setOrders(list)
    } catch (err) {
      console.error('Failed to load QC orders:', err)
      const errDetail =
        err.response?.data?.detail ||
        err.response?.data?.error ||
        (typeof err.response?.data === 'string' && err.response?.data.length < 200 ? err.response?.data : null) ||
        err.message ||
        'Failed to load inspection orders.'
      setError(errDetail)
    } finally {
      setLoading(false)
    }
  }, [statusFilter, qcTypeFilter, outcomeFilter, dateFrom, dateTo, refIdFilter])

  useEffect(() => {
    fetchOrders()
  }, [fetchOrders])

  // Filter in-memory for quick client search
  const filteredOrders = orders.filter((o) => {
    if (!search) return true
    const q = search.toLowerCase()
    return (
      (o.qc_number && o.qc_number.toLowerCase().includes(q)) ||
      (o.item_code && o.item_code.toLowerCase().includes(q)) ||
      (o.item_name && o.item_name.toLowerCase().includes(q)) ||
      (o.inspector_name && o.inspector_name.toLowerCase().includes(q)) ||
      (o.batch_number && o.batch_number.toLowerCase().includes(q))
    )
  })

  // Stats calculation
  const totalCount = orders.length
  const pendingCount = orders.filter((o) => o.status === 'PENDING').length
  const inProgressCount = orders.filter((o) => o.status === 'IN_PROGRESS').length
  const passedCount = orders.filter((o) => o.outcome === 'PASS').length
  const failedCount = orders.filter((o) => o.outcome === 'FAIL' || o.outcome === 'HOLD').length

  const resetFilters = () => {
    setStatusFilter('')
    setQcTypeFilter('')
    setOutcomeFilter('')
    setSearch('')
    setDateFrom('')
    setDateTo('')
    if (refIdFilter) {
      setSearchParams({})
    }
  }

  const hasActiveFilters = Boolean(statusFilter || qcTypeFilter || outcomeFilter || search || dateFrom || dateTo || refIdFilter)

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
                Quality Control & Assurance
              </p>
              <h1 style={{ color: '#fff', fontSize: 26, margin: 0, fontWeight: 700, letterSpacing: '-0.3px' }}>
                QC Inspection Orders
              </h1>
              <p style={{ color: 'rgba(255,255,255,.8)', fontSize: 14, margin: '6px 0 0' }}>
                {role === 'employee'
                  ? 'Inspection orders assigned for parameter verification, sampling, and defect logging'
                  : 'Quality Control orders across inward (GRN), in-process production, and pre-dispatch testing'}
              </p>
            </div>
            <div style={{ display: 'flex', gap: 10 }}>
              <button
                onClick={() => navigate(`/${role}/qc/ncrs`)}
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
                <Icon d={ic.alertTriangle} size={15} color={PRIMARY} /> Non-Conformance (NCR)
              </button>
            </div>
          </div>

          {/* ── STAT CARDS ── */}
          <div style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(5, 1fr)',
            gap: 14,
            position: 'absolute',
            bottom: -50,
            left: 32,
            right: 32,
          }}>
            <StatCard label="Total Inspections" value={totalCount} icon={ic.clipboard} color={PRIMARY} />
            <StatCard label="Pending Starts" value={pendingCount} icon={ic.clock} color="#f0a500" />
            <StatCard label="In Progress" value={inProgressCount} icon={ic.refresh} color="#3b82f6" />
            <StatCard label="Passed" value={passedCount} icon={ic.checkCircle} color="#0fc878" />
            <StatCard label="Failed / Hold" value={failedCount} icon={ic.alertTriangle} color="#dc2626" />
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
              placeholder="Search QC #, Item, Batch, Inspector..."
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
            <option value="PENDING">Pending</option>
            <option value="IN_PROGRESS">In Progress</option>
            <option value="COMPLETED">Completed</option>
          </select>

          {/* QC Type Filter */}
          <select
            value={qcTypeFilter}
            onChange={(e) => setQcTypeFilter(e.target.value)}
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
            <option value="">All Types</option>
            <option value="INWARD">Inward (GRN)</option>
            <option value="IN_PROCESS">In-Process</option>
            <option value="FINAL">Final / Pre-Dispatch</option>
            <option value="RETURN">Customer Return</option>
          </select>

          {/* Outcome Filter */}
          <select
            value={outcomeFilter}
            onChange={(e) => setOutcomeFilter(e.target.value)}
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
            <option value="">All Outcomes</option>
            <option value="PASS">Pass</option>
            <option value="FAIL">Fail</option>
            <option value="HOLD">Hold</option>
          </select>

          {/* Date from */}
          <div style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
            <span style={{ fontSize: 12, color: '#64748b', fontWeight: 500 }}>From:</span>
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
          </div>

          {/* Date to */}
          <div style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
            <span style={{ fontSize: 12, color: '#64748b', fontWeight: 500 }}>To:</span>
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
          </div>

          {refIdFilter && (
            <span
              style={{
                background: '#eff6ff',
                color: '#1d4ed8',
                border: '1px solid #bfdbfe',
                padding: '4px 10px',
                borderRadius: 20,
                fontSize: 12,
                fontWeight: 600,
                display: 'inline-flex',
                alignItems: 'center',
                gap: 6,
              }}
            >
              GRN Linked
              <button
                onClick={() => setSearchParams({})}
                style={{
                  background: 'none',
                  border: 'none',
                  color: '#1d4ed8',
                  cursor: 'pointer',
                  fontWeight: 700,
                  fontSize: 13,
                  lineHeight: 1,
                  padding: 0,
                }}
                title="Clear GRN filter"
              >
                ✕
              </button>
            </span>
          )}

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
            <p style={{ marginTop: 10, fontSize: 14 }}>Loading inspection orders...</p>
          </div>
        ) : error ? (
          <div style={{ padding: '40px', textAlign: 'center', color: '#dc2626' }}>
            <p style={{ fontWeight: 600, margin: 0 }}>{error}</p>
            <div style={{ display: 'flex', gap: 10, justifyContent: 'center', marginTop: 14 }}>
              <button
                onClick={fetchOrders}
                style={{
                  padding: '8px 18px',
                  background: PRIMARY,
                  color: '#fff',
                  border: 'none',
                  borderRadius: 6,
                  cursor: 'pointer',
                  fontWeight: 600,
                  fontSize: 13,
                }}
              >
                Retry
              </button>
              {hasActiveFilters && (
                <button
                  onClick={resetFilters}
                  style={{
                    padding: '8px 18px',
                    background: '#f1f5f9',
                    color: '#475569',
                    border: `1px solid ${BORDER}`,
                    borderRadius: 6,
                    cursor: 'pointer',
                    fontWeight: 600,
                    fontSize: 13,
                  }}
                >
                  Clear Filters
                </button>
              )}
            </div>
          </div>
        ) : filteredOrders.length === 0 ? (
          <div style={{ padding: '60px 0', textAlign: 'center', color: '#94a3b8' }}>
            <Icon d={ic.clipboard} size={36} color="#cbd5e1" />
            <p style={{ marginTop: 12, fontSize: 15, fontWeight: 600, color: '#475569' }}>No QC Inspection Orders Found</p>
            <p style={{ margin: '4px 0 0', fontSize: 13, color: '#94a3b8' }}>
              {hasActiveFilters ? 'Try adjusting your filters to see more results.' : 'Inspection orders will appear automatically when GRNs are submitted or created.'}
            </p>
          </div>
        ) : (
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: 13 }}>
              <thead>
                <tr style={{ background: '#f8fafc', borderBottom: `1px solid ${BORDER}` }}>
                  <th style={{ padding: '12px 18px', fontWeight: 600, color: '#475569' }}>QC Order #</th>
                  <th style={{ padding: '12px 16px', fontWeight: 600, color: '#475569' }}>Type</th>
                  <th style={{ padding: '12px 16px', fontWeight: 600, color: '#475569' }}>Item Details</th>
                  <th style={{ padding: '12px 16px', fontWeight: 600, color: '#475569' }}>Batch #</th>
                  <th style={{ padding: '12px 16px', fontWeight: 600, color: '#475569' }}>Sample / Tested</th>
                  <th style={{ padding: '12px 16px', fontWeight: 600, color: '#475569' }}>Inspector</th>
                  <th style={{ padding: '12px 16px', fontWeight: 600, color: '#475569' }}>Status</th>
                  <th style={{ padding: '12px 16px', fontWeight: 600, color: '#475569' }}>Outcome</th>
                  <th style={{ padding: '12px 16px', fontWeight: 600, color: '#475569' }}>Created</th>
                  <th style={{ padding: '12px 18px', fontWeight: 600, color: '#475569', textAlign: 'right' }}>Action</th>
                </tr>
              </thead>
              <tbody>
                {filteredOrders.map((ord) => (
                  <tr
                    key={ord.id}
                    onClick={() => navigate(`/${role}/qc/inspections/${ord.id}`)}
                    style={{
                      borderBottom: `1px solid ${BORDER}`,
                      cursor: 'pointer',
                      transition: 'background 0.12s',
                    }}
                    onMouseEnter={(e) => (e.currentTarget.style.background = '#f8fafc')}
                    onMouseLeave={(e) => (e.currentTarget.style.background = '#fff')}
                  >
                    <td style={{ padding: '14px 18px', fontWeight: 700, color: PRIMARY }}>
                      {ord.qc_number}
                      {ord.reference_type && (
                        <div style={{ fontSize: 11, color: '#64748b', fontWeight: 400 }}>Ref: {ord.reference_type}</div>
                      )}
                    </td>
                    <td style={{ padding: '14px 16px', color: '#334155' }}>
                      <span
                        style={{
                          background: '#f1f5f9',
                          color: '#334155',
                          padding: '2px 8px',
                          borderRadius: 6,
                          fontSize: 11.5,
                          fontWeight: 500,
                        }}
                      >
                        {QC_TYPE_MAP[ord.qc_type] || ord.qc_type}
                      </span>
                    </td>
                    <td style={{ padding: '14px 16px' }}>
                      <div style={{ fontWeight: 600, color: '#1e293b' }}>{ord.item_code}</div>
                      <div style={{ fontSize: 12, color: '#64748b' }}>{ord.item_name}</div>
                    </td>
                    <td style={{ padding: '14px 16px', color: '#475569', fontFamily: 'monospace', fontSize: 12.5 }}>
                      {ord.batch_number || '—'}
                    </td>
                    <td style={{ padding: '14px 16px', color: '#334155' }}>
                      <div>
                        <strong>{ord.sample_qty}</strong> <span style={{ fontSize: 11, color: '#64748b' }}>sample</span>
                      </div>
                      {ord.status === 'COMPLETED' && (
                        <div style={{ fontSize: 11, color: ord.failed_qty > 0 ? '#dc2626' : '#0a9e6e' }}>
                          ✓ {ord.passed_qty} / ✗ {ord.failed_qty}
                        </div>
                      )}
                    </td>
                    <td style={{ padding: '14px 16px', color: '#475569' }}>
                      {ord.inspector_name ? (
                        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                          <Icon d={ic.user} size={13} color="#64748b" /> {ord.inspector_name}
                        </span>
                      ) : (
                        <span style={{ color: '#94a3b8', fontStyle: 'italic' }}>Unassigned</span>
                      )}
                    </td>
                    <td style={{ padding: '14px 16px' }}>
                      <StatusBadge status={ord.status} map={STATUS_MAP} />
                    </td>
                    <td style={{ padding: '14px 16px' }}>
                      {ord.outcome ? (
                        <StatusBadge status={ord.outcome} map={OUTCOME_MAP} />
                      ) : (
                        <span style={{ color: '#94a3b8' }}>—</span>
                      )}
                    </td>
                    <td style={{ padding: '14px 16px', color: '#64748b', fontSize: 12.5 }}>
                      {fmtDate(ord.created_at)}
                    </td>
                    <td style={{ padding: '14px 18px', textAlign: 'right' }}>
                      <button
                        onClick={(e) => {
                          e.stopPropagation()
                          navigate(`/${role}/qc/inspections/${ord.id}`)
                        }}
                        style={{
                          background: ord.status === 'PENDING' ? '#1e88e5' : '#fff',
                          color: ord.status === 'PENDING' ? '#fff' : PRIMARY,
                          border: `1px solid ${ord.status === 'PENDING' ? '#1e88e5' : BORDER}`,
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
                        {ord.status === 'PENDING' ? 'Start' : 'View'} <Icon d={ic.arrowRight} size={13} />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  </div>
  )
}
