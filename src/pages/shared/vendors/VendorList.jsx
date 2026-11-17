// pages/shared/vendors/VendorList.jsx
import { useEffect, useState, useCallback } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import api from '../../../api/axios'
import Toast from "../../../components/Toast"

const PRIMARY = '#122C41'
const BORDER = '#e2e8f0'
const FONT = "'Inter', 'Segoe UI', sans-serif"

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

const STATUS_COLORS = {
  ACTIVE: { bg: '#e6fff5', color: '#0a9e6e', dot: '#0fc878' },
  INACTIVE: { bg: '#fffbe6', color: '#c8860a', dot: '#f0a500' },
  BLACKLISTED: { bg: '#fff0f0', color: '#d12b2b', dot: '#f04040' },
}

const Icon = ({ d, size = 16, color = 'currentColor' }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
    <path d={d} />
  </svg>
)

const ic = {
  arrowLeft: 'M19 12H5M12 19l-7-7 7-7',
  search: 'M21 21l-4.35-4.35M17 11A6 6 0 1 1 5 11a6 6 0 0 1 12 0z',
  filter: 'M22 3H2l8 9.46V19l4 2v-8.54L22 3z',
  x: 'M18 6L6 18M6 6l12 12',
  chevLeft: 'M15 18l-6-6 6-6',
  chevRight: 'M9 18l6-6-6-6',
  export: 'M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M17 8l-5-5-5 5M12 3v12',
}

function StatusBadge({ status }) {
  const s = STATUS_COLORS[status] || { bg: '#f1f5f9', color: '#64748b', dot: '#94a3b8' }
  return (
    <span style={{
      display: 'inline-flex', alignItems: 'center', gap: 5,
      background: s.bg, color: s.color,
      fontSize: 11.5, fontWeight: 600, fontFamily: FONT,
      padding: '4px 10px', borderRadius: 99,
    }}>
      <span style={{ width: 6, height: 6, borderRadius: '50%', background: s.dot, display: 'inline-block', flexShrink: 0 }} />
      {STATUS_LABELS[status] || status}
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
        <svg key={`full-${i}`} width="12" height="12" viewBox="0 0 24 24" fill="#f59e0b" stroke="#f59e0b" strokeWidth="1">
          <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" />
        </svg>
      ))}
      {hasHalfStar && (
        <svg width="12" height="12" viewBox="0 0 24 24" fill="#f59e0b" stroke="#f59e0b" strokeWidth="1">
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
        <svg key={`empty-${i}`} width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="#d1d5db" strokeWidth="1">
          <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" />
        </svg>
      ))}
    </span>
  )
}

const PAGE_SIZE = 15

export default function VendorList({ role = 'shared', basePath }) {
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const resolvedBasePath = basePath || (role === 'manager' ? '/manager/vendors' : (role === 'employee' ? '/employee/vendors' : '/shared/vendors'))

  const [vendors, setVendors] = useState([])
  const [totalVendors, setTotalVendors] = useState(0)
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState(searchParams.get('search') || '')
  const [statusFilter, setStatusFilter] = useState(searchParams.get('status') || '')
  const [categoryFilter, setCategoryFilter] = useState(searchParams.get('category') || '')
  const [typeFilter, setTypeFilter] = useState(searchParams.get('vendor_type') || '')
  const [isApprovedFilter, setIsApprovedFilter] = useState(searchParams.get('is_approved') || '')
  const [page, setPage] = useState(1)
  const [toast, setToast] = useState(null)

  const fetchVendors = useCallback(async (pageNum = 1) => {
    setLoading(true)
    try {
      const params = {
        page: pageNum,
        page_size: PAGE_SIZE,
      }
      if (search) params.search = search
      if (statusFilter) params.status = statusFilter
      if (categoryFilter) params.category = categoryFilter
      if (typeFilter) params.vendor_type = typeFilter
      if (isApprovedFilter !== '') params.is_approved = isApprovedFilter === 'approved'

      const res = await api.get('/vendors/', { params })
      const data = res.data?.results || (Array.isArray(res.data) ? res.data : [])
      const count = res.data?.count ?? (Array.isArray(res.data) ? res.data.length : data.length)
      setVendors(data)
      setTotalVendors(count)
      setPage(pageNum)
    } catch (err) {
      console.error('Error fetching vendors:', err)
    } finally {
      setLoading(false)
    }
  }, [search, statusFilter, categoryFilter, typeFilter, isApprovedFilter])

  useEffect(() => {
    fetchVendors(1)
  }, [fetchVendors])

  const totalPages = Math.ceil(totalVendors / PAGE_SIZE) || 1

  const clearFilters = () => {
    setSearch('')
    setStatusFilter('')
    setCategoryFilter('')
    setTypeFilter('')
    setIsApprovedFilter('')
    setPage(1)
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

      const headers = ['Vendor Code', 'Vendor Name', 'Type', 'Category', 'GSTIN', 'PAN', 'MSME', 'Credit Days', 'Lead Time', 'Rating', 'Status', 'Approved']
      const rows = exportList.map(v => [
        v.vendor_code,
        v.name,
        VENDOR_TYPE_LABELS[v.vendor_type] || v.vendor_type,
        CATEGORY_LABELS[v.category] || v.category,
        v.gstin || '',
        v.pan || '',
        v.msme_registered ? 'Yes' : 'No',
        v.credit_days,
        v.lead_time_days,
        v.rating,
        STATUS_LABELS[v.status] || v.status,
        v.is_approved ? 'Approved' : 'Pending',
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

  return (
    <div style={{ fontFamily: FONT, color: '#1a1a2e', minHeight: '100vh' }}>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&display=swap');
        * { box-sizing: border-box; }
        @keyframes spin { to { transform: rotate(360deg); } }
        @keyframes fadeUp { from { opacity:0; transform:translateY(10px) } to { opacity:1; transform:translateY(0) } }
        .row-hover:hover { background: #f0f5ff !important; cursor: pointer; }
        .chip:hover { opacity:.8; }
        input:focus, select:focus { outline: none; border-color: ${PRIMARY} !important; }
        ::-webkit-scrollbar { height:5px; width:5px; }
        ::-webkit-scrollbar-thumb { background:#cbd5e1; border-radius:99px; }
      `}</style>

      {toast && <Toast message={toast} onClose={() => setToast(null)} />}

      {/* Header */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 24 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
          <button
            onClick={() => navigate(-1)}
            style={{ width: 36, height: 36, borderRadius: 9, border: '1.5px solid #e5e7eb', background: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer' }}
          >
            <Icon d={ic.arrowLeft} size={16} color="#6b7280" />
          </button>
          <div>
            <h1 style={{ margin: 0, fontSize: 22, fontWeight: 700, color: PRIMARY }}>
              Vendor Directory
              <span style={{ fontSize: 15, fontWeight: 500, color: '#6b7280', marginLeft: 8 }}>({totalVendors})</span>
            </h1>
          </div>
        </div>
        <div style={{ display: 'flex', gap: 10 }}>
          <button onClick={handleExport} style={actionBtn}>
            <Icon d={ic.export} size={13} color="#475569" /> Export to Excel
          </button>
        </div>
      </div>

      {/* Search & Filters card */}
      <div style={{ background: '#fff', borderRadius: 14, padding: '20px 24px', boxShadow: '0 2px 12px rgba(0,0,0,.06)', marginBottom: 20 }}>
        {/* Search row */}
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr 1fr auto', gap: 14, marginBottom: 16 }}>
          <div style={{ position: 'relative' }}>
            <span style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)', pointerEvents: 'none' }}>
              <Icon d={ic.search} size={14} color="#9ca3af" />
            </span>
            <input
              placeholder="Search by name or code"
              value={search}
              onChange={e => { setSearch(e.target.value); setPage(1) }}
              style={{ ...searchInput, paddingLeft: 38 }}
            />
            <span style={{ position: 'absolute', left: 0, top: -9, background: '#fff', padding: '0 4px', fontSize: 11, fontWeight: 600, color: '#9ca3af', fontFamily: FONT }}>Search Vendor</span>
          </div>

          <div style={{ position: 'relative' }}>
            <select
              value={statusFilter}
              onChange={e => { setStatusFilter(e.target.value); setPage(1) }}
              style={searchInput}
            >
              <option value="">All Statuses</option>
              <option value="ACTIVE">Active</option>
              <option value="INACTIVE">Inactive</option>
              <option value="BLACKLISTED">Blacklisted</option>
            </select>
            <span style={{ position: 'absolute', left: 0, top: -9, background: '#fff', padding: '0 4px', fontSize: 11, fontWeight: 600, color: '#9ca3af', fontFamily: FONT }}>Status</span>
          </div>

          <div style={{ position: 'relative' }}>
            <select
              value={categoryFilter}
              onChange={e => { setCategoryFilter(e.target.value); setPage(1) }}
              style={searchInput}
            >
              <option value="">All Categories</option>
              <option value="MECHANICAL">Mechanical</option>
              <option value="ELECTRICAL">Electrical</option>
              <option value="RAW_MATERIAL">Raw Material</option>
              <option value="CONSUMABLE">Consumable</option>
              <option value="CIVIL">Civil</option>
              <option value="IT">IT / Software</option>
              <option value="LOGISTICS">Logistics / Transport</option>
              <option value="OTHER">Other</option>
            </select>
            <span style={{ position: 'absolute', left: 0, top: -9, background: '#fff', padding: '0 4px', fontSize: 11, fontWeight: 600, color: '#9ca3af', fontFamily: FONT }}>Category</span>
          </div>

          <div style={{ position: 'relative' }}>
            <select
              value={typeFilter}
              onChange={e => { setTypeFilter(e.target.value); setPage(1) }}
              style={searchInput}
            >
              <option value="">All Types</option>
              <option value="SUPPLIER">Supplier</option>
              <option value="CONTRACTOR">Contractor</option>
              <option value="SUBCONTRACTOR">Sub-Contractor</option>
              <option value="SERVICE">Service Provider</option>
            </select>
            <span style={{ position: 'absolute', left: 0, top: -9, background: '#fff', padding: '0 4px', fontSize: 11, fontWeight: 600, color: '#9ca3af', fontFamily: FONT }}>Vendor Type</span>
          </div>

          <button
            onClick={() => { setSearch(''); setStatusFilter(''); setCategoryFilter(''); setTypeFilter(''); setIsApprovedFilter(''); setPage(1) }}
            style={{ ...actionBtn, display: 'flex', alignItems: 'center', gap: 6, whiteSpace: 'nowrap' }}
          >
            <Icon d={ic.filter} size={13} color="#475569" /> Clear Filters
          </button>
        </div>

        {/* Approval filter chips */}
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
          <button
            className="chip"
            onClick={() => { setIsApprovedFilter(isApprovedFilter === 'approved' ? '' : 'approved'); setPage(1) }}
            style={{
              display: 'inline-flex', alignItems: 'center', gap: 6,
              padding: '5px 12px', borderRadius: 99, cursor: 'pointer',
              border: `1.5px solid ${isApprovedFilter === 'approved' ? '#22c55e' : '#e5e7eb'}`,
              background: isApprovedFilter === 'approved' ? '#f0fdf4' : '#fff',
              color: isApprovedFilter === 'approved' ? '#166534' : '#6b7280',
              fontSize: 12.5, fontWeight: 600, fontFamily: FONT,
            }}
          >
            <span style={{ width: 6, height: 6, borderRadius: '50%', background: isApprovedFilter === 'approved' ? '#22c55e' : '#d1d5db' }} />
            Approved Vendors Only
            {isApprovedFilter === 'approved' && (
              <span style={{ marginLeft: 2 }} onClick={(e) => { e.stopPropagation(); setIsApprovedFilter(''); setPage(1) }}>
                <Icon d={ic.x} size={10} color="#166534" />
              </span>
            )}
          </button>
          <button
            className="chip"
            onClick={() => { setIsApprovedFilter(isApprovedFilter === 'pending' ? '' : 'pending'); setPage(1) }}
            style={{
              display: 'inline-flex', alignItems: 'center', gap: 6,
              padding: '5px 12px', borderRadius: 99, cursor: 'pointer',
              border: `1.5px solid ${isApprovedFilter === 'pending' ? '#f59e0b' : '#e5e7eb'}`,
              background: isApprovedFilter === 'pending' ? '#fefce8' : '#fff',
              color: isApprovedFilter === 'pending' ? '#92400e' : '#6b7280',
              fontSize: 12.5, fontWeight: 600, fontFamily: FONT,
            }}
          >
            <span style={{ width: 6, height: 6, borderRadius: '50%', background: isApprovedFilter === 'pending' ? '#f59e0b' : '#d1d5db' }} />
            Pending Approval
            {isApprovedFilter === 'pending' && (
              <span style={{ marginLeft: 2 }} onClick={(e) => { e.stopPropagation(); setIsApprovedFilter(''); setPage(1) }}>
                <Icon d={ic.x} size={10} color="#92400e" />
              </span>
            )}
          </button>
        </div>
      </div>

      {/* Table */}
      <div style={{ background: '#fff', borderRadius: 14, boxShadow: '0 2px 12px rgba(0,0,0,.06)', overflow: 'hidden', animation: 'fadeUp .3s ease' }}>
        <div style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', minWidth: 1100, fontSize: 13.5 }}>
            <thead>
              <tr style={{ background: PRIMARY }}>
                {['Vendor Code', 'Vendor Name', 'Type', 'Category', 'GSTIN', 'PAN', 'Credit Days', 'Lead Time', 'Rating', 'Status', 'Approved'].map(h => (
                  <th key={h} style={th}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr><td colSpan={11} style={{ padding: 44, textAlign: 'center', color: '#94a3b8' }}>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 10 }}>
                    <div style={{ width: 18, height: 18, border: '2px solid #e2e8f0', borderTopColor: PRIMARY, borderRadius: '50%', animation: 'spin .8s linear infinite' }} />
                    Loading vendors…
                  </div>
                </td></tr>
              ) : vendors.length === 0 ? (
                <tr><td colSpan={11} style={{ padding: 44, textAlign: 'center', color: '#94a3b8', fontSize: 14 }}>
                  No vendors match your filters.
                </td></tr>
              ) : vendors.map((v, i) => (
                <tr
                  key={v.id}
                  className="row-hover"
                  onClick={() => navigate(`${resolvedBasePath}/${v.id}`)}
                  style={{ background: i % 2 === 0 ? '#fafafa' : '#fff', borderBottom: '1px solid #f1f5f9' }}
                >
                  <td style={{ ...td, color: PRIMARY, fontWeight: 700, fontFamily: 'monospace', fontSize: 12.5 }}>{v.vendor_code}</td>
                  <td style={{ ...td, fontWeight: 600, color: '#111827' }}>{v.name}</td>
                  <td style={td}>{VENDOR_TYPE_LABELS[v.vendor_type] || v.vendor_type}</td>
                  <td style={td}>{CATEGORY_LABELS[v.category] || v.category}</td>
                  <td style={{ ...td, fontFamily: 'monospace', fontSize: 12 }}>{v.gstin || '—'}</td>
                  <td style={{ ...td, fontFamily: 'monospace', fontSize: 12 }}>{v.pan || '—'}</td>
                  <td style={td}>{v.credit_days || 0} days</td>
                  <td style={td}>{v.lead_time_days || 0} days</td>
                  <td style={td}><RatingStars rating={parseFloat(v.rating) || 0} /></td>
                  <td style={td}><StatusBadge status={v.status} /></td>
                  <td style={td}>
                    {v.is_approved ? (
                      <span style={{ color: '#16a34a', fontSize: 12, fontWeight: 600 }}>✓ Approved</span>
                    ) : (
                      <span style={{ color: '#f59e0b', fontSize: 12, fontWeight: 600 }}>Pending</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        {totalPages > 1 && (
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '14px 24px', borderTop: '1px solid #f1f5f9' }}>
            <span style={{ fontSize: 13, color: '#6b7280', fontFamily: FONT }}>
              Showing {totalVendors === 0 ? 0 : (page - 1) * PAGE_SIZE + 1}–{Math.min(page * PAGE_SIZE, totalVendors)} of {totalVendors}
            </span>
            <div style={{ display: 'flex', gap: 6 }}>
              <button
                onClick={() => fetchVendors(Math.max(1, page - 1))}
                disabled={page === 1}
                style={{ ...pageBtn, opacity: page === 1 ? .4 : 1 }}
              >
                <Icon d={ic.chevLeft} size={14} color={PRIMARY} />
              </button>
              {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
                let p = i + 1
                if (totalPages > 5 && page > 3) p = Math.min(page - 2 + i, totalPages)
                if (p > totalPages) return null
                return (
                  <button
                    key={p}
                    onClick={() => fetchVendors(p)}
                    style={{ ...pageBtn, background: p === page ? PRIMARY : '#fff', color: p === page ? '#fff' : PRIMARY, fontWeight: p === page ? 700 : 500 }}
                  >
                    {p}
                  </button>
                )
              })}
              <button
                onClick={() => fetchVendors(Math.min(totalPages, page + 1))}
                disabled={page === totalPages}
                style={{ ...pageBtn, opacity: page === totalPages ? .4 : 1 }}
              >
                <Icon d={ic.chevRight} size={14} color={PRIMARY} />
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}

const th = {
  padding: '12px 16px', color: '#fff', fontWeight: 600,
  textAlign: 'left', whiteSpace: 'nowrap', fontSize: 13,
  fontFamily: "'Inter','Segoe UI',sans-serif",
  borderRight: '1px solid rgba(255,255,255,.08)',
}

const td = {
  padding: '12px 16px', color: '#374151',
  borderRight: '1px solid #f1f5f9', whiteSpace: 'nowrap', verticalAlign: 'middle',
}

const searchInput = {
  width: '100%', padding: '11px 14px',
  border: '1.5px solid #e5e7eb', borderRadius: 8,
  fontSize: 13.5, fontFamily: FONT, color: '#111827',
  background: '#fff', transition: 'border .15s',
}

const actionBtn = {
  display: 'flex', alignItems: 'center', gap: 6,
  padding: '8px 14px', border: '1.5px solid #e5e7eb',
  borderRadius: 8, background: '#fff', color: '#475569',
  fontSize: 12.5, fontWeight: 500, cursor: 'pointer', fontFamily: FONT,
}

const pageBtn = {
  width: 34, height: 34, borderRadius: 8,
  border: '1.5px solid #e5e7eb', background: '#fff',
  color: PRIMARY, fontSize: 13, fontWeight: 600,
  cursor: 'pointer', fontFamily: FONT,
  display: 'flex', alignItems: 'center', justifyContent: 'center',
}