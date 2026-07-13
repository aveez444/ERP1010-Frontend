// pages/shared/products/Products.jsx
import { useEffect, useState, useCallback } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import api from '../../../api/axios'

const PRIMARY = '#122C41'
const ACCENT  = '#1e88e5'
const BORDER = "#e2e8f0"
const FONT    = "'Inter', 'Segoe UI', sans-serif"

const Icon = ({ d, size = 16, color = 'currentColor', fill = 'none' }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill={fill} stroke={color} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
    <path d={d} />
  </svg>
)

const ic = {
  package: 'M20 7H4a2 2 0 0 0-2 2v10a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2zM16 21V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16',
  home: 'M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z',
  globe: 'M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20zM2 12h20M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z',
  lock: 'M19 11H5a2 2 0 0 0-2 2v7a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7a2 2 0 0 0-2-2zM7 11V7a5 5 0 0 1 10 0v4',
  plus: 'M12 5v14M5 12h14',
  print: 'M6 9V2h12v7M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2M6 14h12v8H6z',
  export: 'M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M17 8l-5-5-5 5M12 3v12',
  arrow: 'M5 12h14M12 5l7 7-7 7',
  trendUp: 'M23 6l-9.5 9.5-5-5L1 18',
  trendDn: 'M23 18l-9.5-9.5-5 5L1 6',
  search: 'M21 21l-4.35-4.35M11 8a3 3 0 1 0 0 6 3 3 0 0 0 0-6zM19 11a8 8 0 1 0-16 0 8 8 0 0 0 16 0z',
  filter: 'M22 3H2l8 9.46V19l4 2v-8.54L22 3z',
  box: 'M12 22V12M12 22l8-4.5M12 22L4 17.5M4 17.5L12 12M4 17.5V7.5M20 17.5V7.5M20 7.5L12 2M20 7.5L12 2M12 2L4 7.5',
  boxOpen: 'M21 12V7.5L12 2L3 7.5V12M21 12L12 17.5M21 12V17.5M12 17.5V22M12 17.5L3 12M3 12V17.5',
  tag: 'M20.59 13.41l-7.17 7.17a2 2 0 0 1-2.83 0L2 12V2h10l8.59 8.59a2 2 0 0 1 0 2.82zM7 7h.01',
  clipboard: 'M9 5H7a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V7a2 2 0 0 0-2-2h-2M9 5a2 2 0 0 1 2-2h2a2 2 0 0 1 2 2M9 5a2 2 0 0 0 2 2h2a2 2 0 0 0 2-2',
}

function StatusBadge({ active, locked }) {
  if (locked) {
    return (
      <span style={{
        display: 'inline-flex', alignItems: 'center', gap: 4,
        padding: '2px 10px', borderRadius: 99,
        fontSize: 11.5, fontWeight: 600,
        background: '#fef3c7', color: '#d97706',
      }}>
        <span>🔒</span> Locked
      </span>
    )
  }
  return (
    <span style={{
      display: 'inline-flex', alignItems: 'center', gap: 4,
      padding: '2px 10px', borderRadius: 99,
      fontSize: 11.5, fontWeight: 600,
      background: active ? '#f0fdf4' : '#fef2f2',
      color: active ? '#16a34a' : '#dc2626',
    }}>
      {active ? 'Active' : 'Inactive'}
    </span>
  )
}

const fmt = n => new Intl.NumberFormat('en-IN').format(n ?? 0)

export default function Products({ basePath = '/shared/products' }) {
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  
  // State for products and stats
  const [products, setProducts] = useState([])
  const [loading, setLoading] = useState(true)
  const [totalProducts, setTotalProducts] = useState(0)
  const [stats, setStats] = useState({
    total_products: 0,
    active_products: 0,
    inactive_products: 0,
    locked_products: 0,
    marketing_parts: 0,
    engineering_parts: 0,
    categories_count: 0,
    total_value: 0,
    recent: 0,
  })
  const [statsLoading, setStatsLoading] = useState(true)

  // Filter states (these will be passed to the list page)
  const [search, setSearch] = useState(searchParams.get('search') || '')
  const [categoryFilter, setCategoryFilter] = useState(searchParams.get('category') || '')
  const [productTypeFilter, setProductTypeFilter] = useState(searchParams.get('product_type') || '')
  
  // Reference data for dropdowns
  const [categories, setCategories] = useState([])
  const [productTypes, setProductTypes] = useState([])

  // Debounced filters
  const [debouncedSearch, setDebouncedSearch] = useState(search)
  const [debouncedCategory, setDebouncedCategory] = useState(categoryFilter)
  const [debouncedProductType, setDebouncedProductType] = useState(productTypeFilter)

  // Debounce search inputs
  useEffect(() => {
    const timer = setTimeout(() => setDebouncedSearch(search), 500)
    return () => clearTimeout(timer)
  }, [search])

  useEffect(() => {
    const timer = setTimeout(() => setDebouncedCategory(categoryFilter), 300)
    return () => clearTimeout(timer)
  }, [categoryFilter])

  useEffect(() => {
    const timer = setTimeout(() => setDebouncedProductType(productTypeFilter), 300)
    return () => clearTimeout(timer)
  }, [productTypeFilter])

  // Fetch reference data for dropdowns
  const fetchReferenceData = useCallback(async () => {
    try {
      const [catRes, typeRes] = await Promise.all([
        api.get('/products/categories/'),
        api.get('/products/product_types/'),
      ])
      setCategories(catRes.data || [])
      setProductTypes(typeRes.data || [])
    } catch (err) {
      console.error('Error fetching reference data:', err)
    }
  }, [])

  // Fetch stats
  const fetchStats = useCallback(async () => {
    try {
      setStatsLoading(true)
      const params = {}
      
      if (debouncedSearch) params.search = debouncedSearch
      if (debouncedCategory) params.category = debouncedCategory
      if (debouncedProductType) params.product_type = debouncedProductType
      
      const res = await api.get('/products/products/stats/', { params })
      
      setStats({
        total_products: res.data.total_products || 0,
        active_products: res.data.active_products || 0,
        inactive_products: res.data.inactive_products || 0,
        locked_products: res.data.locked_products || 0,
        marketing_parts: res.data.marketing_parts || 0,
        engineering_parts: res.data.engineering_parts || 0,
        categories_count: res.data.categories_count || 0,
        total_value: res.data.total_value || 0,
        recent: res.data.recently_added || 0,
      })
    } catch (error) {
      console.error('Error fetching product stats:', error)
    } finally {
      setStatsLoading(false)
    }
  }, [debouncedSearch, debouncedCategory, debouncedProductType])

  // Fetch products for preview (6 items)
  const fetchProducts = useCallback(async () => {
    try {
      setLoading(true)
      const params = {
        page: 1,
        limit: 6,
      }
      
      if (debouncedSearch) params.search = debouncedSearch
      if (debouncedCategory) params.category = debouncedCategory
      if (debouncedProductType) params.product_type = debouncedProductType
      
      const res = await api.get('/products/products/', { params })
      
      let results = []
      let count = 0
      
      if (Array.isArray(res.data)) {
        results = res.data
        count = res.data.length
      } else if (res.data && typeof res.data === 'object') {
        results = Array.isArray(res.data.results) ? res.data.results : []
        count = res.data.count || results.length
      }
      
      setProducts(results)
      setTotalProducts(count)
    } catch (error) {
      console.error('Error fetching products:', error)
    } finally {
      setLoading(false)
    }
  }, [debouncedSearch, debouncedCategory, debouncedProductType])

  // Initial data load
  useEffect(() => {
    fetchReferenceData()
  }, [fetchReferenceData])

  useEffect(() => {
    fetchStats()
    fetchProducts()
  }, [fetchStats, fetchProducts])

  // Clear all filters
  const clearFilters = () => {
    setSearch('')
    setCategoryFilter('')
    setProductTypeFilter('')
  }

  // Build query string for navigation
  const buildQueryString = () => {
    const params = new URLSearchParams()
    if (search) params.set('search', search)
    if (categoryFilter) params.set('category', categoryFilter)
    if (productTypeFilter) params.set('product_type', productTypeFilter)
    return params.toString()
  }

  const statCards = [
    { 
      label: 'Total Products', 
      value: stats.total_products, 
      icon: ic.box, 
      trend: 'Including all categories', 
      up: true 
    },
    { 
      label: 'Active Products', 
      value: stats.active_products, 
      icon: ic.boxOpen, 
      trend: `${stats.marketing_parts} Marketing / ${stats.engineering_parts} Engineering`, 
      up: true 
    },
    { 
      label: 'Categories', 
      value: stats.categories_count, 
      icon: ic.tag, 
      trend: `${stats.total_value > 0 ? '₹' + fmt(Math.round(stats.total_value)) : '—'} total value`, 
      up: true 
    },
    { 
      label: 'Locked Products', 
      value: stats.locked_products, 
      icon: ic.lock, 
      trend: `${stats.recent} added in last 30 days`, 
      up: false 
    },
  ]

  const handleExport = () => {
    // Export with current filters
    const exportParams = {
      page: 1,
      limit: 10000,
    }
    if (debouncedSearch) exportParams.search = debouncedSearch
    if (debouncedCategory) exportParams.category = debouncedCategory
    if (debouncedProductType) exportParams.product_type = debouncedProductType
    
    api.get('/products/products/', { params: exportParams })
      .then(res => {
        const data = Array.isArray(res.data) ? res.data : (res.data.results || [])
        const headers = ['Part No', 'Name', 'Category', 'Product Type', 'Unit', 'Sale Price', 'Marketing', 'Engineering', 'Status']
        const rows = data.map(p => [
          p.part_no || '',
          p.name || '',
          p.category_name || '',
          p.product_type_name || '',
          p.unit_symbol || '',
          p.default_sale_price || 0,
          p.is_mktg_part ? 'Yes' : 'No',
          p.is_eng_part ? 'Yes' : 'No',
          p.is_active ? 'Active' : 'Inactive',
        ])
        const csv = [headers, ...rows].map(r => r.map(v => `"${v}"`).join(',')).join('\n')
        const a = document.createElement('a')
        a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv' }))
        a.download = `products_${new Date().toISOString().slice(0, 19)}.csv`
        a.click()
      })
      .catch(console.error)
  }

  return (
    <div style={{ fontFamily: FONT, color: '#1a1a2e', background: "#f8fafc", minHeight: "100vh" }}>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&display=swap');
        * { box-sizing: border-box; }
        @keyframes spin    { to { transform: rotate(360deg); } }
        @keyframes fadeUp  { from { opacity:0; transform:translateY(12px) } to { opacity:1; transform:translateY(0) } }
        .stat-card:hover   { transform: translateY(-2px); box-shadow: 0 8px 28px rgba(0,0,0,.12) !important; }
        .stat-card         { transition: transform .2s, box-shadow .2s; }
        .row-hover:hover   { background: #f0f5ff !important; cursor: pointer; }
        .ghost-btn:hover   { background: rgba(255,255,255,.18) !important; }
        .add-btn:hover     { background: #f0f5ff !important; }
        .text-btn:hover    { text-decoration: underline; }
        ::-webkit-scrollbar { height: 5px; width: 5px; }
        ::-webkit-scrollbar-thumb { background: #cbd5e1; border-radius: 99px; }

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

        select.filter-input {
          cursor: pointer;
          appearance: none;
          background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='16' height='16' viewBox='0 0 24 24' fill='none' stroke='%2364748b' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpolyline points='6 9 12 15 18 9'%3E%3C/polyline%3E%3C/svg%3E");
          background-repeat: no-repeat;
          background-position: right 12px center;
          padding-right: 32px;
        }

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
        thead th:last-child  { border-radius: 0 8px 0 0; }

        tbody td {
          padding: 13px 16px;
          font-size: 13px;
          color: #374151;
          border-bottom: 1px solid #f1f5f9;
          white-space: nowrap;
        }

        tbody tr:last-child td { border-bottom: none; }
      `}</style>

      {/* ── BANNER ── */}
      <div style={{
        background: `linear-gradient(125deg, rgba(13,31,48,0.85) 0%, rgba(18,44,65,0.75) 40%, rgba(26,74,110,0.5) 100%)`,
        backgroundSize: "cover",
        backgroundPosition: "center",
        borderRadius: 16,
        padding: '28px 32px 110px',
        position: 'relative',
        marginBottom: 72,
        border: `1px solid rgba(255,255,255,0.08)`,
      }}>
        <div style={{
          position: "absolute", inset: 0,
          background: "linear-gradient(120deg,rgba(18,44,65,.85),rgba(18,44,65,.5))",
          borderRadius: 16
        }} />

        <div style={{ display:'flex', justifyContent:'space-between', alignItems:'flex-start', position:'relative', zIndex:1 }}>
          <div>
            <p style={{ margin:'0 0 4px', color:'rgba(255,255,255,.5)', fontSize:11.5, fontWeight:600, letterSpacing:'.1em', textTransform:'uppercase' }}>Product Management</p>
            <h1 style={{ margin:0, fontSize:30, fontWeight:700, color:'#fff', letterSpacing:'-0.02em' }}>
              Products&nbsp;
              <span style={{ fontSize:20, fontWeight:400, opacity:.55 }}>({fmt(stats.total_products || totalProducts || 0)})</span>
            </h1>
          </div>

          <div style={{ display:'flex', gap:10, alignItems:'center' }}>
            <button className="add-btn" onClick={() => navigate(`${basePath}/new`)} style={addBtn}>
              <Icon d={ic.plus} size={14} color={PRIMARY} /> Add New Product
            </button>
          </div>
        </div>

        <div style={{
          display: 'grid', gridTemplateColumns: 'repeat(4,1fr)', gap: 16,
          position: 'absolute', bottom: -54, left: 32, right: 32, zIndex: 10,
        }}>
          {statCards.map((s, i) => (
            <div key={i} className="stat-card" style={{
              background: '#fff', borderRadius: 12, padding: '16px 20px',
              boxShadow: '0 4px 20px rgba(0,0,0,.09)',
            }}>
              <div style={{ display:'flex', alignItems:'center', justifyContent:'space-between', marginBottom: 10 }}>
                <span style={{ fontSize: 12.5, fontWeight: 600, color: '#6b7280' }}>{s.label}</span>
                <div style={{ width:32, height:32, borderRadius:8, background:`${ACCENT}15`, display:'flex', alignItems:'center', justifyContent:'center' }}>
                  <Icon d={s.icon} size={15} color={ACCENT} />
                </div>
              </div>
              <div style={{ fontSize: 28, fontWeight: 700, color: PRIMARY, letterSpacing: '-0.02em', lineHeight: 1 }}>
                {s.label === 'Categories' ? s.value : fmt(s.value)}
              </div>
              <div style={{ display:'flex', alignItems:'center', gap: 4, marginTop: 8, fontSize: 11.5, fontWeight: 600, color: '#64748b' }}>
                <span>{s.trend}</span>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* ── MAIN TABLE CARD ── */}
      <div style={{
        background: '#fff',
        border: `1px solid ${BORDER}`,
        borderRadius: 14,
        padding: "24px 24px 20px",
        boxShadow: "0 1px 6px rgba(0,0,0,0.05)",
        animation: 'fadeUp .35s ease'
      }}>

        {/* TOP BAR */}
        <div style={{
          display: "flex", justifyContent: "space-between", alignItems: "center",
          marginBottom: 20
        }}>
          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
            <h3 style={{ margin: 0, fontSize: 16, fontWeight: 700, color: PRIMARY }}>
              Product Data
            </h3>
            <button
              onClick={() => navigate(`${basePath}/list?${buildQueryString()}`)}
              style={{
                background: "transparent",
                border: "none",
                cursor: "pointer",
                padding: 4,
                display: "flex",
                alignItems: "center"
              }}
              title="View All Products"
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
                style={{ transition: "all 0.15s" }}
              >
                <path d="M18 13v6a2 2 0 01-2 2H5a2 2 0 01-2-2V8a2 2 0 012-2h6M15 3h6v6M10 14L21 3" />
              </svg>
            </button>
          </div>
          <div style={{ display: "flex", gap: 10 }}>
            <button className="btn-outline" onClick={() => window.print()}>
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M6 9V2h12v7M6 18H4a2 2 0 01-2-2v-5a2 2 0 012-2h16a2 2 0 012 2v5a2 2 0 01-2 2h-2M6 14h12v8H6z" />
              </svg>
              Print
            </button>
            <button className="btn-outline" onClick={handleExport}>
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <rect x="3" y="3" width="18" height="18" rx="2" /><path d="M3 9h18M3 15h18M9 3v18" />
              </svg>
              Export to Excel
            </button>
          </div>
        </div>

        {/* SEARCH ROW */}
        <div style={{
          display: "grid",
          gridTemplateColumns: "2fr 1.5fr 1.5fr auto auto",
          gap: 12,
          marginBottom: 16,
          alignItems: "end"
        }}>
          <div style={{ position: "relative" }}>
            <span className="filter-label">Search Product</span>
            <input
              className="filter-input"
              placeholder="Search by part no or name..."
              value={search}
              onChange={e => setSearch(e.target.value)}
            />
          </div>
          <div style={{ position: "relative" }}>
            <span className="filter-label">Category</span>
            <select
              className="filter-input"
              value={categoryFilter}
              onChange={e => setCategoryFilter(e.target.value)}
            >
              <option value="">All Categories</option>
              {categories.map(cat => (
                <option key={cat.id} value={cat.id}>{cat.name}</option>
              ))}
            </select>
          </div>
          <div style={{ position: "relative" }}>
            <span className="filter-label">Product Type</span>
            <select
              className="filter-input"
              value={productTypeFilter}
              onChange={e => setProductTypeFilter(e.target.value)}
            >
              <option value="">All Types</option>
              {productTypes.map(pt => (
                <option key={pt.id} value={pt.id}>{pt.name}</option>
              ))}
            </select>
          </div>
          <button 
            className="btn-primary"
            onClick={fetchProducts}
          >
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
              <circle cx="11" cy="11" r="8" /><path d="M21 21l-4.35-4.35" />
            </svg>
            Search
          </button>
          <button 
            className="btn-secondary"
            onClick={clearFilters}
          >
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <line x1="4" y1="4" x2="20" y2="20" />
              <line x1="4" y1="20" x2="20" y2="4" />
            </svg>
            Clear Filters
          </button>
        </div>

        {/* Active Filters Display */}
        {(search || categoryFilter || productTypeFilter) && (
          <div style={{ display: "flex", gap: 8, marginBottom: 16, flexWrap: "wrap" }}>
            {search && (
              <span className="tag-chip">
                Search: {search}
                <button onClick={() => setSearch("")}>×</button>
              </span>
            )}
            {categoryFilter && (
              <span className="tag-chip">
                Category: {categories.find(c => c.id === categoryFilter)?.name || categoryFilter}
                <button onClick={() => setCategoryFilter("")}>×</button>
              </span>
            )}
            {productTypeFilter && (
              <span className="tag-chip">
                Type: {productTypes.find(pt => pt.id === productTypeFilter)?.name || productTypeFilter}
                <button onClick={() => setProductTypeFilter("")}>×</button>
              </span>
            )}
          </div>
        )}

        {/* Results count */}
        <div style={{ marginBottom: 12, fontSize: 13, color: "#64748b" }}>
          Showing {products.length} of {fmt(totalProducts)} products
          {(search || categoryFilter || productTypeFilter) && " (filtered)"}
        </div>

        {/* TABLE */}
        <div style={{ overflowX: "auto", borderRadius: 10, border: `1px solid ${BORDER}` }}>
          <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13 }}>
            <thead>
              <tr>
                {['Part No', 'Name', 'Category', 'Type', 'Unit', 'Sale Price', 'Marketing', 'Engineering', 'Status'].map(h => (
                  <th key={h}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={9} style={{ padding: 44, textAlign:'center', color:'#94a3b8' }}>
                    <div style={{ display:'flex', alignItems:'center', justifyContent:'center', gap:10 }}>
                      <div style={{ width:18, height:18, border:'2px solid #e2e8f0', borderTopColor:PRIMARY, borderRadius:'50%', animation:'spin .8s linear infinite' }} />
                      Loading products…
                    </div>
                  </td>
                </tr>
              ) : products.length === 0 ? (
                <tr>
                  <td colSpan={9} style={{ padding:44, textAlign:'center', color:'#94a3b8', fontSize:14 }}>
                    {totalProducts === 0 ? 'No products found.' : 'No products match your filters.'}
                    {totalProducts === 0 && (
                      <button onClick={() => navigate(`${basePath}/new`)} style={{ background:'none', border:'none', color:ACCENT, cursor:'pointer', fontSize:13.5, fontWeight:600, fontFamily:FONT, marginLeft: 8 }}>
                        Add your first →
                      </button>
                    )}
                  </td>
                </tr>
              ) : products.map((p, i) => (
                <tr
                  key={p.id}
                  className="row-hover"
                  onClick={() => navigate(`${basePath}/${p.id}`)}
                  style={{ background: i % 2 === 0 ? '#fafafa' : '#fff', borderBottom:'1px solid #f1f5f9', transition:'background .1s' }}
                >
                  <td style={{ ...td, color: PRIMARY, fontWeight: 700, fontFamily:'monospace', fontSize:12.5 }}>{p.part_no}</td>
                  <td style={{ ...td, fontWeight: 600, color: '#111827' }}>{p.name}</td>
                  <td style={td}>{p.category_name || '—'}</td>
                  <td style={td}>{p.product_type_name || '—'}</td>
                  <td style={td}>{p.unit_symbol || '—'}</td>
                  <td style={{ ...td, fontWeight: 500 }}>{p.default_sale_price ? `₹${Number(p.default_sale_price).toFixed(2)}` : '—'}</td>
                  <td style={{ ...td, textAlign: 'center' }}>
                    {p.is_mktg_part ? (
                      <span style={{ color: '#16a34a', fontSize: 16 }}>✓</span>
                    ) : (
                      <span style={{ color: '#d1d5db', fontSize: 16 }}>—</span>
                    )}
                  </td>
                  <td style={{ ...td, textAlign: 'center' }}>
                    {p.is_eng_part ? (
                      <span style={{ color: '#16a34a', fontSize: 16 }}>✓</span>
                    ) : (
                      <span style={{ color: '#d1d5db', fontSize: 16 }}>—</span>
                    )}
                  </td>
                  <td style={td}>
                    <StatusBadge active={p.is_active} locked={p.is_locked} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {totalProducts > 6 && (
          <div style={{ marginTop: 16, textAlign: 'center' }}>
            <button
              onClick={() => navigate(`${basePath}/list?${buildQueryString()}`)}
              style={{ padding:'9px 28px', borderRadius:8, border:`1.5px solid ${PRIMARY}`, background:'#fff', color:PRIMARY, fontSize:13, fontWeight:600, cursor:'pointer', fontFamily:FONT, transition:'all .15s' }}
            >
              View All {fmt(totalProducts)} Products →
            </button>
          </div>
        )}
      </div>
    </div>
  )
}

const td = {
  padding: '12px 16px', color: '#374151',
  borderRight: '1px solid #f1f5f9', whiteSpace: 'nowrap', verticalAlign: 'middle',
}

const addBtn = {
  display:'flex', alignItems:'center', gap:6,
  padding:'9px 18px', border:'none', borderRadius:8,
  background:'#fff', color:'#122C41',
  fontSize:13, fontWeight:700, cursor:'pointer',
  fontFamily:"'Inter','Segoe UI',sans-serif",
  boxShadow:'0 2px 10px rgba(0,0,0,.18)', transition:'background .15s', whiteSpace:'nowrap',
}