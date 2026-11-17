// pages/shared/vendors/Vendors.jsx
import { useEffect, useState, useCallback } from 'react'
import { useNavigate } from 'react-router-dom'
import api from '../../../api/axios'
import banner from '../../../assets/dashboard-banner.png'
import NewVendorModal from '../../../components/modals/NewVendorModal'
import Toast from "../../../components/Toast"

const PRIMARY = '#122C41'
const BORDER = '#e2e8f0'
const FONT = "'Inter', 'Segoe UI', sans-serif"

const fmt = n => new Intl.NumberFormat('en-IN').format(n ?? 0)

const STATUS_COLORS = {
  ACTIVE: { bg: '#e6fff5', color: '#0a9e6e', dot: '#0fc878', label: 'Active' },
  INACTIVE: { bg: '#fffbe6', color: '#c8860a', dot: '#f0a500', label: 'Inactive' },
  BLACKLISTED: { bg: '#fff0f0', color: '#d12b2b', dot: '#f04040', label: 'Blacklisted' },
}

const STATUS_LABELS = {
  ACTIVE: 'Active',
  INACTIVE: 'Inactive',
  BLACKLISTED: 'Blacklisted',
}

const VENDOR_TYPE_LABELS = {
  SUPPLIER: 'Supplier',
  CONTRACTOR: 'Contractor',
  SUBCONTRACTOR: 'Sub-Contractor',
  SERVICE: 'Service Provider',
}

const CATEGORY_LABELS = {
  MECHANICAL: 'Mechanical',
  ELECTRICAL: 'Electrical',
  RAW_MATERIAL: 'Raw Material',
  CONSUMABLE: 'Consumable',
  CIVIL: 'Civil',
  IT: 'IT / Software',
  LOGISTICS: 'Logistics / Transport',
  OTHER: 'Other',
}

function StatusBadge({ status }) {
  const s = STATUS_COLORS[status] || { bg: '#f1f5f9', color: '#475569', dot: '#94a3b8', label: status || '—' }
  return (
    <span style={{
      background: s.bg,
      color: s.color,
      padding: '4px 12px',
      borderRadius: 20,
      fontSize: 12,
      fontWeight: 600,
      display: 'inline-flex',
      alignItems: 'center',
      gap: 6,
      whiteSpace: 'nowrap'
    }}>
      <span style={{
        width: 7,
        height: 7,
        borderRadius: '50%',
        background: s.dot,
        display: 'inline-block',
        flexShrink: 0
      }} />
      {s.label}
    </span>
  )
}

function ApprovalBadge({ isApproved }) {
  if (isApproved) {
    return (
      <span style={{
        background: '#ecfdf5',
        color: '#059669',
        border: '1px solid #a7f3d0',
        padding: '3px 10px',
        borderRadius: 20,
        fontSize: 11.5,
        fontWeight: 600,
        display: 'inline-flex',
        alignItems: 'center',
        gap: 4,
        whiteSpace: 'nowrap'
      }}>
        ✓ Approved
      </span>
    )
  }
  return (
    <span style={{
      background: '#fffbeb',
      color: '#d97706',
      border: '1px solid #fde68a',
      padding: '3px 10px',
      borderRadius: 20,
      fontSize: 11.5,
      fontWeight: 600,
      display: 'inline-flex',
      alignItems: 'center',
      gap: 4,
      whiteSpace: 'nowrap'
    }}>
      ⏳ Pending
    </span>
  )
}

function RatingStars({ rating }) {
  // Ensure rating is a number
  const numericRating = typeof rating === 'number' ? rating : parseFloat(rating) || 0;
  const fullStars = Math.floor(numericRating);
  const hasHalfStar = numericRating % 1 >= 0.5;
  const emptyStars = 5 - fullStars - (hasHalfStar ? 1 : 0);
  
  return (
    <span style={{ display: 'flex', alignItems: 'center', gap: 2 }}>
      {[...Array(fullStars)].map((_, i) => (
        <svg key={`full-${i}`} width="14" height="14" viewBox="0 0 24 24" fill="#f59e0b" stroke="#f59e0b" strokeWidth="1">
          <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" />
        </svg>
      ))}
      {hasHalfStar && (
        <svg width="14" height="14" viewBox="0 0 24 24" fill="#f59e0b" stroke="#f59e0b" strokeWidth="1">
          <defs>
            <clipPath id="half">
              <rect x="0" y="0" width="12" height="24" />
            </clipPath>
          </defs>
          <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" clipPath="url(#half)" />
          <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" fill="none" stroke="#f59e0b" />
        </svg>
      )}
      {[...Array(emptyStars)].map((_, i) => (
        <svg key={`empty-${i}`} width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#d1d5db" strokeWidth="1">
          <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" />
        </svg>
      ))}
      <span style={{ fontSize: 11, color: '#64748b', marginLeft: 4 }}>({numericRating.toFixed(1)})</span>
    </span>
  )
}

const STAT_CARDS = [
  { label: 'Total Vendors', key: 'total' },
  { label: 'Active', key: 'active' },
  { label: 'Inactive', key: 'inactive' },
  { label: 'Blacklisted', key: 'blacklisted' },
]

function StatCard({ label, value }) {
  return (
    <div style={{
      background: '#fff',
      border: `1px solid ${BORDER}`,
      borderRadius: 12,
      padding: '20px 22px',
      display: 'flex',
      flexDirection: 'column',
      gap: 6,
      boxShadow: '0 1px 4px rgba(0,0,0,0.06)'
    }}>
      <p style={{ margin: 0, fontSize: 13, color: '#64748b', fontWeight: 500 }}>
        {label}
      </p>
      <h2 style={{ margin: 0, fontSize: 32, fontWeight: 700, color: PRIMARY, letterSpacing: '-0.5px' }}>
        {typeof value === 'number' ? fmt(value) : value}
      </h2>
    </div>
  )
}

export default function Vendors({ role = 'shared', basePath }) {
  const navigate = useNavigate()
  const resolvedBasePath = basePath || (role === 'manager' ? '/manager/vendors' : (role === 'employee' ? '/employee/vendors' : '/shared/vendors'))
  const [vendors, setVendors] = useState([])
  const [stats, setStats] = useState({ total: 0, active: 0, inactive: 0, blacklisted: 0 })
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('')
  const [categoryFilter, setCategoryFilter] = useState('')
  const [typeFilter, setTypeFilter] = useState('')
  const [isApprovedFilter, setIsApprovedFilter] = useState('')
  const [modalOpen, setModalOpen] = useState(false)
  const [toast, setToast] = useState(null)

  // Fetch actual stats directly from the backend
  const fetchStats = useCallback(async () => {
    try {
      const params = {}
      if (search) params.search = search
      if (categoryFilter) params.category = categoryFilter
      if (typeFilter) params.vendor_type = typeFilter
      if (isApprovedFilter !== '') params.is_approved = isApprovedFilter === 'approved'

      const res = await api.get('/vendors/stats/', { params })
      if (res.data) {
        setStats({
          total: res.data.total ?? 0,
          active: res.data.active ?? 0,
          inactive: res.data.inactive ?? 0,
          blacklisted: res.data.blacklisted ?? 0,
        })
      }
    } catch (err) {
      console.error('Error fetching vendor stats:', err)
    }
  }, [search, categoryFilter, typeFilter, isApprovedFilter])

  // Fetch preview of vendors (first 20)
  const fetchVendors = useCallback(async () => {
    setLoading(true)
    try {
      const params = {
        page: 1,
        page_size: 20,
      }
      if (search) params.search = search
      if (statusFilter) params.status = statusFilter
      if (categoryFilter) params.category = categoryFilter
      if (typeFilter) params.vendor_type = typeFilter
      if (isApprovedFilter !== '') params.is_approved = isApprovedFilter === 'approved'

      const res = await api.get('/vendors/', { params })
      const data = res.data?.results || (Array.isArray(res.data) ? res.data : [])
      setVendors(data)
    } catch (err) {
      console.error('Error fetching vendors:', err)
    } finally {
      setLoading(false)
    }
  }, [search, statusFilter, categoryFilter, typeFilter, isApprovedFilter])

  useEffect(() => {
    fetchStats()
    fetchVendors()
  }, [fetchStats, fetchVendors])

  const clearFilters = () => {
    setSearch('')
    setStatusFilter('')
    setCategoryFilter('')
    setTypeFilter('')
    setIsApprovedFilter('')
  }

  const hasFilters = search || statusFilter || categoryFilter || typeFilter || isApprovedFilter !== ''

  const handleExport = async () => {
    try {
      const params = { page_size: 10000 }
      if (search) params.search = search
      if (statusFilter) params.status = statusFilter
      if (categoryFilter) params.category = categoryFilter
      if (typeFilter) params.vendor_type = typeFilter
      if (isApprovedFilter !== '') params.is_approved = isApprovedFilter === 'approved'

      const res = await api.get('/vendors/', { params })
      const exportList = res.data?.results || (Array.isArray(res.data) ? res.data : vendors)

      const headers = ['Vendor Code', 'Vendor Name', 'Type', 'Category', 'GSTIN', 'PAN', 'Status', 'Rating', 'Credit Days', 'Lead Time']
      const rows = exportList.map(v => [
        v.vendor_code,
        v.name,
        VENDOR_TYPE_LABELS[v.vendor_type] || v.vendor_type,
        CATEGORY_LABELS[v.category] || v.category,
        v.gstin || '',
        v.pan || '',
        STATUS_LABELS[v.status] || v.status,
        v.rating,
        v.credit_days,
        v.lead_time_days,
      ])
      const csv = [headers, ...rows].map(r => r.map(cell => `"${cell}"`).join(',')).join('\n')
      const a = document.createElement('a')
      a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv' }))
      a.download = `vendors_${new Date().toISOString().split('T')[0]}.csv`
      a.click()
    } catch (err) {
      console.error('Error exporting vendors:', err)
    }
  }

  const handlePrint = () => {
    window.print()
  }

  return (
    <div style={{ fontFamily: FONT, background: '#f8fafc', minHeight: '100vh' }}>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&display=swap');
        * { box-sizing: border-box; }
        @keyframes spin { to { transform: rotate(360deg); } }
        
        .filter-input {
          border: 1.5px solid #e2e8f0;
          border-radius: 8px;
          padding: 10px 14px;
          font-size: 13px;
          font-family: ${FONT};
          width: 100%;
          background: #fff;
          color: #1e293b;
          outline: none;
          transition: border-color 0.15s, box-shadow 0.15s;
          box-sizing: border-box;
        }
        .filter-input:focus {
          border-color: #122C41;
          box-shadow: 0 0 0 3px rgba(18,44,65,0.08);
        }
        .filter-input::placeholder { color: #94a3b8; }

        .filter-label {
          position: absolute;
          top: -9px;
          left: 12px;
          background: #fff;
          padding: 0 4px;
          font-size: 11px;
          color: #64748b;
          font-weight: 500;
          pointer-events: none;
        }

        .btn-outline {
          border: 1.5px solid #e2e8f0;
          background: #fff;
          color: #374151;
          padding: 9px 18px;
          border-radius: 8px;
          font-size: 13px;
          font-weight: 600;
          cursor: pointer;
          font-family: ${FONT};
          display: inline-flex;
          align-items: center;
          gap: 7px;
          transition: all 0.15s;
          white-space: nowrap;
        }
        .btn-outline:hover { background: #f1f5f9; border-color: #cbd5e1; }

        .btn-primary {
          background: ${PRIMARY};
          color: #fff;
          border: none;
          padding: 10px 20px;
          border-radius: 8px;
          font-size: 13px;
          font-weight: 600;
          cursor: pointer;
          font-family: ${FONT};
          display: inline-flex;
          align-items: center;
          gap: 7px;
          transition: background 0.15s;
          white-space: nowrap;
        }
        .btn-primary:hover { background: #1a3f5c; }

        .btn-secondary {
          background: #e2e8f0;
          color: #334155;
          border: none;
          padding: 10px 20px;
          border-radius: 8px;
          font-size: 13px;
          font-weight: 600;
          cursor: pointer;
          font-family: ${FONT};
          display: inline-flex;
          align-items: center;
          gap: 7px;
          transition: background 0.15s;
          white-space: nowrap;
        }
        .btn-secondary:hover { background: #cbd5e1; }

        .tag-chip {
          display: inline-flex;
          align-items: center;
          gap: 6px;
          background: #eff6ff;
          color: #2563eb;
          border: 1px solid #bfdbfe;
          border-radius: 20px;
          padding: 4px 12px;
          font-size: 12px;
          font-weight: 500;
        }
        .tag-chip button {
          background: none;
          border: none;
          cursor: pointer;
          color: #93c5fd;
          font-size: 14px;
          line-height: 1;
          padding: 0;
          display: flex;
          align-items: center;
        }
        .tag-chip button:hover { color: #2563eb; }

        thead th {
          background: ${PRIMARY};
          color: #e2e8f0;
          font-size: 12px;
          font-weight: 600;
          text-transform: uppercase;
          letter-spacing: 0.04em;
          padding: 13px 16px;
          text-align: left;
          border-bottom: none;
          white-space: nowrap;
        }
        thead th:first-child { border-radius: 8px 0 0 0; }
        thead th:last-child { border-radius: 0 8px 0 0; }

        tbody td {
          padding: 13px 16px;
          font-size: 13px;
          color: #374151;
          border-bottom: 1px solid #f1f5f9;
          white-space: nowrap;
        }
        tbody tr:last-child td { border-bottom: none; }
        
        .row-hover { transition: background 0.15s; }
        .row-hover:hover { background: #f8fafc; cursor: pointer; }
        .row-hover:hover td { border-color: #e2e8f0; }
      `}</style>

      {toast && <Toast message={toast} onClose={() => setToast(null)} />}

      {/* BANNER */}
      <div style={{
        backgroundImage: `linear-gradient(120deg, rgba(11,30,45,0.86), rgba(11,30,45,0.55)), url(${banner})`,
        backgroundSize: 'cover',
        backgroundPosition: 'center',
        borderRadius: 16,
        padding: '28px 32px 110px',
        position: 'relative',
        marginBottom: 72
      }}>

        <div style={{
          display: 'flex', justifyContent: 'space-between', alignItems: 'center',
          position: 'relative', zIndex: 2
        }}>
          <div>
            <p style={{ fontSize: 12, fontWeight: 600, letterSpacing: 1, color: 'rgba(255,255,255,.6)', marginBottom: 6, textTransform: 'uppercase' }}>
              Procurement
            </p>
            <h1 style={{ color: '#fff', fontSize: 26, margin: 0, fontWeight: 700, letterSpacing: '-0.3px' }}>
              Vendor Management
            </h1>
            <p style={{ color: 'rgba(255,255,255,.8)', fontSize: 14, marginTop: 6 }}>
              Manage all your vendors, track approvals, and monitor performance
            </p>
          </div>
          <button
            onClick={() => setModalOpen(true)}
            style={{
              background: '#fff',
              border: 'none',
              padding: '11px 22px',
              borderRadius: 10,
              fontWeight: 700,
              fontSize: 14,
              cursor: 'pointer',
              color: PRIMARY,
              fontFamily: FONT,
              boxShadow: '0 2px 8px rgba(0,0,0,0.15)',
              display: 'flex',
              alignItems: 'center',
              gap: 8
            }}
          >
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M12 5v14M5 12h14" />
            </svg>
            New Vendor
          </button>
        </div>

        {/* STAT CARDS */}
        <div style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(4,1fr)',
          gap: 16,
          position: 'absolute',
          bottom: -52,
          left: 32,
          right: 32
        }}>
          {STAT_CARDS.map((card, i) => (
            <StatCard key={i} label={card.label} value={stats[card.key]} />
          ))}
        </div>
      </div>

      {/* MAIN TABLE CARD */}
      <div style={{
        background: '#fff',
        border: `1px solid ${BORDER}`,
        borderRadius: 14,
        padding: '24px 24px 20px',
        boxShadow: '0 1px 6px rgba(0,0,0,0.05)'
      }}>

        {/* TOP BAR */}
        <div style={{
          display: 'flex', justifyContent: 'space-between', alignItems: 'center',
          marginBottom: 20
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <h3 style={{ margin: 0, fontSize: 16, fontWeight: 700, color: PRIMARY }}>
              Vendor List
            </h3>
            <button
              onClick={() => navigate(`${resolvedBasePath}/list?search=${encodeURIComponent(search)}&status=${encodeURIComponent(statusFilter)}&category=${encodeURIComponent(categoryFilter)}&vendor_type=${encodeURIComponent(typeFilter)}`)}
              style={{
                background: "transparent",
                border: "none",
                cursor: "pointer",
                padding: 4,
                display: "flex",
                alignItems: "center"
              }}
              title="View All Vendors"
            >
              <svg
                width="16"
                height="16"
                viewBox="0 0 24 24"
                fill="none"
                stroke="#94a3b8"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                style={{ transition: "stroke 0.15s" }}
                onMouseEnter={(e) => { e.currentTarget.style.stroke = PRIMARY; }}
                onMouseLeave={(e) => { e.currentTarget.style.stroke = '#94a3b8'; }}
              >
                <path d="M18 13v6a2 2 0 01-2 2H5a2 2 0 01-2-2V8a2 2 0 012-2h6M15 3h6v6M10 14L21 3" />
              </svg>
            </button>
          </div>
          <div style={{ display: 'flex', gap: 10 }}>
            <button className="btn-outline" onClick={handlePrint}>
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M6 9V2h12v7M6 18H4a2 2 0 01-2-2v-5a2 2 0 012-2h16a2 2 0 012 2v5a2 2 0 01-2 2h-2M6 14h12v8H6z" />
              </svg>
              Print
            </button>
            <button className="btn-outline" onClick={handleExport}>
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <rect x="3" y="3" width="18" height="18" rx="2" /><path d="M3 9h18M3 15h18M9 3v18" />
              </svg>
              Export to Excel
            </button>
          </div>
        </div>

        {/* FILTERS ROW */}
        <div style={{
          display: 'grid',
          gridTemplateColumns: '2fr 1fr 1.2fr 1.2fr 1fr auto auto',
          gap: 12,
          marginBottom: 16,
          alignItems: 'end'
        }}>
          <div style={{ position: 'relative' }}>
            <span className="filter-label">Search Vendor</span>
            <input
              className="filter-input"
              placeholder="Name or Code..."
              value={search}
              onChange={e => setSearch(e.target.value)}
            />
          </div>
          <div style={{ position: 'relative' }}>
            <span className="filter-label">Status</span>
            <select
              className="filter-input"
              value={statusFilter}
              onChange={e => setStatusFilter(e.target.value)}
            >
              <option value="">All</option>
              <option value="ACTIVE">Active</option>
              <option value="INACTIVE">Inactive</option>
              <option value="BLACKLISTED">Blacklisted</option>
            </select>
          </div>
          <div style={{ position: 'relative' }}>
            <span className="filter-label">Category</span>
            <select
              className="filter-input"
              value={categoryFilter}
              onChange={e => setCategoryFilter(e.target.value)}
            >
              <option value="">All</option>
              <option value="MECHANICAL">Mechanical</option>
              <option value="ELECTRICAL">Electrical</option>
              <option value="RAW_MATERIAL">Raw Material</option>
              <option value="CONSUMABLE">Consumable</option>
              <option value="CIVIL">Civil</option>
              <option value="IT">IT / Software</option>
              <option value="LOGISTICS">Logistics / Transport</option>
              <option value="OTHER">Other</option>
            </select>
          </div>
          <div style={{ position: 'relative' }}>
            <span className="filter-label">Vendor Type</span>
            <select
              className="filter-input"
              value={typeFilter}
              onChange={e => setTypeFilter(e.target.value)}
            >
              <option value="">All</option>
              <option value="SUPPLIER">Supplier</option>
              <option value="CONTRACTOR">Contractor</option>
              <option value="SUBCONTRACTOR">Sub-Contractor</option>
              <option value="SERVICE">Service Provider</option>
            </select>
          </div>
          <div style={{ position: 'relative' }}>
            <span className="filter-label">Approval</span>
            <select
              className="filter-input"
              value={isApprovedFilter}
              onChange={e => setIsApprovedFilter(e.target.value)}
            >
              <option value="">All</option>
              <option value="approved">Approved</option>
              <option value="pending">Pending Approval</option>
            </select>
          </div>
          <button className="btn-primary" onClick={fetchVendors}>
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
              <circle cx="11" cy="11" r="8" /><path d="M21 21l-4.35-4.35" />
            </svg>
            Search
          </button>
          <button className="btn-secondary" onClick={clearFilters}>
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <line x1="4" y1="4" x2="20" y2="20" />
              <line x1="4" y1="20" x2="20" y2="4" />
            </svg>
            Clear
          </button>
        </div>

        {/* ACTIVE FILTERS */}
        {hasFilters && (
          <div style={{ display: 'flex', gap: 8, marginBottom: 16, flexWrap: 'wrap' }}>
            {search && (
              <span className="tag-chip">
                Search: {search}
                <button onClick={() => setSearch('')}>×</button>
              </span>
            )}
            {statusFilter && (
              <span className="tag-chip">
                Status: {STATUS_LABELS[statusFilter]}
                <button onClick={() => setStatusFilter('')}>×</button>
              </span>
            )}
            {categoryFilter && (
              <span className="tag-chip">
                Category: {CATEGORY_LABELS[categoryFilter]}
                <button onClick={() => setCategoryFilter('')}>×</button>
              </span>
            )}
            {typeFilter && (
              <span className="tag-chip">
                Type: {VENDOR_TYPE_LABELS[typeFilter]}
                <button onClick={() => setTypeFilter('')}>×</button>
              </span>
            )}
            {isApprovedFilter !== '' && (
              <span className="tag-chip">
                Approval: {isApprovedFilter === 'approved' ? 'Approved' : 'Pending'}
                <button onClick={() => setIsApprovedFilter('')}>×</button>
              </span>
            )}
          </div>
        )}

        {/* RESULTS COUNT & FULL LIST LINK */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
          <div style={{ fontSize: 13, color: '#64748b' }}>
            Showing {vendors.length} of {stats.total} vendor{stats.total !== 1 ? 's' : ''}
          </div>
          {stats.total > vendors.length && (
            <button
              onClick={() => navigate(`${resolvedBasePath}/list?search=${encodeURIComponent(search)}&status=${encodeURIComponent(statusFilter)}&category=${encodeURIComponent(categoryFilter)}&vendor_type=${encodeURIComponent(typeFilter)}`)}
              style={{
                background: 'transparent',
                border: 'none',
                color: PRIMARY,
                fontSize: 13,
                fontWeight: 600,
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                gap: 4
              }}
            >
              Go to full list &rarr;
            </button>
          )}
        </div>

        {/* TABLE */}
        <div style={{ overflowX: 'auto', borderRadius: 10, border: `1px solid ${BORDER}` }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
            <thead>
              <tr>
                {['Vendor Code', 'Vendor Name', 'Type', 'Category', 'GSTIN', 'PAN', 'Credit Days', 'Lead Time', 'Rating', 'Status', 'Approval'].map(h => (
                  <th key={h}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={11} style={{ padding: 40, textAlign: 'center', color: '#94a3b8' }}>
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 10 }}>
                      <div style={{ width: 18, height: 18, border: `2px solid ${BORDER}`, borderTopColor: PRIMARY, borderRadius: '50%', animation: 'spin .8s linear infinite' }} />
                      Loading vendors...
                    </div>
                  </td>
                </tr>
              ) : vendors.length === 0 ? (
                <tr>
                  <td colSpan={11} style={{ padding: 56, textAlign: 'center' }}>
                    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 10, color: '#94a3b8' }}>
                      <svg width="36" height="36" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
                        <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
                        <polyline points="14 2 14 8 20 8" />
                      </svg>
                      <div style={{ fontSize: 14, fontWeight: 600, color: '#64748b' }}>No vendors found</div>
                      <div style={{ fontSize: 13 }}>Click "New Vendor" to add your first vendor.</div>
                    </div>
                  </td>
                </tr>
              ) : vendors.map((vendor, idx) => (
                <tr
                  key={vendor.id || idx}
                  className="row-hover"
                  onClick={() => navigate(`/${role}/vendors/${vendor.id}`)}
                >
                  <td style={{ fontWeight: 600, color: PRIMARY, fontFamily: 'monospace', fontSize: 12 }}>
                    {vendor.vendor_code}
                  </td>
                  <td style={{ fontWeight: 500 }}>{vendor.name}</td>
                  <td>{VENDOR_TYPE_LABELS[vendor.vendor_type] || vendor.vendor_type}</td>
                  <td>{CATEGORY_LABELS[vendor.category] || vendor.category}</td>
                  <td style={{ fontFamily: 'monospace', fontSize: 12 }}>{vendor.gstin || '—'}</td>
                  <td style={{ fontFamily: 'monospace', fontSize: 12 }}>{vendor.pan || '—'}</td>
                  <td>{vendor.credit_days || 0} days</td>
                  <td>{vendor.lead_time_days || 0} days</td>
                  <td><RatingStars rating={parseFloat(vendor.rating) || 0} /></td>
                  <td><StatusBadge status={vendor.status} /></td>
                  <td><ApprovalBadge isApproved={vendor.is_approved} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Bottom Navigation Footer */}
        <div style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          padding: '12px 18px',
          background: '#fafbfc',
          borderTop: `1px solid ${BORDER}`,
          marginTop: 12,
          borderRadius: '0 0 10px 10px'
        }}>
          <span style={{ fontSize: 13, color: '#64748b' }}>
            Showing {vendors.length} of {stats.total} vendors
          </span>
          <button
            onClick={() => navigate(`${resolvedBasePath}/list?search=${encodeURIComponent(search)}&status=${encodeURIComponent(statusFilter)}&category=${encodeURIComponent(categoryFilter)}&vendor_type=${encodeURIComponent(typeFilter)}`)}
            style={{
              background: 'none',
              border: 'none',
              color: PRIMARY,
              fontSize: '13px',
              fontWeight: 600,
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: 6,
              padding: '6px 12px',
              borderRadius: 6,
              transition: 'all 0.15s'
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.background = '#eaf4ff';
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.background = 'none';
            }}
          >
            View all vendors &rarr;
          </button>
        </div>
      </div>

      {/* NEW VENDOR MODAL */}
      {modalOpen && (
        <NewVendorModal
          open={modalOpen}
          onClose={() => setModalOpen(false)}
          onSuccess={(msg) => {
            setModalOpen(false)
            setToast(msg || 'Vendor created successfully!')
            fetchVendors()
          }}
        />
      )}
    </div>
  )
}