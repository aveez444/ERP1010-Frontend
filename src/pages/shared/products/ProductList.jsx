// pages/shared/products/ProductList.jsx
import { useEffect, useState, useCallback } from 'react'
import { useNavigate } from 'react-router-dom'
import api from '../../../api/axios'
import Toast from "../../../components/Toast"
import { useAuth } from '../../../auth/AuthContext'

const PRIMARY = '#122C41'
const BORDER = '#e2e8f0'
const FONT = "'Inter', 'Segoe UI', sans-serif"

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
  plus: 'M12 5v14M5 12h14',
  edit: 'M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z',
  eye: 'M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8zM12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6z',
  lock: 'M12 15v2m-6 4h12a2 2 0 0 0 2-2v-6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v6a2 2 0 0 0 2 2zm10-10V7a4 4 0 0 0-8 0v4h8z',
  unlock: 'M8 9V7a4 4 0 0 1 8 0m-2 9h.01M6 9h12a2 2 0 0 1 2 2v6a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2v-6a2 2 0 0 1 2-2z',
  export: 'M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M17 8l-5-5-5 5M12 3v12',
  copy: 'M8 4v12a2 2 0 0 0 2 2h8M8 4a2 2 0 0 1 2-2h6a2 2 0 0 1 2 2v2M8 4H6a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h2',
  trash: 'M19 7l-.867 12.142A2 2 0 0 1 16.138 21H7.862a2 2 0 0 1-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 0 0-1-1h-4a1 1 0 0 0-1 1v3M4 7h16',
}

const PAGE_SIZE = 20
// Simple in-memory cache with TTL
const cache = new Map()
const CACHE_TTL = 30000 // 30 seconds


export default function ProductList({ role = 'shared', basePath = '/shared/products' }) {
  const navigate = useNavigate()
  const { user } = useAuth()
  const isManager = user?.role === 'manager'
  
  const [products, setProducts] = useState([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [categoryFilter, setCategoryFilter] = useState('')
  const [productTypeFilter, setProductTypeFilter] = useState('')
  const [marketingFilter, setMarketingFilter] = useState('')
  const [engineeringFilter, setEngineeringFilter] = useState('')
  const [page, setPage] = useState(1)
  const [total, setTotal] = useState(0)
  const [totalPages, setTotalPages] = useState(1)
  const [toast, setToast] = useState(null)
  
  // Reference data for filters
  const [categories, setCategories] = useState([])
  const [productTypes, setProductTypes] = useState([])
  const [units, setUnits] = useState([])
  
  // Bulk selection
  const [selectedIds, setSelectedIds] = useState([])
  const [showBulkDeleteConfirm, setShowBulkDeleteConfirm] = useState(false)
  const [bulkDeleting, setBulkDeleting] = useState(false)

  // Debounced search
  const [debouncedSearch, setDebouncedSearch] = useState(search)
  const [debouncedCategory, setDebouncedCategory] = useState(categoryFilter)
  const [debouncedProductType, setDebouncedProductType] = useState(productTypeFilter)
  const [debouncedMarketing, setDebouncedMarketing] = useState(marketingFilter)
  const [debouncedEngineering, setDebouncedEngineering] = useState(engineeringFilter)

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

  useEffect(() => {
    const timer = setTimeout(() => setDebouncedMarketing(marketingFilter), 300)
    return () => clearTimeout(timer)
  }, [marketingFilter])

  useEffect(() => {
    const timer = setTimeout(() => setDebouncedEngineering(engineeringFilter), 300)
    return () => clearTimeout(timer)
  }, [engineeringFilter])

    // Generate cache key
  const getCacheKey = (pageNum, search, category, productType, marketing, engineering) => {
    return `products_${pageNum}_${search}_${category}_${productType}_${marketing}_${engineering}`
  }

  // Clear cache when filters change
  useEffect(() => {
    const keys = Array.from(cache.keys())
    keys.forEach(key => {
      if (key.startsWith('products_')) {
        cache.delete(key)
      }
    })
  }, [debouncedSearch, debouncedCategory, debouncedProductType, debouncedMarketing, debouncedEngineering])

  const fetchReferenceData = useCallback(async () => {
    try {
      const [catRes, typeRes, unitRes] = await Promise.all([
        api.get('/products/categories/'),
        api.get('/products/product_types/'),
        api.get('/products/units/'),
      ])
      setCategories(catRes.data || [])
      setProductTypes(typeRes.data || [])
      setUnits(unitRes.data || [])
    } catch (err) {
      console.error('Error fetching reference data:', err)
    }
  }, [])

  const fetchProducts = useCallback(async (pageNum = 1) => {
    setLoading(true)
    try {
      const params = {
        page: pageNum,
        limit: PAGE_SIZE
      }
      
      if (debouncedSearch) params.search = debouncedSearch
      if (debouncedCategory) params.category = debouncedCategory
      if (debouncedProductType) params.product_type = debouncedProductType
      // marketingFilter holds the item type; engineeringFilter holds the use (sellable / purchasable / manufactured)
      if (debouncedMarketing) params.item_type = debouncedMarketing
      if (debouncedEngineering) params[`is_${debouncedEngineering}`] = true
      
      const res = await api.get('/products/', { params })   // was /products/products/
      
      // Handle different response formats safely
      const data = res.data
      
      // Case 1: Response is an array directly
      if (Array.isArray(data)) {
        setProducts(data)
        setTotal(data.length)
        setTotalPages(Math.max(1, Math.ceil(data.length / PAGE_SIZE)))
      } 
      // Case 2: Response is a paginated object with results
      else if (data && typeof data === 'object' && data !== null) {
        // Ensure results is always an array
        const results = Array.isArray(data.results) ? data.results : []
        setProducts(results)
        setTotal(data.count || results.length || 0)
        const pages = data.pages || Math.ceil((data.count || results.length) / PAGE_SIZE)
        setTotalPages(Math.max(1, pages))
      } 
      // Case 3: Unexpected response format
      else {
        console.warn('Unexpected response format:', data)
        setProducts([])
        setTotal(0)
        setTotalPages(1)
      }
      
      setPage(pageNum)
      setSelectedIds([])
    } catch (err) {
      console.error('Error fetching products:', err)
      setToast('Failed to load products')
      setProducts([])
      setTotal(0)
      setTotalPages(1)
    } finally {
      setLoading(false)
    }
  }, [debouncedSearch, debouncedCategory, debouncedProductType, debouncedMarketing, debouncedEngineering])

  useEffect(() => {
    fetchReferenceData()
  }, [fetchReferenceData])

  useEffect(() => {
    fetchProducts(1)
  }, [fetchProducts])

  const clearFilters = () => {
    setSearch('')
    setCategoryFilter('')
    setProductTypeFilter('')
    setMarketingFilter('')
    setEngineeringFilter('')
    setPage(1)
  }

  const hasFilters = search || categoryFilter || productTypeFilter || marketingFilter || engineeringFilter

  const toggleSelectAll = () => {
    if (selectedIds.length === products.length) {
      setSelectedIds([])
    } else {
      setSelectedIds(products.map(p => p.id))
    }
  }

  const toggleSelect = (id) => {
    if (selectedIds.includes(id)) {
      setSelectedIds(selectedIds.filter(sid => sid !== id))
    } else {
      setSelectedIds([...selectedIds, id])
    }
  }

  const handleBulkDelete = async () => {
    if (selectedIds.length === 0) return
    
    setBulkDeleting(true)
    try {
      await api.post('/products/bulk_delete/', { product_ids: selectedIds })
      setToast(`Successfully deleted ${selectedIds.length} product(s)`)
      setSelectedIds([])
      setShowBulkDeleteConfirm(false)
      fetchProducts(page)
    } catch (err) {
      console.error('Bulk delete error:', err)
      if (err.response?.data?.locked_products) {
        setToast(`Cannot delete locked products: ${err.response.data.locked_products}`)
      } else if (err.response?.data?.detail) {
        setToast(err.response.data.detail)
      } else {
        setToast('Failed to delete products')
      }
    } finally {
      setBulkDeleting(false)
    }
  }

  const handleExport = () => {
    const headers = ['Part No', 'Name', 'Category', 'Product Type', 'Unit', 'HSN Code', 'Brand', 'Sale Price', 'Item Type', 'Standard Cost', 'Status']
    const rows = products.map(p => [
      p.part_no || '',
      p.name || '',
      p.category_name || '',
      p.product_type_name || '',
      p.unit_symbol || '',
      p.hsn_code || '',
      p.brand || '',
      p.default_sale_price || 0,
      p.item_type_display || '',
      p.standard_cost || 0,
      p.is_active ? 'Active' : 'Inactive',
    ])
    const csv = [headers, ...rows].map(r => r.map(cell => `"${cell}"`).join(',')).join('\n')
    const a = document.createElement('a')
    a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv' }))
    a.download = `products_${new Date().toISOString().split('T')[0]}.csv`
    a.click()
  }

  const handleToggleActive = async (productId, currentStatus, e) => {
    e.stopPropagation()
    try {
      await api.post(`/products/${productId}/toggle_active/`)
      setToast(`Product ${currentStatus ? 'deactivated' : 'activated'} successfully`)
      fetchProducts(page)
    } catch (err) {
      setToast(err.response?.data?.detail || 'Failed to toggle product status')
    }
  }

  const handleToggleLock = async (productId, currentLock, e) => {
    e.stopPropagation()
    try {
      await api.post(`/products/${productId}/toggle_lock/`)
      setToast(`Product ${currentLock ? 'unlocked' : 'locked'} successfully`)
      fetchProducts(page)
    } catch (err) {
      setToast(err.response?.data?.detail || 'Failed to toggle lock status')
    }
  }

  const handleDuplicate = async (productId, e) => {
    e.stopPropagation()
    try {
      const res = await api.post(`/products/${productId}/duplicate/`)
      setToast(res.data.message || 'Product duplicated successfully')
      fetchProducts(page)
    } catch (err) {
      setToast(err.response?.data?.detail || 'Failed to duplicate product')
    }
  }

  const handlePageChange = (newPage) => {
    if (newPage >= 1 && newPage <= totalPages) {
      fetchProducts(newPage)
    }
  }

  const fmt = (n) => new Intl.NumberFormat('en-IN').format(n ?? 0)

  return (
    <div style={{ fontFamily: FONT, color: '#1a1a2e', minHeight: '100vh' }}>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&display=swap');
        * { box-sizing: border-box; }
        @keyframes spin { to { transform: rotate(360deg); } }
        @keyframes fadeUp { from { opacity:0; transform:translateY(10px) } to { opacity:1; transform:translateY(0) } }
        .row-hover:hover { background: #f0f5ff !important; cursor: pointer; }
        .chip:hover { opacity:.8; }
        input:focus, select:focus { outline: none; border-color: ${PRIMARY} !important; box-shadow: 0 0 0 3px ${PRIMARY}1a !important; }
        ::-webkit-scrollbar { height:5px; width:5px; }
        ::-webkit-scrollbar-thumb { background:#cbd5e1; border-radius:99px; }
      `}</style>

      {toast && <Toast message={toast} onClose={() => setToast(null)} />}

      {/* Header */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 24, flexWrap: 'wrap', gap: 12 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
          <button
            onClick={() => navigate(-1)}
            style={{ width: 36, height: 36, borderRadius: 9, border: '1.5px solid #e5e7eb', background: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer' }}
          >
            <Icon d={ic.arrowLeft} size={16} color="#6b7280" />
          </button>
          <div>
            <h1 style={{ margin: 0, fontSize: 22, fontWeight: 700, color: PRIMARY }}>
              Product Master
              <span style={{ fontSize: 15, fontWeight: 500, color: '#6b7280', marginLeft: 8 }}>({fmt(total)})</span>
            </h1>
            <p style={{ margin: '4px 0 0', fontSize: 13, color: '#64748b' }}>
              {isManager ? 'Full access to manage products' : 'View and search product catalog'}
            </p>
          </div>
        </div>
        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
          {isManager && selectedIds.length > 0 && (
            <button 
              onClick={() => setShowBulkDeleteConfirm(true)}
              style={{ ...actionBtn, borderColor: '#ef4444', color: '#ef4444' }}
            >
              <Icon d={ic.trash} size={13} color="#ef4444" /> Delete ({selectedIds.length})
            </button>
          )}
          <button onClick={handleExport} style={actionBtn}>
            <Icon d={ic.export} size={13} color="#475569" /> Export
          </button>
          {isManager && (
            <button onClick={() => navigate(`${basePath}/new`)} style={primaryBtn}>
              <Icon d={ic.plus} size={14} color="#fff" /> Add Product
            </button>
          )}
        </div>
      </div>

      {/* Search & Filters */}
      <div style={{ background: '#fff', borderRadius: 14, padding: '20px 24px', boxShadow: '0 2px 12px rgba(0,0,0,.06)', marginBottom: 20 }}>
        <div style={{ display: 'grid', gridTemplateColumns: '1.5fr 1fr 1fr 0.8fr 0.8fr auto', gap: 14, marginBottom: 16 }}>
          <div style={{ position: 'relative' }}>
            <span style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)', pointerEvents: 'none' }}>
              <Icon d={ic.search} size={14} color="#9ca3af" />
            </span>
            <input
              placeholder="Search by part no or name"
              value={search}
              onChange={e => { setSearch(e.target.value); setPage(1) }}
              style={{ ...searchInput, paddingLeft: 38 }}
            />
            <span style={{ position: 'absolute', left: 0, top: -9, background: '#fff', padding: '0 4px', fontSize: 11, fontWeight: 600, color: '#9ca3af', fontFamily: FONT }}>Search</span>
          </div>

          <div style={{ position: 'relative' }}>
            <select
              value={categoryFilter}
              onChange={e => { setCategoryFilter(e.target.value); setPage(1) }}
              style={searchInput}
            >
              <option value="">All Categories</option>
              {categories.map(cat => (
                <option key={cat.id} value={cat.id}>{cat.name}</option>
              ))}
            </select>
            <span style={{ position: 'absolute', left: 0, top: -9, background: '#fff', padding: '0 4px', fontSize: 11, fontWeight: 600, color: '#9ca3af', fontFamily: FONT }}>Category</span>
          </div>

          <div style={{ position: 'relative' }}>
            <select
              value={productTypeFilter}
              onChange={e => { setProductTypeFilter(e.target.value); setPage(1) }}
              style={searchInput}
            >
              <option value="">All Types</option>
              {productTypes.map(pt => (
                <option key={pt.id} value={pt.id}>{pt.name}</option>
              ))}
            </select>
            <span style={{ position: 'absolute', left: 0, top: -9, background: '#fff', padding: '0 4px', fontSize: 11, fontWeight: 600, color: '#9ca3af', fontFamily: FONT }}>Product Type</span>
          </div>

          <div style={{ position: 'relative' }}>
            <select
              value={marketingFilter}
              onChange={e => { setMarketingFilter(e.target.value); setPage(1) }}
              style={searchInput}
            >
              <option value="">All item types</option>
              <option value="RAW">Raw material</option>
              <option value="SEMI">Semi-finished</option>
              <option value="FINISHED">Finished good</option>
              <option value="BOUGHT_OUT">Bought-out part</option>
              <option value="TRADED">Traded good</option>
              <option value="CONSUMABLE">Consumable</option>
              <option value="SERVICE">Service</option>
            </select>
            <span style={{ position: 'absolute', left: 0, top: -9, background: '#fff', padding: '0 4px', fontSize: 11, fontWeight: 600, color: '#9ca3af', fontFamily: FONT }}>Item Type</span>
          </div>

          <div style={{ position: 'relative' }}>
            <select
              value={engineeringFilter}
              onChange={e => { setEngineeringFilter(e.target.value); setPage(1) }}
              style={searchInput}
            >
              <option value="">Any use</option>
              <option value="sellable">Sellable</option>
              <option value="purchasable">Purchasable</option>
              <option value="manufactured">Manufactured</option>
              <option value="stockable">Stocked</option>
            </select>
            <span style={{ position: 'absolute', left: 0, top: -9, background: '#fff', padding: '0 4px', fontSize: 11, fontWeight: 600, color: '#9ca3af', fontFamily: FONT }}>Used For</span>
          </div>

          <button
            onClick={clearFilters}
            style={{ ...actionBtn, display: 'flex', alignItems: 'center', gap: 6, whiteSpace: 'nowrap' }}
          >
            <Icon d={ic.x} size={13} color="#475569" /> Clear
          </button>
        </div>

        {/* Active filter chips */}
        {hasFilters && (
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
            {search && (
              <span className="chip" style={{ display: 'inline-flex', alignItems: 'center', gap: 6, padding: '4px 12px', borderRadius: 99, background: '#e8f4ff', color: '#1a7fd4', fontSize: 12, fontWeight: 500 }}>
                Search: {search}
                <button onClick={() => setSearch('')} style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#93c5fd', fontSize: 14 }}>×</button>
              </span>
            )}
            {categoryFilter && categories.find(c => c.id === categoryFilter) && (
              <span className="chip" style={{ display: 'inline-flex', alignItems: 'center', gap: 6, padding: '4px 12px', borderRadius: 99, background: '#f0fdf4', color: '#16a34a', fontSize: 12, fontWeight: 500 }}>
                Category: {categories.find(c => c.id === categoryFilter)?.name}
                <button onClick={() => setCategoryFilter('')} style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#86efac', fontSize: 14 }}>×</button>
              </span>
            )}
            {productTypeFilter && productTypes.find(pt => pt.id === productTypeFilter) && (
              <span className="chip" style={{ display: 'inline-flex', alignItems: 'center', gap: 6, padding: '4px 12px', borderRadius: 99, background: '#fef3c7', color: '#d97706', fontSize: 12, fontWeight: 500 }}>
                Type: {productTypes.find(pt => pt.id === productTypeFilter)?.name}
                <button onClick={() => setProductTypeFilter('')} style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#fcd34d', fontSize: 14 }}>×</button>
              </span>
            )}
            {marketingFilter && (
              <span className="chip" style={{ display: 'inline-flex', alignItems: 'center', gap: 6, padding: '4px 12px', borderRadius: 99, background: '#ede9fe', color: '#7c3aed', fontSize: 12, fontWeight: 500 }}>
                Item type: {marketingFilter}
                <button onClick={() => setMarketingFilter('')} style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#c4b5fd', fontSize: 14 }}>×</button>
              </span>
            )}
            {engineeringFilter && (
              <span className="chip" style={{ display: 'inline-flex', alignItems: 'center', gap: 6, padding: '4px 12px', borderRadius: 99, background: '#dbeafe', color: '#2563eb', fontSize: 12, fontWeight: 500 }}>
                Used for: {engineeringFilter}
                <button onClick={() => setEngineeringFilter('')} style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#93c5fd', fontSize: 14 }}>×</button>
              </span>
            )}
          </div>
        )}
      </div>

      {/* Table */}
      <div style={{ background: '#fff', borderRadius: 14, boxShadow: '0 2px 12px rgba(0,0,0,.06)', overflow: 'hidden', animation: 'fadeUp .3s ease' }}>
        <div style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', minWidth: 1100, fontSize: 13.5 }}>
            <thead>
              <tr style={{ background: PRIMARY }}>
                <th style={{ ...th, width: 36 }}>
                  {isManager && products.length > 0 && (
                    <input 
                      type="checkbox" 
                      checked={selectedIds.length === products.length && products.length > 0}
                      onChange={toggleSelectAll}
                      style={{ cursor: 'pointer', width: 16, height: 16 }}
                    />
                  )}
                </th>
                <th style={th}>Part No</th>
                <th style={th}>Name</th>
                <th style={th}>Category</th>
                <th style={th}>Type</th>
                <th style={th}>Unit</th>
                <th style={th}>Sale Price</th>
                <th style={th}>Item Type</th>
                <th style={th}>Std Cost</th>
                <th style={th}>Status</th>
                <th style={th}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr><td colSpan={11} style={{ padding: 44, textAlign: 'center', color: '#94a3b8' }}>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 10 }}>
                    <div style={{ width: 18, height: 18, border: '2px solid #e2e8f0', borderTopColor: PRIMARY, borderRadius: '50%', animation: 'spin .8s linear infinite' }} />
                    Loading products…
                  </div>
                </td></tr>
              ) : products.length === 0 ? (
                <tr><td colSpan={11} style={{ padding: 44, textAlign: 'center', color: '#94a3b8', fontSize: 14 }}>
                  {hasFilters ? 'No products match your filters.' : 'No products found. Start by adding your first product!'}
                </td></tr>
              ) : products.map((p, i) => (
                <tr
                  key={p.id}
                  className="row-hover"
                  onClick={() => navigate(`${basePath}/${p.id}`)}
                  style={{ background: i % 2 === 0 ? '#fafafa' : '#fff', borderBottom: '1px solid #f1f5f9' }}
                >
                  <td style={{ ...td, textAlign: 'center' }}>
                    {isManager && (
                      <input 
                        type="checkbox" 
                        checked={selectedIds.includes(p.id)}
                        onChange={() => toggleSelect(p.id)}
                        onClick={(e) => e.stopPropagation()}
                        style={{ cursor: 'pointer', width: 16, height: 16 }}
                      />
                    )}
                  </td>
                  <td style={{ ...td, color: PRIMARY, fontWeight: 700, fontFamily: 'monospace', fontSize: 12.5 }}>
                    {p.part_no}
                  </td>
                  <td style={{ ...td, fontWeight: 500, color: '#111827' }}>{p.name}</td>
                  <td style={td}>{p.category_name || '—'}</td>
                  <td style={td}>{p.product_type_name || '—'}</td>
                  <td style={td}>{p.unit_symbol || '—'}</td>
                  <td style={{ ...td, fontWeight: 500 }}>{p.default_sale_price ? `₹${Number(p.default_sale_price).toFixed(2)}` : '—'}</td>
                  <td style={td}>{p.item_type_display || '—'}</td>
                  <td style={{ ...td, fontWeight: 500 }}>{Number(p.standard_cost) > 0 ? `₹${Number(p.standard_cost).toFixed(2)}` : '—'}</td>
                  <td style={td}>
                    <span style={{
                      display: 'inline-flex', alignItems: 'center', gap: 4,
                      padding: '2px 10px', borderRadius: 99,
                      fontSize: 11.5, fontWeight: 600,
                      background: p.is_active ? '#f0fdf4' : '#fef2f2',
                      color: p.is_active ? '#16a34a' : '#dc2626',
                    }}>
                      {p.is_active ? 'Active' : 'Inactive'}
                    </span>
                    {p.is_locked && (
                      <span style={{ marginLeft: 4, color: '#f59e0b', fontSize: 11 }}>🔒</span>
                    )}
                  </td>
                  <td style={{ ...td, textAlign: 'center' }}>
                    <div style={{ display: 'flex', gap: 4, justifyContent: 'center' }}>
                      <button
                        onClick={(e) => { e.stopPropagation(); navigate(`${basePath}/${p.id}`) }}
                        style={actionIcon}
                        title="View Details"
                      >
                        <Icon d={ic.eye} size={14} color="#6b7280" />
                      </button>
                      {isManager && (
                        <>
                          <button
                            onClick={(e) => { e.stopPropagation(); navigate(`${basePath}/${p.id}/edit`) }}
                            style={actionIcon}
                            title="Edit"
                          >
                            <Icon d={ic.edit} size={14} color="#6b7280" />
                          </button>
                          <button
                            onClick={(e) => { e.stopPropagation(); handleDuplicate(p.id, e) }}
                            style={actionIcon}
                            title="Duplicate"
                          >
                            <Icon d={ic.copy} size={14} color="#6b7280" />
                          </button>
                          <button
                            onClick={(e) => { e.stopPropagation(); handleToggleActive(p.id, p.is_active, e) }}
                            style={{ ...actionIcon, color: p.is_active ? '#ef4444' : '#16a34a' }}
                            title={p.is_active ? 'Deactivate' : 'Activate'}
                          >
                            {p.is_active ? '🔴' : '🟢'}
                          </button>
                          <button
                            onClick={(e) => { e.stopPropagation(); handleToggleLock(p.id, p.is_locked, e) }}
                            style={{ ...actionIcon, color: p.is_locked ? '#f59e0b' : '#6b7280' }}
                            title={p.is_locked ? 'Unlock' : 'Lock'}
                          >
                            <Icon d={p.is_locked ? ic.lock : ic.unlock} size={14} color={p.is_locked ? '#f59e0b' : '#6b7280'} />
                          </button>
                        </>
                      )}
                    </div>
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
              Showing {(page - 1) * PAGE_SIZE + 1}–{Math.min(page * PAGE_SIZE, total)} of {fmt(total)}
            </span>
            <div style={{ display: 'flex', gap: 6 }}>
              <button
                onClick={() => handlePageChange(page - 1)}
                disabled={page === 1}
                style={{ ...pageBtn, opacity: page === 1 ? .4 : 1, cursor: page === 1 ? 'not-allowed' : 'pointer' }}
              >
                <Icon d={ic.chevLeft} size={14} color={PRIMARY} />
              </button>
              {Array.from({ length: Math.min(7, totalPages) }, (_, i) => {
                let p
                if (totalPages <= 7) {
                  p = i + 1
                } else if (page <= 4) {
                  p = i + 1
                } else if (page >= totalPages - 3) {
                  p = totalPages - 6 + i
                } else {
                  p = page - 3 + i
                }
                if (p < 1 || p > totalPages) return null
                return (
                  <button
                    key={p}
                    onClick={() => handlePageChange(p)}
                    style={{ ...pageBtn, background: p === page ? PRIMARY : '#fff', color: p === page ? '#fff' : PRIMARY, fontWeight: p === page ? 700 : 500 }}
                  >
                    {p}
                  </button>
                )
              })}
              <button
                onClick={() => handlePageChange(page + 1)}
                disabled={page === totalPages}
                style={{ ...pageBtn, opacity: page === totalPages ? .4 : 1, cursor: page === totalPages ? 'not-allowed' : 'pointer' }}
              >
                <Icon d={ic.chevRight} size={14} color={PRIMARY} />
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Bulk Delete Confirmation Modal */}
      {showBulkDeleteConfirm && (
        <>
          <div onClick={() => setShowBulkDeleteConfirm(false)} style={{ position: 'fixed', inset: 0, background: 'rgba(15,23,42,.5)', zIndex: 1000 }} />
          <div style={{ position: 'fixed', top: '50%', left: '50%', transform: 'translate(-50%, -50%)', background: '#fff', borderRadius: 16, width: '90%', maxWidth: 440, padding: '32px', zIndex: 1001, boxShadow: '0 25px 60px rgba(0,0,0,.2)' }}>
            <div style={{ width: 52, height: 52, borderRadius: '50%', background: '#fef2f2', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 16px' }}>
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#ef4444" strokeWidth="2">
                <path d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
              </svg>
            </div>
            <h2 style={{ textAlign: 'center', fontSize: 18, fontWeight: 700, color: '#111827', margin: '0 0 6px', fontFamily: FONT }}>Delete {selectedIds.length} Products?</h2>
            <p style={{ textAlign: 'center', color: '#6b7280', fontSize: 13.5, margin: '0 0 22px', fontFamily: FONT }}>
              This action cannot be undone. Locked products will be skipped.
            </p>
            <div style={{ display: 'flex', gap: 10 }}>
              <button onClick={() => setShowBulkDeleteConfirm(false)} style={{ flex: 1, padding: '11px 0', borderRadius: 9, border: `1px solid ${BORDER}`, background: '#fff', color: '#4b5563', fontSize: 13.5, fontWeight: 600, cursor: 'pointer', fontFamily: FONT }}>Cancel</button>
              <button onClick={handleBulkDelete} disabled={bulkDeleting} style={{ flex: 1, padding: '11px 0', borderRadius: 9, border: 'none', background: '#dc2626', color: '#fff', fontSize: 13.5, fontWeight: 700, cursor: bulkDeleting ? 'not-allowed' : 'pointer', opacity: bulkDeleting ? .7 : 1, fontFamily: FONT }}>
                {bulkDeleting ? 'Deleting...' : 'Confirm Delete'}
              </button>
            </div>
          </div>
        </>
      )}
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
  background: '#fff', transition: 'border .15s, box-shadow .15s',
}

const actionBtn = {
  display: 'flex', alignItems: 'center', gap: 6,
  padding: '8px 14px', border: '1.5px solid #e5e7eb',
  borderRadius: 8, background: '#fff', color: '#475569',
  fontSize: 12.5, fontWeight: 500, cursor: 'pointer', fontFamily: FONT,
}

const primaryBtn = {
  display: 'flex', alignItems: 'center', gap: 6,
  padding: '9px 18px', border: 'none',
  borderRadius: 8, background: PRIMARY, color: '#fff',
  fontSize: 13, fontWeight: 600, cursor: 'pointer', fontFamily: FONT,
}

const pageBtn = {
  width: 34, height: 34, borderRadius: 8,
  border: '1.5px solid #e5e7eb', background: '#fff',
  color: PRIMARY, fontSize: 13, fontWeight: 600,
  display: 'flex', alignItems: 'center', justifyContent: 'center',
  fontFamily: FONT,
}

const actionIcon = {
  width: 28, height: 28, borderRadius: 6,
  border: 'none', background: 'transparent',
  display: 'flex', alignItems: 'center', justifyContent: 'center',
  cursor: 'pointer', fontSize: 14,
}